// The signature: an inspector lens over the hero shows the QA layer underneath the interface.
// One driver: a lens position + radius on the gsap ticker. Inputs: pointer (desktop),
// an idle Lissajous path (still pointer, touch), and the Inspect toggle (full reveal).
// Reduced motion: no lens; the toggle reveals the layer without movement.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onPage, isTouch, prefersReducedMotion, ease } from '../engine';
import { headerLens } from './headerLens';
import { whenSettled } from './settle';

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

export const lens = () => onPage(({ intro }) => {
  const stage = document.querySelector<HTMLElement>('[data-lens-stage]');
  if (!stage) return;
  const ring = stage.querySelector<HTMLElement>('[data-lens-ring]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-lens-toggle]');
  const reduced = prefersReducedMotion();
  const touch = isTouch();

  // Layout is read here only (init, fonts, debounced resize), never inside the per-frame tick.
  const anchor = stage.querySelector<HTMLElement>('[data-lens-anchor]');
  const box = { w: 0, h: 0, hx: 0, hy: 0, left: 0, top: 0 };
  const layout = () => {
    const s = stage.getBoundingClientRect();
    const a = anchor?.getBoundingClientRect();
    box.w = stage.clientWidth; box.h = stage.clientHeight;
    box.left = s.left; box.top = s.top + scrollY; // document offset, for the header lens
    // Start over "Gerbasio": the first frame after the loader is the screenshot frame.
    box.hx = a ? a.left - s.left + a.width * 0.62 : s.width * 0.6;
    box.hy = a ? a.top - s.top + a.height * 0.5 : s.height * 0.6;
  };
  layout();
  let alive = true;
  const remeasure = () => {
    if (!alive) return;
    layout(); measure(stage);
    // Touch/reduced full reveal is a fixed circle: grow it to the new size.
    if (full && (reduced || touch)) setVars(box.w / 2, reduced ? box.h / 2 : box.h * 0.4, diag());
  };
  document.fonts.ready.then(remeasure);
  let resizeCall: gsap.core.Tween | undefined;
  const onResize = () => { resizeCall?.kill(); resizeCall = gsap.delayedCall(0.15, remeasure); };
  addEventListener('resize', onResize);
  const header = headerLens();
  const unbind = () => { alive = false; resizeCall?.kill(); removeEventListener('resize', onResize); header.destroy(); };

  let full = false;
  const diag = () => Math.hypot(box.w, box.h);
  const R = () => Math.min(Math.max(box.w * 0.13, 96), 210);
  const setVars = (x: number, y: number, r: number) => {
    stage.style.setProperty('--lx', `${x}px`);
    stage.style.setProperty('--ly', `${y}px`);
    stage.style.setProperty('--lr', `${r}px`);
    header.set(x + box.left, y + box.top - scrollY, r);
    if (ring) gsap.set(ring, { x, y, scale: Math.min(r / R(), 1.0001), autoAlpha: full || r < 4 ? 0 : 1 });
  };

  const setFull = (on: boolean) => {
    full = on;
    toggle?.setAttribute('aria-pressed', String(on));
    stage.classList.toggle('is-full', on);
    document.documentElement.classList.toggle('lens-full', on);
    if (reduced) setVars(box.w / 2, box.h / 2, on ? diag() : 0);
  };
  const onToggle = () => setFull(!full);
  toggle?.addEventListener('click', onToggle);

  // Touch: no roaming lens over the headline; Inspect floods the whole QA layer instead.
  if (reduced || touch) {
    setVars(0, 0, 0);
    if (touch && !reduced) {
      const flood = { r: 0 };
      const onTouchToggle = () => gsap.to(flood, { r: full ? diag() : 0, duration: 0.9, ease: ease.inOut,
        onUpdate: () => setVars(box.w / 2, box.h * 0.4, flood.r) });
      toggle?.addEventListener('click', onTouchToggle);
      return () => { unbind(); toggle?.removeEventListener('click', onToggle); toggle?.removeEventListener('click', onTouchToggle); };
    }
    return () => { unbind(); toggle?.removeEventListener('click', onToggle); };
  }

  const pos = { x: box.hx, y: box.hy };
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
      target.x = box.hx + Math.sin(t * 0.32) * box.w * 0.28 - box.w * 0.08;
      target.y = box.hy + Math.sin(t * 0.47 + 1.2) * box.h * 0.16;
    }
    const k = 1 - Math.pow(idle ? 0.975 : 0.82, gsap.ticker.deltaRatio());
    pos.x += (target.x - pos.x) * k; pos.y += (target.y - pos.y) * k;
    const goal = full ? diag() : R();
    size.r += (goal - size.r) * (1 - Math.pow(full ? 0.9 : 0.86, gsap.ticker.deltaRatio()));
    setVars(pos.x, pos.y, size.r * grow.v);
  };

  // Grow in after the intro, so the lens arrives as the second beat.
  // Grow in as the second beat, once the name has stopped moving (first load, reload or a click).
  const grow = { v: 0 };
  let growTween: gsap.core.Tween | undefined;
  const cancelSettle = whenSettled(stage, intro, () => { growTween = gsap.to(grow, { v: 1, duration: 0.75, ease: ease.out, delay: 0.05 }); });
  setVars(pos.x, pos.y, 0);

  const st = ScrollTrigger.create({
    trigger: stage, start: 'top bottom', end: 'bottom top',
    onToggle: (self) => (self.isActive ? gsap.ticker.add(tick) : gsap.ticker.remove(tick)),
  });
  if (st.isActive) gsap.ticker.add(tick);

  return () => {
    document.documentElement.classList.remove('lens-full');
    gsap.ticker.remove(tick);
    unbind();
    cancelSettle(); growTween?.kill();
    toggle?.removeEventListener('click', onToggle);
  };
});
