// Background service worker for coordinating bot actions

const CONTENT_SCRIPTS = ['content/linkedin-bot.js', 'content/content.js'];

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'START_BOT') {
    startBot().then(result => sendResponse(result));
    return true; // async response
  }
  if (message.action === 'STOP_BOT') {
    stopBot().then(result => sendResponse(result));
    return true;
  }
  if (message.action === 'UPDATE_STATS') {
    // Content script already broadcasts to the popup; nothing to do here.
    return false;
  }
  return false;
});

async function getLinkedInTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url || !tab.url.includes('linkedin.com')) {
    return null;
  }
  return tab;
}

// Send a message to the content script, injecting it first if the page was
// loaded before the extension was (re)loaded.
async function messageContentScript(tabId, message) {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch (firstError) {
    console.log('Content script not reachable, injecting it', firstError.message);
    try {
      await chrome.scripting.executeScript({ target: { tabId }, files: CONTENT_SCRIPTS });
      await new Promise(resolve => setTimeout(resolve, 500));
      return await chrome.tabs.sendMessage(tabId, message);
    } catch (secondError) {
      console.error('Could not reach the LinkedIn tab', secondError);
      return { ok: false, error: secondError.message };
    }
  }
}

async function startBot() {
  const tab = await getLinkedInTab();
  if (!tab) {
    return { ok: false, error: 'Open a LinkedIn tab first' };
  }
  await chrome.storage.local.set({ botRunning: true });
  const result = await messageContentScript(tab.id, { action: 'START_BOT' });
  if (!result || !result.ok) {
    await chrome.storage.local.set({ botRunning: false });
  }
  console.log('Bot start result', result);
  return result || { ok: false };
}

async function stopBot() {
  await chrome.storage.local.set({ botRunning: false, shouldAutoStart: false });
  const tab = await getLinkedInTab();
  if (tab) {
    await messageContentScript(tab.id, { action: 'STOP_BOT' });
  }
  console.log('Bot stopped');
  return { ok: true };
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(['stats']);
  await chrome.storage.local.set({
    stats: existing.stats || { applied: 0, skipped: 0 },
    botRunning: false,
    shouldAutoStart: false
  });
  console.log('Easy Apply Assistant for LinkedIn installed');
});
