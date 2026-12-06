// Credits index: a cover preview follows the pointer and leans with its velocity (desktop).
// Touch shows covers inline (CSS), so nothing here runs there.
import { gsap } from 'gsap';
import { onPage, onScroll, isTouch, prefersReducedMotion } from '../engine';

export const creditsPreview = () => onPage(() => {
  const list = document.querySelector<HTMLElement>('[data-index]');
  const box = document.querySelector<HTMLElement>('[data-preview-box]');
  if (!list || !box || isTouch()) return;
  const img = box.querySelector('img')!;
  const label = box.querySelector<HTMLElement>('[data-preview-label]');
  const reduced = prefersReducedMotion();
  const x = gsap.quickTo(box, 'x', { duration: reduced ? 0.01 : 0.6, ease: 'power3.out' });
  const y = gsap.quickTo(box, 'y', { duration: reduced ? 0.01 : 0.6, ease: 'power3.out' });
  const rot = gsap.quickTo(box, 'rotate', { duration: 0.8, ease: 'power3.out' });
  let lastX = 0, px = 0, py = 0;
  const move = (e: PointerEvent) => {
    px = e.clientX; py = e.clientY;
    if (!currentRow) { lastX = px; return; } // nothing to follow; show() snaps to the pointer
    x(px); y(py);
    if (!reduced) rot(gsap.utils.clamp(-10, 10, (px - lastX) * 0.5));
    lastX = px;
  };
  let currentRow: HTMLElement | null = null;
  let currentShown = false;
  const show = (row: HTMLElement, focus = false) => {
    if (!row.dataset.preview) return hide();
    currentRow = row;
    if (focus) { const r = row.getBoundingClientRect(); x(r.right - r.width * 0.25); y(r.top + r.height / 2); }
    else if (!currentShown) { gsap.set(box, { x: px, y: py }); }
    if (img.getAttribute('src') !== row.dataset.preview) img.src = row.dataset.preview;
    box.classList.toggle('is-blurred', row.dataset.previewBlur === '1' && !row.classList.contains('is-revealed'));
    if (label) label.textContent = row.dataset.previewLabel || '';
    currentShown = true;
    gsap.to(box, reduced ? { autoAlpha: 1, scale: 1, duration: 0.01 } : { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'expo.out' });
  };
  const hide = () => {
    currentRow = null; currentShown = false;
    gsap.to(box, reduced ? { autoAlpha: 0, duration: 0.01 } : { autoAlpha: 0, scale: 0.86, duration: 0.35, ease: 'expo.out' });
  };
  // Delegated: rows that unlock later (NDA) get their preview without re-binding.
  const over = (e: PointerEvent) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('.credit');
    if (row && row !== currentRow) show(row);
  };
  const focusIn = (e: FocusEvent) => { const row = (e.target as HTMLElement).closest<HTMLElement>('.credit'); if (row) show(row, true); };
  list.addEventListener('pointerover', over);
  list.addEventListener('focusin', focusIn);
  list.addEventListener('focusout', hide);
  list.addEventListener('pointerleave', hide);
  addEventListener('pointermove', move);
  list.querySelectorAll<HTMLElement>('[data-preview]').forEach((r) => { const i = new Image(); i.src = r.dataset.preview!; });
  const off = onScroll(() => { if (currentRow && !list.contains(document.elementFromPoint(px, py))) hide(); });
  return () => { removeEventListener('pointermove', move); off(); };
});
