# LinkedIn Easy Apply Bot v1.2.0 - Release Notes

## Why this release

LinkedIn rolled out a new job search page (`/jobs/search-results/`) with a new
Easy Apply form. v1.1.0 did not recognise anything on it, and because LinkedIn
also rewrites the search URL after it loads (it drops the `location` parameter),
v1.1.0 kept navigating to the search page in a loop instead of applying.

## Fixes

- Refresh loop: the bot only navigates when it is not on a job search page, and
  never twice in a row.
- Job cards, results list, Easy Apply button, apply modal, error messages and
  pagination are found with the new selectors; the old ones remain as fallbacks.
- Next / Review / Submit buttons are located by their visible text.
- Form values are set through React-compatible native setters so LinkedIn sees
  them.
- "Application submitted" text in the job detail pane no longer counts as a
  successful submission (it is only checked inside the modal).
- Popup start/stop state follows the real bot state; the content script is
  injected on demand when the LinkedIn tab was opened before the extension was
  reloaded.

## New

- Full Name and City & State config fields.
- Max applications per run (default 25) and a title blacklist.
- Unanswered questions list in the Answers tab, with "Add answer".
- On-page status panel with a Stop button.
- Safer defaults: no random dropdown picks, and "former employee / felony /
  conflict of interest" questions default to No.

## Upgrade

1. Replace the extension folder with this version (or pull the repo).
2. `chrome://extensions` → click the reload icon on "LinkedIn Easy Apply Bot".
3. Refresh any open LinkedIn tab.
4. Open the popup → Config → fill Full Name and City & State → Save.
