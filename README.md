# JobMail

Automated, personalised cold-email job applications sent from **your own Gmail**, on Windows.

You (or an AI assistant connected over MCP) research a company, write a tailored email and a tailored CV,
and drop them in a folder. JobMail sends them on a schedule, keeps a list of every company you applied to,
and emails you a daily report.

## What it does

- **Sends from your Gmail** through a small Google Apps Script in your own account. You approve it on
  Google's normal sign-in screen; it can only *send* mail, never read your inbox.
- **Sends on a schedule** (default: every day from 08:00, one email every 15 minutes, at most 8 a day).
- **Never sends twice**, and never retries automatically if a send stopped half-way.
- **Keeps a list** of every application in `sent_companies.csv` (opens in Excel), with follow-up dates.
- **Daily report** at 19:30: an email to you with a table of every company you applied to.
- **Optional cloud mode**: upload emails to the script's queue so Google sends them even when your PC is off.
- **MCP server** (`--stdio`) so an AI assistant can preview, draft and track applications.

## How it works

```
Desktop\resume\company_based\
  <Company>\email.txt          <- To / Subject / Attachment / Status header, blank line, body
  <Company>\<tailored CV>.pdf
  sender_settings.json          <- your name, report address, hours, limits
  sent_companies.csv            <- written by JobMail
        |
        v
Windows Task Scheduler (every 15 min)  ->  jobmail.py --worker  ->  Apps Script web app  ->  Gmail
```

`email.txt` example:

```
To: careers@example.com
Subject: Backend Engineer: Java / Postgres engineer
Attachment: Your_Name_CV_Example.pdf
Role: Backend Engineer
Status: approved

Hi Example team,
...
```

With `auto_approve` on, any email whose status starts with `not sent` or `ready` is sent without asking.

## Setup

1. **Python 3.11+.** Either install Python, or unzip the
   [Windows embeddable package](https://www.python.org/downloads/windows/) into a `runtime\` folder here.
   No third-party packages are needed.
2. **Connect Gmail.** Run `Setup JobMail.cmd`. On the page that opens, follow *Sign in with Google*:
   paste the shown script into [script.google.com](https://script.google.com/create), deploy it as a
   **Web app** (*Execute as: Me*, *Who has access: Anyone*), approve on Google's screen, and paste the
   `/exec` URL back. For cloud mode also paste the shown `appsscript.json` and run `setup` once.
   (App Password and Google Cloud OAuth are offered as alternatives.)
3. **Settings.** Copy `sender_settings.example.json` to `Desktop\resume\company_based\sender_settings.json`
   and fill in your name and report address.
4. **Schedule it.** Run `powershell -ExecutionPolicy Bypass -File install-task.ps1`.

## MCP (optional)

Add to an MCP client's `mcpServers`:

```json
{ "jobmail": { "command": "C:\\path\\to\\python.exe", "args": ["C:\\path\\to\\jobmail.py", "--stdio"] } }
```

Tools: `check_connection`, `preview_application`, `create_application_draft`, `create_custom_draft`,
`list_applications`, `update_application`.

## Privacy and safety

- Credentials and the script secret are stored encrypted with Windows DPAPI under `%LOCALAPPDATA%\JobMailMCP`,
  readable only by your Windows account. Nothing personal is stored in this repository.
- Attachments are only read from `company_based\<Company>\*.pdf`.
- Revoke access any time at [myaccount.google.com/connections](https://myaccount.google.com/connections)
  or by deleting the Apps Script deployment.
- Cold email responsibly: keep volumes low, write to published hiring addresses, and only claim what is true.
