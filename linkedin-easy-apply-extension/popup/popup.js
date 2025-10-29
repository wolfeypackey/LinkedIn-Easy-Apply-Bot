// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tabName = btn.dataset.tab;

    // Update active tab button
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Update active tab pane
    document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
    document.getElementById(`${tabName}-tab`).classList.add('active');
  });
});

// Load configuration on popup open
document.addEventListener('DOMContentLoaded', async () => {
  await loadConfig();
  await loadAnswers();
  await updateStatus();
});

// Load saved configuration
async function loadConfig() {
  const config = await chrome.storage.local.get([
    'positions',
    'locations',
    'phone',
    'salary',
    'experienceYears',
    'resumeUploaded',
    'coverLetterUploaded'
  ]);

  if (config.positions) document.getElementById('positions').value = config.positions;
  if (config.locations) document.getElementById('locations').value = config.locations;
  if (config.phone) document.getElementById('phone').value = config.phone;
  if (config.salary) document.getElementById('salary').value = config.salary;
  if (config.experienceYears) document.getElementById('experience-years').value = config.experienceYears;

  // Show file upload status
  if (config.resumeUploaded) {
    document.getElementById('resume-status').textContent = '✓ Resume uploaded';
  }
  if (config.coverLetterUploaded) {
    document.getElementById('cover-letter-status').textContent = '✓ Cover letter uploaded';
  }
}

// Save configuration
document.getElementById('config-form').addEventListener('submit', async (e) => {
  e.preventDefault();

  const positions = document.getElementById('positions').value;
  const locations = document.getElementById('locations').value;
  const phone = document.getElementById('phone').value;
  const salary = document.getElementById('salary').value;
  const experienceYears = document.getElementById('experience-years').value;

  // Save to storage
  await chrome.storage.local.set({
    positions,
    locations,
    phone,
    salary,
    experienceYears: parseInt(experienceYears)
  });

  // Handle file uploads
  const resumeFile = document.getElementById('resume').files[0];
  const coverLetterFile = document.getElementById('cover-letter').files[0];

  if (resumeFile) {
    const resumeData = await readFileAsDataURL(resumeFile);
    await chrome.storage.local.set({
      resume: resumeData,
      resumeUploaded: true
    });
    document.getElementById('resume-status').textContent = '✓ Resume uploaded';
  }

  if (coverLetterFile) {
    const coverLetterData = await readFileAsDataURL(coverLetterFile);
    await chrome.storage.local.set({
      coverLetter: coverLetterData,
      coverLetterUploaded: true
    });
    document.getElementById('cover-letter-status').textContent = '✓ Cover letter uploaded';
  }

  alert('Configuration saved successfully!');
});

// Helper: Read file as data URL
function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Load answers
async function loadAnswers() {
  const { customAnswers } = await chrome.storage.local.get('customAnswers');

  if (!customAnswers) {
    // Initialize with default answers
    await initializeDefaultAnswers();
    return;
  }

  renderAnswers(customAnswers);
}

// Render answers list
function renderAnswers(answers) {
  const answersList = document.getElementById('answers-list');
  answersList.innerHTML = '';

  answers.forEach((qa, index) => {
    const div = document.createElement('div');
    div.className = 'answer-item';
    div.innerHTML = `
      <label>Keywords: ${qa.keywords.join(', ')}</label>
      <input type="text" value="${qa.answer}" data-index="${index}" class="answer-input">
    `;
    answersList.appendChild(div);
  });

  // Save on change
  document.querySelectorAll('.answer-input').forEach(input => {
    input.addEventListener('change', async (e) => {
      const index = parseInt(e.target.dataset.index);
      const { customAnswers } = await chrome.storage.local.get('customAnswers');
      customAnswers[index].answer = e.target.value;
      await chrome.storage.local.set({ customAnswers });
    });
  });
}

// Initialize default answers from template
async function initializeDefaultAnswers() {
  const defaultAnswers = [
    { keywords: ["how many years of"], answer: "8" },
    { keywords: ["how many years"], answer: "8" },
    { keywords: ["experience"], answer: "8" },
    { keywords: ["python", "experience"], answer: "8" },
    { keywords: ["sql", "experience"], answer: "8" },
    { keywords: ["data analysis", "experience"], answer: "8" },
    { keywords: ["sponsorship", "visa"], answer: "No" },
    { keywords: ["legally authorized to work"], answer: "Yes" },
    { keywords: ["require sponsorship"], answer: "No" },
    { keywords: ["linkedin profile"], answer: "https://www.linkedin.com/in/your-profile" },
    { keywords: ["reside in the us"], answer: "Yes" },
    { keywords: ["willing to relocate"], answer: "No" },
    { keywords: ["remote work"], answer: "Yes" },
    { keywords: ["education", "highest level"], answer: "Bachelor's Degree" },
    { keywords: ["are you"], answer: "Yes" },
    { keywords: ["do you"], answer: "Yes" },
    { keywords: ["have you"], answer: "Yes" }
  ];

  await chrome.storage.local.set({ customAnswers: defaultAnswers });
  renderAnswers(defaultAnswers);
}

// Reset answers to default
document.getElementById('reset-answers-btn').addEventListener('click', async () => {
  if (confirm('Reset all answers to default values?')) {
    await initializeDefaultAnswers();
  }
});

// Start bot
document.getElementById('start-btn').addEventListener('click', async () => {
  // Verify configuration
  const config = await chrome.storage.local.get([
    'positions',
    'locations',
    'phone',
    'resumeUploaded'
  ]);

  if (!config.positions || !config.locations || !config.phone || !config.resumeUploaded) {
    alert('Please complete configuration first (Config tab)');
    return;
  }

  // Check if on LinkedIn
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab.url.includes('linkedin.com')) {
    alert('Please navigate to LinkedIn first (any page is fine - bot will auto-navigate to filtered search)');
    return;
  }

  // Send message to background script to start bot
  chrome.runtime.sendMessage({ action: 'START_BOT' });

  // Update UI
  document.getElementById('start-btn').disabled = true;
  document.getElementById('stop-btn').disabled = false;
  updateStatusBadge(true);
});

// Stop bot
document.getElementById('stop-btn').addEventListener('click', () => {
  chrome.runtime.sendMessage({ action: 'STOP_BOT' });

  document.getElementById('start-btn').disabled = false;
  document.getElementById('stop-btn').disabled = true;
  updateStatusBadge(false);
});

// Update status badge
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

// Update stats
async function updateStatus() {
  const { stats } = await chrome.storage.local.get('stats');

  if (stats) {
    document.getElementById('applied-count').textContent = stats.applied || 0;
    document.getElementById('skipped-count').textContent = stats.skipped || 0;
  }

  // Check if bot is running
  const { botRunning } = await chrome.storage.local.get('botRunning');
  if (botRunning) {
    document.getElementById('start-btn').disabled = true;
    document.getElementById('stop-btn').disabled = false;
    updateStatusBadge(true);
  }
}

// Listen for stats updates
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'UPDATE_STATS') {
    document.getElementById('applied-count').textContent = message.stats.applied;
    document.getElementById('skipped-count').textContent = message.stats.skipped;
  }
});
