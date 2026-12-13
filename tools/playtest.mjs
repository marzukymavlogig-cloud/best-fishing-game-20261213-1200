// Browser play-test: drives the real game in Chromium through a full loop —
// title -> cast -> wait -> bite -> fight -> caught -> shop -> sell — and fails
// on any console error or external network request.
// Usage: node tools/playtest.mjs (needs playwright-core, see tools/shots.mjs)

import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const require = createRequire(import.meta.url);
let chromium;
for (const candidate of [process.env.PLAYWRIGHT_CORE, 'playwright-core',
                         '/tmp/lantern-tools/node_modules/playwright-core',
                         '/tmp/ember-tools/node_modules/playwright-core']) {
  if (!candidate) continue;
  try { ({ chromium } = require(candidate)); break; } catch { /* next */ }
}
if (!chromium) { console.error('playwright-core not found'); process.exit(1); }

const executablePath = process.env.CHROME_PATH
  ?? join(homedir(), '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const port = 8125;
const server = spawn('node', ['serve.ts'], {
  cwd: root, env: { ...process.env, PORT: String(port) }, stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 700));

let passed = 0, failed = 0;
const check = (name, cond) => { if (cond) passed++; else { failed++; console.error(`FAIL: ${name}`); } };

const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [], external = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('request', (r) => { if (!r.url().startsWith(`http://localhost:${port}`)) external.push(r.url()); });

await page.goto(`http://localhost:${port}/?seed=playtest-1`, { waitUntil: 'load' });
await page.waitForTimeout(400);
const phase = () => page.evaluate(() => window.__lanterntide.state.phase);
check('starts on title', (await phase()) === 'title');

await page.keyboard.press('Enter');
await page.waitForTimeout(200);
check('Enter starts the day', (await phase()) === 'aim');

// charge and release a cast with the keyboard
await page.keyboard.down('Space');
await page.waitForTimeout(880);
check('holding charges', (await phase()) === 'charging');
await page.keyboard.up('Space');
await page.waitForTimeout(300);
check('release casts', ['casting', 'waiting'].includes(await phase()));

// fast-forward the wait through the exposed state, then hook the bite
await page.waitForFunction(() => window.__lanterntide.state.phase === 'waiting', null, { timeout: 5000 });
await page.evaluate(() => { window.__lanterntide.state.waitTimer = 0.05; });
await page.waitForTimeout(400);
check('bite arrives', (await phase()) === 'bite');
await page.keyboard.press('Space');
await page.waitForTimeout(200);
check('hook sets the fight', (await phase()) === 'fight');

// fight smart: hold unless it runs or tension is high
let outcome = null;
for (let i = 0; i < 400; i++) {
  const info = await page.evaluate(() => {
    const s = window.__lanterntide.state;
    return { phase: s.phase, mood: s.hooked?.mood, tension: s.hooked?.tension ?? 0,
             caught: s.catches.length, snapped: s.snapped, escaped: s.escaped };
  });
  if (info.phase !== 'fight') { outcome = info; break; }
  if (info.mood !== 'run' && info.tension < 70) await page.keyboard.down('Space');
  else await page.keyboard.up('Space');
  await page.waitForTimeout(90);
}
await page.keyboard.up('Space');
check('fight resolves', outcome !== null && ['caught', 'aim'].includes(outcome.phase));

// guarantee a catch in the cooler, then open the shop and sell it
await page.evaluate(() => {
  const s = window.__lanterntide.state;
  if (!s.catches.length) s.catches.push({ speciesId: 'trout', kg: 1.5, value: 40, perfect: false, hour: 9 });
  s.phase = 'aim';
});
const coinsBefore = await page.evaluate(() => window.__lanterntide.state.coins);
await page.keyboard.press('b');
await page.waitForTimeout(200);
check('B opens shop & log', (await phase()) === 'shop');
await page.mouse.click(700, 222);           // sell row
await page.waitForTimeout(200);
const afterSell = await page.evaluate(() => {
  const s = window.__lanterntide.state;
  return { coins: s.coins, cooler: s.catches.length };
});
check('selling pays coins and empties cooler', afterSell.coins > coinsBefore && afterSell.cooler === 0);
await page.keyboard.press('Escape');
await page.waitForTimeout(150);
check('Esc returns to fishing', (await phase()) === 'aim');

await page.keyboard.press('h');
await page.waitForTimeout(150);
check('H opens help', (await phase()) === 'help');
await page.keyboard.press('h');
await page.keyboard.press('2');
await page.waitForTimeout(150);
check('spot key switches spot', await page.evaluate(() => window.__lanterntide.state.spotId === 'pier'));
await page.keyboard.press('p');
await page.waitForTimeout(150);
check('P pauses', (await phase()) === 'pause');
await page.keyboard.press('p');
await page.keyboard.press('m');
await page.waitForTimeout(150);
check('M mutes without breaking', (await phase()) === 'aim');

check('zero page errors', errors.length === 0);
if (errors.length) console.error(errors);
check('zero external network requests', external.length === 0);
if (external.length) console.error(external);

await browser.close();
server.kill();
console.log(`playtest: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
