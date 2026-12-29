const DAYS = [['Vie', 'Viernes'], ['Sáb', 'Sábado'], ['Dom', 'Domingo'], ['Lun', 'Lunes'], ['Mar', 'Martes'], ['Mié', 'Miércoles']];
const MAX = 4;
const ROOM = Object.fromEntries($$('[data-time]').map((el) => [el.dataset.time, el.dataset.room]));
const fresh = () => ({ day: 0, time: '19:00', seats: [], method: 'card', save: false, ticket: null });
let st = fresh();

widget('[data-day]', 'radio', 'Día'); widget('[data-time]', 'radio', 'Hora'); widget('[data-method]', 'radio', 'Método de pago');
widget('[data-seat], [data-save]', 'checkbox');

const euro = (n) => `${(n * 7.45).toFixed(2).replace('.', ',')} €`;
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} y ${a.at(-1)}`);
const first = new Set($$('[data-seat]').filter((el) => $('.taken, .seat:not(.free, .sel)', el)).map((el) => el.dataset.seat));
/** The 19:00 screening on day one matches the designs; the others get their own fixed pattern. */
const taken = (id) => (st.day === 0 && st.time === '19:00' ? first.has(id) : (id.charCodeAt(0) * 7 + id[1] * 5 + st.day * 3 + parseInt(st.time)) % 11 < 4);
const check = $('.time.on svg').cloneNode(true);

function describe({ day, time, seats }) {
  const n = seats.length, rows = [...new Set(seats.map((s) => s[0]))], one = rows.length === 1, nums = one ? seats.map((s) => s[1]) : seats;
  return {
    day: `${DAYS[day][1]}, ${24 + day} de enero`, when: `${DAYS[day][0]}, ${24 + day} de enero · ${time}`, time, room: ROOM[time],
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
  $$('[data-day]').forEach((el) => { const on = +el.dataset.day === st.day; el.classList.toggle('on-bone', on); el.firstElementChild.className = `xs ${on ? 'b' : 'muted'}`; mark(el, on); });
  $$('[data-time]').forEach((el) => { const on = el.dataset.time === st.time; el.classList.toggle('on', on); $('svg', el)?.remove(); if (on) el.prepend(check); mark(el, on); });
  $$('[data-seat]').forEach((el) => {
    const id = el.dataset.seat, t = taken(id), on = st.seats.includes(id);
    el.innerHTML = t ? '<div class="seat"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><circle cx="6" cy="6" r="5" fill="#A394A9"/></svg></div>' : `<div class="seat ${on ? 'sel' : 'free'}">${id[1]}</div>`;
    el.setAttribute('aria-label', `Fila ${id[0]}, butaca ${id[1]}${t ? ', ocupada' : ''}`); el.setAttribute('aria-disabled', t); el.tabIndex = t ? -1 : 0; mark(el, on);
  });
  $$('[data-row]').forEach((el) => { el.style.color = st.seats.some((s) => s[0] === el.dataset.row) ? '#EB4E92' : '#B9ABBD'; });
  $('[data-go="pago"]').setAttribute('aria-disabled', !st.seats.length);
  $$('[data-method]').forEach((el) => { const on = el.dataset.method === st.method; el.style.border = on ? '2px solid #EB4E92' : ''; el.style.fontWeight = on ? 700 : ''; mark(el, on); });
  $$('[data-card]').forEach((el) => { el.hidden = st.method !== 'card'; });
  const box = $('[data-save]'); mark(box, st.save);
  box.firstElementChild.style.background = st.save ? '#EB4E92' : '';
  box.firstElementChild.innerHTML = st.save ? '<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="#15101A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>' : '';
}

const act = {
  book: () => { st.ticket = { day: st.day, time: st.time, seats: [...st.seats] }; st.seats = []; $('[data-act="wallet"]').textContent = 'Añadir a Cartera de Apple'; render(); go('entrada'); },
  wallet: () => { $('[data-act="wallet"]').textContent = 'Añadida a Cartera'; say('Entrada añadida a Cartera de Apple.'); },
};
function session(change) { Object.assign(st, change, { seats: [] }); render(); }

function tap(d) {
  if (d.pick && d.pick !== st.time) session({ time: d.pick, day: 0 });
  act[d.act]?.();
  if (d.day && +d.day !== st.day) session({ day: +d.day });
  else if (d.time && d.time !== st.time) session({ time: d.time });
  else if (d.method) { st.method = d.method; render(); }
  else if ('save' in d) { st.save = !st.save; render(); }
  else if (d.seat && !taken(d.seat)) {
    if (st.seats.includes(d.seat)) st.seats = st.seats.filter((s) => s !== d.seat);
    else if (st.seats.length === MAX) return say(`Puedes elegir hasta ${MAX} butacas.`);
    else st.seats = [...st.seats, d.seat].sort();
    render();
  }
}

prototype({
  home: 'inicio', parent: { cartelera: 'inicio', detalle: 'inicio', butacas: 'detalle', pago: 'butacas', entrada: 'inicio' }, tap,
  reset() { st = fresh(); render(); },
  blocked(to) {
    if (to === 'pago' && !st.seats.length) return { instead: 'butacas', why: 'Elige al menos una butaca.' };
    if (to === 'entrada' && !st.ticket) return { instead: 'inicio', why: 'Todavía no tienes entradas.' };
  },
});
