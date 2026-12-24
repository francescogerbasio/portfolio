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
});
phone.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role]')) { e.preventDefault(); e.target.click(); } });
addEventListener('popstate', show);
$('#restart').addEventListener('click', () => { app.reset(); go(app.home); });

function fit() {
  const w = document.documentElement.clientWidth, h = window.innerHeight, small = narrow.matches;
  const k = small ? w / 402 : Math.min(1, (h - 48) / 874);
  // A short phone gets a scrolling screen, never one lower than 560 pt.
  const height = small ? Math.max(560, (h - 48) / k) : 874;
  phone.style.setProperty('--k', small ? Math.min(k, (h - 48) / height) : k); phone.style.setProperty('--h', `${height}px`);
}

/** home; parent: { screen: the one behind it }; blocked(to): { instead, why } or nothing; tap(dataset); reset(); shown(to, from)? */
function prototype(config) { app = config; app.reset(); addEventListener('resize', fit); fit(); show(); }

