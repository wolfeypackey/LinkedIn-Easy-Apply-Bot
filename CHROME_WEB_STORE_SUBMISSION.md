# Chrome Web Store submission guide

Everything needed to publish the extension, in order. Steps marked **(you)**
need a human in a browser: a Google login, a card, or a screenshot. Everything
else is already prepared in this repo and the website repo.

- Extension source: `linkedin-easy-apply-extension/` (v1.2.0)
- Store-ready zip: `linkedin-easy-apply-extension-v1.2.0-store.zip` (manifest at the root, docs stripped)
- Privacy policy URL: https://wolfeypackey.github.io/job-hunt-toolkit/privacy.html
- Website: https://wolfeypackey.github.io/job-hunt-toolkit/
- Support email: bradgetsjobs@gmail.com

---

## 0. Decide the name first

The extension is named **"Easy Apply Assistant for LinkedIn"** (renamed from "LinkedIn Easy Apply Bot" on 4 Dec 2025). Why that pattern matters for review:

1. Chrome Web Store policy rejects names that imply affiliation with a brand.
   A name that *starts* with "LinkedIn" is the common trigger. "… for LinkedIn"
   is the accepted pattern.
2. "Bot" invites a harder look from reviewers than "Assistant".

Recommended name: **Easy Apply Assistant for LinkedIn**. The privacy policy
page already uses this name. If you go with it, change one line in
`linkedin-easy-apply-extension/manifest.json`:

```json
"name": "Easy Apply Assistant for LinkedIn",
```

and rebuild the zip (step 2). If you keep the old name, edit the heading on
the privacy policy page to match.

## 1. Developer account (you)

1. Go to https://chrome.google.com/webstore/devconsole and sign in with the
   Google account you want to own the listing. Use a personal account you
   will keep, not a work account.
2. Pay the one-time **US$5** registration fee.
3. Under **Account**, set:
   - Publisher display name: `Job Hunt Toolkit`
   - Contact email: `bradgetsjobs@gmail.com`, then click **Verify** and
     confirm from the inbox. Google will not let you publish until this is
     verified.
   - Optionally verify the website `wolfeypackey.github.io` under
     **Verified websites** via Google Search Console. Not required.

## 2. Build the upload zip

A store-ready zip is already in the repo root. To rebuild it after any change:

```bash
cd linkedin-easy-apply-extension
zip -r ../linkedin-easy-apply-extension-v1.2.0-store.zip \
  manifest.json assets/icon-16.png assets/icon-48.png assets/icon-128.png \
  background content popup config -x '*.md' '*.DS_Store' 'assets/icon-generator.html'
```

Rules the reviewer checks: `manifest.json` at the root of the zip (not inside
a folder), no minified or obfuscated code (ours is plain), no remote code
loading (we have none).

## 3. Screenshots (you)

The store needs **at least one, ideally four or five**, each exactly
**1280×800** or **640×400** PNG/JPEG, no transparency. Take them from a
real session:

1. Load the unpacked extension in Chrome (`chrome://extensions` → Developer
   mode → Load unpacked → the `linkedin-easy-apply-extension` folder).
2. Set your browser window so a screenshot crops cleanly to 1280×800. On a
   Mac: `Cmd+Shift+4`, drag a region, then resize in Preview
   (Tools → Adjust Size) to exactly 1280×800.
3. Capture:
   - The popup **Config** tab filled in with example data (use a fake name
     and phone).
   - The popup **Answers** tab showing the pre-filled answer bank.
   - The popup **Control** tab with stats after a short run.
   - A LinkedIn job page with the on-page status panel visible (blur any
     personal data in the LinkedIn header).
4. Optional: a **440×280** small promo tile. It is not required, but listings
   with one get featured placement more often. A plain tile with the icon and
   the name on the site's off-white background is enough.

Save them as `store-assets/screenshot-1.png` and so on in this repo so they
are versioned.

## 4. Create the item (you)

In the developer console click **New item**, upload the zip, then fill each
tab. Copy the text below verbatim unless you want to change it.

### Store listing tab

**Title** (from manifest; cannot be edited here).

**Summary** (132 chars max):

```
Fills and submits LinkedIn Easy Apply forms from answers you set once. Runs in your browser, sends nothing anywhere, free.
```

**Description**:

```
Easy Apply Assistant fills in LinkedIn "Easy Apply" job applications for you, using details and answers you enter once.

HOW IT WORKS
1. Open the extension and fill the Config tab: job keywords, location, name, phone, salary range, years of experience, and your resume PDF.
2. Check the Answers tab. Common questions (work authorisation, sponsorship, relocation, start date, notice period) are pre-filled. Edit anything that does not fit you.
3. Sign in to LinkedIn as usual, open any job search page, press Start.
4. The assistant opens matching Easy Apply jobs, fills the multi-step form, attaches your resume, and submits. It stops when it reaches the application limit you set (default 25) or when you press Stop.
5. Any question it could not answer is listed in the Answers tab so you can add an answer for next time.

PRIVACY
Everything runs inside your own browser. The extension has no server and makes no network requests. Your settings, answers and resume are stored locally by Chrome and deleted when you remove the extension. It never sees your LinkedIn password; it works inside the session you are already signed in to. Full policy: https://wolfeypackey.github.io/job-hunt-toolkit/privacy.html

WHAT IT DOES NOT DO
• It only works on LinkedIn Easy Apply jobs, not on external company application sites.
• It does not write or tailor your resume. A well-targeted resume is what gets interviews; this tool only saves you the typing.

USE IT RESPONSIBLY
Automated activity may be against LinkedIn's terms of service, and LinkedIn can restrict accounts it believes are automated. Keep runs small (20–30 applications), take breaks, and do not run it every day. You use it at your own risk.

OPEN SOURCE
The complete source is public at https://github.com/wolfeypackey/LinkedIn-Easy-Apply-Bot so you can read exactly what it does.

Built by Job Hunt Toolkit (https://wolfeypackey.github.io/job-hunt-toolkit/), which also offers one-on-one resume, job search and interview help. Not affiliated with or endorsed by LinkedIn.
```

**Category**: Productivity → Workflow & Planning (or "Productivity" if the
console only offers top-level categories).

**Language**: English.

**Store icon**: `linkedin-easy-apply-extension/assets/icon-128.png`.

**Screenshots**: the files from step 3.

**Official URL**: `https://wolfeypackey.github.io/job-hunt-toolkit/`
(select the verified site if you verified one, otherwise leave unset).

**Homepage URL**: `https://wolfeypackey.github.io/job-hunt-toolkit/`

**Support URL**: `https://github.com/wolfeypackey/LinkedIn-Easy-Apply-Bot/issues`

### Privacy practices tab

This tab decides whether you pass review. Answer exactly as below; every
answer is true of the code.

**Single purpose description**:

```
Fills in and submits LinkedIn Easy Apply job application forms using details and answers the user has saved in the extension.
```

**Permission justifications** (one box per permission):

- `storage`:
  ```
  Saves the user's settings, saved answers, resume and cover letter, applied-job IDs and run statistics locally in chrome.storage.local so they persist between sessions. Nothing is synced or transmitted.
  ```
- `tabs`:
  ```
  Used by the popup to find the user's open www.linkedin.com tab (chrome.tabs.query) and send it start/stop messages (chrome.tabs.sendMessage). No other tabs are read.
  ```
- `scripting`:
  ```
  Injects the content script on demand (chrome.scripting.executeScript) into a LinkedIn tab that was already open before the extension was installed or reloaded, so the user does not have to refresh the page. Only ever targets www.linkedin.com.
  ```
- Host permission `https://www.linkedin.com/*`:
  ```
  The extension's only function is to read job listings and fill Easy Apply forms on LinkedIn. It needs to run a content script on LinkedIn pages. It requests no other hosts.
  ```
- Remote code: **No, I am not using remote code.**

**Data usage** — tick these boxes:

- Personally identifiable information: **Yes** (name, phone number). It is
  entered by the user and stored locally only.
- Authentication information: **No**.
- Personal communications: **No**.
- Location: **Yes** (city and state the user types in, stored locally only).
- Web history: **No**.
- User activity: **No**.
- Website content: **Yes** (the extension reads job listings and form fields
  on LinkedIn pages to fill them). Stored locally only.
- Financial and payment information: **No**.
- Health information: **No**.

Then certify all three statements:

- I do not sell or transfer user data to third parties, outside of the
  approved use cases.
- I do not use or transfer user data for purposes unrelated to my item's
  single purpose.
- I do not use or transfer user data to determine creditworthiness or for
  lending purposes.

**Privacy policy URL**: `https://wolfeypackey.github.io/job-hunt-toolkit/privacy.html`

### Distribution tab

- **Visibility**: start with **Unlisted**. The extension installs from its
  direct link, auto-updates, and you can test the whole flow. Switch to
  **Public** once you are happy. Switching later does not trigger a new
  review.
- **Regions**: all regions.
- **Pricing**: free.

## 5. Submit for review (you)

Click **Submit for review**. Leave "Publish automatically after review"
ticked. Typical wait is 1 to 3 days; anything using a host permission on a
major site sometimes takes a week.

If it is rejected, the email names the policy. The likely ones and the fix:

| Rejection | Fix |
| --- | --- |
| "Use of a trademarked name" / impersonation | Rename as in step 0, resubmit. |
| "Requesting unnecessary permissions" (usually `tabs`) | Remove `"tabs"` from `permissions` in the manifest. `chrome.tabs.query` with a URL filter and `chrome.tabs.sendMessage` both still work because we hold the `linkedin.com` host permission. Retest the popup Start/Stop, rebuild, resubmit. |
| "Single purpose" | Shorten the description to only the Easy Apply function; remove the coaching paragraph from the description. |
| "Deceptive behaviour" or "Spam" | Add to the description that the user must press Start and sets the limit; attach a screenshot showing the Stop button and the application cap. |

## 6. After it is approved

1. Copy the store URL (`https://chromewebstore.google.com/detail/<id>`).
2. In the website repo, replace the two "Download from GitHub" links in the
   tool section of `index.html` with the store URL, change the install steps
   to "Add to Chrome", and push.
3. In this repo, add the store link to the README install section. Keep the
   GitHub release as the fallback for people who cannot use the store.
4. Tag the next version before uploading it. The store rejects an upload
   whose manifest version is not higher than the live one, so every update
   bumps `"version"` in the manifest.

## Updating later

1. Bump `"version"` in `manifest.json` (for example `1.2.1`).
2. Rebuild the zip (step 2).
3. In the developer console open the item → **Package** → **Upload new
   package**, then **Submit for review**. Users receive the update
   automatically within a few hours of approval.
