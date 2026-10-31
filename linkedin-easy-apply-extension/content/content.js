// Content script - Runs on LinkedIn pages
// Receives messages from the background script / popup and controls the bot

let bot = null;

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'START_BOT') {
    startBot();
    sendResponse({ ok: true });
  } else if (message.action === 'STOP_BOT') {
    stopBot();
    sendResponse({ ok: true });
  } else if (message.action === 'PING') {
    sendResponse({ ok: true, running: !!(bot && bot.running) });
  }
  return false;
});

// Stop if the popup (or another tab) flips the running flag off
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.botRunning && changes.botRunning.newValue === false && bot && bot.running) {
    bot.stop('stopped from popup');
    bot = null;
  }
});

async function startBot() {
  console.log('[EasyApplyBot] Start requested on', window.location.href);

  try {
    if (typeof LinkedInEasyApplyBot === 'undefined') {
      alert('Extension error: bot script not loaded. Reload the extension and refresh this page.');
      return;
    }

    if (bot && bot.running) {
      console.log('[EasyApplyBot] Already running');
      return;
    }

    const config = await chrome.storage.local.get([
      'positions',
      'locations',
      'phone',
      'salary',
      'experienceYears',
      'customAnswers',
      'maxApplications',
      'titleBlacklist',
      'fullName',
      'city'
    ]);

    if (!config.positions || !config.locations || !config.phone) {
      alert('Please complete the configuration in the extension popup first');
      return;
    }

    if (!window.location.href.includes('linkedin.com')) {
      alert('Please open LinkedIn first (any page is fine, the bot navigates to the job search itself)');
      return;
    }

    await chrome.storage.local.set({ botRunning: true });

    bot = new LinkedInEasyApplyBot(config);
    await bot.start();
  } catch (error) {
    console.error('[EasyApplyBot] Error starting bot:', error);
    alert('Error starting bot. Check the console for details: ' + error.message);
    await chrome.storage.local.set({ botRunning: false });
  }
}

async function stopBot() {
  if (bot) {
    await bot.stop('stopped by user');
    bot = null;
  } else {
    await chrome.storage.local.set({ botRunning: false });
  }
}

window.addEventListener('beforeunload', () => {
  if (bot) bot.running = false;
});

// Auto-start after the bot navigated to the filtered search page.
// The flag is cleared before starting so a failure can never loop.
async function checkAutoStart() {
  const { shouldAutoStart, botRunning } = await chrome.storage.local.get(['shouldAutoStart', 'botRunning']);
  if (!shouldAutoStart) return;

  await chrome.storage.local.set({ shouldAutoStart: false });

  if (!botRunning) {
    console.log('[EasyApplyBot] Auto-start flag found but bot was stopped, ignoring');
    return;
  }

  console.log('[EasyApplyBot] Auto-starting after navigation…');
  await new Promise(resolve => setTimeout(resolve, 2500));
  await startBot();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', checkAutoStart);
} else {
  checkAutoStart();
}

console.log('[EasyApplyBot] content script loaded');
