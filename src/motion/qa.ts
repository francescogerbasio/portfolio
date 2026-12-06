// Site-wide QA pass: every [data-qa] element shows its string key, real length and rendered size.
import { gsap } from 'gsap';
import { onPage } from '../engine';

const KEY = 'qa-mode';
const label = (el: HTMLElement) => {
  const cs = getComputedStyle(el);
  const text = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
  return `${el.dataset.qa} · ${text.length} chars · ${Math.round(parseFloat(cs.fontSize))}px · en-US ✓`;
};

export function qaMode() {
  const html = document.documentElement;
  const read = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };
  // ClientRouter swaps <html> attributes: restore the mode before paint.
  document.addEventListener('astro:after-swap', () => html.classList.toggle('qa', read()));

  onPage(() => {
    const annotate = () => document.querySelectorAll<HTMLElement>('[data-qa]').forEach((el) => { el.dataset.qaLabel = label(el); });
    const btns = [...document.querySelectorAll<HTMLButtonElement>('[data-qa-toggle]')];
    const sync = () => {
      const on = html.classList.contains('qa');
      btns.forEach((b) => b.setAttribute('aria-pressed', String(on)));
      if (on) annotate();
    };
    const toggle = () => {
      const on = !html.classList.contains('qa');
      html.classList.toggle('qa', on);
      try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch {}
      sync();
    };
    btns.forEach((b) => b.addEventListener('click', toggle));
    let alive = true;
    document.fonts.ready.then(() => alive && sync());
    let resizeCall: gsap.core.Tween | undefined;
    const onResize = () => { resizeCall?.kill(); resizeCall = gsap.delayedCall(0.15, sync); };
    addEventListener('resize', onResize);
    sync();
    return () => { alive = false; resizeCall?.kill(); removeEventListener('resize', onResize); };
  });
}
