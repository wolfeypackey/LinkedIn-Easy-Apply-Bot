# Job Hunt Toolkit

Tools and hands-on help for landing interviews faster.

This repo holds the free, open-source tooling behind **Job Hunt Toolkit**: a
Chrome extension that automates LinkedIn Easy Apply, plus the original Python
bot it grew out of. The tools are the free part. The real service is one-on-one
help with your resume, your LinkedIn profile, your search strategy and your
interviews.

- Website: https://job-hunt-toolkit.lovable.app/
- Personalized help (resume review, interview prep, search strategy):
  **bradgetsjobs@gmail.com**

---

## 1. LinkedIn Easy Apply Chrome Extension (recommended)

A lightweight Manifest V3 extension that runs entirely in your browser. It
scrolls LinkedIn job search results, filters by your keywords, opens Easy Apply,
fills the multi-step form from your saved answers, attaches your resume and
cover letter, and submits. Nothing leaves your machine. No servers, no account,
no cost.

**Current version: 1.2.0** (supports LinkedIn's new `/jobs/search-results/`
UI). See [RELEASE_NOTES_v1.2.0.md](RELEASE_NOTES_v1.2.0.md).

### Install

**Chrome Web Store (recommended):**
https://chromewebstore.google.com/detail/easy-apply-assistant-for/ehdnoofkhkgmkghhnnbfemfcjpjfooml

Click **Add to Chrome**, then pin the "Easy Apply Assistant for LinkedIn"
icon to your toolbar. Updates arrive automatically.

**Manual install (unpacked):** if you would rather load it yourself, download
`linkedin-easy-apply-extension-v1.2.0.zip` from the
[latest release](https://github.com/wolfeypackey/LinkedIn-Easy-Apply-Bot/releases/latest),
unzip it, open `chrome://extensions`, turn on **Developer mode**, click
**Load unpacked** and select the unzipped folder.

### Configure

1. Click the extension icon, open the **Config** tab.
2. Fill in job keywords, location, full name, city/state, phone, salary range,
   years of experience, and max applications per run (25 is a sane default).
3. Upload your resume PDF (and cover letter if you have one).
4. Open the **Answers** tab and check the pre-filled answers to common questions
   (work authorization, sponsorship, relocation, start date, and so on).
5. Save.

### Run

1. Log in to LinkedIn in Chrome as you normally would.
2. Click the extension icon, open **Control**, press **Start**.
3. The bot navigates to a filtered job search and begins applying. Watch the
   on-page status panel. Press **Stop** at any time.
4. Questions it could not answer show up in the **Answers** tab under
   "Unanswered", where you can add an answer for next time.

Full documentation lives in
[linkedin-easy-apply-extension/README.md](linkedin-easy-apply-extension/README.md)
and [linkedin-easy-apply-extension/QUICKSTART.md](linkedin-easy-apply-extension/QUICKSTART.md).

### Use it responsibly

Automation may violate LinkedIn's Terms of Service and LinkedIn does detect
bot-like behaviour. Keep sessions small (20 to 30 applications), take breaks,
and don't run it every day. Quality beats volume: a targeted keyword list and a
good resume will get you more interviews than 200 scattershot applications.
Use at your own risk.

---

## 2. Python bot (legacy, Selenium)

The original command-line bot, forked from
[nicolomantini/LinkedIn-Easy-Apply-Bot](https://github.com/nicolomantini/LinkedIn-Easy-Apply-Bot).
It logs in to LinkedIn with your credentials and drives a Chrome window via
Selenium. The extension is easier and safer; this is kept for people who want
to script or extend it.

```bash
python3 -m venv venv && source venv/bin/activate
pip3 install -r requirements.txt
cp config.example.yaml config.yaml   # then edit config.yaml
python3 run_bot.py
```

`config.yaml` holds your LinkedIn credentials and is gitignored. Never commit
it. The template [config.example.yaml](config.example.yaml) documents every
option, including the auto-fill rules and interactive mode. See
[QUICK_START_AUTO_FILL.md](QUICK_START_AUTO_FILL.md),
[AUTO_FILL_GUIDE.md](AUTO_FILL_GUIDE.md) and
[INTERACTIVE_MODE_GUIDE.md](INTERACTIVE_MODE_GUIDE.md).

---

## Repo layout

| Path | What it is |
| --- | --- |
| `linkedin-easy-apply-extension/` | Chrome extension source (MV3) |
| `linkedin-easy-apply-extension-v*.zip` | Packaged extension releases |
| `easyapplybot.py`, `run_bot.py`, `setup.py` | Legacy Python bot |
| `config.example.yaml`, `questions.yaml` | Config templates for the Python bot |
| `RELEASE_NOTES_v*.md` | Changelog per release |

## Contributing

Issues and pull requests are welcome, especially selector fixes when LinkedIn
changes its UI. Please don't open issues containing your personal data or
screenshots of your applications.

## License

MIT. See [LICENSE](LICENSE).
