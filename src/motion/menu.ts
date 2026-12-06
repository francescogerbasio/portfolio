// Full-screen mobile menu: clip wipe, staggered links, focus trap, Escape closes.
import { gsap } from 'gsap';
import { onPage, stopScroll, startScroll, prefersReducedMotion, ease } from '../engine';

export const menu = () => onPage(() => {
  const panel = document.querySelector<HTMLElement>('[data-menu]');
  const openBtn = document.querySelector<HTMLButtonElement>('[data-menu-open]');
  const closeBtn = panel?.querySelector<HTMLButtonElement>('[data-menu-close]');
  if (!panel || !openBtn || !closeBtn) return;
  const links = () => [...panel.querySelectorAll<HTMLElement>('a, button')];
  const quick = prefersReducedMotion();

  let closing: gsap.core.Tween | undefined;
  let opening: gsap.core.Timeline | undefined;
  // While open, everything else on the page is inert, so screen readers can't wander behind it.
  const behind = () => [...document.body.children].filter((el): el is HTMLElement => el !== panel && el instanceof HTMLElement && !el.matches('script, #curtain, #loader'));
  const setInert = (on: boolean) => behind().forEach((el) => { el.inert = on; });
  const open = () => {
    closing?.kill(); // reopening mid-close must not let the close hide the panel
    panel.hidden = false;
    openBtn.setAttribute('aria-expanded', 'true');
    setInert(true);
    stopScroll();
    opening = gsap.timeline()
      .fromTo(panel, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: quick ? 0.01 : 0.7, ease: ease.inOut })
      .fromTo(panel.querySelectorAll('.menu__links a'), { yPercent: 110 }, { yPercent: 0, duration: quick ? 0.01 : 0.8, stagger: 0.06, ease: ease.out }, '-=0.35');
    links()[1]?.focus();
  };
  const close = (restore = true) => {
    if (panel.hidden) return;
    opening?.kill();
    openBtn.setAttribute('aria-expanded', 'false');
    setInert(false);
    closing = gsap.to(panel, { clipPath: 'inset(0% 0% 100% 0%)', duration: quick ? 0.01 : 0.55, ease: ease.inOut, onComplete: () => { panel.hidden = true; } });
    startScroll();
    if (restore) openBtn.focus();
  };
  const key = (e: KeyboardEvent) => {
    if (panel.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const f = links(); const first = f[0]; const lastEl = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
    }
  };
  const onLink = (e: Event) => { if ((e.target as HTMLElement).closest('a')) close(false); };
  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close());
  panel.addEventListener('click', onLink);
  document.addEventListener('keydown', key);
  return () => { document.removeEventListener('keydown', key); setInert(false); };
});
