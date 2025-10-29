// Content script - Runs on LinkedIn pages
// Receives messages from background script and controls the bot

let bot = null;

// Listen for messages from background script
chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  if (message.action === 'START_BOT') {
    await startBot();
  } else if (message.action === 'STOP_BOT') {
    await stopBot();
  }
});

async function startBot() {
  console.log('🤖 Starting bot...');
  console.log('Current URL:', window.location.href);
  console.log('LinkedInEasyApplyBot available:', typeof LinkedInEasyApplyBot);

  try {
    // Check if class is available
    if (typeof LinkedInEasyApplyBot === 'undefined') {
      console.error('❌ LinkedInEasyApplyBot class not found! Content script may not have loaded.');
      alert('Extension error: Bot class not loaded. Try reloading the page and extension.');
      return;
    }

    // Load configuration from storage
    const config = await chrome.storage.local.get([
      'positions',
      'locations',
      'phone',
      'salary',
      'experienceYears',
      'customAnswers'
    ]);

    console.log('Config loaded:', {
      positions: config.positions,
      locations: config.locations,
      phone: config.phone ? '✓' : '✗',
      salary: config.salary,
      experienceYears: config.experienceYears,
      customAnswersCount: config.customAnswers?.length || 0
    });

    // Validate config
    if (!config.positions || !config.locations || !config.phone) {
      console.error('❌ Config incomplete');
      alert('Please complete configuration in the extension popup first');
      return;
    }

    // Check if we're on LinkedIn
    if (!window.location.href.includes('linkedin.com')) {
      console.error('❌ Not on LinkedIn');
      alert('Please navigate to LinkedIn first (any page is fine - bot will auto-navigate to job search)');
      return;
    }

    // Set bot as running
    await chrome.storage.local.set({ botRunning: true });

    // Create bot instance
    console.log('Creating bot instance...');
    bot = new LinkedInEasyApplyBot(config);

    // Start the bot
    console.log('✅ Starting application loop...');
    await bot.start();

  } catch (error) {
    console.error('❌ Error starting bot:', error);
    console.error('Stack:', error.stack);
    alert('Error starting bot. Check console for details: ' + error.message);
  }
}

async function stopBot() {
  if (bot) {
    bot.stop();
    bot = null;
    console.log('Bot stopped by user');

    // Clear running state
    await chrome.storage.local.set({ botRunning: false });
  }
}

// Auto-stop on page unload
window.addEventListener('beforeunload', () => {
  if (bot) {
    bot.stop();
  }
});

// Check for auto-start flag (set after navigation)
async function checkAutoStart() {
  const { shouldAutoStart } = await chrome.storage.local.get('shouldAutoStart');

  if (shouldAutoStart) {
    console.log('🔄 Auto-starting bot after navigation...');

    // Clear the flag
    await chrome.storage.local.set({ shouldAutoStart: false });

    // Wait for page to fully load
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Start the bot
    await startBot();
  }
}

// Check auto-start when content script loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', checkAutoStart);
} else {
  checkAutoStart();
}

console.log('LinkedIn Easy Apply Bot content script loaded');
