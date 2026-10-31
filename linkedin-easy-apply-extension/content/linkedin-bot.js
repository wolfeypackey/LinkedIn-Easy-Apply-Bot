// LinkedIn Easy Apply Bot - Core Logic (v1.2.0)
//
// Rewritten for LinkedIn's 2026 "/jobs/search-results/" UI (obfuscated class
// names, <dialog> based Easy Apply modal, text-only buttons). Every lookup is a
// list of selectors so the older UI keeps working as a fallback.

const BOT_SELECTORS = {
  // One entry per job in the left-hand results list
  jobCard: [
    'div[role="button"][componentkey^="job-card-component-ref-"]',
    'li[data-occludable-job-id]',
    'div[data-job-id]',
    '.job-card-container'
  ],
  // The scrollable container that holds the job cards
  jobList: [
    '[data-testid="lazy-column"]',
    '.jobs-search-results-list',
    '.scaffold-layout__list > div',
    '.scaffold-layout__list'
  ],
  // Easy Apply button in the job detail pane
  // LinkedIn renders this as <button> on some jobs and <a> on others
  easyApply: [
    '[aria-label="Easy Apply to this job"]',
    'button[aria-label^="Easy Apply"], a[aria-label^="Easy Apply"]',
    'button.jobs-apply-button'
  ],
  // Modal containers (apply form, confirmations, success)
  dialog: [
    'dialog[open]',
    '.jobs-easy-apply-modal',
    '[role="dialog"]',
    '[aria-modal="true"]'
  ],
  dismiss: [
    'button[aria-label="Dismiss"]',
    'button[data-test-modal-close-btn]',
    'button.artdeco-modal__dismiss'
  ],
  nextPage: [
    '[data-testid="pagination-controls-next-button-visible"]',
    'button[aria-label="View next page"]',
    'button[aria-label="Next"]'
  ],
  error: [
    '[id^="error-message"]',
    '.artdeco-inline-feedback--error',
    '.artdeco-inline-feedback__message',
    '[role="alert"]'
  ]
};

class LinkedInEasyApplyBot {
  constructor(config) {
    this.config = config;
    this.running = false;
    this.stats = { applied: 0, skipped: 0 };
    this.appliedThisRun = 0;
    this.appliedJobIDs = new Set();
    this.customAnswers = config.customAnswers || [];
    this.maxApplications = parseInt(config.maxApplications, 10) || 25;
    this.titleBlacklist = (config.titleBlacklist || '')
      .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    this.ui = null;
  }

  // ---------------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------------

  async start() {
    this.running = true;
    this.createOverlay();
    this.log('Bot started');

    await this.loadState();

    const onCorrectPage = await this.ensureCorrectSearchPage();
    if (!onCorrectPage) {
      this.log('Navigating to the filtered job search, the bot restarts after the page loads');
      return;
    }

    await this.applicationLoop();
  }

  async stop(reason) {
    if (!this.running) return;
    this.running = false;
    this.log(reason ? `Bot stopped: ${reason}` : 'Bot stopped');
    await chrome.storage.local.set({ botRunning: false });
    this.setOverlayStatus('Stopped');
  }

  async loadState() {
    const { appliedJobs, stats } = await chrome.storage.local.get(['appliedJobs', 'stats']);
    if (appliedJobs) this.appliedJobIDs = new Set(appliedJobs);
    if (stats) this.stats = { applied: stats.applied || 0, skipped: stats.skipped || 0 };
  }

  async saveAppliedJob(jobID) {
    if (!jobID) return;
    this.appliedJobIDs.add(jobID);
    // Keep the list bounded so storage does not grow forever
    const list = Array.from(this.appliedJobIDs).slice(-2000);
    await chrome.storage.local.set({ appliedJobs: list });
  }

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  buildKeywords() {
    const positions = (this.config.positions || '')
      .split(',').map(p => p.trim()).filter(Boolean);
    if (positions.length <= 1) return positions[0] || '';
    // LinkedIn supports boolean search: match any of the configured titles
    return positions.map(p => (p.includes(' ') ? `"${p}"` : p)).join(' OR ');
  }

  buildSearchUrl() {
    const params = new URLSearchParams();
    const keywords = this.buildKeywords();
    // LinkedIn only accepts a single location per search
    const location = (this.config.locations || '').split(',')[0].trim();

    if (keywords) params.append('keywords', keywords);
    if (location) params.append('location', location);
    params.append('f_AL', 'true'); // Easy Apply filter

    return `https://www.linkedin.com/jobs/search/?${params.toString()}`;
  }

  // Returns true when the bot can run on the current page, false when it has
  // triggered a navigation (the content script restarts the bot afterwards).
  //
  // LinkedIn rewrites the URL after loading (it redirects /jobs/search/ to
  // /jobs/search-results/ and drops the "location" parameter). The old version
  // compared the full URL every time and therefore navigated forever. We now
  // only navigate when we are not on a job search page at all, or when the
  // keywords clearly differ, and we never navigate twice in a short window.
  async ensureCorrectSearchPage() {
    const url = new URL(window.location.href);
    const onSearchPage = /^\/jobs\/(search|search-results|collections)/.test(url.pathname);
    const normalize = s => (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const currentKeywords = normalize(url.searchParams.get('keywords'));
    const wantedKeywords = normalize(this.buildKeywords());

    const { lastAutoNav } = await chrome.storage.local.get('lastAutoNav');
    const sinceNav = lastAutoNav ? Date.now() - lastAutoNav : Infinity;

    if (onSearchPage) {
      if (currentKeywords === wantedKeywords) {
        this.log('Already on the filtered search page');
        return true;
      }
      if (sinceNav < 120000) {
        this.log('LinkedIn rewrote the search URL after navigation, continuing on this page');
        return true;
      }
    } else if (sinceNav < 20000) {
      // We navigated moments ago and still are not on a search page. Do not
      // bounce again; run on whatever LinkedIn gave us.
      this.log('Navigation guard triggered, staying on the current page');
      return true;
    }

    const target = this.buildSearchUrl();
    this.log(`Navigating to ${target}`);
    await chrome.storage.local.set({ shouldAutoStart: true, lastAutoNav: Date.now() });
    window.location.href = target;
    return false;
  }

  // ---------------------------------------------------------------------------
  // Main loop
  // ---------------------------------------------------------------------------

  async applicationLoop() {
    let page = 1;
    while (this.running) {
      try {
        this.setOverlayStatus(`Scanning page ${page}`);
        await this.scrollJobsList();

        const jobIDs = this.getJobCards().map(c => this.getJobId(c)).filter(Boolean);
        this.log(`Found ${jobIDs.length} job cards on page ${page}`);

        if (jobIDs.length === 0) {
          await this.sleep(3000);
          const retry = this.getJobCards();
          if (retry.length === 0) {
            await this.stop('No job cards found. Open a LinkedIn job search and start again.');
            return;
          }
        }

        for (const jobID of jobIDs) {
          if (!this.running) return;
          if (this.appliedThisRun >= this.maxApplications) {
            await this.stop(`Reached the limit of ${this.maxApplications} applications for this run`);
            return;
          }
          // Re-query the card each time: LinkedIn re-renders the list
          const card = this.findCardById(jobID);
          if (!card) continue;
          await this.processJobCard(card, jobID);
          await this.sleep(this.randomDelay(2000, 4000));
        }

        const hasNextPage = await this.goToNextPage();
        if (!hasNextPage) {
          await this.stop('No more pages');
          return;
        }
        page++;
      } catch (error) {
        console.error('Error in application loop:', error);
        this.log(`Error: ${error.message}`);
        await this.discardApplication();
        await this.sleep(5000);
      }
    }
  }

  getJobList() {
    return this.queryFirst(document, BOT_SELECTORS.jobList);
  }

  async scrollJobsList() {
    const list = this.getJobList();
    if (!list) return;
    const step = Math.max(200, Math.floor(list.clientHeight * 0.8));
    for (let y = 0; y <= list.scrollHeight; y += step) {
      list.scrollTo(0, y);
      await this.sleep(120);
    }
    list.scrollTo(0, 0);
    await this.sleep(300);
  }

  getJobCards() {
    for (const selector of BOT_SELECTORS.jobCard) {
      const cards = Array.from(document.querySelectorAll(selector));
      if (cards.length) return cards;
    }
    return [];
  }

  getJobId(card) {
    const key = card.getAttribute('componentkey');
    if (key && key.startsWith('job-card-component-ref-')) {
      return key.replace('job-card-component-ref-', '');
    }
    return card.getAttribute('data-occludable-job-id')
      || card.getAttribute('data-job-id')
      || card.querySelector('[data-job-id]')?.getAttribute('data-job-id')
      || null;
  }

  findCardById(jobID) {
    return document.querySelector(`[componentkey="job-card-component-ref-${jobID}"]`)
      || document.querySelector(`li[data-occludable-job-id="${jobID}"]`)
      || document.querySelector(`div[data-job-id="${jobID}"]`);
  }

  // Title, company and "already applied" flag from a job card's visible text.
  // New UI card text looks like:
  //   "Selected, Title (Verified job)" / "Title" / "Company" / ... / "Applied" / "·" / "Easy Apply"
  getCardInfo(card) {
    const lines = (card.innerText || card.textContent || '')
      .split('\n').map(s => s.trim()).filter(Boolean);
    let title = (lines[0] || 'Unknown')
      .replace(/^Selected,\s*/i, '')
      .replace(/\s*\(Verified job\)\s*$/i, '')
      .trim();
    let idx = 1;
    if (lines[1] && title === lines[1]) idx = 2;
    const company = lines[idx] || 'Unknown';
    const rest = lines.slice(idx + 1);
    const applied = rest.some(l => /^Applied$/i.test(l)) || /\bApplied\b\s*·/.test(card.textContent);
    return { title, company, applied };
  }

  // ---------------------------------------------------------------------------
  // Single job
  // ---------------------------------------------------------------------------

  async processJobCard(card, jobID) {
    try {
      if (this.appliedJobIDs.has(jobID)) {
        return;
      }

      const { title, company, applied } = this.getCardInfo(card);

      if (applied) {
        this.log(`Already applied: ${title} at ${company}`);
        await this.saveAppliedJob(jobID);
        return;
      }

      if (!this.isRelevantJob(title)) {
        this.log(`Skipping (title filter): ${title}`);
        this.updateStats('skipped');
        await this.saveAppliedJob(jobID);
        return;
      }

      this.setOverlayStatus(`Opening: ${title}`);
      const easyApplyButton = await this.openJobDetail(card, jobID, title);

      if (!easyApplyButton) {
        if (this.detailPaneSaysApplied()) {
          this.log(`Already applied (detail pane): ${title}`);
        } else {
          this.log(`No Easy Apply button: ${title}`);
          this.updateStats('skipped');
        }
        await this.saveAppliedJob(jobID);
        return;
      }

      this.log(`Applying: ${title} at ${company}`);
      easyApplyButton.click();

      const opened = await this.waitFor(() => this.getApplyDialog(), 6000);
      if (!opened) {
        this.log(`Apply form did not open: ${title}`);
        this.updateStats('skipped');
        return;
      }

      const success = await this.fillApplication();

      if (success) {
        this.appliedThisRun++;
        this.log(`✓ Applied: ${title} at ${company}`);
        this.updateStats('applied');
        await this.saveAppliedJob(jobID);
      } else {
        this.log(`✗ Could not complete: ${title}`);
        this.updateStats('skipped');
        await this.saveAppliedJob(jobID); // do not retry it every page scan
      }
    } catch (error) {
      console.error('Error processing job card:', error);
      this.log(`Error on job ${jobID}: ${error.message}`);
      this.updateStats('skipped');
      await this.discardApplication();
    }
  }

  // Click a job card and wait until the detail pane shows that job and its
  // Easy Apply button. Promoted jobs and slow connections can take several
  // seconds, and the pane re-renders once after it first appears, so this
  // waits on two signals (URL currentJobId or the tab title) and retries the
  // click once before giving up.
  async openJobDetail(card, jobID, title) {
    const titleKey = title.toLowerCase().slice(0, 40);
    const paneShowsJob = () => {
      const current = new URL(window.location.href).searchParams.get('currentJobId');
      if (current === jobID) return true;
      return document.title.toLowerCase().startsWith(titleKey);
    };

    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) {
        this.log(`Detail pane slow to load, clicking again: ${title}`);
        card.scrollIntoView({ block: 'center' });
        await this.sleep(500);
      }
      card.click();

      const switched = await this.waitFor(paneShowsJob, 8000);
      if (!switched) continue;

      // The pane re-renders once right after it appears; keep polling for the
      // button for a few seconds instead of checking once.
      await this.sleep(600);
      const button = await this.waitFor(() => paneShowsJob() && this.findEasyApplyButton(), 6000);
      if (button) return button;

      // No button after the pane loaded: it is either not an Easy Apply job
      // or already applied. Both are legitimate skips, no need to retry.
      if (this.detailPaneSaysApplied() || this.detailPaneHasExternalApply()) return null;
    }
    return null;
  }

  // Elements that belong to the job detail pane: anything not inside a job
  // card in the results list.
  detailElements(selector) {
    const cardSelector = BOT_SELECTORS.jobCard.join(',');
    return Array.from(document.querySelectorAll(selector))
      .filter(el => this.isVisible(el) && !el.closest(cardSelector));
  }

  // The detail pane for an already-submitted job shows "Application submitted"
  // or "Applied <date>" in its status section
  detailPaneSaysApplied() {
    return this.detailElements('p, span, h2, h3, h4, div, li')
      .some(el => el.children.length === 0 &&
        /^(Application submitted|Applied\s+(\d|on\b|[a-z]+ ago)|Application status)/i.test(el.textContent.trim()));
  }

  // Non-Easy-Apply jobs show a plain "Apply" control that opens the company site
  detailPaneHasExternalApply() {
    return this.detailElements('button, a').some(b =>
      /^Apply$/i.test(b.textContent.trim()) && !/Easy/i.test(b.getAttribute('aria-label') || ''));
  }

  isRelevantJob(jobTitle) {
    const titleLower = jobTitle.toLowerCase();
    if (this.titleBlacklist.some(word => titleLower.includes(word))) return false;
    const positions = (this.config.positions || '')
      .split(',').map(p => p.trim().toLowerCase()).filter(Boolean);
    if (positions.length === 0) return true;
    return positions.some(pos => titleLower.includes(pos));
  }

  findEasyApplyButton() {
    for (const selector of BOT_SELECTORS.easyApply) {
      for (const button of document.querySelectorAll(selector)) {
        if (this.isVisible(button) && !button.disabled && !this.getApplyDialog()?.contains(button)) {
          return button;
        }
      }
    }
    // Fallback: any visible button or link whose own text is "Easy Apply"
    // and that is not part of a job card in the results list
    for (const button of document.querySelectorAll('button, a')) {
      if (this.isVisible(button) && !button.disabled &&
          /^Easy Apply$/i.test(button.textContent.trim()) &&
          !button.closest(BOT_SELECTORS.jobCard.join(','))) {
        return button;
      }
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Easy Apply modal
  // ---------------------------------------------------------------------------

  getDialogs() {
    for (const selector of BOT_SELECTORS.dialog) {
      const dialogs = Array.from(document.querySelectorAll(selector)).filter(d => this.isVisible(d));
      if (dialogs.length) return dialogs;
    }
    return [];
  }

  // The apply form itself (not the "Save this application?" confirmation)
  getApplyDialog() {
    const dialogs = this.getDialogs();
    return dialogs.find(d => /Apply to |\d+\/\d+ pages|Submit application|Review your application|application was sent|Application sent/i.test(d.textContent))
      || null;
  }

  getProgress(dialog) {
    const m = dialog?.textContent.match(/(\d+)\s*\/\s*(\d+) pages/);
    return m ? `${m[1]}/${m[2]}` : null;
  }

  isSuccessDialog(dialog) {
    if (!dialog) return false;
    const text = dialog.textContent;
    const hasSubmit = !!this.findButton(dialog, ['Submit application']);
    return !hasSubmit && /application was sent|application sent|application submitted|you applied|successfully applied/i.test(text);
  }

  async fillApplication() {
    const maxSteps = 15;
    let stuckCount = 0;

    for (let step = 0; step < maxSteps && this.running; step++) {
      await this.sleep(800);
      let dialog = this.getApplyDialog();

      if (!dialog) {
        // The modal closed on its own. That only happens after a submission.
        return step > 0;
      }
      if (this.isSuccessDialog(dialog)) {
        await this.closeSuccessDialog();
        return true;
      }

      await this.fillFormFields(dialog);
      await this.sleep(300);

      const submitButton = this.findButton(dialog, ['Submit application', 'Submit']);
      const reviewButton = this.findButton(dialog, ['Review', 'Review your application']);
      const nextButton = this.findButton(dialog, ['Next', 'Continue', 'Continue to next step']);
      const button = submitButton || reviewButton || nextButton;

      if (!button) {
        this.log('No Next/Review/Submit button found in the apply form');
        break;
      }

      const progressBefore = this.getProgress(dialog);
      this.setOverlayStatus(submitButton ? 'Submitting application' : `Form step ${progressBefore || step + 1}`);
      button.click();
      await this.sleep(submitButton ? 2500 : 1200);

      dialog = this.getApplyDialog();

      if (submitButton) {
        if (!dialog || this.isSuccessDialog(dialog)) {
          await this.closeSuccessDialog();
          return true;
        }
      }
      if (!dialog) return !!submitButton;

      const errors = this.getVisibleErrors(dialog);
      const progressAfter = this.getProgress(dialog);
      if (errors.length) {
        this.log(`Form errors: ${errors.join(' | ').slice(0, 200)}`);
      }
      if (progressAfter === progressBefore && progressBefore !== null) {
        stuckCount++;
        if (stuckCount >= 2) {
          this.log('Stuck on a form step (unanswered required question), giving up on this job');
          break;
        }
      } else {
        stuckCount = 0;
      }
    }

    await this.discardApplication();
    return false;
  }

  async closeSuccessDialog() {
    for (let i = 0; i < 3; i++) {
      const dialogs = this.getDialogs();
      if (!dialogs.length) return;
      const top = dialogs[dialogs.length - 1];
      const done = this.findButton(top, ['Done', 'Not now', 'Dismiss'])
        || this.queryFirst(top, BOT_SELECTORS.dismiss);
      if (!done) break;
      done.click();
      await this.sleep(800);
    }
    await this.discardApplication();
  }

  // Close whatever modal is open without submitting
  async discardApplication() {
    for (let i = 0; i < 4; i++) {
      const dialogs = this.getDialogs();
      if (!dialogs.length) return;
      const top = dialogs[dialogs.length - 1];

      const discard = this.findButton(top, ['Discard', 'Discard application'])
        || top.querySelector('button[data-test-dialog-primary-btn]');
      if (discard) { discard.click(); await this.sleep(800); continue; }

      const done = this.findButton(top, ['Done']);
      if (done) { done.click(); await this.sleep(800); continue; }

      const dismiss = this.queryFirst(top, BOT_SELECTORS.dismiss);
      if (dismiss) { dismiss.click(); await this.sleep(800); continue; }

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
      await this.sleep(800);
    }
  }

  getVisibleErrors(dialog) {
    for (const selector of BOT_SELECTORS.error) {
      const els = Array.from(dialog.querySelectorAll(selector))
        .filter(el => this.isVisible(el) && el.textContent.trim());
      if (els.length) return els.map(el => el.textContent.trim());
    }
    return [];
  }

  // ---------------------------------------------------------------------------
  // Form filling
  // ---------------------------------------------------------------------------

  async fillFormFields(dialog) {
    const controls = Array.from(dialog.querySelectorAll('input, select, textarea'))
      .filter(c => !['hidden', 'submit', 'button', 'file', 'search'].includes(c.type))
      .filter(c => this.isVisible(c));

    const handledGroups = new Set();

    for (const control of controls) {
      try {
        if (control.type === 'radio') {
          const groupKey = control.name || control.closest('fieldset') || control.parentElement;
          if (handledGroups.has(groupKey)) continue;
          handledGroups.add(groupKey);
          await this.fillRadioGroup(control, dialog);
        } else if (control.type === 'checkbox') {
          await this.fillCheckbox(control);
        } else if (control.tagName === 'SELECT') {
          await this.fillSelect(control);
        } else {
          await this.fillTextInput(control);
        }
      } catch (error) {
        console.error('Error filling field:', error);
      }
    }
  }

  // Collect every piece of text that labels a control: aria-label, <label>,
  // the fieldset legend, or the question paragraph just above the field.
  getQuestionText(control) {
    const parts = [];
    const aria = control.getAttribute('aria-label');
    if (aria) parts.push(aria);
    if (control.labels) {
      for (const label of control.labels) parts.push(label.textContent);
    }
    const fieldset = control.closest('fieldset');
    if (fieldset) {
      parts.push(fieldset.querySelector('legend')?.textContent || '');
      parts.push(fieldset.previousElementSibling?.textContent || '');
    }
    const grouping = control.closest('.jobs-easy-apply-form-section__grouping, .fb-dash-form-element');
    if (grouping) parts.push(grouping.querySelector('label, legend')?.textContent || '');

    if (!parts.join('').trim()) {
      let el = control;
      for (let i = 0; i < 5 && el.parentElement; i++) {
        el = el.parentElement;
        const text = el.querySelector('p, label, legend, span')?.textContent?.trim();
        if (text) { parts.push(text); break; }
      }
    }
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  }

  getOptionText(radio, group) {
    const label = radio.labels?.[0];
    if (label && label.textContent.trim()) return label.textContent.trim();
    let el = radio;
    for (let i = 0; i < 5 && el.parentElement && el.parentElement !== group; i++) {
      el = el.parentElement;
      const text = el.textContent.trim();
      if (text) return text;
    }
    return '';
  }

  async fillRadioGroup(firstRadio, dialog) {
    const group = firstRadio.closest('fieldset') || firstRadio.parentElement?.parentElement || dialog;
    let radios = Array.from(group.querySelectorAll('input[type="radio"]'));
    if (firstRadio.name) radios = radios.filter(r => r.name === firstRadio.name);
    if (!radios.length || radios.some(r => r.checked)) return; // already answered (e.g. resume picker)

    const question = this.getQuestionText(firstRadio);
    const options = radios.map(r => ({ radio: r, text: this.getOptionText(r, group) }));
    const optionTexts = options.map(o => o.text);
    const answer = this.getAnswer(question, optionTexts);

    let pick = answer ? options.find(o => this.textMatches(o.text, answer)) : null;
    if (!pick) {
      await this.recordUnanswered(question, optionTexts);
      pick = options.find(o => /^yes$/i.test(o.text)) || options[0];
    }
    if (pick) {
      pick.radio.click();
      if (!pick.radio.checked) {
        pick.radio.checked = true;
        pick.radio.dispatchEvent(new Event('change', { bubbles: true }));
      }
      this.log(`Answered "${question.slice(0, 60)}" → ${pick.text}`);
      await this.sleep(200);
    }
  }

  async fillCheckbox(checkbox) {
    if (checkbox.checked) return;
    const question = this.getQuestionText(checkbox);
    const answer = this.getAnswer(question, []);
    // Only tick boxes we have an explicit "yes" for (agreements, etc.)
    if (answer && /^(yes|true|agree)$/i.test(answer)) {
      checkbox.click();
      this.log(`Checked "${question.slice(0, 60)}"`);
    }
  }

  async fillSelect(select) {
    const options = Array.from(select.options);
    const placeholderIndex = options.findIndex(o => /select an option|^select|choose|^$/i.test(o.text.trim()) || o.value === '');
    const alreadySelected = select.selectedIndex >= 0 && select.selectedIndex !== placeholderIndex && select.value !== '';
    if (alreadySelected) return;

    const question = this.getQuestionText(select);
    const optionTexts = options.map(o => o.text.trim());
    const answer = this.getAnswer(question, optionTexts);

    let option = answer ? options.find(o => this.textMatches(o.text, answer)) : null;
    if (!option) {
      await this.recordUnanswered(question, optionTexts);
      const real = options.filter((o, i) => i !== placeholderIndex && o.value !== '');
      // Only guess for yes/no style questions or very short lists. Never pick a
      // random school, month or year just to get past the step.
      option = real.find(o => /^yes$/i.test(o.text.trim())) || (real.length <= 4 ? real[0] : null);
    }
    if (option) {
      this.setNativeValue(select, option.value);
      this.log(`Selected "${question.slice(0, 60)}" → ${option.text.trim()}`);
      await this.sleep(200);
    }
  }

  async fillTextInput(input) {
    if (input.value && input.value.trim()) return;
    if (input.readOnly || input.disabled) return;

    const question = this.getQuestionText(input);
    const q = question.toLowerCase();
    let answer = null;

    if (input.type === 'tel' || /phone/.test(q)) {
      answer = this.config.phone;
    } else {
      answer = this.getAnswer(question, []);
    }

    const numeric = input.type === 'number' || /numeric|decimal/.test(input.inputMode || '') || /numeric|decimal/.test(input.getAttribute('aria-describedby') || '');
    if (!answer && numeric) {
      answer = String(this.config.experienceYears || '8');
    }
    if (!answer) {
      if (input.required || /\*\s*$/.test(question)) {
        await this.recordUnanswered(question, []);
      }
      return;
    }
    if (numeric) answer = String(answer).replace(/[^\d.]/g, '') || String(this.config.experienceYears || '8');

    this.setNativeValue(input, answer);
    this.log(`Filled "${question.slice(0, 60)}" → ${answer}`);
    await this.sleep(200);
  }

  // React keeps its own copy of the value; use the native setter so the
  // framework sees the change and re-validates the field.
  setNativeValue(element, value) {
    const proto = element.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : element.tagName === 'SELECT'
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    element.focus();
    if (setter) setter.call(element, value); else element.value = value;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    element.blur();
  }

  textMatches(optionText, answer) {
    const a = String(answer).trim().toLowerCase();
    const o = String(optionText).trim().toLowerCase();
    if (!a || !o) return false;
    if (o === a) return true;
    const escaped = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|\\b)${escaped}(\\b|$)`, 'i').test(o);
  }

  getAnswer(question, optionTexts) {
    const q = question.toLowerCase();
    if (!q) return null;
    // For dropdowns/radios an answer only counts if it is one of the options
    const fits = answer => !optionTexts.length || optionTexts.some(t => this.textMatches(t, answer));
    const isGeneric = qa => (qa.keywords || []).every(k => /^(are you|do you|have you|can you|will you)$/i.test(k.trim()));
    const matchCustom = list => {
      for (const qa of list) {
        const keywords = (qa.keywords || []).map(k => k.toLowerCase());
        if (keywords.length && keywords.some(keyword => q.includes(keyword)) && fits(qa.answer)) {
          return qa.answer;
        }
      }
      return null;
    };

    if (/how many years/.test(q)) {
      return String(this.config.experienceYears || '8');
    }

    // 1. Specific saved answers win over everything
    const specific = matchCustom(this.customAnswers.filter(qa => !isGeneric(qa)));
    if (specific) return specific;

    // 2. Personal details from the config
    if (this.config.fullName && /legal name|full name|your name|signature|type your name|print name/.test(q)) {
      return this.config.fullName;
    }
    if (this.config.city && !optionTexts.length && /\b(city|location|where (are|do) you (live|reside|located)|address)\b/.test(q)) {
      return this.config.city;
    }
    if (!optionTexts.length && /phone/.test(q)) {
      return this.config.phone;
    }

    // 3. Questions where a default "Yes" would be a false statement
    if (/former employee|current(ly)? (an? )?employee|currently employed|previously (worked|employed|applied)|relative|related to anyone|conflict of interest|felony|convicted|non-?compete|restrictive covenant|terminated/.test(q)) {
      return fits('No') ? 'No' : null;
    }

    // 4. Generic "are you / do you / have you" catch-alls from the saved answers
    const generic = matchCustom(this.customAnswers.filter(isGeneric));
    if (generic) return generic;

    // 5. Built-in fallbacks
    if (q.includes('experience') && !optionTexts.length) {
      return String(this.config.experienceYears || '8');
    }
    if (/salary|compensation/.test(q) && !optionTexts.length) {
      return this.config.salary || '100000';
    }
    if (/\b(are you|do you|have you|can you|will you be able|able to)\b/.test(q) && fits('Yes')) {
      return 'Yes';
    }
    return null;
  }

  async recordUnanswered(question, options) {
    if (!question) return;
    try {
      const { unansweredQuestions = [] } = await chrome.storage.local.get('unansweredQuestions');
      const existing = unansweredQuestions.find(u => u.question === question);
      if (existing) {
        existing.count = (existing.count || 1) + 1;
      } else {
        unansweredQuestions.push({ question, options: options.slice(0, 10), count: 1 });
      }
      await chrome.storage.local.set({ unansweredQuestions: unansweredQuestions.slice(-100) });
      this.log(`No saved answer for: "${question.slice(0, 80)}"`);
    } catch (e) {
      console.error('Could not record unanswered question', e);
    }
  }

  // ---------------------------------------------------------------------------
  // Pagination
  // ---------------------------------------------------------------------------

  async goToNextPage() {
    const nextButton = this.queryFirst(document, BOT_SELECTORS.nextPage);
    if (!nextButton || nextButton.disabled || !this.isVisible(nextButton)) return false;

    const firstBefore = this.getJobCards()[0] ? this.getJobId(this.getJobCards()[0]) : null;
    nextButton.click();

    const changed = await this.waitFor(() => {
      const cards = this.getJobCards();
      return cards.length > 0 && this.getJobId(cards[0]) !== firstBefore;
    }, 10000);

    if (!changed) {
      this.log('Next page did not load');
      return false;
    }
    await this.sleep(1500);
    return true;
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  findButton(root, texts) {
    const wanted = texts.map(t => t.toLowerCase());
    const buttons = Array.from(root.querySelectorAll('button')).filter(b => this.isVisible(b) && !b.disabled);
    for (const text of wanted) {
      const match = buttons.find(b =>
        b.textContent.trim().toLowerCase() === text ||
        (b.getAttribute('aria-label') || '').trim().toLowerCase() === text);
      if (match) return match;
    }
    return null;
  }

  queryFirst(root, selectors) {
    for (const selector of selectors) {
      try {
        const el = root.querySelector(selector);
        if (el && this.isVisible(el)) return el;
      } catch (e) { /* invalid selector in this DOM, try next */ }
    }
    return null;
  }

  isVisible(el) {
    if (!el) return false;
    if (el.closest('[aria-hidden="true"]')) return false;
    const rects = el.getClientRects();
    if (!rects.length) return false;
    const style = window.getComputedStyle(el);
    return style.visibility !== 'hidden' && style.display !== 'none';
  }

  async waitFor(predicate, timeoutMs, intervalMs = 250) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      try {
        const result = predicate();
        if (result) return result;
      } catch (e) { /* keep waiting */ }
      await this.sleep(intervalMs);
    }
    return null;
  }

  updateStats(type) {
    if (type === 'applied') this.stats.applied++;
    else if (type === 'skipped') this.stats.skipped++;
    chrome.storage.local.set({ stats: this.stats });
    try {
      chrome.runtime.sendMessage({ action: 'UPDATE_STATS', stats: this.stats }).catch(() => {});
    } catch (e) { /* popup closed */ }
    this.renderOverlayStats();
  }

  log(message) {
    const line = `[EasyApplyBot] ${message}`;
    console.log(line);
    if (this.ui) {
      const item = document.createElement('div');
      item.textContent = message;
      this.ui.log.prepend(item);
      while (this.ui.log.children.length > 8) this.ui.log.lastChild.remove();
    }
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  randomDelay(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  // ---------------------------------------------------------------------------
  // On-page status overlay
  // ---------------------------------------------------------------------------

  createOverlay() {
    const existing = document.getElementById('easy-apply-bot-overlay');
    if (existing) existing.remove();

    const box = document.createElement('div');
    box.id = 'easy-apply-bot-overlay';
    box.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;width:300px;background:#1b1f23;color:#e6edf3;font:12px/1.4 -apple-system,Segoe UI,sans-serif;border-radius:8px;box-shadow:0 4px 16px rgba(0,0,0,.4);padding:10px 12px;';
    box.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
        <strong style="font-size:13px;">Easy Apply Bot</strong>
        <button id="easy-apply-bot-stop" style="background:#d93025;color:#fff;border:0;border-radius:4px;padding:3px 8px;cursor:pointer;font-size:11px;">Stop</button>
      </div>
      <div id="easy-apply-bot-status" style="color:#8ab4f8;margin-bottom:4px;">Starting…</div>
      <div id="easy-apply-bot-stats" style="color:#9aa0a6;margin-bottom:6px;"></div>
      <div id="easy-apply-bot-log" style="max-height:120px;overflow:hidden;color:#c9d1d9;border-top:1px solid #30363d;padding-top:6px;"></div>`;
    document.body.appendChild(box);

    this.ui = {
      box,
      status: box.querySelector('#easy-apply-bot-status'),
      stats: box.querySelector('#easy-apply-bot-stats'),
      log: box.querySelector('#easy-apply-bot-log')
    };
    box.querySelector('#easy-apply-bot-stop').addEventListener('click', () => this.stop('stopped from overlay'));
    this.renderOverlayStats();
  }

  setOverlayStatus(text) {
    if (this.ui) this.ui.status.textContent = text;
  }

  renderOverlayStats() {
    if (!this.ui) return;
    this.ui.stats.textContent = `This run: ${this.appliedThisRun}/${this.maxApplications} applied · Total applied ${this.stats.applied} · skipped ${this.stats.skipped}`;
  }
}

// Export for use in content.js
window.LinkedInEasyApplyBot = LinkedInEasyApplyBot;
