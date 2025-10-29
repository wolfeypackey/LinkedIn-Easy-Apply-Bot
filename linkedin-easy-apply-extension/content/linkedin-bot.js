// LinkedIn Easy Apply Bot - Core Logic
// Ported from Python Selenium bot to pure JavaScript DOM manipulation

class LinkedInEasyApplyBot {
  constructor(config) {
    this.config = config;
    this.running = false;
    this.stats = { applied: 0, skipped: 0 };
    this.appliedJobIDs = new Set();
    this.customAnswers = config.customAnswers || [];
  }

  async start() {
    this.running = true;
    console.log('LinkedIn Easy Apply Bot started');

    // Load previously applied jobs (last 2 days)
    await this.loadAppliedJobs();

    // Navigate to filtered search if needed (returns false if navigating)
    const onCorrectPage = await this.ensureCorrectSearchPage();
    if (!onCorrectPage) {
      console.log('Navigating to correct page, bot will auto-restart...');
      return; // Page is reloading, don't continue
    }

    // Start the application loop
    await this.applicationLoop();
  }

  async ensureCorrectSearchPage() {
    // Build the correct search URL with keywords and location
    const searchUrl = this.buildSearchUrl();

    // Check if we're already on the correct search page
    const currentParams = new URLSearchParams(window.location.search);
    const targetParams = new URLSearchParams(new URL(searchUrl).search);

    const currentKeywords = currentParams.get('keywords')?.toLowerCase() || '';
    const targetKeywords = targetParams.get('keywords')?.toLowerCase() || '';
    const currentLocation = currentParams.get('location')?.toLowerCase() || '';
    const targetLocation = targetParams.get('location')?.toLowerCase() || '';

    // If we're not on the right search page, navigate there
    if (currentKeywords !== targetKeywords || currentLocation !== targetLocation) {
      console.log(`Navigating to filtered search: ${searchUrl}`);

      // Store flag to auto-restart after navigation
      await chrome.storage.local.set({ shouldAutoStart: true });

      // Navigate (this will reload the page and destroy current bot instance)
      window.location.href = searchUrl;

      // Stop execution here (page is reloading)
      return false;
    } else {
      console.log('Already on correct search page');
      return true;
    }
  }

  buildSearchUrl() {
    // Get positions and locations from config
    const keywords = this.config.positions || '';
    const location = this.config.locations || '';

    // Build URL with encoded parameters
    const baseUrl = 'https://www.linkedin.com/jobs/search/';
    const params = new URLSearchParams();

    if (keywords) {
      params.append('keywords', keywords);
    }

    if (location) {
      params.append('location', location);
    }

    // Add Easy Apply filter
    params.append('f_AL', 'true');

    return `${baseUrl}?${params.toString()}`;
  }

  async stop() {
    this.running = false;
    console.log('LinkedIn Easy Apply Bot stopped');

    // Clear running state
    await chrome.storage.local.set({ botRunning: false });
  }

  async loadAppliedJobs() {
    const { appliedJobs } = await chrome.storage.local.get('appliedJobs');
    if (appliedJobs) {
      this.appliedJobIDs = new Set(appliedJobs);
    }
  }

  async saveAppliedJob(jobID) {
    this.appliedJobIDs.add(jobID);
    await chrome.storage.local.set({
      appliedJobs: Array.from(this.appliedJobIDs)
    });
  }

  async applicationLoop() {
    while (this.running) {
      try {
        // Scroll down to load all job cards
        await this.scrollJobsList();

        // Get all job cards
        const jobCards = this.getJobCards();

        console.log(`Found ${jobCards.length} job cards`);

        // Process each job card
        for (const jobCard of jobCards) {
          if (!this.running) break;

          await this.processJobCard(jobCard);

          // Random delay between jobs (human-like behavior)
          await this.sleep(this.randomDelay(2000, 4000));
        }

        // Move to next page
        const hasNextPage = await this.goToNextPage();
        if (!hasNextPage) {
          console.log('No more pages, stopping bot');
          await this.stop();
          break;
        }

        await this.sleep(3000); // Wait for page to load

      } catch (error) {
        console.error('Error in application loop:', error);
        await this.sleep(5000);
      }
    }
  }

  async scrollJobsList() {
    const scrollContainer = document.querySelector('.jobs-search-results-list');
    if (!scrollContainer) return;

    // Scroll gradually to load all jobs
    for (let i = 300; i < 3000; i += 100) {
      scrollContainer.scrollTo(0, i);
      await this.sleep(50);
    }
  }

  getJobCards() {
    const cards = document.querySelectorAll('div[data-job-id]');
    return Array.from(cards);
  }

  async processJobCard(jobCard) {
    try {
      // Get job ID
      const jobID = jobCard.getAttribute('data-job-id');

      // Check if already applied
      if (this.appliedJobIDs.has(jobID)) {
        console.log(`Already applied to job ${jobID}, skipping`);
        return;
      }

      // Check if job card shows "Applied"
      if (jobCard.textContent.includes('Applied')) {
        console.log(`Job ${jobID} already applied (detected from UI)`);
        await this.saveAppliedJob(jobID);
        return;
      }

      // Extract job details
      const lines = jobCard.textContent.split('\n').filter(l => l.trim());
      const jobTitle = lines[0] || 'Unknown';
      const company = lines[1] || 'Unknown';

      console.log(`Processing: ${jobTitle} at ${company}`);

      // Check relevance
      if (!this.isRelevantJob(jobTitle)) {
        console.log(`Job not relevant: ${jobTitle}`);
        this.updateStats('skipped');
        return;
      }

      // Click job card to load details
      jobCard.scrollIntoView({ block: 'center' });
      await this.sleep(300);
      jobCard.click();
      await this.sleep(1500); // Wait for job details to load

      // Find Easy Apply button
      const easyApplyButton = this.findEasyApplyButton();
      if (!easyApplyButton) {
        console.log(`No Easy Apply button for job ${jobID}`);
        this.updateStats('skipped');
        await this.saveAppliedJob(jobID); // Mark as processed
        return;
      }

      // Click Easy Apply button
      console.log(`Clicking Easy Apply for: ${jobTitle}`);
      easyApplyButton.click();
      await this.sleep(2000); // Wait for modal to open

      // Fill out application
      const success = await this.fillApplication();

      if (success) {
        console.log(`✓ Successfully applied to: ${jobTitle}`);
        this.updateStats('applied');
        await this.saveAppliedJob(jobID);
      } else {
        console.log(`✗ Failed to apply to: ${jobTitle}`);
        this.updateStats('skipped');
      }

    } catch (error) {
      console.error('Error processing job card:', error);
      this.updateStats('skipped');
    }
  }

  isRelevantJob(jobTitle) {
    const titleLower = jobTitle.toLowerCase();

    // Keywords from config
    const positions = this.config.positions.split(',').map(p => p.trim().toLowerCase());

    // Check if any position keyword is in title
    return positions.some(pos => titleLower.includes(pos));
  }

  findEasyApplyButton() {
    // Try multiple selectors
    const selectors = [
      'button.jobs-apply-button',
      'button[aria-label*="Easy Apply"]'
    ];

    for (const selector of selectors) {
      try {
        const buttons = document.querySelectorAll(selector);
        for (const button of buttons) {
          if (button.offsetParent !== null && // is visible
              !button.disabled &&
              (button.textContent.includes('Easy Apply') ||
               button.getAttribute('aria-label')?.includes('Easy Apply'))) {
            return button;
          }
        }
      } catch (e) {
        // Try next selector
      }
    }

    // Fallback: search all buttons for "Easy Apply" text
    try {
      const allButtons = document.querySelectorAll('button');
      for (const button of allButtons) {
        if (button.offsetParent !== null &&
            !button.disabled &&
            button.textContent.includes('Easy Apply')) {
          return button;
        }
      }
    } catch (e) {
      console.error('Error finding Easy Apply button:', e);
    }

    return null;
  }

  async fillApplication() {
    try {
      let maxAttempts = 20; // Prevent infinite loops
      let attempts = 0;

      while (attempts < maxAttempts && this.running) {
        attempts++;
        await this.sleep(500);

        // Fill out any form fields
        await this.fillFormFields();

        // Check for buttons
        const submitButton = this.findButton('Submit application');
        const nextButton = this.findButton('Continue to next step');
        const reviewButton = this.findButton('Review your application');

        if (submitButton) {
          console.log('Submitting application');
          submitButton.click();
          await this.sleep(2000);

          // Check if submitted
          if (this.isApplicationSubmitted()) {
            await this.closeModal();
            return true;
          }
        } else if (reviewButton) {
          console.log('Clicking Review button');
          reviewButton.click();
          await this.sleep(1000);
        } else if (nextButton) {
          console.log('Clicking Next button');
          nextButton.click();
          await this.sleep(1000);
        } else {
          // No buttons found, might be done or stuck
          console.log('No action buttons found');
          break;
        }

        // Check for errors
        const errors = document.querySelectorAll('.artdeco-inline-feedback__message');
        if (errors.length > 0) {
          console.log(`Found ${errors.length} error(s), attempting to fix...`);
          // Try to answer unanswered questions
          await this.fillFormFields();
          await this.sleep(1000);
        }
      }

      // If we get here, something went wrong
      console.log('Failed to complete application');
      await this.closeModal();
      return false;

    } catch (error) {
      console.error('Error filling application:', error);
      await this.closeModal();
      return false;
    }
  }

  async fillFormFields() {
    // Find all form sections
    const formSections = document.querySelectorAll('.jobs-easy-apply-form-section__grouping');

    for (const section of formSections) {
      try {
        const question = section.textContent;

        // Phone number field
        if (question.includes('Mobile phone number') || question.includes('Phone number')) {
          const input = section.querySelector('input[type="tel"], input[type="text"]');
          if (input && !input.value) {
            input.value = this.config.phone;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            input.dispatchEvent(new Event('change', { bubbles: true }));
            console.log('Filled phone number');
          }
          continue;
        }

        // Get answer for this question
        const answer = this.getAnswer(question);
        if (!answer) {
          console.log(`No answer found for: ${question.substring(0, 50)}...`);
          continue;
        }

        // Fill based on field type
        await this.fillField(section, answer);

      } catch (error) {
        console.error('Error filling field:', error);
      }
    }
  }

  async fillField(section, answer) {
    // Try dropdown
    const dropdown = section.querySelector('button[aria-haspopup="listbox"]');
    if (dropdown) {
      dropdown.click();
      await this.sleep(300);

      // Find option by text content
      const options = document.querySelectorAll('li[role="option"]');
      for (const option of options) {
        if (option.textContent.trim().toLowerCase().includes(answer.toLowerCase())) {
          option.click();
          return;
        }
      }
    }

    // Try radio buttons
    const radios = section.querySelectorAll('input[type="radio"]');
    for (const radio of radios) {
      const label = radio.closest('label') || radio.nextElementSibling;
      if (label && label.textContent.toLowerCase().includes(answer.toLowerCase())) {
        radio.click();
        return;
      }
    }

    // Try text input
    const textInput = section.querySelector('input[type="text"], textarea');
    if (textInput && !textInput.value) {
      textInput.value = answer;
      textInput.dispatchEvent(new Event('input', { bubbles: true }));
      textInput.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
  }

  getAnswer(question) {
    const questionLower = question.toLowerCase();

    // Special case: "how many years of work experience" - always use 8
    if (questionLower.includes('how many years of work experience') ||
        questionLower.includes("how many years' work experience")) {
      return '8';
    }

    // Check custom answers
    for (const qa of this.customAnswers) {
      if (qa.keywords.some(keyword => questionLower.includes(keyword.toLowerCase()))) {
        return qa.answer;
      }
    }

    // Fallback defaults
    if (questionLower.includes('experience')) {
      return this.config.experienceYears?.toString() || '8';
    }

    if (questionLower.includes('salary') || questionLower.includes('compensation')) {
      return this.config.salary || '100000-150000';
    }

    if (questionLower.includes('are you') || questionLower.includes('do you')) {
      return 'Yes';
    }

    return null;
  }

  findButton(ariaLabel) {
    const buttons = document.querySelectorAll(`button[aria-label="${ariaLabel}"]`);
    for (const button of buttons) {
      if (button.offsetParent !== null && !button.disabled) {
        return button;
      }
    }
    return null;
  }

  isApplicationSubmitted() {
    // Check for success message
    const pageSource = document.body.textContent;
    return pageSource.includes('application was sent') ||
           pageSource.includes('Application submitted');
  }

  async closeModal() {
    try {
      // Find close button
      const closeSelectors = [
        'button[aria-label="Dismiss"]',
        'button[data-test-modal-close-btn]',
        'button.artdeco-modal__dismiss'
      ];

      for (const selector of closeSelectors) {
        const button = document.querySelector(selector);
        if (button && button.offsetParent !== null) {
          button.click();
          await this.sleep(500);

          // Handle "Discard" confirmation
          const discardButton = document.querySelector('button[data-test-dialog-primary-btn]');
          if (discardButton) {
            discardButton.click();
            await this.sleep(500);
          }
          return;
        }
      }

      // Try ESC key
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27 }));
      await this.sleep(500);

    } catch (error) {
      console.error('Error closing modal:', error);
    }
  }

  async goToNextPage() {
    const nextButton = document.querySelector('button[aria-label="View next page"]');
    if (nextButton && !nextButton.disabled) {
      nextButton.click();
      return true;
    }
    return false;
  }

  updateStats(type) {
    if (type === 'applied') {
      this.stats.applied++;
    } else if (type === 'skipped') {
      this.stats.skipped++;
    }

    // Save stats
    chrome.storage.local.set({ stats: this.stats });

    // Notify popup
    chrome.runtime.sendMessage({
      action: 'UPDATE_STATS',
      stats: this.stats
    });
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  randomDelay(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
}

// Export for use in content.js
window.LinkedInEasyApplyBot = LinkedInEasyApplyBot;
