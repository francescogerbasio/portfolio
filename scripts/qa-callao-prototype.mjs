// Books a ticket in the Cines Callao prototype on desktop and phone. Needs dist/ served on :4400, as in qa-fit.mjs.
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
      await p.waitForFunction((h) => location.hash === h, hash); await p.waitForTimeout(400);
      if (shots) await p.screenshot({ path: `${shots}/${name}-${hash.slice(1)}.png` });
      const bad = await p.evaluate(async (src) => { if (!window.axe) (0, eval)(src); return (await axe.run()).violations.filter((v) => /serious|critical/.test(v.impact)).flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target} ${n.failureSummary}`)); }, axe);
      assert.deepEqual(bad, [], `${name} ${hash}`);
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} ${hash}: no sideways scroll`);
    };
    const tap = (q) => p.locator(`.s:not([hidden]) ${q}`).first().click();
    const text = (q) => p.locator(`.s:not([hidden]) ${q}`).innerText();
    await p.goto('http://127.0.0.1:4400/prototypes/callao/index.html#entrada');
    await at('#inicio'); // no ticket yet, so the ticket screen isn't reachable
    await tap('.tabs [data-go="entrada"]'); assert.match(await p.locator('.toast').innerText(), /Todavía no tienes/);
    await tap('.seg [data-go="cartelera"]'); await at('#cartelera');
    await tap('[data-go="detalle"]'); await at('#detalle');
    await tap('.btn'); await at('#butacas');
    assert.equal(await p.locator('.s:not([hidden]) .btn').getAttribute('aria-disabled'), 'true');
    await tap('[data-time="22:00"]'); assert.equal(await text('[data-b="room"]'), '2'); await tap('[data-day="1"]');
    const free = await p.locator('[data-seat][aria-disabled="false"]').evaluateAll((els) => els.map((e) => e.dataset.seat));
    for (const s of free.slice(0, 5)) await tap(`[data-seat="${s}"]`);
    assert.match(await text('.btn'), /29,80/, 'the fifth seat is refused');
    await tap('[data-time="19:00"]'); await tap('[data-day="0"]');
    await tap('[data-seat="F5"]'); await tap('[data-seat="F4"]'); await tap('[data-seat="G1"]');
    assert.match(await text('[data-b="pick"]'), /Butacas F4, F5 y G1/);
    await tap('[data-seat="G1"]'); await tap('[data-seat="F1"]').catch(() => {});
    assert.equal(await text('[data-b="pick"]'), 'Fila F, butacas 4 y 5');
    if (shots) await p.screenshot({ path: `${shots}/${name}-butacas2.png` });
    await tap('.btn'); await at('#pago');
    await p.goBack(); await p.waitForFunction(() => location.hash === '#butacas'); assert.equal(await text('[data-b="pick"]'), 'Fila F, butacas 4 y 5');
    await p.locator('.s:not([hidden]) .btn').focus(); await p.keyboard.press('Enter'); await p.waitForFunction(() => location.hash === '#pago');
    await tap('[data-method="apple"]'); assert.equal(await p.locator('[data-card]:visible').count(), 0); await tap('[data-method="card"]'); await tap('[data-save]');
    assert.match(await text('.btn'), /14,90/);
    await tap('.btn'); await at('#entrada');
    assert.equal(await text('[data-b="nums"]'), '4 y 5'); assert.equal(await text('[data-b="time"]'), '19:00'); assert.equal(await text('[data-b="room"]'), '1'); assert.match(await text('[data-b="people"]'), /2 personas/);
    await tap('[data-act="wallet"]'); assert.match(await text('[data-act="wallet"]'), /Añadida/);
    await tap('[aria-label="Cerrar"]'); await at('#inicio');
    await tap('[data-pick]'); await p.waitForFunction(() => location.hash === '#butacas'); assert.equal(await p.locator('[data-time="16:00"]').getAttribute('aria-checked'), 'true');
    assert.deepEqual(errors, []);
    await p.close(); console.log('ok', name);
  }
} finally { await b.close(); }
