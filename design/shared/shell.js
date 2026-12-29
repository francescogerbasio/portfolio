// The prototype around the screens: layout, navigation, hints and scaling. Each case calls prototype({...}) from its proto.js.
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const phone = $('.phone'), toast = $('.toast'), narrow = matchMedia('(max-width: 760px)');
let app, current = null, depth = 0;

// Split each screen into scrolling content and a bottom bar, so the design fits any phone height.
for (const s of $$('.s')) {
  const foot = +s.dataset.foot, tabbed = $('.tabs', s), scroll = document.createElement('div'), inner = document.createElement('div'), bar = document.createElement('div');
  scroll.className = 'scroll'; bar.className = 'foot'; inner.style.height = `${s.dataset.h}px`; bar.style.height = `${874 - foot}px`;
  for (const el of [...s.children]) {
    const y = parseFloat(el.style.top);
    if (el.matches('.tabs, .home')) bar.append(el);
    else if (y >= foot && !tabbed) { el.style.top = `${y - foot}px`; bar.append(el); }
    else inner.append(el);
  }
  scroll.append(inner); s.append(scroll, bar);
}

/** Gives plain elements a widget role, and their row a group label. */
function widget(q, role, label) {
  for (const el of $$(q)) {
    el.setAttribute('role', role); el.tabIndex = 0;
    if (label) { el.parentElement.setAttribute('role', 'radiogroup'); el.parentElement.setAttribute('aria-label', label); }
  }
}
const mark = (el, on) => el.setAttribute('aria-checked', on);

let hide;
function say(text) { toast.textContent = text; toast.classList.add('show'); clearTimeout(hide); hide = setTimeout(() => toast.classList.remove('show'), 2600); }

function show() {
  let to = location.hash.slice(1);
  if (!$(`#s-${CSS.escape(to)}`)) to = app.home;
  to = app.blocked(to)?.instead ?? to;
  if (location.hash !== `#${to}`) history.replaceState({ depth }, '', `#${to}`);
  const was = depth, from = current; depth = history.state?.depth ?? depth;
  if (to === from) return;
  const el = $(`#s-${to}`);
  $$('.s').forEach((s) => { s.hidden = s !== el; s.classList.remove('in', 'back'); });
  $('.scroll', el).scrollTop = 0;
  if (from) { el.classList.add('in'); el.classList.toggle('back', depth < was || app.parent[from] === to); el.focus({ preventScroll: true }); }
  current = to; toast.classList.remove('show');
  app.shown?.(to, from);
  enlarge();
}
function go(to) {
  if (to === current) return;
  const no = app.blocked(to);
  if (no) return say(no.why);
  history.pushState({ depth: depth + 1 }, '', `#${to}`); show();
}
const back = () => (depth ? history.back() : go(app.parent[current]));

phone.addEventListener('click', (e) => {
  const el = e.target.closest('[role="button"], [role="radio"], [role="checkbox"]');
  // A tap on something that isn't wired shows what is.
  if (!el) { $$('[role="button"]', $(`#s-${current}`)).forEach((b) => { b.classList.add('hint'); b.addEventListener('animationend', () => b.classList.remove('hint'), { once: true }); }); return; }
  app.tap(el.dataset);
  if (el.dataset.go) go(el.dataset.go);
  else if (el.dataset.act === 'back') back();
  enlarge();
});
phone.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role]')) { e.preventDefault(); e.target.click(); } });
addEventListener('popstate', show);
$('#restart').addEventListener('click', () => { app.reset(); go(app.home); });

function fit() {
  const w = document.documentElement.clientWidth, h = window.innerHeight, small = narrow.matches, top = $('header').offsetHeight;
  const k = small ? w / 402 : Math.min(1, (h - 48) / 874);
  // A short phone gets a scrolling screen, never one lower than 560 pt.
  const height = small ? Math.max(560, (h - top) / k) : 874;
  phone.style.setProperty('--k', small ? Math.min(k, (h - top) / height) : k); phone.style.setProperty('--h', `${height}px`);
}

/**
 * Text size. The screens are drawn at fixed points, so when the visitor's text is larger than the default this
 * enlarges the text, lets boxes grow, and moves what sits below down. At the default size it changes nothing.
 */
const MAX_TEXT = 34; // Headings and prices stop here; they are already large.
function enlarge() {
  const t = Math.min(2, parseFloat(getComputedStyle($('#rem')).height) / 16), screen = $(`#s-${current}`);
  if (!screen) return;
  phone.classList.remove('big');
  const inner = $('.scroll > div', screen), bar = $('.foot', screen);
  inner.style.height = `${screen.dataset.h}px`; bar.style.height = `${874 - screen.dataset.foot}px`;
  if (t < 1.05) return;
  phone.style.zoom = 1; // measure in the design's own points
  const set = (el, key, v) => { el.dataset[key] = ''; el.style.setProperty(`--${key}`, v); };
  const [a, b] = [inner, bar].map((box) => {
    const origin = box.getBoundingClientRect().top, size = (el) => { const r = el.getBoundingClientRect(); return { top: r.top - origin, bottom: r.bottom - origin }; };
    const parts = $$('.a:not(.status, .home)', box).map((el) => ({ el, ...size(el), panel: !el.childElementCount })).filter((p) => p.bottom > p.top).sort((p, q) => p.top - q.top || q.bottom - p.bottom);
    const texts = $$('.a:not(.status) *', box).filter((el) => !el.closest('svg, .seat, .film, [data-row]') && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && el.getClientRects().length);
    const sizes = texts.map((el) => { const cs = getComputedStyle(el), from = parseFloat(cs.fontSize); return { el, from, ratio: parseFloat(cs.lineHeight) / from, to: Math.max(from, Math.min(from * t, MAX_TEXT)) }; });
    const boxes = new Set();
    for (const el of texts) for (let p = el; p !== box; p = p.parentElement) if (getComputedStyle(p).display !== 'inline') boxes.add(p);
    [...boxes].map((el) => [el, el.offsetHeight]).forEach(([el, h]) => set(el, 'mh', h));
    const apply = (s) => { set(s.el, 'fs', s.to); set(s.el, 'lh', s.to * s.ratio); };
    sizes.forEach(apply);
    phone.classList.add('big');
    // A word wider than its column gets as large as fits.
    const wide = (el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1;
    const shrink = (s, el) => { while (s.to > s.from && wide(el)) { s.to = Math.max(s.from, s.to - 1); apply(s); } };
    for (const s of sizes) shrink(s, s.el);
    for (const s of sizes) shrink(s, s.el.closest('.btn, .seg div, .time, .day, .chip, .tabs div, .a'));
    parts.forEach((p, i) => {
      const above = parts.slice(0, i), now = size(p.el);
      p.y = p.top;
      for (const q of above) {
        if (q.bottom <= p.top + 2) p.y = Math.max(p.y, q.end + p.top - q.bottom);
        else if (q.panel && q.bottom >= p.bottom) p.y = Math.max(p.y, q.y + p.top - q.top);
      }
      p.end = p.y + now.bottom - now.top;
      // A background grows with what is drawn on it.
      for (const q of above) if (q.panel && q.top <= p.top && q.bottom >= p.bottom) q.end = Math.max(q.end, p.end + q.bottom - p.bottom);
    });
    for (const p of parts) { if (!p.el.matches('.tabs')) set(p.el, 'y', p.y); if (p.panel) set(p.el, 'panel', p.end - p.y); }
    phone.classList.remove('big');
    return { height: box.offsetHeight, extra: Math.max(0, Math.max(...parts.map((p) => p.end)) - Math.max(...parts.map((p) => p.bottom))) };
  });
  phone.classList.add('big'); phone.style.zoom = '';
  bar.style.height = `${b.height + b.extra}px`; inner.style.height = `${a.height + a.extra + b.extra}px`;
}

/** home; parent: { screen: the one behind it }; blocked(to): { instead, why } or nothing; tap(dataset); reset(); shown(to, from)? */
function prototype(config) { app = config; app.reset(); addEventListener('resize', fit); fit(); show(); new ResizeObserver(() => { fit(); enlarge(); }).observe($('#rem')); }

