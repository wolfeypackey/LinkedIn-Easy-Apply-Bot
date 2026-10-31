# Quick Start Guide

## 🚀 Get Up and Running in 5 Minutes

### Step 1: Generate Icons

1. Open `assets/icon-generator.html` in your browser
2. Click each download button to save:
   - `icon-16.png`
   - `icon-48.png`
   - `icon-128.png`
3. Save all three icons in the `assets/` folder

### Step 2: Load Extension

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `linkedin-easy-apply-extension` folder
5. The extension should now appear in your toolbar

### Step 3: Configure

1. Click the extension icon in your toolbar
2. Go to the **Config** tab
3. Fill in:
   - Job Keywords: `Data Analyst, Analytics Manager` (searched as `A OR B`; a job title must contain one of them)
   - Locations: `United States` (LinkedIn searches one location; the first one is used)
   - Full Name and City & State (used for certification and location questions)
   - Phone: Your phone number
   - Max applications per run: `25` (the bot stops itself after this many)
   - Salary: `100000-150000` (or your range)
   - Years of Experience: `8` (this is the default for "how many years of work experience" questions)
   - Resume: Upload your PDF resume
   - Cover Letter: Upload your PDF cover letter (optional)
4. Click **Save Configuration**

### Step 4: Review Answers (Optional)

1. Go to the **Answers** tab
2. Review pre-loaded answers
3. Customize any answers that don't match your profile
4. Common answers to update:
   - LinkedIn profile URL
   - GitHub profile URL (if applicable)
   - Education level
   - Specific skills/experience

### Step 5: Run the Bot

1. Navigate to **any LinkedIn page** (e.g., `https://www.linkedin.com`)
   - You can start from your feed, profile, or any LinkedIn page
   - The bot will automatically navigate to the filtered job search based on your config

2. Click the extension icon

3. Go to **Control** tab

4. Click **Start Bot**

5. Watch it work! The bot will:
   - **Auto-navigate** to filtered job search (using your keywords + locations from config)
   - Automatically apply the "Easy Apply" filter
   - Scroll through job listings
   - Click Easy Apply buttons
   - Fill out forms automatically
   - Submit applications

6. Monitor stats in the extension popup

7. Click **Stop Bot** when done

## 💡 Pro Tips

### First Run
- Start with a small batch (10-15 jobs)
- Monitor the first few applications manually
- Ensure forms are being filled correctly

### Search Keywords
- Be **specific** with your job keywords in the Config tab (e.g., "Data Analyst, Business Analyst" instead of just "Analyst")
- The bot uses these keywords to auto-navigate and filter jobs
- Separate multiple keywords with commas
- Locations also support multiple entries (e.g., "San Francisco, Remote, New York")

### Customization
- Update the answer bank with your real information
- Add custom answers for recurring questions
- The bot defaults to "8" for any "how many years of work experience" questions

### Best Practices
- Don't run for more than 30 minutes at a time
- Take breaks between sessions
- Use specific job searches (avoid broad keywords)
- Customize your resume for different roles

### Troubleshooting
- If the bot gets stuck, click Stop and restart
- Check browser console (F12) for errors
- Ensure you're on a job search page with Easy Apply jobs
- Reload the extension if issues persist

## 📊 What Gets Tracked

- **Applied**: Jobs successfully applied to
- **Skipped**: Jobs that didn't match criteria or didn't have Easy Apply
- **Applied Job IDs**: Stored locally to avoid duplicate applications

## ⚠️ Important Notes

1. **LinkedIn ToS**: This tool may violate LinkedIn's Terms of Service. Use at your own risk.

2. **Rate Limits**: LinkedIn may rate-limit or flag your account if you apply too aggressively.

3. **Quality over Quantity**: Mass applications reduce your chances. Use this tool strategically.

4. **Privacy**: All data is stored locally in your browser. No data is sent to external servers.

5. **No Credentials**: The extension uses your existing LinkedIn session - never stores your password.

## 🛠️ Maintenance

### Clear Applied Jobs History
To reset the list of applied jobs (e.g., after 2 days):

1. Open Chrome DevTools (F12)
2. Go to Application → Storage → Local Storage
3. Find and delete the `appliedJobs` key
4. Or run in console: `chrome.storage.local.remove('appliedJobs')`

### Update Configuration
Just click the extension icon and go to Config tab to update anytime.

### Export Stats
Currently, stats are shown in the popup. Future versions may include CSV export.

---

**Ready to automate your job search! 🎯**

For detailed documentation, see [README.md](README.md)
