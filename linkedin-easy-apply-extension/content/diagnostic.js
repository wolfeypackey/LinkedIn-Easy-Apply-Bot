// Diagnostic script to help debug extension issues
// Run this in the browser console on LinkedIn to check what's working

console.log('=== Easy Apply Assistant for LinkedIn Diagnostics ===');

// 1. Check if content scripts loaded
console.log('1. Content Script Check:');
console.log('  - LinkedInEasyApplyBot class available:', typeof LinkedInEasyApplyBot !== 'undefined');
console.log('  - Chrome extension API available:', typeof chrome !== 'undefined' && typeof chrome.runtime !== 'undefined');

// 2. Check current page
console.log('\n2. Page Check:');
console.log('  - Current URL:', window.location.href);
console.log('  - On LinkedIn:', window.location.href.includes('linkedin.com'));
console.log('  - On Jobs page:', window.location.href.includes('linkedin.com/jobs'));

// 3. Check for job cards
console.log('\n3. Job Cards Check:');
const jobCards = document.querySelectorAll('div[role="button"][componentkey^="job-card-component-ref-"], li[data-occludable-job-id], div[data-job-id]');
console.log('  - Job cards found:', jobCards.length);
if (jobCards.length > 0) {
  const first = jobCards[0];
  console.log('  - First job ID:', (first.getAttribute('componentkey') || '').replace('job-card-component-ref-', '') || first.getAttribute('data-occludable-job-id') || first.getAttribute('data-job-id'));
}
console.log('  - Job list container found:', !!document.querySelector('[data-testid="lazy-column"], .jobs-search-results-list'));
console.log('  - Next page button found:', !!document.querySelector('[data-testid="pagination-controls-next-button-visible"], button[aria-label="View next page"]'));

// 4. Check for Easy Apply button
console.log('\n4. Easy Apply Button Check:');
const easyApplySelectors = [
  '[aria-label="Easy Apply to this job"]',
  'button[aria-label^="Easy Apply"], a[aria-label^="Easy Apply"]',
  'button.jobs-apply-button'
];
easyApplySelectors.forEach(selector => {
  const buttons = document.querySelectorAll(selector);
  console.log(`  - ${selector}: ${buttons.length} found`);
});

// 5. Check storage
chrome.storage.local.get(null, (data) => {
  console.log('\n5. Chrome Storage:');
  console.log('  - Config saved:', !!data.positions && !!data.locations);
  console.log('  - Phone:', !!data.phone);
  console.log('  - Resume uploaded:', !!data.resumeUploaded);
  console.log('  - Bot running:', data.botRunning);
  console.log('  - Stats:', data.stats);
  console.log('  - Custom answers:', data.customAnswers?.length || 0);
});

// 6. Listen for messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Message received:', message);
});

console.log('\n=== Diagnostics Complete ===');
console.log('Copy the output above and share it for debugging');
