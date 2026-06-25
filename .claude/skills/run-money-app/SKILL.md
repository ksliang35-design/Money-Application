---
name: run-money-app
description: Run, start, screenshot, verify, or test the money-app — Expo SDK 56 starter template with Home and Explore screens (web target driven by Playwright)
---

# run-money-app

Money App is the Expo SDK 56 starter template with two screens: Home ("Welcome to Expo") and Explore. The web target runs at `http://localhost:8082` (port 8081 is reserved for money-app2 when both projects run simultaneously). The driver at `.claude/skills/run-money-app/driver.mjs` uses Playwright (in `devDependencies`) to launch headless Chromium, visit both screens, take screenshots, and report JS errors.

## Prerequisites

- Node 18+ (tested on v24)
- Playwright browser binaries — install once:
  ```
  npx playwright install chromium
  ```
  (Playwright is already in `devDependencies` — `npm install` is enough to get the package.)

## Start the dev server

```bash
cd money-app
npx expo start --port 8082
```

Uses port 8082 because 8081 is typically occupied by money-app2. The first HTTP request triggers Metro bundling and can take up to **30 seconds** — this is normal.

Check it's ready:
```bash
curl http://localhost:8082/status
# → packager-status:running
```

## Run (agent path) — smoke driver

From the `money-app` directory, with the dev server already running:

```bash
node .claude/skills/run-money-app/driver.mjs [outDir]
```

- `outDir` defaults to `C:/Users/user/AppData/Local/Temp/money-app-ss`
- Visits Home and Explore screens, takes screenshots `01-home.png` and `02-explore.png`
- Reports JS errors; exits 1 if any were detected

Example run:

```
Loading app (first load may take up to 30s)...
App loaded.

[Home]
  screenshot -> C:\...\01-home.png
  Has "Welcome to Expo": true
  Has "GET STARTED": true

[Explore]
  screenshot -> C:\...\02-explore.png
  Has "Explore": true
  Has "File-based routing": true

──────────────────────────────
Screenshots saved to: C:/Users/user/AppData/Local/Temp/money-app-ss
JS errors: none
```

## Run (human path)

```bash
cd money-app
npm run web      # starts Metro and opens http://localhost:8082 in the default browser
```

Press Ctrl-C to stop.

## Gotchas

- **Port conflict with money-app2**: both projects default to 8081. Always pass `--port 8082` when running money-app alongside money-app2.
- **First load takes ~30s**: Metro bundles on first request. The `waitUntil: 'networkidle'` in the driver uses a 35s timeout — don't reduce it.
- **Tab navigation uses top nav bar** (not bottom tabs): Home, Explore, and Docs links are in the header, not a bottom bar. Click "Explore" text directly.
- **`document.body.textContent` is unreliable**: use `document.body.innerText` for full-page text, or scan with `[...document.querySelectorAll('*')].find(el => el.childNodes.length === 1 && el.childNodes[0].nodeType === 3 && el.textContent.trim() === 'target')` for exact element matching.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `TimeoutError: networkidle exceeded 30000ms` | Metro is still cold — wait until `curl http://localhost:8082/status` returns `packager-status:running` |
| `Error: browserType.launch: Executable doesn't exist` | Run `npx playwright install chromium` |
| Port 8082 already in use | Check if a previous `expo start --port 8082` is still running; kill it first |
