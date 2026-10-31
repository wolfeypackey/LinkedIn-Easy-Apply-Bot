# LinkedIn Easy Apply Bot v1.1.0 - Release Notes

## What's New in v1.1.0

### Auto-Navigation to Filtered Job Search

The biggest improvement in this release: **You no longer need to manually navigate to the correct LinkedIn search URL!**

#### How It Works Now:

1. **Start from ANY LinkedIn page** (your feed, profile, anywhere)
2. Click "Start Bot" in the extension
3. The bot automatically:
   - Builds a filtered search URL using your keywords and locations from config
   - Navigates to that URL
   - Adds the "Easy Apply" filter automatically
   - Restarts itself after the page loads
   - Begins applying to jobs

#### Before v1.1.0:
```
1. Manually construct LinkedIn search URL
2. Add keywords, location, Easy Apply filter manually
3. Navigate to that URL
4. Click "Start Bot"
5. Bot starts applying
```

#### After v1.1.0:
```
1. Go to any LinkedIn page
2. Click "Start Bot"
3. Done! Bot handles everything
```

### Example:

**Your Config:**
- Keywords: `Software Engineer, Frontend Developer`
- Location: `San Francisco, Remote`

**What The Bot Does:**
Automatically navigates to:
```
https://www.linkedin.com/jobs/search/?keywords=Software+Engineer%2C+Frontend+Developer&location=San+Francisco%2C+Remote&f_AL=true
```

### Benefits:

- **Simpler workflow** - No more URL construction
- **Uses ALL config settings** - Keywords AND locations now both used
- **Guaranteed filters** - Easy Apply filter always applied
- **Better targeting** - Only see jobs matching your criteria
- **Fewer irrelevant jobs** - Search is pre-filtered from the start

---

## Installation

### New Users:

1. Download `linkedin-easy-apply-extension-v1.1.0.zip` from Assets below
2. Extract the ZIP file
3. Open Chrome and go to `chrome://extensions/`
4. Enable "Developer mode" (toggle in top-right)
5. Click "Load unpacked"
6. Select the extracted folder

### Upgrading from v1.0.0:

**Option 1: Replace Files**
1. Download `linkedin-easy-apply-extension-v1.1.0.zip`
2. Extract to a NEW folder (not over old version)
3. Go to `chrome://extensions/`
4. Click "Remove" on the old extension
5. Click "Load unpacked" and select new folder

**Option 2: Reload**
1. Extract new ZIP over old folder (replace files)
2. Go to `chrome://extensions/`
3. Click the reload icon on the extension

Your config and stats will be preserved (stored in Chrome, not in extension files).

---

## Setup

1. Click the extension icon in Chrome
2. Go to **Config** tab
3. Fill in:
   - **Job Keywords**: `Software Engineer, Data Analyst` (what you're looking for)
   - **Locations**: `Remote, San Francisco, New York` (where you want to work)
   - **Phone**: Your phone number
   - **Salary**: `100000-150000` (optional)
   - **Resume**: Upload PDF (required)
4. Click **Save Configuration**
5. Navigate to any LinkedIn page
6. Click **Start Bot**
7. Watch it auto-navigate and apply!

---

## Changes in v1.1.0

### New Features:
- Auto-navigation to filtered job search based on config
- Auto-restart after navigation (seamless experience)
- Easy Apply filter automatically added to search
- Simplified user workflow (start from anywhere)

### Improvements:
- Both keywords AND locations now used for search filtering
- Updated QUICKSTART.md with new workflow
- Better user messaging in extension popup
- Clearer console logging for debugging

### Bug Fixes:
- Fixed issue where location config wasn't being used
- Fixed bot stopping after navigation (now auto-restarts)

### Technical Changes:
- Added `ensureCorrectSearchPage()` method in linkedin-bot.js
- Added `buildSearchUrl()` method for URL construction
- Added `checkAutoStart()` in content.js for auto-restart
- Improved bot state management during navigation

---

## Important Warnings

### Legal & Terms of Service

**Using automation on LinkedIn violates their Terms of Service.**

By using this extension, you acknowledge:
- Your LinkedIn account may be suspended or banned
- LinkedIn may take legal action
- You use this tool entirely at your own risk
- The developer assumes no liability

**This extension is for educational purposes only.**

### Best Practices:

- Apply to **20-30 jobs maximum** per session
- **Take breaks** between sessions (hours or days)
- **Monitor** the first few applications to ensure accuracy
- Use during **off-peak hours** (early morning, late night)
- **Don't run continuously** for extended periods
- Be **specific** with keywords (avoid broad terms)

---

## Known Issues

- Some complex forms with custom questions may not be fully supported
- Chrome may disable the extension after browser updates (re-enable in `chrome://extensions/`)
- LinkedIn rate limiting may occur with excessive use
- Multi-file upload questions not yet supported

---

## Documentation

- **[README.md](https://github.com/wolfeypackey/LinkedIn-Easy-Apply-Bot/blob/master/linkedin-easy-apply-extension/README.md)** - Full feature documentation
- **[QUICKSTART.md](https://github.com/wolfeypackey/LinkedIn-Easy-Apply-Bot/blob/master/linkedin-easy-apply-extension/QUICKSTART.md)** - Quick start guide (updated for v1.1.0)

---

## System Requirements

- Google Chrome version 88 or higher
- Active LinkedIn account
- Resume in PDF format
- ~30KB disk space

---

## Support

- Read the [Quick Start Guide](https://github.com/wolfeypackey/LinkedIn-Easy-Apply-Bot/blob/master/linkedin-easy-apply-extension/QUICKSTART.md)
- Check [existing issues](https://github.com/wolfeypackey/LinkedIn-Easy-Apply-Bot/issues)
- [Report a bug](https://github.com/wolfeypackey/LinkedIn-Easy-Apply-Bot/issues/new)

---

## What's Included

```
linkedin-easy-apply-extension/
├── manifest.json          # Extension configuration
├── background/           # Service worker
│   └── background.js
├── content/             # LinkedIn page scripts
│   ├── linkedin-bot.js  # Main bot logic (UPDATED)
│   ├── content.js       # Content script (UPDATED)
│   └── diagnostic.js
├── popup/               # Extension UI
│   ├── popup.html
│   ├── popup.css
│   └── popup.js         # (UPDATED)
├── assets/              # Icons
│   ├── icon-16.png
│   ├── icon-48.png
│   └── icon-128.png
├── README.md           # Full documentation
└── QUICKSTART.md       # Quick start guide (UPDATED)
```

---

## Changelog

### v1.1.0 (2025-10-29)
- **[NEW]** Auto-navigation to filtered job search
- **[NEW]** Auto-restart after navigation
- **[NEW]** Automatic Easy Apply filter application
- **[IMPROVED]** Location config now used for search
- **[IMPROVED]** Simplified user workflow
- **[FIXED]** Bot stopping after page navigation

### v1.0.0 (Initial Release)
- Basic Easy Apply automation
- Form filling with custom answers
- Job filtering by keywords
- Duplicate prevention
- Stats tracking

---

## License

MIT License - Use at your own risk

---

## Download

Click on `linkedin-easy-apply-extension-v1.1.0.zip` in the Assets section below to download.

**File size:** 27 KB

---

**Use responsibly and at your own risk!**
