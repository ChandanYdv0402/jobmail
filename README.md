# JobMail

Finds startups that match your resume, writes a personal email and a tailored CV for each, and sends them from your Gmail.

## Google Sheet (recommended)

1. Open https://jobmail-iota.vercel.app and click **Make a copy**.
2. In your copy: **JobMail → Open setup**, allow access.
3. Paste an AI key (Gemini, OpenAI or Claude), your name, roles, locations. Save.
4. Upload your resume PDF, then **Find companies now**.

Applications appear in the **Applications** tab as **Review**. Set a row to **Approved** to send it, or tick
"Send without asking". It runs every 15 minutes in your Google account: research 07:00, sending from 08:00 (max 8/day),
a summary email at 19:30.

Rules enforced in code: only emails published on the company's own site or job post, no numbers that aren't in your
resume or the company's pages, one email per company.

Code: `google/` (Apps Script), tests: `node google/tests/test.js`, page: `site/index.html`.

## Windows app

The original desktop version: `jobmail.py` (+ `autopilot.py`). Run `Install JobMail.cmd`, then use the setup page.
Applications live in `Desktop\JobMail\<Company>\`, sent ones in `sent_companies.csv`.
Settings: `sender_settings.json` (see `sender_settings.example.json`).

Uninstall: `Unregister-ScheduledTask -TaskName "JobMail Sender"`.
