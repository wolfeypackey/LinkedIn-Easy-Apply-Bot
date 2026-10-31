// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tabName = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
    document.getElementById(`${tabName}-tab`).classList.add('active');
  });
});

document.addEventListener('DOMContentLoaded', async () => {
  await loadConfig();
  await loadAnswers();
  await loadUnanswered();
  await updateStatus();
});

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

async function loadConfig() {
  const config = await chrome.storage.local.get([
    'positions', 'locations', 'phone', 'salary', 'experienceYears',
    'maxApplications', 'titleBlacklist', 'fullName', 'city', 'resumeUploaded', 'coverLetterUploaded'
  ]);

  if (config.positions) document.getElementById('positions').value = config.positions;
  if (config.locations) document.getElementById('locations').value = config.locations;
  if (config.phone) document.getElementById('phone').value = config.phone;
  if (config.salary) document.getElementById('salary').value = config.salary;
  if (config.experienceYears) document.getElementById('experience-years').value = config.experienceYears;
  if (config.maxApplications) document.getElementById('max-applications').value = config.maxApplications;
  if (config.titleBlacklist) document.getElementById('title-blacklist').value = config.titleBlacklist;
  if (config.fullName) document.getElementById('full-name').value = config.fullName;
  if (config.city) document.getElementById('city').value = config.city;

  if (config.resumeUploaded) {
    document.getElementById('resume-status').textContent = '✓ Resume uploaded (LinkedIn still uses the resume on your profile)';
  }
  if (config.coverLetterUploaded) {
    document.getElementById('cover-letter-status').textContent = '✓ Cover letter uploaded';
  }
}

document.getElementById('config-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  await chrome.storage.local.set({
    positions: document.getElementById('positions').value.trim(),
    locations: document.getElementById('locations').value.trim(),
    phone: document.getElementById('phone').value.trim(),
    salary: document.getElementById('salary').value.trim(),
    experienceYears: parseInt(document.getElementById('experience-years').value, 10) || 0,
    maxApplications: parseInt(document.getElementById('max-applications').value, 10) || 25,
    titleBlacklist: document.getElementById('title-blacklist').value.trim(),
    fullName: document.getElementById('full-name').value.trim(),
    city: document.getElementById('city').value.trim()
  });

  const resumeFile = document.getElementById('resume').files[0];
  const coverLetterFile = document.getElementById('cover-letter').files[0];

  if (resumeFile) {
    await chrome.storage.local.set({ resume: await readFileAsDataURL(resumeFile), resumeUploaded: true });
    document.getElementById('resume-status').textContent = '✓ Resume uploaded';
  }
  if (coverLetterFile) {
    await chrome.storage.local.set({ coverLetter: await readFileAsDataURL(coverLetterFile), coverLetterUploaded: true });
    document.getElementById('cover-letter-status').textContent = '✓ Cover letter uploaded';
  }

  alert('Configuration saved successfully!');
});

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ---------------------------------------------------------------------------
// Answers
// ---------------------------------------------------------------------------

const DEFAULT_ANSWERS = [
  { keywords: ["how many years of"], answer: "8" },
  { keywords: ["how many years"], answer: "8" },
  { keywords: ["sponsorship", "visa"], answer: "No" },
  { keywords: ["legally authorized to work"], answer: "Yes" },
  { keywords: ["require sponsorship"], answer: "No" },
  { keywords: ["linkedin profile"], answer: "https://www.linkedin.com/in/your-profile" },
  { keywords: ["reside in the us", "located in the united states"], answer: "Yes" },
  { keywords: ["willing to relocate"], answer: "No" },
  { keywords: ["remote work", "work remotely"], answer: "Yes" },
  { keywords: ["education", "highest level", "degree"], answer: "Bachelor's Degree" },
  { keywords: ["experience"], answer: "8" },
  { keywords: ["are you"], answer: "Yes" },
  { keywords: ["do you"], answer: "Yes" },
  { keywords: ["have you"], answer: "Yes" }
];

async function loadAnswers() {
  const { customAnswers } = await chrome.storage.local.get('customAnswers');
  if (!customAnswers) {
    await chrome.storage.local.set({ customAnswers: DEFAULT_ANSWERS });
    renderAnswers(DEFAULT_ANSWERS);
    return;
  }
  renderAnswers(customAnswers);
}

function renderAnswers(answers) {
  const answersList = document.getElementById('answers-list');
  answersList.innerHTML = '';

  answers.forEach((qa, index) => {
    const div = document.createElement('div');
    div.className = 'answer-item';

    const label = document.createElement('label');
    label.textContent = `Keywords: ${qa.keywords.join(', ')}`;

    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:6px;align-items:center;';

    const input = document.createElement('input');
    input.type = 'text';
    input.value = qa.answer;
    input.className = 'answer-input';
    input.dataset.index = index;
    input.addEventListener('change', async (e) => {
      const { customAnswers } = await chrome.storage.local.get('customAnswers');
      customAnswers[index].answer = e.target.value;
      await chrome.storage.local.set({ customAnswers });
    });

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '✕';
    remove.title = 'Remove this answer';
    remove.style.cssText = 'border:0;background:transparent;cursor:pointer;color:#999;font-size:14px;';
    remove.addEventListener('click', async () => {
      const { customAnswers } = await chrome.storage.local.get('customAnswers');
      customAnswers.splice(index, 1);
      await chrome.storage.local.set({ customAnswers });
      renderAnswers(customAnswers);
    });

    row.appendChild(input);
    row.appendChild(remove);
    div.appendChild(label);
    div.appendChild(row);
    answersList.appendChild(div);
  });
}

async function addAnswer(keywords, answer) {
  const { customAnswers = [] } = await chrome.storage.local.get('customAnswers');
  // Specific answers go first so they win over the broad defaults
  customAnswers.unshift({ keywords, answer });
  await chrome.storage.local.set({ customAnswers });
  renderAnswers(customAnswers);
}

document.getElementById('add-answer-btn').addEventListener('click', async () => {
  const keywords = document.getElementById('new-keywords').value
    .split(',').map(k => k.trim().toLowerCase()).filter(Boolean);
  const answer = document.getElementById('new-answer').value.trim();
  if (!keywords.length || !answer) {
    alert('Enter at least one keyword and an answer');
    return;
  }
  await addAnswer(keywords, answer);
  document.getElementById('new-keywords').value = '';
  document.getElementById('new-answer').value = '';
});

document.getElementById('reset-answers-btn').addEventListener('click', async () => {
  if (confirm('Reset all answers to default values?')) {
    await chrome.storage.local.set({ customAnswers: DEFAULT_ANSWERS });
    renderAnswers(DEFAULT_ANSWERS);
  }
});

// ---------------------------------------------------------------------------
// Unanswered questions (recorded by the bot while it runs)
// ---------------------------------------------------------------------------

async function loadUnanswered() {
  const { unansweredQuestions = [] } = await chrome.storage.local.get('unansweredQuestions');
  const list = document.getElementById('unanswered-list');
  list.innerHTML = '';

  if (!unansweredQuestions.length) {
    const p = document.createElement('p');
    p.style.cssText = 'color:#888;font-size:12px;';
    p.textContent = 'None yet.';
    list.appendChild(p);
    return;
  }

  unansweredQuestions.slice().reverse().forEach(item => {
    const div = document.createElement('div');
    div.className = 'answer-item';

    const label = document.createElement('label');
    label.textContent = item.question.replace(/\*\s*$/, '');
    if (item.options && item.options.length) {
      label.title = 'Options: ' + item.options.join(' / ');
    }

    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = item.options && item.options.length
      ? `Answer (one of: ${item.options.slice(0, 4).join(' / ')})`
      : 'Answer';
    input.addEventListener('change', async (e) => {
      const answer = e.target.value.trim();
      if (!answer) return;
      // Use a distinctive slice of the question as the keyword
      const keyword = item.question.toLowerCase().replace(/\*\s*$/, '').replace(/\s+/g, ' ').trim().slice(0, 60);
      await addAnswer([keyword], answer);
      const { unansweredQuestions = [] } = await chrome.storage.local.get('unansweredQuestions');
      await chrome.storage.local.set({
        unansweredQuestions: unansweredQuestions.filter(u => u.question !== item.question)
      });
      await loadUnanswered();
    });

    div.appendChild(label);
    div.appendChild(input);
    list.appendChild(div);
  });
}

document.getElementById('clear-unanswered-btn').addEventListener('click', async () => {
  await chrome.storage.local.set({ unansweredQuestions: [] });
  await loadUnanswered();
});

// ---------------------------------------------------------------------------
// Start / stop
// ---------------------------------------------------------------------------

document.getElementById('start-btn').addEventListener('click', async () => {
  const config = await chrome.storage.local.get(['positions', 'locations', 'phone']);
  if (!config.positions || !config.locations || !config.phone) {
    alert('Please complete configuration first (Config tab)');
    return;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url || !tab.url.includes('linkedin.com')) {
    alert('Please open LinkedIn in the current tab first (any page is fine - the bot navigates to the job search itself)');
    return;
  }

  setStatusLine('Starting…');
  let result;
  try {
    result = await chrome.runtime.sendMessage({ action: 'START_BOT' });
  } catch (e) {
    result = { ok: false, error: e.message };
  }

  if (result && result.ok) {
    document.getElementById('start-btn').disabled = true;
    document.getElementById('stop-btn').disabled = false;
    updateStatusBadge(true);
    setStatusLine('Running. A status panel appears at the bottom-right of the LinkedIn tab.');
  } else {
    updateStatusBadge(false);
    setStatusLine('Could not start: ' + (result && result.error ? result.error : 'refresh the LinkedIn tab and try again'));
  }
});

document.getElementById('stop-btn').addEventListener('click', async () => {
  try {
    await chrome.runtime.sendMessage({ action: 'STOP_BOT' });
  } catch (e) { /* background not reachable; storage flag below still stops it */ }
  await chrome.storage.local.set({ botRunning: false, shouldAutoStart: false });
  document.getElementById('start-btn').disabled = false;
  document.getElementById('stop-btn').disabled = true;
  updateStatusBadge(false);
  setStatusLine('Stopped.');
});

function setStatusLine(text) {
  const el = document.getElementById('last-status');
  if (el) el.textContent = text;
}

function updateStatusBadge(running) {
  const badge = document.getElementById('status-badge');
  const statusText = document.getElementById('status-text');
  if (running) {
    badge.classList.add('running');
    statusText.textContent = 'Running';
  } else {
    badge.classList.remove('running');
    statusText.textContent = 'Not Running';
  }
}

async function updateStatus() {
  const { stats, botRunning } = await chrome.storage.local.get(['stats', 'botRunning']);
  if (stats) {
    document.getElementById('applied-count').textContent = stats.applied || 0;
    document.getElementById('skipped-count').textContent = stats.skipped || 0;
  }
  document.getElementById('start-btn').disabled = !!botRunning;
  document.getElementById('stop-btn').disabled = !botRunning;
  updateStatusBadge(!!botRunning);
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.action === 'UPDATE_STATS') {
    document.getElementById('applied-count').textContent = message.stats.applied;
    document.getElementById('skipped-count').textContent = message.stats.skipped;
  }
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.botRunning) {
    const running = !!changes.botRunning.newValue;
    document.getElementById('start-btn').disabled = running;
    document.getElementById('stop-btn').disabled = !running;
    updateStatusBadge(running);
  }
  if (area === 'local' && changes.unansweredQuestions) {
    loadUnanswered();
  }
});
