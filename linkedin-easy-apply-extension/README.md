# Easy Apply Assistant for LinkedIn - Chrome Extension

A lightweight Chrome extension that automates LinkedIn Easy Apply job applications using your custom preferences.

## What's new in v1.2.0 (LinkedIn UI update)

LinkedIn replaced its job search page in 2026 (`/jobs/search-results/`, obfuscated
class names, a `<dialog>` based Easy Apply form with plain "Next" / "Review" /
"Submit application" buttons). v1.1.0 could not find anything on the new page and,
because LinkedIn also rewrites the search URL after loading, it navigated to the
search page over and over. v1.2.0 fixes both:

- **No more refresh loop.** The bot only navigates when it is not on a job search
  page at all, and never twice in a row.
- **New selectors with old-UI fallbacks** for job cards, the results list, the
  Easy Apply button, the form modal, error messages and pagination.
- **Form buttons are found by their text**, not by aria-labels LinkedIn removed.
- **React-safe form filling** (native value setter + input events), radio groups,
  native `<select>` dropdowns and text fields in the new form.
- **Safer defaults.** The bot never picks a random school, month or year to get
  past a step, and it answers "former employee / felony / conflict of interest"
  style questions with **No** instead of the generic **Yes**.
- **Full Name and City** config fields for certification and location questions.
- **Per-run limit** (`Max applications per run`, default 25) so a session ends
  itself.
- **Title blacklist** (`Skip titles containing`).
- **Unanswered questions** are collected in the Answers tab; type an answer there
  and it becomes a saved answer.
- **On-page status panel** (bottom-right of the LinkedIn tab) with a Stop button
  and the last log lines.
- The resume upload is optional: LinkedIn pre-selects the resume already on your
  profile.

## Features

- **Zero Infrastructure Cost** - Runs entirely in your browser, no backend needed
- **No Credential Storage** - Uses your existing LinkedIn session
- **Customizable Answers** - Pre-loaded answer bank for common questions
- **Smart Filtering** - Only applies to relevant jobs based on your keywords
- **Real-time Stats** - Track applications and skipped jobs
- **Privacy First** - All data stored locally in your browser

## Installation

### Method 1: Load Unpacked (Development)

1. **Download/Clone this extension**
   ```bash
   cd ~/Desktop/LinkedIn-Easy-Apply-Bot/linkedin-easy-apply-extension
   ```

2. **Open Chrome Extensions**
   - Navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right)

3. **Load the extension**
   - Click "Load unpacked"
   - Select the `linkedin-easy-apply-extension` folder
   - The extension icon should appear in your toolbar

### Method 2: Chrome Web Store (Future)

Once published, you can install directly from the Chrome Web Store.

## Setup

### 1. Configure Extension

Click the extension icon and go to the **Config** tab:

- **Job Keywords**: Comma-separated (e.g., "Data Analyst, Analytics, Data Scientist")
- **Locations**: Comma-separated (e.g., "Remote, New York, Boston")
- **Phone Number**: Your contact number
- **Salary Range**: Desired salary (e.g., "100000-150000")
- **Years of Experience**: Default is 8 (used for "how many years of work experience" questions)
- **Resume**: Upload your PDF resume
- **Cover Letter**: Upload your PDF cover letter (optional)

Click **Save Configuration**.

### 2. Customize Answers (Optional)

Go to the **Answers** tab to review and customize pre-loaded answers for common questions like:
- Work authorization
- Sponsorship
- LinkedIn profile URL
- Education level
- Generic yes/no questions

### 3. Start the Bot

1. Navigate to LinkedIn job search:
   ```
   https://www.linkedin.com/jobs/search/?f_AL=true&keywords=your+keywords
   ```

2. Click the extension icon

3. Go to the **Control** tab

4. Click **Start Bot**

5. The bot will:
   - Scroll through job listings
   - Filter relevant jobs based on your keywords
   - Click "Easy Apply" buttons
   - Fill out application forms automatically
   - Submit applications

6. Monitor progress in the extension popup (Applied/Skipped counts)

## How It Works

### Job Filtering
- Checks job title against your keywords
- Skips jobs you've already applied to
- Only processes "Easy Apply" jobs

### Form Filling
- **Phone number**: Auto-filled from config
- **Years of experience**: For any question starting with "how many years of work experience", uses **8** as the answer
- **Other questions**: Matches keywords from your answer bank
- **Smart defaults**:
  - Experience questions → Your configured years (default: 8)
  - Salary questions → Your configured salary range
  - Yes/No questions → Smart detection based on question type

### Application Flow
1. Click job card
2. Find and click "Easy Apply" button
3. Fill out all form fields
4. Navigate through multi-step forms (Next → Review → Submit)
5. Close modal and move to next job

## Configuration Files

### Local Storage Schema
The extension uses Chrome's local storage API to save:

```javascript
{
  positions: "Data, Analytics",
  locations: "Remote, New York",
  phone: "123-456-7890",
  salary: "100000-150000",
  experienceYears: 8,
  resume: "data:application/pdf;base64,...",
  coverLetter: "data:application/pdf;base64,...",
  customAnswers: [
    { keywords: ["how many years of"], answer: "8" },
    { keywords: ["sponsorship", "visa"], answer: "No" },
    ...
  ],
  appliedJobs: ["job_id_1", "job_id_2", ...],
  stats: { applied: 10, skipped: 5 }
}
```

## Default Answer Bank

The extension comes pre-loaded with answers for common questions:

| Question Type | Default Answer |
|--------------|----------------|
| "how many years of work experience" | **8** (hardcoded) |
| Years of experience (general) | From config (default: 8) |
| Sponsorship/Visa | No |
| Work authorization | Yes |
| Remote work | Yes |
| Willing to relocate | No |
| Education level | Bachelor's Degree |
| Generic "Are you..." | Yes |
| Generic "Do you..." | Yes |

You can customize any answer in the **Answers** tab.

## Usage Tips

### Best Practices
1. **Start with a specific search** - Use LinkedIn's filters (location, experience level, etc.) before starting the bot
2. **Monitor the first few applications** - Ensure the bot is filling out forms correctly
3. **Customize your answers** - Review the Answers tab and update with your real information
4. **Use during off-peak hours** - Less likely to trigger LinkedIn's rate limits
5. **Don't run continuously** - Apply to 20-30 jobs at a time, then take a break

### Avoiding Detection
- The bot includes random delays between actions (2-4 seconds)
- Mimics human behavior by scrolling and clicking naturally
- Only targets Easy Apply jobs (less suspicious)
- Tracks applied jobs to avoid duplicates

### Troubleshooting

**Bot not starting:**
- Ensure you're on a LinkedIn job search page
- Check that configuration is saved
- Open browser console (F12) for error messages

**Applications failing:**
- Some jobs may have custom questions not in your answer bank
- The bot will skip these and log them in the console
- You can manually apply to these jobs later

**Extension not appearing:**
- Ensure Developer Mode is enabled in chrome://extensions/
- Try reloading the extension
- Check for JavaScript errors in the console

## Privacy & Security

### What data is stored:
- **Locally only**: All configuration, answers, and stats are stored in Chrome's local storage on your machine
- **No external servers**: The extension does not communicate with any external servers
- **No credentials**: Your LinkedIn password is never accessed or stored

### What data leaves your browser:
- **Only LinkedIn API calls**: The bot interacts with LinkedIn exactly as you would manually
- **No tracking**: No analytics or telemetry

## Legal Disclaimer

⚠️ **IMPORTANT**: Using automation to interact with LinkedIn may violate their Terms of Service. Use this tool at your own risk. Possible consequences include:
- Account suspension or termination
- Temporary restrictions
- IP bans

**Recommendations:**
- Use sparingly and responsibly
- Don't run the bot for extended periods
- Customize your applications to make them more genuine
- Consider the ethical implications of mass applications

## Costs

- **Development**: $0
- **Running**: $0
- **Chrome Web Store Publishing** (optional): $5 one-time fee

## Roadmap

Future enhancements:
- [ ] Better error handling for complex forms
- [ ] Custom blacklist for companies/titles
- [ ] Export application history
- [ ] Integration with job tracking spreadsheets
- [ ] Support for uploading additional documents
- [ ] Mobile version (if technically feasible)

## Support

For issues or questions:
1. Check the browser console (F12) for error messages
2. Ensure your configuration is complete
3. Try reloading the extension
4. Open an issue on GitHub (if applicable)

## Contributing

Contributions welcome! Areas for improvement:
- Form field detection (handle edge cases)
- Answer matching algorithm (better fuzzy matching)
- UI/UX improvements
- Better error handling

## License

MIT License - Use at your own risk

---

**Happy job hunting! 🚀**
