// QuickCheckout: stills of the prototype in public/prototypes/quickcheckout, which is the only source of the screens.
//   node design/quickcheckout/render.mjs            case study images
//   node design/quickcheckout/render.mjs --figma    also .shots/quickcheckout-figma/*.json for the Figma bridge's import_html_layers
import { chromium } from 'playwright';
import sharp from 'sharp';
import { execSync } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toLayers } from '../shared/build.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url)), app = join(root, 'public/prototypes/quickcheckout');
const images = join(root, 'public/Assets/Images/CaseStudies/QuickCheckout'), layers = join(root, '.shots/quickcheckout-figma'), figma = process.argv.includes('--figma');
if (figma) await mkdir(layers, { recursive: true });
// The prototype uses modules, which don't load from file://
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = createServer((q, r) => { const f = join(app, new URL(q.url, 'http://x').pathname); r.setHeader('content-type', type[extname(f)] ?? 'text/plain'); createReadStream(f).on('error', () => { r.statusCode = 404; r.end(); }).pipe(r); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
let exe; // undefined: Playwright's default browser
try { exe = execSync(`ls ${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null`).toString().trim().split('\n').pop() || undefined; } catch {}
const b = await chromium.launch({ executablePath: exe });

/** The Figma importer knows boxes, text and SVG: photos become SVG images with their shadow drawn in, disabled buttons get solid colors. */
async function flatten(p) {
  await p.evaluate(async () => {
    const all = (s) => [...document.querySelectorAll(s)], kiosk = document.querySelector('#kiosk'), css = (e) => getComputedStyle(e);
    const family = 'Atkinson Hyperlegible Next';
    for (const w of [400, 600, 700]) document.fonts.add(await new FontFace(family, `url(fonts/atkinson-${w}.woff2)`, { weight: String(w) }).load());
    document.body.style.fontFamily = `"${family}"`;
    all('.keys svg').forEach((e) => { e.setAttribute('height', 34); for (const k of ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']) e.setAttribute(k, css(e).getPropertyValue(k).replace('px', '')); });
    all('.qty button:disabled').forEach((e) => { e.style.cssText = 'opacity:1;color:#728a9f;border-color:#728a9f'; });
    all('.bars i').forEach((e) => { if (e.getBoundingClientRect().width < 1) e.style.visibility = 'hidden'; }); // keeps its place in the row
    all('.bars i').filter((e) => e.style.visibility).forEach((e) => { e.style.background = 'none'; });
    const pad = 48, scale = 1.5;
    const photos = all('#kiosk img').map((img) => {
      const c = css(img), w = img.offsetWidth, h = img.offsetHeight, k = Math.min(w / img.naturalWidth, h / img.naturalHeight), iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      const [px, py] = c.objectPosition.split(' ').map((v) => parseFloat(v) / 100), canvas = document.createElement('canvas'), on = canvas.getContext('2d');
      canvas.width = (w + pad * 2) * scale; canvas.height = (h + pad * 2) * scale;
      on.filter = c.filter === 'none' ? 'none' : c.filter.replace(/([\d.]+)px/g, (_, n) => `${n * scale}px`); on.globalAlpha = +c.opacity;
      on.drawImage(img, (pad + (w - iw) * px) * scale, (pad + (h - ih) * py) * scale, iw * scale, ih * scale);
      const box = document.createElement('div'), fixed = c.position === 'absolute';
      box.className = 'photo'; box.style.cssText = `position:${fixed ? 'absolute' : 'relative'};width:${w}px;height:${h}px;margin:${c.margin};${fixed ? `left:${img.offsetLeft}px;top:${img.offsetTop}px` : ''}`;
      box.innerHTML = `<svg style="position:absolute;left:${-pad}px;top:${-pad}px;stroke:none" width="${w + pad * 2}" height="${h + pad * 2}" viewBox="0 0 ${w + pad * 2} ${h + pad * 2}" fill="none"><image width="${w + pad * 2}" height="${h + pad * 2}" href="${canvas.toDataURL('image/png')}"/></svg>`;
      return [img, box, +c.zIndex || 0];
    });
    photos.sort((a, z) => a[2] - z[2]).forEach(([img, box]) => { const pile = img.parentElement; if (pile.matches('.pile')) { pile.append(box); img.remove(); } else img.replaceWith(box); });
    // Layers are painted in document order, so photos go under the text.
    const now = document.querySelector('#now'), art = now.querySelector(':scope > .photo, :scope > .pile'); if (art) now.prepend(art);
    kiosk.classList.add('s'); document.body.offsetWidth; await document.fonts.ready;
  });
  // Figma sets the big headlines slightly wider than the browser: leave them room, or they break into two lines.
  const roomy = (l) => { if (l.type === 'TEXT') l.width = Math.ceil(l.width * (l.height > l.lineHeight.value ? 1.02 : 1.08)) + 4; l.children?.forEach(roomy); return l; };
  return roomy(await p.evaluate(toLayers));
}

const basket = ['pepper', 'eggs', 'pumpkin', 'carrots', 'dragonfruit', 'zucchini'].map((id) => ({ id, qty: id === 'eggs' ? 2 : 1 }));
const screens = { // name: [state, used in the case study]
  start: [{ basket: [] }], item: [{ cur: 0, just: true }, true], quantity: [{ view: 'item', cur: 1 }], fail: [{}, true], code: [{ code: '4735', basket: basket.filter((l) => l.id !== 'pumpkin') }, true],
  removed: [{ basket: basket.slice(1), gone: { line: basket[0], at: 0 } }, true], staff: [{}], loyalty: [{}], how: [{}, true], tap: [{}], voucher: [{ paid: 800 }], coins: [{}], refused: [{}], paid: [{ view: 'done' }, true],
};
for (const [name, [state, still]] of Object.entries(screens)) {
  if (!still && !figma) continue;
  const p = await b.newPage({ viewport: { width: 1366, height: 1024 }, deviceScaleFactor: 1.5 });
  p.on('pageerror', (e) => { throw e; });
  await p.goto(`http://127.0.0.1:${server.address().port}/index.html?shot#${encodeURIComponent(JSON.stringify({ view: name, basket, ...state }))}`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(150);
  if (still) await sharp(await p.screenshot()).webp({ quality: 84 }).toFile(join(images, `${name}.webp`));
  if (figma) { await writeFile(join(layers, `${name}.json`), JSON.stringify(await flatten(p))); await p.screenshot({ path: join(layers, `${name}.png`) }); }
  await p.close(); console.log('ok', name);
}
await b.close(); server.close();
