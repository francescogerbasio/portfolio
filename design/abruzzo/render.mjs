// Abruzzo Experience: stills of the prototype in public/prototypes/abruzzo, which is the only source of the screens.
//   node design/abruzzo/render.mjs            case study images
//   node design/abruzzo/render.mjs --figma    also .shots/abruzzo-figma/*.json for the Figma bridge's import_html_layers
import { chromium } from 'playwright';
import sharp from 'sharp';
import { execSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { toLayers } from '../shared/build.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const app = join(root, 'public/prototypes/abruzzo'), images = join(root, 'public/Assets/Images/CaseStudies/Abruzzo'), layers = join(root, '.shots/abruzzo-figma');
const figma = process.argv.includes('--figma');
if (figma) await mkdir(layers, { recursive: true });
let exe; // undefined: Playwright's default browser
try { exe = execSync(`ls ${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null`).toString().trim().split('\n').pop() || undefined; } catch {}
const b = await chromium.launch({ executablePath: exe });

/** The Figma importer knows boxes, text and SVG, so photos, fields, slanted bands, ticks and bottom lines become those first. */
async function flatten(p) {
  const photos = await p.evaluate(() => [...document.querySelectorAll('img')].map((e) => ({ file: e.getAttribute('src'), w: Math.round(e.offsetWidth), h: Math.round(e.offsetHeight), r: parseFloat(getComputedStyle(e).borderRadius), m: getComputedStyle(e).margin, y: parseFloat(getComputedStyle(e).objectPosition.split(' ')[1]) / 100 })));
  const uris = await Promise.all(photos.map(async ({ file, w, h, y }) => {
    const m = await sharp(join(app, file)).metadata(), k = Math.min(m.width / w, m.height / h), cw = Math.floor(w * k), ch = Math.floor(h * k);
    const buf = await sharp(join(app, file)).extract({ left: Math.round((m.width - cw) / 2), top: Math.round((m.height - ch) * y), width: cw, height: ch }).resize(w * 2, h * 2).jpeg({ quality: 86 }).toBuffer();
    return `data:image/jpeg;base64,${buf.toString('base64')}`;
  }));
  // Figma has SF Pro without the system font's own tracking: lay the text out with the same file.
  await p.addStyleTag({ content: "@font-face { font-family: 'SF Pro'; src: url('file:///System/Library/Fonts/SFNS.ttf'); font-weight: 1 1000; }" });
  await p.evaluate(({ photos, uris }) => {
    const css = (e) => getComputedStyle(e), box = (e) => e.getBoundingClientRect(), all = (s) => [...document.querySelectorAll(s)];
    document.body.style.fontFamily = '"SF Pro", system-ui';
    all('.sr, script').forEach((e) => e.remove());
    all('svg, svg *').forEach((e) => { const c = css(e); for (const k of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']) e.setAttribute(k, c.getPropertyValue(k).replace('px', '')); });
    // Selected looks depend on the inputs removed below, so pin them first.
    all('.chip, .flag > *').forEach((e) => { const c = css(e); e.style.color = c.color; e.style.backgroundColor = c.backgroundColor; e.style.borderColor = c.borderColor; });
    all('.flag').forEach((f) => {
      const o = box(f), fill = [...f.children].map((c, i) => { const r = box(c), x = r.x - o.x - 1, l = i ? 26 : 0, t = i < 2 ? 26 : 0; const d = `M${x + l} 0H${x + r.width}L${x + r.width - t} ${r.height}H${x}Z`, bg = css(c).backgroundColor; return `<path d="${d}" fill="${bg}" style="stroke:none;fill:${bg}"/>`; }).join('');
      const w = o.width - 2, h = o.height - 2;
      f.insertAdjacentHTML('afterbegin', `<svg style="position:absolute;left:0;top:0" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${fill}</svg>`);
      f.style.position = 'relative';
    });
    all('.flag > button, .flag > label').forEach((c) => { c.style.position = 'relative'; c.style.background = 'none'; c.style.clipPath = 'none'; });
    all('.flag [aria-pressed=true] b, .flag label:has(:checked) span, .chip:has(:checked) span').forEach((e) => { e.textContent = `✓ ${e.textContent}`; });
    document.head.insertAdjacentHTML('beforeend', '<style>b::before,span::before{content:none!important}</style>');
    all('.cal [aria-pressed=true]').forEach((e) => { e.style.boxShadow = 'none'; e.style.border = '2px solid var(--ink)'; });
    all('.chip input, .flag input').forEach((e) => e.remove());
    all('input, textarea').forEach((e) => {
      const d = document.createElement('div'), c = css(e), r = box(e);
      d.textContent = e.type === 'date' && e.value ? e.value.split('-').reverse().join('/') : e.value || e.placeholder;
      d.style.cssText = `width:${r.width}px;height:${r.height}px;border:1px solid ${c.borderColor};border-radius:12px;padding:12px 14px;color:${e.value ? c.color : 'var(--soft)'}`;
      e.replaceWith(d);
    });
    all('li, dl > div').forEach((e) => { e.style.position = 'relative'; const l = document.createElement('div'); l.className = 'line'; l.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:1px;padding:0;border:0;background:var(--line)'; e.append(l); });
    all('img').forEach((e, i) => { const { w, h, r, m } = photos[i]; e.outerHTML = `<svg style="margin:${m};flex:none" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none"><defs><clipPath id="c${i}"><rect width="${w}" height="${h}" rx="${r}"/></clipPath></defs><g clip-path="url(#c${i})"><image width="${w}" height="${h}" href="${uris[i]}"/></g></svg>`; });
    const d = document.querySelector('dialog[open]');
    if (d) { const s = document.createElement('div'); s.className = 'dim'; s.style.cssText = 'position:absolute;inset:0;background:rgb(0 0 0 / .53)'; d.before(s); }
    document.querySelector('#app').classList.add('s');
  }, { photos, uris });
  await p.evaluate(async () => { document.body.offsetWidth; await document.fonts.ready; });
  return p.evaluate(toLayers);
}
async function screen(name, hash, { still = true, act } = {}) {
  const p = await b.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, locale: 'it-IT' });
  p.on('pageerror', (e) => { throw e; });
  await p.goto(`${pathToFileURL(join(app, 'index.html'))}?shot#/${hash}`, { waitUntil: 'networkidle' });
  await act?.(p);
  await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(150);
  if (still) await sharp(await p.screenshot()).webp({ quality: 86 }).toFile(join(images, `${name}.webp`));
  if (figma) await writeFile(join(layers, `${name}.json`), JSON.stringify(await flatten(p)));
  if (figma) await p.screenshot({ path: join(layers, `${name}.png`) });
  await p.close(); console.log('ok', name);
}
await screen('benvenuto', 'benvenuto');
await screen('eventi', 'eventi');
await screen('calendario', 'eventi', { act: (p) => p.locator('[data-cal]').click() });
await screen('dettaglio', 'e/altino');
await screen('esperienze', 'esperienze');
await screen('pubblica', 'pubblica', { act: async (p) => { await p.fill('#name', 'Cena in piazza'); await p.fill('#town', 'Vasto'); await p.check('[value=mare]'); await p.fill('#date', '2024-08-25'); await p.fill('#time', '20:00'); } });
if (figma) {
  await screen('salvati', 'salvati', { still: false });
  await screen('cerca', 'cerca', { still: false, act: (p) => p.fill('#s', 'aquila') });
  await screen('profilo', 'profilo', { still: false });
}
await b.close();
