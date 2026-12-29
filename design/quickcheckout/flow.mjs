// Click-through checks of the kiosk: python3 -m http.server 4555 -d public, then node design/quickcheckout/flow.mjs [folder for screenshots]
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { chromium } from 'playwright';
const url = 'http://127.0.0.1:4555/prototypes/quickcheckout/index.html', dir = process.argv[2];
let exe; try { exe = execSync(`ls ${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null`).toString().trim().split('\n').pop() || undefined; } catch {}
const b = await chromium.launch({ executablePath: exe });
async function run(name, fn, { size = [1440, 900], query = '' } = {}) {
  const p = await b.newPage({ viewport: { width: size[0], height: size[1] } }), errors = [];
  p.on('pageerror', (e) => errors.push(e.message)); p.on('response', (r) => r.status() > 399 && errors.push(r.url()));
  await p.goto(url + query, { waitUntil: 'networkidle' });
  const k = { p, tap: (n) => p.locator('#kiosk').getByRole('button', { name: n, exact: typeof n === 'string' }).click(), out: (n) => p.locator('#counter').getByRole('button', { name: n }).click(),
    h: (t) => p.locator('#now h1', { hasText: t }).waitFor(), ground: () => p.locator('.bars i').last().evaluate((e) => e.style.background), amber: () => p.locator('#next .pay').innerText().then((s) => s.replace(/\s+/g, ' ')), type: async (c) => { for (const n of c) await k.tap(n); } };
  await fn(k); await p.waitForTimeout(1100);
  assert.equal(await p.locator('.fly').count(), 0); assert.ok(await p.locator('.bars').count() <= 2); assert.deepEqual(errors, []);
  if (dir) await p.screenshot({ path: `${dir}/flow-${name}.png` }); await p.close(); console.log('ok', name);
}
await run('card', async (k) => {
  await k.h('Scan an item'); assert.equal(await k.p.locator('#next .pay').count(), 0);
  await k.out('Scan Zucchini'); await k.h('Zucchini'); assert.equal(await k.amber(), 'Pay 1 item €1.47');
  await k.out('Scan Tomatoes'); const one = await k.ground(); await k.out('Scan Tomatoes'); assert.notEqual(await k.ground(), one); await k.out('Scan Tomatoes'); assert.equal(await k.ground(), one); await k.tap('One less'); await k.tap('One more'); assert.equal(await k.amber(), 'Pay 4 items €8.94'); await k.tap('One less');
  await k.tap(/^Pay/); await k.h('Loyalty card?'); await k.out(/loyalty/); await k.h('€6.45'); await k.tap(/^Card/);
  await k.out(/refuses/); await k.h('Not paid'); await k.tap(/^Try again/); await k.out(/^Tap a card$/); await k.h('Paid'); });
await run('paid', async (k) => { await k.out('Scan Kale'); await k.out('Scan Red pepper'); await k.out('Scan Bagel'); await k.tap(/^Pay/); await k.tap(/^Go on without/); await k.tap(/^Card/); await k.p.locator('[data-world=good]').click(); await k.h('Paid'); await k.tap(/^Print/); await k.p.getByText('Your receipt is printing').waitFor(); await k.h('Scan an item'); });
await run('torn', async (k) => {
  await k.out('Scan Carrots'); await k.out('Scan Six eggs'); await k.h('Try again'); assert.equal(await k.p.locator('#items li').count(), 1);
  await k.tap(/^Type a code/); await k.type('9999'); await k.p.getByText('No item has the code 9999').waitFor(); await k.type('21'); await k.tap('Delete last digit'); await k.p.keyboard.type('106');
  await k.p.locator('.found', { hasText: 'Six eggs' }).waitFor(); const typed = await k.ground(); await k.tap(/^Add/); await k.h('Six eggs'); assert.notEqual(await k.ground(), typed); assert.equal(await k.amber(), 'Pay 2 items €3.10'); });
await run('remove', async (k) => {
  await k.out('Scan Kale'); await k.out('Scan Pumpkin'); await k.tap(/^Kale/); await k.h('Kale'); await k.tap('Remove: Kale'); assert.equal(await k.amber(), 'Pay 1 item €3.09');
  await k.tap('Put it back'); await k.h('Kale'); assert.equal(await k.amber(), 'Pay 2 items €4.29');
  await k.tap('Remove: Kale'); await k.tap('Call staff'); await k.h('Help is coming'); await k.tap('Cancel the call'); await k.h('Pumpkin'); await k.tap('Remove: Pumpkin'); assert.equal(await k.p.locator('#next .pay').count(), 0); await k.tap('Put it back'); });
await run('vouchers-cash', async (k) => {
  for (const n of ['Dragon fruit', 'Pumpkin', 'Rhubarb', 'Yellow squash']) await k.out(`Scan ${n}`); // 10.86
  await k.tap(/^Pay/); await k.tap(/^Go on/); await k.tap('Meal vouchers'); await k.out(/voucher/); assert.equal(await k.amber(), 'Pay the rest €2.86');
  await k.tap('Other ways'); assert.equal(await k.p.locator('.help [data-act=home]').count(), 0); await k.tap('Cash'); await k.tap('Call staff'); assert.equal(await k.p.locator('.shelf').count(), 0); await k.tap(/^Go on/);
  await k.out('Insert €5.00'); await k.h('Paid'); await k.p.getByText('Take your change, €2.14.').waitFor(); });
await run('italian', async (k) => { await k.out('Scan Bagel'); await k.tap('Italiano'); await k.p.getByText('0,90 € l’uno').waitFor(); assert.equal(await k.p.evaluate(() => document.documentElement.lang), 'it'); }, { size: [1280, 720] });
await run('fast', async (k) => { for (let i = 0; i < 12; i++) await k.p.evaluate((n) => kiosk.add(['kale', 'carrots', 'pepper', 'onions'][n % 4]), i); });
await run('phone', async (k) => { await k.out('Scan Dragon fruit'); assert.ok(await k.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); }, { size: [390, 844] });
await b.close();
