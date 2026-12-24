const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const phone = $('.phone'), toast = $('.toast'), narrow = matchMedia('(max-width: 760px)');
const DAYS = [['Vie', 'Viernes'], ['Sáb', 'Sábado'], ['Dom', 'Domingo'], ['Lun', 'Lunes'], ['Mar', 'Martes'], ['Mié', 'Miércoles']];
const PARENT = { cartelera: 'inicio', detalle: 'inicio', butacas: 'detalle', pago: 'butacas', entrada: 'inicio' };
const MAX = 4;
const fresh = () => ({ day: 0, time: '19:00', seats: [], method: 'card', save: false, ticket: null });
let st = fresh(), current = null, depth = 0;

// Split each screen into scrolling content and a bottom bar, so the design fits any phone height.
for (const s of $$('.s')) {
  const foot = +s.dataset.foot, scroll = document.createElement('div'), inner = document.createElement('div'), bar = document.createElement('div');
  scroll.className = 'scroll'; bar.className = 'foot'; inner.style.height = `${s.dataset.h}px`; bar.style.height = `${874 - foot}px`;
  for (const el of [...s.children]) {
    const y = parseFloat(el.style.top);
    if (el.matches('.tabs, .home')) bar.append(el);
    else if (y >= foot && y < 874 && s.id !== 's-cartelera') { el.style.top = `${y - foot}px`; bar.append(el); }
    else inner.append(el);
  }
  scroll.append(inner); s.append(scroll, bar);
}

const wide = (q, role) => $$(q).forEach((el) => { el.setAttribute('role', role); el.tabIndex = 0; });
wide('[data-day], [data-time], [data-method]', 'radio'); wide('[data-seat], [data-save]', 'checkbox');
$$('[data-day]').forEach((el) => { el.parentElement.setAttribute('role', 'radiogroup'); el.parentElement.setAttribute('aria-label', 'Día'); });
$$('[data-time]').forEach((el) => { el.parentElement.setAttribute('role', 'radiogroup'); el.parentElement.setAttribute('aria-label', 'Hora'); });
$$('[data-method]').forEach((el) => { el.parentElement.setAttribute('role', 'radiogroup'); el.parentElement.setAttribute('aria-label', 'Método de pago'); });

const euro = (n) => `${(n * 7.45).toFixed(2).replace('.', ',')} €`;
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} y ${a.at(-1)}`);
const first = new Set($$('[data-seat]').filter((el) => $('.taken, .seat:not(.free, .sel)', el)).map((el) => el.dataset.seat));
/** The 19:00 screening on day one matches the designs; the others get their own fixed pattern. */
const taken = (id) => (st.day === 0 && st.time === '19:00' ? first.has(id) : (id.charCodeAt(0) * 7 + id[1] * 5 + st.day * 3 + parseInt(st.time)) % 11 < 4);
const check = $('.time.on svg').cloneNode(true);

function describe({ day, time, seats }) {
  const n = seats.length, rows = [...new Set(seats.map((s) => s[0]))], one = rows.length === 1, nums = one ? seats.map((s) => s[1]) : seats;
  return {
    day: `${DAYS[day][1]}, ${24 + day} de enero`, when: `${DAYS[day][0]}, ${24 + day} de enero · ${time}`, time,
    pick: !n ? 'Elige tus butacas' : one ? `Fila ${rows[0]}, ${n > 1 ? 'butacas' : 'butaca'} ${list(nums)}` : `Butacas ${list(seats)}`,
    each: n ? `${n} × 7,45 €` : '7,45 € por butaca', pay: n ? `Pagar ${euro(n)}` : 'Pagar', sum: `${n} ${n > 1 ? 'entradas' : 'entrada'} × 7,45 €`,
    total: `Total ${euro(n)}`, rows: rows.join(', '), nums: one ? list(nums) : nums.join(', '), people: `${n} ${n > 1 ? 'personas' : 'persona'}`, small: !one,
  };
}

function render() {
  for (const [scope, data] of [['.s:not(#s-entrada)', st], ['#s-entrada', st.ticket]]) {
    if (!data) continue;
    const d = describe(data);
    $$(`${scope} [data-b]`).forEach((el) => { el.textContent = d[el.dataset.b]; });
    if (data === st.ticket) $$('#s-entrada [data-b="rows"], #s-entrada [data-b="nums"]').forEach((el) => { el.style.fontSize = d.small ? '18px' : '24px'; });
  }
  const mark = (el, on) => el.setAttribute('aria-checked', on);
  $$('[data-day]').forEach((el) => { const on = +el.dataset.day === st.day; el.classList.toggle('on-bone', on); el.firstElementChild.className = `xs ${on ? 'b' : 'muted'}`; mark(el, on); });
  $$('[data-time]').forEach((el) => { const on = el.dataset.time === st.time; el.classList.toggle('on', on); $('svg', el)?.remove(); if (on) el.prepend(check); mark(el, on); });
  $$('[data-seat]').forEach((el) => {
    const id = el.dataset.seat, t = taken(id), on = st.seats.includes(id);
    el.innerHTML = t ? '<div class="seat"><div style="width:16px;height:14px;border-radius:5px 5px 3px 3px;background:#2A0508"></div></div>' : `<div class="seat ${on ? 'sel' : 'free'}">${id[1]}</div>`;
    el.setAttribute('aria-label', `Fila ${id[0]}, butaca ${id[1]}${t ? ', ocupada' : ''}`); el.setAttribute('aria-disabled', t); el.tabIndex = t ? -1 : 0; mark(el, on);
  });
  $$('[data-row]').forEach((el) => { el.style.color = st.seats.some((s) => s[0] === el.dataset.row) ? '#E8B04B' : '#E9BFB0'; });
  $('[data-go="pago"]').setAttribute('aria-disabled', !st.seats.length);
  $$('[data-method]').forEach((el) => { const on = el.dataset.method === st.method; el.style.border = on ? '2px solid #E8B04B' : ''; el.style.fontWeight = on ? 700 : ''; mark(el, on); });
  $$('[data-card]').forEach((el) => { el.hidden = st.method !== 'card'; });
  const box = $('[data-save]'); mark(box, st.save);
  box.firstElementChild.style.background = st.save ? '#E8B04B' : '';
  box.firstElementChild.innerHTML = st.save ? '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#2A0508" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>' : '';
}

let hide;
function say(text) { toast.textContent = text; toast.classList.add('show'); clearTimeout(hide); hide = setTimeout(() => toast.classList.remove('show'), 2600); }

function show() {
  let to = location.hash.slice(1);
  if (!$(`#s-${CSS.escape(to)}`)) to = 'inicio';
  if (to === 'pago' && !st.seats.length) to = 'butacas';
  if (to === 'entrada' && !st.ticket) to = 'inicio';
  if (location.hash !== `#${to}`) history.replaceState({ depth }, '', `#${to}`);
  const was = depth; depth = history.state?.depth ?? depth;
  if (to === current) return;
  const el = $(`#s-${to}`);
  $$('.s').forEach((s) => { s.hidden = s !== el; s.classList.remove('in', 'back'); });
  $('.scroll', el).scrollTop = 0;
  if (current) { el.classList.add('in'); el.classList.toggle('back', depth < was || PARENT[current] === to); el.focus({ preventScroll: true }); }
  current = to; toast.classList.remove('show');
}
function go(to) {
  if (to === current) return;
  if (to === 'entrada' && !st.ticket) return say('Todavía no tienes entradas.');
  if (to === 'pago' && !st.seats.length) return say('Elige al menos una butaca.');
  history.pushState({ depth: depth + 1 }, '', `#${to}`); show();
}
const act = {
  back: () => (depth ? history.back() : go(PARENT[current])),
  book: () => { st.ticket = { day: st.day, time: st.time, seats: [...st.seats] }; st.seats = []; $('[data-act="wallet"]').textContent = 'Añadir a Cartera de Apple'; render(); go('entrada'); },
  wallet: () => { $('[data-act="wallet"]').textContent = 'Añadida a Cartera'; say('Entrada añadida a Cartera de Apple.'); },
};
function session(change) { Object.assign(st, change, { seats: [] }); render(); }

phone.addEventListener('click', (e) => {
  const el = e.target.closest('[role="button"], [role="radio"], [role="checkbox"]');
  // A tap on something that isn't wired shows what is.
  if (!el) { $$('[role="button"]', $(`#s-${current}`)).forEach((b) => { b.classList.add('hint'); b.addEventListener('animationend', () => b.classList.remove('hint'), { once: true }); }); return; }
  const d = el.dataset;
  if (d.pick && d.pick !== st.time) session({ time: d.pick, day: 0 });
  if (d.go) go(d.go);
  else if (d.act) act[d.act]();
  else if (d.day && +d.day !== st.day) session({ day: +d.day });
  else if (d.time && d.time !== st.time) session({ time: d.time });
  else if (d.method) { st.method = d.method; render(); }
  else if ('save' in d) { st.save = !st.save; render(); }
  else if (d.seat && !taken(d.seat)) {
    if (st.seats.includes(d.seat)) st.seats = st.seats.filter((s) => s !== d.seat);
    else if (st.seats.length === MAX) return say(`Puedes elegir hasta ${MAX} butacas.`);
    else st.seats = [...st.seats, d.seat].sort();
    render();
  }
});
phone.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role]')) { e.preventDefault(); e.target.click(); } });
addEventListener('popstate', show);
$('#restart').addEventListener('click', () => { st = fresh(); render(); go('inicio'); });

function fit() {
  const w = document.documentElement.clientWidth, h = window.innerHeight, small = narrow.matches;
  const k = small ? w / 402 : Math.min(1, (h - 48) / 874);
  // A short phone gets a scrolling screen, never one lower than 560 pt.
  const height = small ? Math.max(560, (h - 48) / k) : 874;
  phone.style.setProperty('--k', small ? Math.min(k, (h - 48) / height) : k); phone.style.setProperty('--h', `${height}px`);
}
addEventListener('resize', fit); fit(); render(); show();
