import { ITEMS, NOTES, VOUCHER, GROUND, TEXT } from './data.js';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const q = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion: reduce)');
const OUT = 'cubic-bezier(.16,1,.3,1)', BARS = [3, 1, 2, 5, 1, 1, 4, 2, 1, 6, 1, 3, 2, 1, 5, 1, 2, 4, 1, 1, 3, 6, 1, 2]; // widths of a printed barcode
const fresh = () => ({ view: 'start', basket: [], cur: -1, just: false, light: false, code: '', bad: '', gone: null, back: 'start', paid: 0, points: false, change: 0, printed: false });
let S = { ...fresh(), lang: q.get('lang') === 'it' ? 'it' : 'en' }, shown = '';

const t = () => TEXT[S.lang], name = (l) => ITEMS[l.id][S.lang];
const euro = (c) => S.lang === 'it' ? `${(c / 100).toFixed(2).replace('.', ',')} €` : `€${(c / 100).toFixed(2)}`;
const cost = (l) => { const i = ITEMS[l.id]; return i.cents ? i.cents * l.qty : Math.round(i.grams * i.perKg / 1000); };
const total = () => S.basket.reduce((s, l) => s + cost(l), 0), due = () => Math.max(0, total() - S.paid), count = () => S.basket.reduce((s, l) => s + l.qty, 0);
const weight = (g) => g < 1000 ? `${g} g` : `${String(g / 1000).replace('.', S.lang === 'it' ? ',' : '.')} kg`;
const detail = (l) => { const i = ITEMS[l.id]; return i.cents ? t().each(euro(i.cents)) : t().weighed(weight(i.grams), euro(i.perKg)); };
const shot = (id) => `<img class="shot${ITEMS[id].tall ? ' tall' : ''}" src="img/${id}.webp" alt="">`;
const pile = () => `<div class="pile">${S.basket.slice(0, 5).map((l) => `<img src="img/${l.id}.webp" alt="">`).join('')}</div>`;
/** Adding an item always changes the color: when its own is already on screen, a lighter shade takes over. */
const lighter = (c) => `color-mix(in srgb, ${c} 45%, white)`;
const btn = (act, label, more = '') => `<button data-act="${act}"${more}>${label}</button>`;
const PAY = ['loyalty', 'how', 'tap', 'voucher', 'coins', 'refused'], paying = () => PAY.includes(S.view === 'staff' ? S.back : S.view);

/** Everything a view needs: small line, headline, stage content, ground color, first help button, amber button. */
const VIEWS = {
  start: () => ({ top: S.printed ? t().printing : t().start[0], h1: t().start[1], more: t().startMore, art: '<div class="print"></div>', ground: GROUND.start, next: null }),
  item: () => {
    const l = S.basket[S.cur], i = ITEMS[l.id];
    return { top: S.just ? t().scan : t().inBasket, h1: name(l), art: shot(l.id), ground: S.light ? lighter(i.color) : i.color, slot: btn('remove', t().remove, ` aria-label="${t().remove}: ${name(l)}"`), next: ['pay', t().pay, euro(total())],
      body: `<div class="cost"><p class="price">${euro(cost(l))}</p><p class="unit">${detail(l)}</p></div>${i.cents ? `<div class="qty">${btn('less', '−', ` aria-label="${t().less}"${l.qty < 2 ? ' disabled' : ''}`)}<b>${l.qty}</b>${btn('more', '+', ` aria-label="${t().more}"`)}</div>` : ''}` };
  },
  fail: () => ({ top: t().fail[0], h1: t().fail[1], more: t().failMore, ground: GROUND.stop, stuck: true, slot: S.basket.length ? btn('home', t().back) : '', next: ['code', t().type, '····'] }),
  code: () => {
    const id = Object.keys(ITEMS).find((k) => ITEMS[k].code === S.code);
    return { top: t().code[0], h1: t().code[1], ground: id ? ITEMS[id].color : GROUND.stop, small: true, slot: btn('home', t().back), next: ['add', t().add, id ? euro(cost({ id, qty: 1 })) : '····', !id],
      body: `<p class="digits" aria-label="${S.code}">${[0, 1, 2, 3].map((n) => `<span>${S.code[n] ?? ''}</span>`).join('')}</p><p class="found" role="status">${id ? `${ITEMS[id][S.lang]}<img src="img/${id}.webp" alt="">` : S.bad ? t().codeNone(S.bad) : ''}</p>
        <div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => btn('digit', n, ` data-n="${n}"`)).join('')}${btn('digit', 0, ' data-n="0"')}${btn('erase', '<svg viewBox="0 0 36 28" width="44"><path d="M12 2h20a2 2 0 012 2v20a2 2 0 01-2 2H12L2 14zM17 9l10 10M27 9L17 19"/></svg>', ` aria-label="${t().erase}"`)}</div>` };
  },
  removed: () => ({ top: t().removed[0], h1: name(S.gone.line), more: t().removedMore(euro(cost(S.gone.line))), ground: GROUND.stop, body: btn('undo', t().undo, ' class="big"'), art: shot(S.gone.line.id).replace('class="shot', 'class="shot gone'), slot: '', next: S.basket.length ? ['pay', t().pay, euro(total())] : null }),
  staff: () => ({ top: t().staff[0], h1: t().staff[1], more: paying() ? '' : t().staffMore, ground: GROUND.staff, dark: true, body: btn('cancel', t().cancel, ' class="big"'), next: ['cancelgo', t().goOn, S.basket.length ? euro(due()) : ''] }),
  loyalty: () => ({ top: t().loyalty[0], h1: t().loyalty[1], more: t().loyaltyMore, art: pile(), ground: GROUND.pay, slot: btn('home', t().back), next: ['how', t().noCard, euro(due())] }),
  how: () => ({ top: S.paid ? t().paid(euro(S.paid)) : S.points ? t().loyaltyOk : t().how[0], h1: euro(due()), ground: GROUND.pay, body: `<div class="ways">${btn('voucher', t().vouchers)}${btn('coins', t().cash)}</div>`, art: pile(), slot: S.paid ? '' : btn('home', t().back), next: ['tap', t().card, euro(due())] }),
  tap: () => ({ top: t().tap[0], h1: t().tap[1], more: t().tapMore, art: pile(), ground: GROUND.pay, slot: btn('how', t().way), wait: [t().waiting, euro(due())] }),
  voucher: () => ({ top: t().voucher[0], h1: t().voucher[1], more: S.paid ? t().paid(euro(S.paid)) : t().voucherMore, art: pile(), ground: GROUND.pay, slot: btn('how', t().way), ...(S.paid ? { next: ['tap', t().rest, euro(due())] } : { wait: [t().left, euro(due())] }) }),
  coins: () => ({ top: t().coins[0], h1: t().coins[1], more: S.paid ? t().paid(euro(S.paid)) : t().coinsMore, art: pile(), ground: GROUND.pay, slot: btn('how', t().way), wait: [t().left, euro(due())] }),
  refused: () => ({ top: t().refused[0], h1: t().refused[1], more: t().refusedMore(euro(due())), ground: GROUND.stop, stuck: true, slot: btn('how', t().way), next: ['tap', t().retry, euro(due())] }),
  done: () => ({ top: t().done[0], h1: t().done[1], more: S.change ? t().change(euro(S.change)) : t().bags, art: pile(), ground: GROUND.done, slot: btn('finish', t().noReceipt), next: ['print', t().receipt, euro(total())] }),
};

/** The ground changes as a barcode: bars grow from the scanner side until they close. A stuck one never closes. */
function paint(v, move) {
  const key = v.ground + (v.stuck ? S.view : '') + (S.view === 'item' ? S.cur + S.basket.length : '');
  if (key === shown) return; shown = key;
  const bars = document.createElement('div'), n = BARS.length;
  bars.className = 'bars'; bars.innerHTML = BARS.map((w) => `<i style="flex:${w};background:${v.ground}"></i>`).join('');
  $('#ground').append(bars);
  const clear = () => { while (bars.previousSibling) bars.previousSibling.remove(); };
  const close = () => { bars.style.background = v.ground; clear(); };
  if (v.stuck) {
    const under = document.createElement('div'); under.className = 'bars'; under.style.background = '#EEF1F4'; bars.before(under);
    const end = [...bars.children].map((b, i) => `scaleX(${i > 10 ? [.5, .35, .62, .28][i % 4] : 0})`); // clear behind the text
    [...bars.children].forEach((b, i) => { b.style.transform = end[i]; if (move) b.animate([{ transform: 'scaleX(0)' }, { transform: end[i] }], { duration: 420, delay: (n - i) * 14, easing: 'cubic-bezier(.2,0,0,1)', fill: 'backwards' }); });
    if (move) under.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 }).finished.then(() => { while (under.previousSibling) under.previousSibling.remove(); }); else while (under.previousSibling) under.previousSibling.remove();
    return;
  }
  [...bars.children].forEach((b) => { b.style.transform = 'scaleX(1.02)'; });
  if (!move) return close();
  Promise.all([...bars.children].map((b, i) => b.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1.02)' }], { duration: 520, delay: (n - i) * 16, easing: 'cubic-bezier(.65,0,.2,1)', fill: 'backwards' }).finished)).then(close, () => {});
}

function render({ move = true, slide = false } = {}) {
  const v = VIEWS[S.view](), old = slide && $('#now .shot')?.getBoundingClientRect(), had = $('#kiosk').contains(document.activeElement), last = document.activeElement?.dataset;
  move &&= !still.matches && !q.has('shot');
  document.documentElement.lang = S.lang; $('#kiosk').className = v.dark ? 'dark' : ''; $('#kiosk').dataset.view = S.view;
  paint(v, move);
  $('#top').textContent = v.top;
  $('#now').innerHTML = `<h1 tabindex="-1" class="${v.small ? 'small' : ''}">${v.h1}</h1>${v.more ? `<p class="more">${v.more}</p>` : ''}${v.art ?? ''}${v.body ?? ''}`;
  const h = $('h1'); if (!v.small) h.style.fontSize = `${Math.min(184, 184 * 1250 / h.scrollWidth)}px`;
  if ($('.print')) $('.print').innerHTML = [...BARS, ...BARS].map((w, i) => `<i style="flex:${w};background:${i % 2 ? 'none' : 'var(--ink)'}"></i>`).join('');
  const belt = S.basket.map((l, i) => [l, i]).filter(([, i]) => S.view !== 'item' || i !== S.cur);
  $('.belt').setAttribute('aria-label', t().mine);
  $('#items').innerHTML = belt.map(([l, i]) => `<li>${btn('open', `<img src="img/${l.id}.webp" alt="">${euro(cost(l))}${l.qty > 1 ? ` <span class="n">×${l.qty}</span>` : ''}`, ` data-i="${i}" aria-label="${t().open(name(l), euro(cost(l)) + (l.qty > 1 ? ` ×${l.qty}` : ''))}"${paying() || S.view === 'done' ? ' disabled' : ''}`)}</li>`).join('') || `<li class="empty">${S.basket.length ? '' : t().empty}</li>`;
  const none = '<span></span>', busy = S.view === 'done';
  $('.help').innerHTML = `${v.slot || none}${paying() || busy || S.view === 'code' || S.view === 'fail' ? none : btn('code', t().type)}${busy || S.view === 'staff' ? none : btn('call', t().call)}${btn('lang', t().other, ` lang="${t().otherLang}"`)}`;
  const [act, label, big, off] = v.next ?? [], tag = `<span>${label ?? v.wait?.[0]}${S.view === 'item' || S.view === 'removed' ? `<small>${t().items(count())}</small>` : ''}</span><b>${big ?? v.wait?.[1]}</b>`;
  $('#next').innerHTML = v.next ? `<button class="pay" data-act="${act}"${off ? ' disabled' : ''}>${tag}</button>` : v.wait ? `<p class="pay wait" role="status">${tag}</p>` : '';
  counter();
  if (had && !q.has('shot')) (last?.act && $(`#kiosk [data-act="${last.act}"]${last.n ? `[data-n="${last.n}"]` : ''}:not(:disabled)`) || h).focus({ preventScroll: true });
  if (!move) return;
  if (slide || S.view === 'start' || S.view === 'removed') h.animate([{ clipPath: 'inset(0 100% -20% 0)' }, { clipPath: 'inset(0 -5% -20% 0)' }], { duration: 600, delay: slide ? 200 : 0, easing: OUT, fill: 'backwards' });
  if (!slide) return;
  $('.shot')?.animate([{ transform: 'translateX(1000px) rotate(7deg)' }, { transform: 'none' }], { duration: 900, delay: 90, easing: OUT, fill: 'backwards' });
  $('.cost')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, delay: 380, fill: 'backwards' });
  if (slide !== 'new') return;
  // the last item drops from the stage to the belt, the others make room
  $$('#items li').forEach((li, i) => {
    if (i) return li.animate([{ transform: 'translateX(-108px)' }, { transform: 'none' }], { duration: 600, easing: OUT });
    li.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 450, fill: 'backwards' });
    const img = li.querySelector('img'); if (!old || !img) return;
    const z = +$('#kiosk').style.zoom || 1, to = img.getBoundingClientRect(), k = $('#kiosk').getBoundingClientRect(), fly = img.cloneNode();
    fly.className = 'fly'; fly.style.cssText = `left:${(to.left - k.left) / z}px;top:${(to.top - k.top) / z}px`; $('#kiosk').append(fly);
    fly.animate([{ transform: `translate(${(old.right - to.right) / z}px,${(old.bottom - to.bottom) / z}px) scale(${old.width / to.width})` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.6,0,.1,1)' }).finished.then(() => fly.remove(), () => fly.remove());
  });
}

const to = (view, more = {}, how) => { S = { ...S, view, light: false, ...more }; render(how); };
const home = (how) => S.basket.length ? to('item', { cur: Math.min(Math.max(S.cur, 0), S.basket.length - 1), just: true }, how) : to('start', {}, how);
function add(id) {
  const same = ITEMS[id].cents ? S.basket.findIndex((l) => l.id === id) : -1;
  const line = same < 0 ? { id, qty: 1 } : { id, qty: S.basket[same].qty + 1 };
  const light = VIEWS[S.view]().ground === ITEMS[id].color; // read before the basket changes
  S.basket = [line, ...S.basket.filter((_, i) => i !== same)];
  to('item', { cur: 0, just: true, light, code: '', bad: '', gone: null }, { slide: 'new' });
}
const settle = () => due() ? render() : to('done', { change: S.paid - total() });
const ACT = {
  open: (e) => to('item', { cur: +e.dataset.i, just: false }, { slide: 'open' }),
  remove: () => { const line = S.basket[S.cur]; to('removed', { gone: { line, at: S.cur }, basket: S.basket.filter((_, i) => i !== S.cur), cur: 0 }); },
  undo: () => { const b = [...S.basket]; b.splice(S.gone.at, 0, S.gone.line); to('item', { basket: b, cur: S.gone.at, gone: null }, { slide: 'open' }); },
  less: () => qty(-1), more: () => qty(1), home: () => home(),
  code: () => to('code', { code: '', bad: '' }),
  digit: (e) => { if (S.code.length > 3) return; const code = S.code + e.dataset.n, ok = code.length < 4 || Object.values(ITEMS).some((i) => i.code === code); to('code', ok ? { code, bad: '' } : { code: '', bad: code }); },
  erase: () => to('code', { code: S.code.slice(0, -1), bad: '' }),
  add: () => add(Object.keys(ITEMS).find((k) => ITEMS[k].code === S.code)),
  call: () => to('staff', { back: S.view === 'removed' ? 'item' : S.view }), cancel: () => resume(), cancelgo: () => resume(),
  lang: () => { S.lang = t().otherLang; render(); },
  pay: () => to(S.points ? 'how' : 'loyalty'), how: () => to('how'), tap: () => to('tap'), voucher: () => to('voucher'), coins: () => to('coins'), finish: () => { S = { ...fresh(), lang: S.lang }; render(); }, print: () => { S = { ...fresh(), lang: S.lang, printed: true }; render(); },
};
const resume = () => S.back === 'item' || S.back === 'start' ? home() : to(S.back);
const qty = (d) => { S.basket = S.basket.map((l, i) => i === S.cur ? { ...l, qty: Math.max(1, l.qty + d) } : l); render(); };

// ---- What happens outside the kiosk: the page around it stands in for the glass, the card reader and the cash slot. ----
const WORLD = {
  scan: (e) => { const id = e.dataset.id; ITEMS[id].torn ? to('fail') : add(id); },
  points: () => to('how', { points: true }), good: () => to('done', { paid: total(), change: 0 }), bad: () => to('refused'),
  ticket: () => { S.paid += Math.min(due(), VOUCHER); settle(); }, note: (e) => { S.paid += +e.dataset.c; settle(); },
};
const COUNTER = {
  shelf: ['Scan something', () => `<div class="shelf">${Object.entries(ITEMS).map(([id, i]) => `<button data-world="scan" data-id="${id}" aria-label="Scan ${i.en}${i.torn ? `. Torn barcode ${i.code}` : ''}"><img src="img/${id}.webp" alt="">${i.torn ? `<span>Torn barcode<br>${i.code}</span>` : ''}</button>`).join('')}</div>`],
  loyalty: ['In your wallet', () => '<button data-world="points">Scan the loyalty card</button>'],
  tap: ['In your wallet', () => '<button data-world="good">Tap a card</button><button data-world="bad">Tap a card the bank refuses</button>'],
  voucher: ['In your wallet', () => `<button data-world="ticket">Scan an ${euro(VOUCHER)} voucher</button>`],
  coins: ['In your wallet', () => NOTES.map((c) => `<button data-world="note" data-c="${c}">Insert ${euro(c)}</button>`).join('')],
};
function counter() {
  const at = COUNTER[S.view] ?? (S.view !== 'done' && !paying() ? COUNTER.shelf : null), box = $('#counter');
  const html = at ? `<h2>${at[0]}</h2><div class="things">${at[1]()}</div>` : '<h2>Now use the screen</h2>';
  if (box.dataset.html !== html) { box.innerHTML = html; box.dataset.html = html; }
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-act],[data-world]'); if (!b || b.disabled) return; (ACT[b.dataset.act] ?? WORLD[b.dataset.world])(b); });
addEventListener('keydown', (e) => {
  if (S.view !== 'code' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (/^\d$/.test(e.key)) ACT.digit({ dataset: { n: e.key } }); else if (e.key === 'Backspace') ACT.erase();
});

// Fits the 1366 x 1024 screen to the window; ?shot shows it alone at full size, #<json> starts from a given state.
const fit = () => { const w = $('#place').clientWidth - 24, wide = innerWidth > 1000; $('#kiosk').style.zoom = q.has('shot') ? 1 : Math.min(1, w / 1366, wide ? (innerHeight - 104) / 1024 : 9); };
if (q.has('shot')) document.body.className = 'alone';
if (location.hash.length > 1) S = { ...S, ...JSON.parse(decodeURIComponent(location.hash.slice(1))) };
addEventListener('resize', fit); fit(); document.fonts.ready.then(() => render({ move: false }));
Object.assign(window, { kiosk: { add, state: () => S } });
