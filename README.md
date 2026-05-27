# Property Management Outlook Tenant Context Assistant

A small React + Vite mockup of an Outlook side panel that gives property
managers instant context on tenant emails. **Milestone 1: visual mockup
with hardcoded sample data only — no Outlook, no AppFolio, no AI.**

## What's here

```
package.json        Dependencies + npm scripts
vite.config.js      Vite + React plugin config
index.html          HTML shell where React mounts
src/
  main.jsx          React entry point
  App.jsx           Top-level layout
  SidePanel.jsx     Renders all 6 side-panel sections
  riskEngine.js     24-category risk taxonomy + detectors (no AI, just keywords)
  topicDetection.js Plain-JS topic matcher
  sampleData.js     Hardcoded tenants + current email + prior history
  styles.css        All styling
```

## How to run it locally

You'll need [Node.js](https://nodejs.org) installed (any recent version works).

```bash
npm install     # downloads React + Vite — about 30 seconds the first time
npm run dev     # starts the dev server and prints a local URL
```

Then open the URL Vite prints (usually `http://localhost:5173`) in your browser.

To make a production build later:

```bash
npm run build   # outputs static files to /dist
npm run preview # serves /dist locally to double-check the build
```

## What you should see

Open `http://localhost:5173` and you'll see a phone-shaped side panel with:

1. **Current Email** — Jay's Hair Salon's "Rent timing this month" message
2. **Tenant Match** — 123 Main Street, Retail 2, $4,250 balance
3. **Context Alert** — links this email to the March 2026 hardship thread
4. **Relevant Communication History** — 4 prior emails with topic tags
5. **Suggested Response Points** — bullets, with a "review before sending" warning
6. **Risk Flags** — Financial Hardship, Repeated Late Payment, etc. (collapsible)

## Manual experiments

Edit `src/sampleData.js` and change `currentEmail.body` to one of these
strings to see different flags fire. Vite auto-reloads on save.

- `"Thanks for fixing the heater last week."` — Financial flags disappear; a maintenance-related topic surfaces.
- `"My attorney will be in touch about the lease default notice."` — Attorney Escalation (High) + Lease Default (High) appear at the top.
- `"There's water flooding the salon, customers cannot enter."` — Emergency Risk (Critical) fires.

## What's intentionally NOT here yet

No Outlook integration, no Microsoft Graph, no AppFolio, no AI / LLM
calls, no database, no email sending, no auth, no email-switching UI.
Those arrive in future milestones.

## Future milestones (roadmap)

1. ✅ MVP mockup with sample data (this milestone)
2. Add more sample tenants + a dropdown to switch between their emails
3. Smarter topic detection
4. Mock AppFolio-style tenant details
5. Convert mockup into an actual Outlook add-in
6. Microsoft Graph for authorized mailbox history
7. AI summarization of relevant emails
8. Role-based permissions + audit logs
9. AppFolio API integration if available
10. Suggested draft language (never auto-send)
