# JobMail

Cold-email job applications on autopilot, sent from **your own Gmail**.

**Two ways to run it:**

- **Google Sheets version (recommended, nothing to install):** make a copy of the JobMail sheet from the website,
  open **JobMail → Open setup**, add your AI key and resume. It runs on Google's servers in your own account,
  logs every application in the sheet and works with your laptop off. Code: [`google/`](google/), website: [`site/`](site/).
- **Windows version:** the original desktop app below (Python + Task Scheduler).

### Google Sheets version: how it works

| File | Purpose |
|---|---|
| `google/Code.gs` | Autopilot (find startups, verify emails, write email + tailored CV), sender, daily report, 15-minute trigger |
| `google/Setup.html` | Setup sidebar inside the sheet |
| `google/appsscript.json` | Minimal permissions: this sheet only, send email, its own Drive files, external requests, triggers |
| `google/tests/` | Node tests with Apps Script mocks: `node google/tests/test.js` |
| `site/index.html` | Landing page (hosted on Vercel) with the "Make my copy" button |

Publishing the template: `clasp create --type sheets --title JobMail --rootDir google`, `clasp push`, share the sheet as
"Anyone with the link: Viewer", and put `https://docs.google.com/spreadsheets/d/<ID>/copy` into `site/index.html`.

---

## Windows version

Every morning JobMail uses **your own AI key** to find startups that fit your resume, checks each company's published
hiring email, writes a personal email, tailors your CV for that company, and sends it. Every evening it emails you a
table of every company you applied to.

## Quick start (about 10 minutes)

1. Download this repository (**Code → Download ZIP**) and unzip it somewhere permanent, e.g. `Documents\JobMail`.
2. Double-click **`Install JobMail.cmd`**. It downloads Python from python.org (checksum-verified), schedules the
   sender, and opens the setup page in your browser.
3. On the setup page:
   - **Sign in with Google**: paste the shown script into [script.google.com](https://script.google.com/create),
     deploy it as a **Web app** (*Execute as: Me*, *Who has access: Anyone*), click **Allow**, and paste the `/exec` URL back.
     This lets JobMail send from your Gmail. It cannot read your inbox.
   - **Autopilot**: upload your resume PDF, pick an AI provider and paste your API key, fill in your name, target roles
     and locations, then tick **Turn Autopilot on**. Click **Test AI key**, then **Run Autopilot now** to see a first batch.
4. That's it. Applications are prepared at 07:00 and sent from 08:00 (one every 15 minutes, max 8 a day).
   Your daily report arrives at 19:30.

Applications are kept in `Desktop\JobMail\<Company>\`: `email.txt`, the tailored CV PDF, `cv.json` and `research.md`.
Everything sent is listed in `Desktop\JobMail\sent_companies.csv`.

## AI providers (bring your own key)

| Provider | Default model | Get a key |
|---|---|---|
| Google Gemini | `gemini-3.5-flash-lite` | [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) |
| OpenAI | `gpt-6-luna` | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) |
| Anthropic Claude | `claude-sonnet-5-5` | [console.anthropic.com](https://console.anthropic.com/settings/keys) |

You can type another model name on the setup page. Web search is used to find companies and may be billed by your
provider; with the defaults (3 companies a day) expect a few cents a day. Your key is stored encrypted on your PC
(Windows DPAPI) and is only sent to the provider you chose.

## Safety rules (enforced in code)

- **No guessed emails.** An address is used only if it literally appears on a page fetched from the company's own
  site or a known job board.
- **No invented facts.** Every number in the email and CV must exist in your resume or the company's pages, otherwise
  the draft is rejected. The AI may only reorder, select and lightly reword your own resume.
- **No placeholders, one email per company, never twice,** and no automatic retry if a send stopped half-way.
- **You stay in control.** Untick *Send without asking me* to review each email first (change its `Status:` line to
  `approved` to send). Your resume is read once into `Desktop\JobMail\_base\resume.json`, which you can edit.

## Laptop off? (optional cloud mode)

Paste the second box (`appsscript.json`) from the setup page into your Apps Script project, run `setup` once and
redeploy. JobMail then uploads approved emails to a queue in your Google account and Google sends them on schedule
even when your PC is off.

## Settings

`Desktop\JobMail\sender_settings.json` (also editable on the setup page). See `sender_settings.example.json`.

## For AI assistants (MCP)

`jobmail.py --stdio` is an MCP server with tools to preview, draft and track applications. Add to `mcpServers`:

```json
{ "jobmail": { "command": "C:\\path\\to\\JobMail\\runtime\\python.exe", "args": ["C:\\path\\to\\JobMail\\jobmail.py", "--stdio"] } }
```

## Uninstall

`Unregister-ScheduledTask -TaskName "JobMail Sender"`, delete the folder, and remove access at
[myaccount.google.com/connections](https://myaccount.google.com/connections).

Cold email responsibly: low volume, published hiring addresses only, and only claims that are true.
