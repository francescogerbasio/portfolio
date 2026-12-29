// QA: every page x 5 widths x motion on/off. Flags elements past the viewport edge and text clipped by
// its own box (body overflow-x: clip hides these from scrollWidth checks). Needs a server on :4400
// serving dist/ (npm run build, then node <awwwards>/scripts/serve.mjs dist --port 4400).
import { chromium } from 'playwright';
import { execSync } from 'node:child_process';
// Local macOS cache build when present; otherwise Playwright's default browser.
let exe;
try { exe = execSync(`ls ${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null`).toString().trim().split('\n').pop() || undefined; } catch {}
const pages = ['/', '/about.html', '/career.html', '/fun.html', '/404.html', '/work/callao.html', '/work/abruzzo.html', '/work/dicarlobus.html', '/work/quickcheckout.html', '/work/jobsearch.html'];
const b = await chromium.launch({ executablePath: exe });
let bad = 0;
for (const motion of ['reduce', 'no-preference']) for (const w of [1920, 1440, 1024, 768, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, reducedMotion: motion });
  await p.addInitScript(() => sessionStorage.setItem('qa-seen', '1'));
  for (const url of pages) {
    await p.goto('http://127.0.0.1:4400' + url, { waitUntil: 'load' });
    await p.waitForTimeout(motion === 'reduce' ? 500 : 3000);
    const issues = await p.evaluate(() => {
      const out = [];
      const vw = document.documentElement.clientWidth;
      const skip = (el) => el.closest('[aria-hidden="true"], .hero__qa, .preview, dialog:not([open]), [hidden], .menu, .sr-only, .skip-link') || [...function* () { for (let n = el.parentElement; n; n = n.parentElement) yield n; }()].some((n) => /auto|scroll/.test(getComputedStyle(n).overflowX) && n !== document.documentElement && n !== document.body);
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || skip(el)) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.opacity === '0') continue;
        if (r.right > vw + 1 || r.left < -1) out.push(`past edge ${Math.round(r.left)}..${Math.round(r.right)} of ${vw}: <${el.tagName.toLowerCase()} class="${el.className}"> "${(el.textContent || '').trim().slice(0, 30)}"`);
        const clips = /hidden|clip/.test(cs.overflow + cs.overflowX + cs.overflowY);
        const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (clips && hasText && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) out.push(`text clipped: <${el.tagName.toLowerCase()} class="${el.className}"> "${el.textContent.trim().slice(0, 30)}" ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`);
      }
      return [...new Set(out)].slice(0, 8);
    });
    if (issues.length) { bad += issues.length; console.log(`[${motion} ${w}] ${url}\n  ` + issues.join('\n  ')); }
  }
  await p.close();
}
await b.close();
console.log(bad ? `${bad} issues` : 'fit: 0 issues');
if (bad) process.exitCode = 1;
