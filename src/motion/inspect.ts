// The inspector lens on every page head ([data-inspect]): a QA twin of the header is built from
// the live DOM (same classes, so identical layout), annotated with each text's real key, size and
// length, and revealed through a circle that follows the pointer, or drifts when it is still.
// Touch and reduced motion: off (the header QA pass toggle still annotates everything).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onPage, isTouch, prefersReducedMotion, ease } from '../engine';
import { headerLens } from './headerLens';

const TEXT = 'h1, h2, h3, p, dd, [data-qa]';
const COPY = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'marginTop', 'marginBottom', 'marginLeft', 'maxWidth', 'textIndent', 'textWrap', 'gridColumn'] as const;

/** Build the twin from the live header: same classes (same layout), headings as styled divs (one h1 per page). */
function twinOf(host: HTMLElement) {
  const clone = host.cloneNode(true) as HTMLElement;
  // The twin lives inside the host: a div root, so a <header> host doesn't nest a second header.
  const twin = document.createElement('div');
  for (const a of clone.attributes) twin.setAttribute(a.name, a.value);
  twin.append(...clone.childNodes);
  twin.removeAttribute('style'); // the host's lens vars must inherit, not be frozen on the copy
  const orig = [...host.querySelectorAll<HTMLElement>('*')];
  const copy = [...twin.querySelectorAll<HTMLElement>('*')];
  orig.forEach((el, i) => {
    let t = copy[i];
    t.removeAttribute('style'); // drop reveal/intro inline states: the twin is always the finished frame
    if (el.closest('[aria-hidden="true"]') && !el.hasAttribute('data-split')) return;
    if (el.matches('[data-split]')) t.textContent = el.getAttribute('aria-label') || el.textContent;
    if (/^H[1-6]$/.test(el.tagName)) {
      const d = document.createElement('div');
      d.className = t.className;
      d.append(...t.childNodes);
      const cs = getComputedStyle(el);
      COPY.forEach((k) => { (d.style as any)[k] = cs[k]; });
      t.replaceWith(d);
      copy[i] = t = d;
    }
    if (el.matches(TEXT) && !el.closest('.qa-tag')) {
      const cs = getComputedStyle(el);
      const text = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
      if (text) {
        const tag = document.createElement('span');
        tag.className = 'qa-tag mono';
        tag.textContent = `${el.dataset.qa || el.tagName} · ${Math.round(parseFloat(cs.fontSize))}px · ${text.length} chars · en-US ✓`;
        t.style.position = 'relative';
        t.append(tag);
      }
    }
  });
  twin.classList.add('inspect-twin');
  twin.setAttribute('aria-hidden', 'true');
  twin.setAttribute('inert', '');
  twin.removeAttribute('data-inspect');
  twin.querySelectorAll<HTMLElement>('*').forEach((el) => {
    el.removeAttribute('id');
    ['data-split', 'data-reveal', 'data-intro', 'data-delay', 'data-qa', 'data-qa-label', 'aria-label', 'aria-hidden'].forEach((a) => el.removeAttribute(a));
  });
  const cols = document.createElement('div');
  cols.className = 'qa-cols';
  cols.innerHTML = '<span></span>'.repeat(12);
  twin.prepend(cols);
  return twin;
}

export const inspect = () => onPage(({ intro }) => {
  if (isTouch() || prefersReducedMotion()) return;
  const off: (() => void)[] = [];
  const hosts = [...document.querySelectorAll<HTMLElement>('[data-inspect]')];
  if (!hosts.length) return;
  const header = headerLens();
  off.push(() => header.destroy());
  hosts.forEach((host) => {
    let twin = twinOf(host);
    host.append(twin);
    const ring = document.createElement('div');
    ring.className = 'lens lens--sm';
    ring.setAttribute('aria-hidden', 'true');
    ring.innerHTML = '<span class="mono">QA</span>';
    host.append(ring);
    const box = { w: 0, h: 0, left: 0, top: 0 };
    const measure = () => {
      const r = host.getBoundingClientRect();
      box.w = host.clientWidth; box.h = host.clientHeight; box.left = r.left; box.top = r.top + scrollY;
    };
    measure();
    let alive = true;
    const sync = () => {
      if (!alive) return;
      twin.remove(); ring.remove(); twin = twinOf(host); host.append(twin, ring);
      measure();
    };
    document.fonts.ready.then(sync);
    let resizeCall: gsap.core.Tween | undefined;
    const onResize = () => { resizeCall?.kill(); resizeCall = gsap.delayedCall(0.15, sync); };
    addEventListener('resize', onResize);

    const R = () => Math.min(Math.max(box.w * 0.09, 80), 150);
    const pos = { x: box.w * 0.3, y: box.h * 0.55 };
    const target = { ...pos };
    const size = { r: 0 };
    let pointerIn = false, last = -10;
    const move = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      target.x = e.clientX - r.left; target.y = e.clientY - r.top; pointerIn = true; last = gsap.ticker.time;
    };
    const leave = () => { pointerIn = false; };
    host.addEventListener('pointermove', move);
    host.addEventListener('pointerleave', leave);
    const tick = () => {
      const t = gsap.ticker.time;
      const idle = !pointerIn || t - last > 2.5;
      if (idle) {
        target.x = box.w * (0.42 + Math.sin(t * 0.27) * 0.3);
        target.y = box.h * (0.58 + Math.sin(t * 0.41 + 0.8) * 0.18);
      }
      const k = 1 - Math.pow(idle ? 0.975 : 0.82, gsap.ticker.deltaRatio());
      pos.x += (target.x - pos.x) * k; pos.y += (target.y - pos.y) * k;
      host.style.setProperty('--lx', `${pos.x}px`);
      host.style.setProperty('--ly', `${pos.y}px`);
      host.style.setProperty('--lr', `${size.r}px`);
      header.set(pos.x + box.left, pos.y + box.top - scrollY, size.r);
      gsap.set(ring, { x: pos.x, y: pos.y, scale: size.r / R(), autoAlpha: size.r > 4 ? 1 : 0 });
    };
    // Arrive only once the head's own text has finished animating in, so the twin never shows
    // finished copy over text still moving. The intro timeline only holds the callbacks that start
    // those tweens (it completes the instant it plays), so wait on the tweens themselves.
    // Polled rather than awaited: a font load or resize can re-split the title mid-intro (killing
    // its tween and starting a new one), and a killed tween's promise never settles.
    const settling = (t: gsap.core.Animation) => !t.paused() && t.repeat() >= 0 && t.totalProgress() < 1;
    let growTween: gsap.core.Tween | undefined;
    let poll: gsap.core.Tween | undefined;
    const check = () => {
      if (!alive) return;
      if (gsap.getTweensOf([host, ...host.querySelectorAll('*')]).some(settling)) { poll = gsap.delayedCall(0.1, check); return; }
      growTween = gsap.to(size, { r: R(), duration: 1.1, ease: ease.out, delay: 0.3 });
    };
    intro.then(() => { if (alive) poll = gsap.delayedCall(0.05, check); });
    const st = ScrollTrigger.create({ trigger: host, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? gsap.ticker.add(tick) : gsap.ticker.remove(tick)) });
    if (st.isActive) gsap.ticker.add(tick);
    off.push(() => {
      gsap.ticker.remove(tick);
      alive = false; resizeCall?.kill(); poll?.kill(); growTween?.kill();
      removeEventListener('resize', onResize);
      twin.remove(); ring.remove();
    });
  });
  return () => off.forEach((f) => f());
});
