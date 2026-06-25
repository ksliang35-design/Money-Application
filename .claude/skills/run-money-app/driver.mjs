/**
 * money-app Playwright smoke driver
 *
 * Usage:
 *   node .claude/skills/run-money-app/driver.mjs [outDir]
 *
 * Prerequisites:
 *   - Expo dev server running on http://localhost:8082
 *     (cd money-app && npx expo start --port 8082)
 *   - Playwright installed: npm install (it's in devDependencies)
 *
 * Output:
 *   Screenshots saved to outDir (default: C:/Users/user/AppData/Local/Temp/money-app-ss)
 *   Exits 1 if JS errors were detected.
 */

import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { join } from 'path';

const OUT = process.argv[2] ?? 'C:/Users/user/AppData/Local/Temp/money-app-ss';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();

const jsErrors = [];
page.on('pageerror', e => jsErrors.push(e.message));
page.on('console', m => { if (m.type() === 'error') jsErrors.push(m.text()); });

const ss = async (name) => {
  const path = join(OUT, `${name}.png`);
  await page.screenshot({ path });
  console.log(`  screenshot -> ${path}`);
};

// Click an element by its exact visible text
const clickText = async (text) => {
  await page.evaluate((t) => {
    const el = [...document.querySelectorAll('*')]
      .find(e => e.childNodes.length === 1 && e.childNodes[0].nodeType === 3 && e.textContent.trim() === t);
    if (el) el.click();
    else console.warn(`clickText: "${t}" not found`);
  }, text);
};

// ── 1. Load app ───────────────────────────────────────────────────────────────
// First load triggers Metro bundling — can take up to 30s on a cold server.
console.log('Loading app (first load may take up to 30s)...');
await page.goto('http://localhost:8082', { waitUntil: 'networkidle', timeout: 35000 });
await page.waitForTimeout(2000);
console.log('App loaded.');

// ── 2. Home screen ────────────────────────────────────────────────────────────
console.log('\n[Home]');
await ss('01-home');
const homeText = await page.evaluate(() => document.body.innerText ?? '');
console.log('  Has "Welcome to Expo":', homeText.includes('Welcome'));
console.log('  Has "GET STARTED":', homeText.includes('GET STARTED'));

// ── 3. Explore screen ─────────────────────────────────────────────────────────
console.log('\n[Explore]');
await clickText('Explore');
await page.waitForTimeout(1000);
await ss('02-explore');
const exploreText = await page.evaluate(() => document.body.innerText ?? '');
console.log('  Has "Explore":', exploreText.includes('Explore'));
console.log('  Has "File-based routing":', exploreText.includes('File-based routing'));

// ── 4. Summary ────────────────────────────────────────────────────────────────
await browser.close();
console.log('\n──────────────────────────────');
console.log(`Screenshots saved to: ${OUT}`);
if (jsErrors.length) {
  console.error(`\nJS errors (${jsErrors.length}):`);
  jsErrors.slice(0, 5).forEach(e => console.error(' ', e));
  process.exit(1);
} else {
  console.log('JS errors: none');
}
