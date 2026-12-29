// Dicarlobus: stills of the prototype in public/prototypes/dicarlobus, which is the only source of the screens.
//   node design/dicarlobus/render.mjs            case study images
//   node design/dicarlobus/render.mjs --figma    also .shots/dicarlobus-figma/*.json for the Figma bridge's import_html_layers
import { chromium } from 'playwright';
import sharp from 'sharp';
import { execSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { toLayers } from '../shared/build.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const app = join(root, 'public/prototypes/dicarlobus'), images = join(root, 'public/Assets/Images/CaseStudies/Dicarlobus'), layers = join(root, '.shots/dicarlobus-figma');
const figma = process.argv.includes('--figma');
if (figma) await mkdir(layers, { recursive: true });
let exe; // undefined: Playwright's default browser
try { exe = execSync(`ls ${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null`).toString().trim().split('\n').pop() || undefined; } catch {}
const b = await chromium.launch({ executablePath: exe });
const logo = `data:image/png;base64,${(await sharp(join(app, 'img/wordmark.webp')).png().toBuffer()).toString('base64')}`, qr = await readFile(join(app, 'img/qr.svg'), 'utf8');

/** The Figma importer knows boxes, text and SVG, so fields, tabs, bars and bottom lines become those first. */
async function flatten(p) {
  // Figma has SF Pro without the system font's own tracking: lay the text out with the same file.
  await p.addStyleTag({ content: "@font-face { font-family: 'SF Pro'; src: url('file:///System/Library/Fonts/SFNS.ttf'); font-weight: 1 1000; }" });
  await p.evaluate(({ logo, qr }) => {
    const css = (e) => getComputedStyle(e), box = (e) => e.getBoundingClientRect(), all = (s) => [...document.querySelectorAll(s)];
    document.body.style.fontFamily = '"SF Pro", system-ui';
    all('.sr, script').forEach((e) => e.remove());
    all('svg, svg *').forEach((e) => { const c = css(e); for (const k of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']) e.setAttribute(k, c.getPropertyValue(k).replace('px', '')); });
    const bar = (e, style) => { e.style.position = 'relative'; const l = document.createElement('div'); l.className = 'line'; l.style.cssText = `position:absolute;padding:0;margin:0;border:0;${style}`; e.append(l); };
    all('.kind [aria-pressed=false]').forEach((e) => {
      const { width: w, height: h } = box(e), c = css(e), d = e.matches(':first-child') ? `M0 .75H${w - 16}a15.25 15.25 0 0115.25 15.25V${h - 16}a15.25 15.25 0 01-15.25 15.25H0` : `M${w} .75H16A15.250 15.250 0 00.75 16V${h - 16}A15.250 15.250 0 0016 ${h - .75}H${w}`;
      const svg = `<svg style="position:absolute;left:0;top:0;fill:none;stroke:none" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none"><path d="${d}" fill="${c.backgroundColor}" stroke="#14161C" stroke-width="1.5" style="fill:${c.backgroundColor};stroke:#14161C;stroke-width:1.5"/></svg>`;
      const pad = c.paddingLeft; e.style.cssText = `position:relative;background:none;border:0;padding:9.5px ${pad} 9.5px ${e.matches(':first-child') ? pad : '17.5px'}`; e.insertAdjacentHTML('afterbegin', svg); e.querySelector('span').style.position = 'relative';
    });
    all('.opt input').forEach((e) => { const on = e.checked; e.outerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" style="stroke:none"><circle cx="12" cy="12" r="11" fill="none" stroke="${on ? '#14161C' : '#7B828D'}" stroke-width="1.5" style="stroke:${on ? '#14161C' : '#7B828D'};stroke-width:1.5"/>${on ? '<circle cx="12" cy="12" r="6.500" fill="#14161C" style="fill:#14161C"/>' : ''}</svg>`; });
    all('input').forEach((e) => { const d = document.createElement('div'), r = box(e); d.textContent = e.value; d.style.cssText = `width:${r.width}px;height:${r.height}px;border:1px solid var(--edge);border-radius:12px;padding:12px 14px`; e.replaceWith(d); });
    all('.opt').forEach((e) => bar(e, 'left:12px;right:0;bottom:0;height:1px;background:var(--line)'));
    all('.mine > a').forEach((e) => bar(e, `left:0;top:12px;bottom:12px;width:6px;border-radius:3px;background:var(--${e.parentElement.matches('.b') ? 'blue' : 'orange'})`));
    all('#app *').filter((e) => !e.closest('svg') && parseFloat(css(e).borderBottomWidth) && !parseFloat(css(e).borderTopWidth)).forEach((e) => { const c = css(e), w = c.borderBottomWidth, k = c.borderBottomColor; if (css(e).display === 'inline') e.style.display = 'inline-block'; e.style.borderBottomColor = 'transparent'; bar(e, `left:0;right:0;bottom:-${w};height:${w};background:${k}`); });
    document.head.insertAdjacentHTML('beforeend', '<style>.opt::after,.mine>a::before{content:none!important}</style>');
    all('h1 img').forEach((e) => { e.outerHTML = `<svg width="259" height="30" viewBox="0 0 259 30" fill="none"><image width="259" height="30" href="${logo}"/></svg>`; });
    all('.qr img').forEach((e) => { e.outerHTML = qr.replace('<svg ', '<svg width="204" height="204" style="margin:14px auto 28px;stroke:none" '); });
    const d = document.querySelector('dialog[open]');
    if (d) { const s = document.createElement('div'); s.className = 'dim'; s.style.cssText = 'position:absolute;inset:0;background:rgb(0 0 0 / .53)'; d.before(s); }
    document.querySelector('#app').classList.add('s');
  }, { logo, qr });
  await p.evaluate(async () => { document.body.offsetWidth; await document.fonts.ready; });
  return p.evaluate(toLayers);
}

const who = { name: 'Anna Rossi', email: 'anna@example.com' }, from = '2026-12-29';
const trip = { id: '42', code: 'DEMO 042', who: who.name, mode: 'o', route: ['pescara', 'fiumicino'], from, dep: '10:15', arr: '13:40', n: 1 };
const pass = { id: '43', code: 'DEMO 043', who: who.name, mode: 'b', route: ['castiglione', 'castelguidone'], name: 'Mensile', from, until: '2027-01-28' };
async function screen(name, hash, { still = false, mode = 'o', items = [], click } = {}) {
  if (!still && !figma) return;
  const ctx = await b.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, locale: 'it-IT' }), p = await ctx.newPage();
  p.on('pageerror', (e) => { throw e; });
  await p.addInitScript((s) => sessionStorage.setItem('dicarlobus', s), JSON.stringify({ mode, o: trip.route, b: pass.route, day: from, n: 1, pass: 'mensile', from, who, items, count: 43 }));
  await p.goto(`${pathToFileURL(join(app, 'index.html'))}?shot#/${hash}`, { waitUntil: 'networkidle' });
  if (click) await p.click(click);
  await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(150);
  if (still) await sharp(await p.screenshot()).webp({ quality: 86 }).toFile(join(images, `${name}.webp`));
  if (figma) { await p.screenshot({ path: join(layers, `${name}-real.png`) }); await writeFile(join(layers, `${name}.json`), JSON.stringify(await flatten(p))); await p.screenshot({ path: join(layers, `${name}.png`) }); }
  await ctx.close(); console.log('ok', name);
}
const blue = { mode: 'b' };
await screen('prenota', 'prenota', { still: true });
await screen('fermata', 'fermata/a');
await screen('calendario', 'prenota', { click: '[data-cal]' });
await screen('acquista', `acquista/${from}/10:15`);
await screen('biglietto', 't/42', { still: true, items: [trip] });
await screen('cambia', 'cambia/42', { still: true, items: [trip] });
await screen('abbonamenti', 'prenota', { ...blue, still: true });
await screen('orario', 'orario', { ...blue, still: true });
await screen('scegli', 'abbonamento', { ...blue, still: true });
await screen('tessera', 't/43', { ...blue, items: [pass] });
await screen('viaggi', 'viaggi', { items: [trip, pass] });
await screen('profilo', 'profilo');
await b.close();
