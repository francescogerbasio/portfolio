// Shared by every design/<case>/render.mjs: turns HTML screens into .webp images, Figma layers and a clickable prototype.
//   node design/<case>/render.mjs            the case study images
//   node design/<case>/render.mjs --figma    also .shots/<case>-figma/*.json for the Figma bridge's import_html_layers
//   node design/<case>/render.mjs --proto    only public/prototypes/<case>, from the same screens plus proto.css and proto.js
import { chromium } from 'playwright';
import sharp from 'sharp';
import { execSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
let ids = 0;
/** Unique across screens: the prototype puts them all in one document. */
export const uid = (prefix) => `${prefix}${++ids}`;
export const at = (x, y, w, html, extra = '') => `<div class="a" style="left:${x}px;top:${y}px;width:${w}px;${extra}">${html}</div>`;
/** Prototype hooks: ignored in the still screens, wired up by proto.js. */
export const hot = (attr, label = '') => `data-${attr} role="button" tabindex="0"${label ? ` aria-label="${label}"` : ''}`;
/** An image cropped to exactly w x h (3x), so it survives as a plain <image> in the Figma import. */
export async function pic(path, w, h, { r = 0, focus = [0.5, 0.5], zoom = 1, clip } = {}) {
  const src = sharp(path);
  const m = await src.metadata();
  const k = Math.min(m.width / w, m.height / h) / zoom;
  const cw = Math.floor(w * k), ch = Math.floor(h * k);
  const buf = await src.extract({ left: Math.round((m.width - cw) * focus[0]), top: Math.round((m.height - ch) * focus[1]), width: cw, height: ch })
    .resize(w * 3, h * 3).jpeg({ quality: 88 }).toBuffer();
  const id = uid('c');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none"><defs><clipPath id="${id}">${clip ?? `<rect width="${w}" height="${h}" rx="${r}"/>`}</clipPath></defs><g clip-path="url(#${id})"><image width="${w}" height="${h}" href="data:image/jpeg;base64,${buf.toString('base64')}"/></g></svg>`;
}

/** Paint-ordered layer tree. The importer appends children in reverse, so each list is reversed here. */
export const toLayers = () => {
  // One layer per sentence: fold the prototype's text hooks back into their parent.
  document.querySelectorAll('span[data-b]').forEach((e) => { const p = e.parentElement; e.replaceWith(e.textContent); p.normalize(); });
  const rgb = (c) => { const [r, g, b, a = 1] = c.match(/[\d.]+/g).map(Number); return a ? { type: 'SOLID', color: { r: r / 255, g: g / 255, b: b / 255 }, opacity: a } : null; };
  const walk = (n, ox, oy) => {
    if (n.nodeType === 3) {
      if (!n.textContent.trim()) return null;
      const range = document.createRange(); range.selectNodeContents(n);
      const b = range.getBoundingClientRect(), cs = getComputedStyle(n.parentElement), lh = parseFloat(cs.lineHeight), size = parseFloat(cs.fontSize);
      const lines = Math.max(1, Math.round((b.height - size * 1.2) / lh) + 1), h = lines * lh;
      const film = !!n.parentElement.closest('.film');
      return { type: 'TEXT', name: (film ? 'film ' : '') + n.textContent.trim().slice(0, 40), characters: n.textContent.trim(), x: b.x - ox, y: b.y + b.height / 2 - h / 2 - oy, width: Math.ceil(b.width) + 2, height: h, fills: [rgb(cs.color)], fontFamily: cs.fontFamily.split(',')[0].replace(/["']/g, ''), fontWeight: Number(cs.fontWeight), fontSize: size, lineHeight: { unit: 'PIXELS', value: lh }, letterSpacing: { unit: 'PIXELS', value: parseFloat(cs.letterSpacing) || 0 }, ...(film && { textCase: 'UPPER' }), ...(cs.textDecorationLine === 'underline' && { textDecoration: 'UNDERLINE' }) };
    }
    if (n.nodeType !== 1 || n.hidden) return null;
    const b = n.getBoundingClientRect(), cs = getComputedStyle(n);
    if (n.tagName === 'svg') return { type: 'SVG', name: 'art', svg: n.outerHTML, x: b.x - ox, y: b.y - oy, width: b.width, height: b.height };
    const kids = [...n.childNodes].map((c) => walk(c, b.x, b.y)).filter(Boolean);
    const fill = rgb(cs.backgroundColor), bw = parseFloat(cs.borderTopWidth), edge = bw && parseFloat(cs.borderLeftWidth);
    if (bw && !edge) kids.unshift({ type: 'RECTANGLE', name: 'divider', x: 0, y: 0, width: b.width, height: bw, fills: [rgb(cs.borderTopColor)] });
    if (!kids.length && !fill && !edge) return null;
    return { type: 'FRAME', name: n.className || 'group', x: b.x - ox, y: b.y - oy, width: b.width, height: b.height || 1, clipsContent: cs.overflow !== 'visible', fills: fill ? [fill] : [], cornerRadius: parseFloat(cs.borderTopLeftRadius) || 0, ...(edge && { strokes: [rgb(cs.borderTopColor)], strokeWeight: bw, strokeAlign: 'INSIDE' }), children: kids.reverse() };
  };
  const s = document.querySelector('.s');
  return walk(s, 0, 0);
};


/** One page with every prototype screen. Images become shared files; shell.js and the case's proto.js add behaviour. */
async function prototype({ here, slug, screens, css, proto }) {
  const dir = join(root, 'public/prototypes', slug);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const files = new Map();
  let html = '';
  for (const [name, [foot, height]] of Object.entries(proto.layout)) html += `<section class="s" id="s-${name}" data-foot="${foot}" data-h="${height}" aria-label="${proto.titles[name]}" tabindex="-1" hidden>${await screens[name][0]()}</section>`;
  for (const uri of new Set(html.match(/data:image\/(?:jpeg|png);base64,[^"]+/g) ?? [])) {
    const file = `${files.size + 1}.webp`;
    files.set(uri, file);
    await sharp(Buffer.from(uri.split(',')[1], 'base64')).webp({ quality: 80 }).toFile(join(dir, file));
  }
  html = html.replace(/data:image\/(?:jpeg|png);base64,[^"]+/g, (u) => files.get(u)).replace(/<svg /g, '<svg aria-hidden="true" ');
  const read = (from, f) => readFile(join(from, f), 'utf8');
  const shared = join(root, 'design/shared');
  const [shell, shellCss, shellJs, ownCss, ownJs] = await Promise.all([read(shared, 'shell.html'), read(shared, 'shell.css'), read(shared, 'shell.js'), read(here, 'proto.css'), read(here, 'proto.js')]);
  const base = css.replace(/@font-face[^}]*}\n/g, '').replace(/^(\*|body) \{.*\n/gm, '');
  const fill = { css: base + shellCss + ownCss, js: shellJs + ownJs, screens: html, title: proto.title, intro: proto.intro, lang: proto.lang, slug, theme: css.match(/--page: (#\w+)/)[1] };
  await writeFile(join(dir, 'index.html'), shell.replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k]));
  console.log('ok prototype', files.size, 'images');
}

/** screens: { name: [make, lang] }. stray: words that must not appear in a screen in the prototype's language. */
export async function build({ here, slug, out, screens, stray, allow = '', proto }) {
  const css = (await readFile(join(here, 'screens.css'), 'utf8')).replaceAll('file://ROOT/', pathToFileURL(root).href);
  if (process.argv.includes('--proto')) return prototype({ here, slug, screens, css, proto });
  const page = join(tmpdir(), `${slug}-${process.pid}.html`);
  const images = join(root, 'public/Assets/Images/CaseStudies', out);
  // Any cached Playwright build will do, as in scripts/qa-fit.mjs.
  let exe; // undefined: Playwright's default browser
  try { exe = execSync(`ls ${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null`).toString().trim().split('\n').pop() || undefined; } catch {}
  const browser = await chromium.launch({ executablePath: exe });
  const p = await browser.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 });
  const figmaDir = join(root, `.shots/${slug}-figma`);
  if (process.argv.includes('--figma')) await mkdir(figmaDir, { recursive: true });
  try {
    for (const [name, [make, lang]] of Object.entries(screens)) {
      await writeFile(page, `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${css}</style><div class="s">${await make()}</div></html>`);
      await p.goto(pathToFileURL(page).href);
      await p.evaluate(() => document.fonts.ready);
      const { text, spill } = await p.evaluate(() => ({
        text: document.querySelector('.s').innerText,
        // Text wider than its own box, or crossing the right edge outside the rows that scroll sideways.
        spill: [...document.querySelectorAll('.s *')].filter((e) => !e.closest('svg') && [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())).filter((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(), o = e.getBoundingClientRect(); return b.right > o.right + 1 || (b.right > 392 && !e.closest('.chip, .day, [data-row]')); }).map((e) => e.textContent),
      }));
      assert.deepEqual(spill, [], `${name}: text overflows`);
      if (lang === proto.lang) assert.doesNotMatch(text.replaceAll(allow, ''), stray, `${name}: stray string`);
      await sharp(await p.screenshot()).webp({ quality: 86 }).toFile(join(images, `${name}.webp`));
      if (process.argv.includes('--figma')) await writeFile(join(figmaDir, `${name}.json`), JSON.stringify(await p.evaluate(toLayers)));
      console.log('ok', name);
    }
  } finally { await browser.close(); await rm(page, { force: true }); }
}
