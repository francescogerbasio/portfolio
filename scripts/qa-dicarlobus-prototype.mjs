// Books a ticket and buys a pass in the Dicarlobus prototype on desktop and phone. Needs dist/ served on :4400, as in qa-fit.mjs.
// Pass a folder to also save a screenshot of every step.
import { chromium } from 'playwright';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

let exe;
try { exe = execSync(`ls ${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null`).toString().trim().split('\n').pop() || undefined; } catch {}
const axe = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const shots = process.argv[2];
const b = await chromium.launch({ executablePath: exe });
try {
  for (const [name, options] of [['desktop', { viewport: { width: 1440, height: 900 } }], ['phone', { viewport: { width: 390, height: 664 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }], ['small', { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' }]]) {
    const p = await b.newPage(options), errors = [];
    p.on('pageerror', (e) => errors.push(e.message)); p.on('requestfailed', (r) => errors.push(r.url())); p.on('response', (r) => r.status() >= 400 && errors.push(r.url()));
    const at = async (hash) => {
      await p.waitForFunction((h) => location.hash === h, hash); await p.waitForTimeout(1000);
      if (shots) await p.screenshot({ path: `${shots}/${name}-${hash.slice(1)}.png` });
      const bad = await p.evaluate(async (src) => { if (!window.axe) (0, eval)(src); return (await axe.run()).violations.filter((v) => /serious|critical/.test(v.impact)).flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target} ${n.failureSummary}`)); }, axe);
      assert.deepEqual(bad, [], `${name} ${hash}`);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} ${hash}: no sideways scroll`);
    };
    const tap = (q) => p.locator(`.s:not([hidden]) ${q}`).first().click();
    const text = (q) => p.locator(`.s:not([hidden]) ${q}`).innerText();
    await p.goto('http://127.0.0.1:4400/prototypes/dicarlobus/index.html#biglietto');
    await at('#prenota'); // no ticket yet, so the ticket screen isn't reachable
    await tap('.tabs [data-act="mine"]'); assert.match(await p.locator('.toast').innerText(), /Non hai ancora/);
    await tap('[data-act="swap"]'); assert.equal(await text('.h[data-b="from"]'), 'Fiumicino'); await tap('[data-act="swap"]');
    for (let i = 0; i < 2; i++) await tap('[data-act="more"]');
    assert.equal(await text('[data-b="people"]'), '4 adulti'); assert.equal(await p.locator('[data-act="more"]').getAttribute('aria-disabled'), 'true');
    await tap('[data-act="less"]'); await tap('.btn'); await at('#corse');
    await tap('[data-day="17"]'); assert.match(await text('[data-trip="0"]'), /15,90/);
    await tap('[data-trip="3"]'); await at('#conferma');
    assert.equal(await text('[data-b="total"]'), '47,70 €'); assert.equal(await text('[data-b="dep"]'), '10:15'); assert.equal(await text('[data-b="others"]'), 'Marco Bianchi, Anna');
    await tap('[data-method="card"]'); assert.equal(await text('.btn'), 'Paga con carta');
    await p.goBack(); await p.waitForFunction(() => location.hash === '#corse'); await tap('[data-trip="3"]'); await p.waitForFunction(() => location.hash === '#conferma');
    await p.locator('.s:not([hidden]) .btn').focus(); await p.keyboard.press('Enter'); await at('#biglietto');
    assert.equal(await text('[data-b="dateShort"]'), 'Gio 17 set'); assert.equal(await text('[data-b="people"]'), '3 adulti'); assert.equal(await text('[data-b="arr"]'), '13:40');
    await tap('[data-act="wallet"]'); await tap('[aria-label="Chiudi"]'); await at('#prenota');
    await tap('.seg [data-go="abbonamenti"]'); await at('#abbonamenti');
    await tap('[data-go="orario"]'); await at('#orario');
    for (const run of [0, 1, 2, 3, 4]) { await tap(`[data-run="${run}"]`); assert.equal(await p.locator('[data-line]:not([hidden])').count(), 1); }
    await tap('[data-run="2"]'); assert.match(await text('[data-line="2"]'), /Vasto, zona 167\s+08:05/);
    await p.locator('.s:not([hidden]) .scroll').evaluate((e) => e.scrollTo(0, 9999));
    if (shots) await p.screenshot({ path: `${shots}/${name}-orario2.png` });
    await tap('.btn'); await p.waitForFunction(() => location.hash === '#abbonamenti');
    await tap('[data-pass="week"]'); assert.match(await text('.btn'), /10,20/);
    await tap('.btn'); await at('#tessera'); assert.match(await text('[data-b="passName"]'), /Settimanale/);
    await tap('[aria-label="Chiudi"]'); await tap('.tabs [data-act="mine"]'); await p.waitForFunction(() => location.hash === '#tessera');
    assert.deepEqual(errors, []);
    await p.close(); console.log('ok', name);
  }
} finally { await b.close(); }
