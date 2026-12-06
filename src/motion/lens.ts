// The signature: an inspector lens over the hero shows the QA layer underneath the interface.
// One driver: a lens position + radius on the gsap ticker. Inputs: pointer (desktop),
// an idle Lissajous path (still pointer, touch), and the Inspect toggle (full reveal).
// Reduced motion: no lens; the toggle reveals the layer without movement.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onPage, isTouch, prefersReducedMotion, ease } from '../engine';

const lum = (hex: string) => {
  const c = hex.replace('#', '').match(/../g)!.map((h) => {
    const v = parseInt(h, 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

/** Fill the QA layer with real measurements of the rendered surface. */
function measure(stage: HTMLElement) {
  const root = getComputedStyle(document.documentElement);
  stage.querySelectorAll<HTMLElement>('[data-m]').forEach((el) => {
    const [kind, sel] = el.dataset.m!.split(':');
    const t = sel ? stage.querySelector<HTMLElement>(sel) : null;
    const cs = t ? getComputedStyle(t) : null;
    let v = '';
    if (kind === 'size' && cs) v = `${Math.round(parseFloat(cs.fontSize))}px / ${(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) || 0).toFixed(2)}`;
    if (kind === 'chars' && t) v = `${(t.dataset.text || t.firstChild?.textContent || t.textContent || '').trim().length} chars`;
    if (kind === 'track' && cs) v = `${(parseFloat(cs.letterSpacing) / parseFloat(cs.fontSize)).toFixed(3)}em`;
    if (kind === 'w' && t) v = `${Math.round(t.getBoundingClientRect().width)}px`;
    if (kind === 'gutter' && t) v = `${Math.round(parseFloat(getComputedStyle(t).paddingLeft))}px`;
    if (kind === 'contrast') {
      const a = lum(root.getPropertyValue('--c-ink').trim()); const b = lum(root.getPropertyValue('--c-ground').trim());
      v = `${((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(1)}:1`;
    }
    if (v) el.textContent = v;
  });
}

export const lens = () => onPage(() => {
  const stage = document.querySelector<HTMLElement>('[data-lens-stage]');
  if (!stage) return;
  const ring = stage.querySelector<HTMLElement>('[data-lens-ring]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-lens-toggle]');
  const reduced = prefersReducedMotion();
  const touch = isTouch();

  const remeasure = () => measure(stage);
  document.fonts.ready.then(remeasure);
  addEventListener('resize', remeasure);

  let full = false;
  const diag = () => Math.hypot(stage.clientWidth, stage.clientHeight);
  const R = () => Math.min(Math.max(stage.clientWidth * 0.13, 96), 210);
  const setVars = (x: number, y: number, r: number) => {
    stage.style.setProperty('--lx', `${x}px`);
    stage.style.setProperty('--ly', `${y}px`);
    stage.style.setProperty('--lr', `${r}px`);
    if (ring) gsap.set(ring, { x, y, scale: Math.min(r / R(), 1.0001), autoAlpha: full || r < 4 ? 0 : 1 });
  };

  const setFull = (on: boolean) => {
    full = on;
    toggle?.setAttribute('aria-pressed', String(on));
    stage.classList.toggle('is-full', on);
    document.documentElement.classList.toggle('frame-dark', on);
    if (reduced) setVars(stage.clientWidth / 2, stage.clientHeight / 2, on ? diag() : 0);
  };
  const onToggle = () => setFull(!full);
  toggle?.addEventListener('click', onToggle);

  // Touch: no roaming lens over the headline; Inspect floods the whole QA layer instead.
  if (reduced || touch) {
    setVars(0, 0, 0);
    if (touch && !reduced) {
      const flood = { r: 0 };
      const onTouchToggle = () => gsap.to(flood, { r: full ? diag() : 0, duration: 0.9, ease: ease.inOut,
        onUpdate: () => setVars(stage.clientWidth / 2, stage.clientHeight * 0.4, flood.r) });
      toggle?.addEventListener('click', onTouchToggle);
      return () => { removeEventListener('resize', remeasure); toggle?.removeEventListener('click', onToggle); toggle?.removeEventListener('click', onTouchToggle); };
    }
    return () => { removeEventListener('resize', remeasure); toggle?.removeEventListener('click', onToggle); };
  }

  // Start over "Gerbasio": the first frame after the loader is the screenshot frame.
  const anchor = stage.querySelector<HTMLElement>('[data-lens-anchor]');
  const home = () => {
    const s = stage.getBoundingClientRect();
    const a = anchor?.getBoundingClientRect();
    return a ? { x: a.left - s.left + a.width * 0.62, y: a.top - s.top + a.height * 0.5 } : { x: s.width * 0.6, y: s.height * 0.6 };
  };
  const pos = home();
  const target = { ...pos };
  const size = { r: 0 };
  let lastMove = -10;
  let pointerIn = false;

  const move = (e: PointerEvent) => {
    if (touch) return;
    const s = stage.getBoundingClientRect();
    target.x = e.clientX - s.left; target.y = e.clientY - s.top;
    lastMove = gsap.ticker.time; pointerIn = true;
  };
  const leaveStage = () => { pointerIn = false; };
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerleave', leaveStage);

  const tick = () => {
    const t = gsap.ticker.time;
    const idle = touch || !pointerIn || t - lastMove > 2.5;
    if (idle) {
      // Idle: the inspector keeps checking the name on a slow, readable path.
      const h = home();
      target.x = h.x + Math.sin(t * 0.32) * stage.clientWidth * 0.28 - stage.clientWidth * 0.08;
      target.y = h.y + Math.sin(t * 0.47 + 1.2) * stage.clientHeight * 0.16;
    }
    const k = 1 - Math.pow(idle ? 0.975 : 0.82, gsap.ticker.deltaRatio());
    pos.x += (target.x - pos.x) * k; pos.y += (target.y - pos.y) * k;
    const goal = full ? diag() : R();
    size.r += (goal - size.r) * (1 - Math.pow(full ? 0.9 : 0.86, gsap.ticker.deltaRatio()));
    setVars(pos.x, pos.y, size.r * grow.v);
  };

  // Grow in after the intro, so the lens arrives as the second beat.
  const grow = { v: 0 };
  gsap.to(grow, { v: 1, duration: 1.1, ease: ease.out, delay: touch ? 2.2 : document.getElementById('loader')?.hidden ? 0.6 : 1.6 });
  setVars(pos.x, pos.y, 0);

  const st = ScrollTrigger.create({
    trigger: stage, start: 'top bottom', end: 'bottom top',
    onToggle: (self) => (self.isActive ? gsap.ticker.add(tick) : gsap.ticker.remove(tick)),
  });
  if (st.isActive) gsap.ticker.add(tick);

  return () => {
    document.documentElement.classList.remove('frame-dark');
    gsap.ticker.remove(tick);
    removeEventListener('resize', remeasure);
    toggle?.removeEventListener('click', onToggle);
  };
});
