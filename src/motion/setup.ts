// Global motion for "The QA pass". Runs once on the client, before the first page initializes.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { setLoaderFormat, setLoaderExit, setTransition, onScroll, onPage, ease } from '../engine';
import { buttonFill } from './button';
import { menu } from './menu';
import { qaMode } from './qa';
import { spec } from './spec';
import { lens } from './lens';
import { creditsPreview } from './preview';
import { liveMeta } from './live';
import { nda } from './nda';
import { inspect } from './inspect';

// The ticket the sweep carries: the label of the link that started the navigation.
let ticket = { key: 'PASS', title: '' };
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href]');
  if (!a) return;
  const title = a.dataset.ticket || (a.querySelector('.roll > span') ?? a).textContent?.trim() || '';
  ticket = { key: a.dataset.ticketKey || `PASS · ${new URL(a.href).pathname.replace(/\.html$/, '') || '/'}`, title };
}, true);
// Navigations without a click (back/forward, scripted): label the ticket from the destination.
document.addEventListener('astro:before-preparation', (e) => {
  if (e.sourceElement) return;
  ticket = { key: `PASS · ${e.to.pathname.replace(/\.html$/, '') || '/'}`, title: '' };
});

export function setupMotion() {
  // Loader: real progress drives the counter and ticks the checklist.
  const checks = [...document.querySelectorAll<HTMLElement>('[data-check]')];
  setLoaderFormat((p) => {
    const n = Math.floor((p / 100) * checks.length);
    checks.forEach((c, i) => {
      const pass = i < n;
      if (c.classList.contains('is-pass') !== pass) {
        c.classList.toggle('is-pass', pass);
        c.querySelector('b')!.textContent = pass ? 'PASS' : '····';
      }
    });
    return String(Math.round(p)).padStart(3, '0');
  });
  setLoaderExit((root) => gsap.timeline()
    .to(root.querySelectorAll('[data-loader-out], .loader__checks'), { yPercent: -110, autoAlpha: 0, duration: 0.35, ease: ease.inOut, stagger: 0.03 })
    .to(root, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.6, ease: ease.inOut }, '-=0.2'));

  // Transition: the QA sweep. Ink passes down the screen with a redline edge, carrying the next page.
  setTransition({
    leave: (c) => {
      const panel = c.querySelector<HTMLElement>('.curtain__panel')!;
      c.querySelector('[data-curtain-key]')!.textContent = ticket.key;
      c.querySelector('[data-curtain-title]')!.textContent = ticket.title;
      return gsap.timeline()
        .set(c, { autoAlpha: 1 })
        .fromTo(panel, { yPercent: -100 }, { yPercent: 0, duration: 0.75, ease: ease.inOut })
        .fromTo(c.querySelector('.curtain__ticket'), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.5, ease: ease.out }, '-=0.3');
    },
    enter: (c) => gsap.timeline()
      .to(c.querySelector('.curtain__ticket'), { y: -20, autoAlpha: 0, duration: 0.3, ease: ease.soft })
      .to(c.querySelector('.curtain__panel'), { yPercent: 100, duration: 0.85, ease: ease.inOut }, '-=0.1')
      .set(c, { autoAlpha: 0 })
      .set(c.querySelector('.curtain__ticket'), { clearProps: 'all' }),
  });

  // Frame steps aside on scroll down, returns on scroll up.
  let last = 0;
  onScroll(({ y }) => {
    if (Math.abs(y - last) < 4) return;
    document.documentElement.classList.toggle('frame-away', y > 160 && y > last);
    document.documentElement.classList.toggle('frame-solid', y > 80);
    last = y;
  });
  // After every navigation (including back/forward, where the router restores scroll), resync
  // the frame to where the page actually is.
  document.addEventListener('astro:page-load', () => {
    last = scrollY;
    document.documentElement.classList.remove('frame-away');
    document.documentElement.classList.toggle('frame-solid', last > 80);
  });

  // Content that changes height without a resize (details, Fun tabs, "Show more photos")
  // moves every trigger below it: re-measure once it settles.
  onPage(() => {
    const main = document.getElementById('main');
    if (!main) return;
    let h = main.offsetHeight;
    let call: gsap.core.Tween | undefined;
    const ro = new ResizeObserver(() => {
      if (main.offsetHeight === h) return;
      h = main.offsetHeight;
      call?.kill(); call = gsap.delayedCall(0.2, () => ScrollTrigger.refresh());
    });
    ro.observe(main);
    return () => { ro.disconnect(); call?.kill(); };
  });

  // Header ink flips over dark sections (footer, findings, the full QA layer).
  const html = document.documentElement;
  onPage(() => {
    const dark = new Set<Element>();
    const sync = () => html.classList.toggle('frame-dark', dark.size > 0);
    document.querySelectorAll('[data-tone="dark"]').forEach((el) => ScrollTrigger.create({
      trigger: el, start: 'top top+=36', end: 'bottom top+=36',
      onToggle: (self) => { self.isActive ? dark.add(el) : dark.delete(el); sync(); },
    }));
    return () => { dark.clear(); sync(); };
  });

  buttonFill();
  menu();
  qaMode();
  spec();
  lens();
  creditsPreview();
  liveMeta();
  nda();
  inspect();
}
