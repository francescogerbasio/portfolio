const DAYS = { 14: 'Lunedì', 15: 'Martedì', 16: 'Mercoledì', 17: 'Giovedì', 18: 'Venerdì', 19: 'Sabato' };
const STOPS = { Pescara: 'P.zza Repubblica', Fiumicino: 'Aeroporto, T3' };
const TRIPS = [['03:30', '06:25'], ['05:45', '09:10'], ['07:25', '10:45'], ['10:15', '13:40'], ['11:55', '15:00']];
const NAMES = ['Marco Bianchi', 'Anna', 'Paolo'];
const PASS = { single: ['2,30', '1 corsa, solo andata', '15 set 2026'], week: ['10,20', 'Settimanale, corse illimitate', '19 set 2026'], month: ['35,90', 'Mensile, corse illimitate', '14 ott 2026'] };
const MAX = 4;
const fresh = () => ({ from: 'Pescara', to: 'Fiumicino', day: 15, n: 2, trip: 2, method: 'apple', pass: 'month', run: 1, ticket: null, card: null, last: null });
let st = fresh();

widget('[data-day]', 'radio', 'Giorno'); widget('[data-method]', 'radio', 'Metodo di pagamento'); widget('[data-pass]', 'radio', 'Abbonamento'); widget('[data-run]', 'radio', 'Partenza da Castiglione');

const euro = (cents) => `${(cents / 100).toFixed(2).replace('.', ',')} €`;
function describe({ from, to, day, n, trip, method, pass }) {
  const fare = day === 17 ? 1590 : 1990;
  return {
    from, to, fromStop: STOPS[from], toStop: STOPS[to], route: `${from} – ${to}`, stops: `${STOPS[from]}, ${STOPS[to]}`.replace('Aeroporto, T3', 'Aeroporto T3'), sign: to.toUpperCase(),
    dateShort: `${DAYS[day].slice(0, 3)} ${day} set`, date: `${DAYS[day]} ${day} settembre 2026`, people: `${n} ${n > 1 ? 'adulti' : 'adulto'}`, dep: TRIPS[trip][0], arr: TRIPS[trip][1],
    fare: euro(fare), each: `${n} × ${euro(fare)}`, total: euro(n * fare), others: NAMES.slice(0, n - 1).join(', '), othersKind: n > 2 ? 'Adulti' : 'Adulto',
    payCta: method === 'apple' ? 'Paga con Apple Pay' : 'Paga con carta', passCta: `Paga ${PASS[pass][0]} € con Apple Pay`, passName: PASS[pass][1], until: PASS[pass][2],
  };
}

function render() {
  for (const s of $$('.s')) {
    const local = /^s-(abbonamenti|tessera)$/.test(s.id), data = s.id === 's-biglietto' ? st.ticket : s.id === 's-tessera' ? st.card : st;
    if (data) { const d = { ...describe(data), ...(local && { sign: 'VASTO', holder: 'Giulia Bianchi' }) }; $$('[data-b]', s).forEach((el) => { el.textContent = d[el.dataset.b]; }); }
  }
  for (const key of ['day', 'method', 'pass', 'run']) $$(`[data-${key}]`).forEach((el) => { const on = el.dataset[key] === String(st[key]); el.classList.toggle('on', on); mark(el, on); });
  $$('[data-line]').forEach((el) => { el.hidden = +el.dataset.line !== st.run; });
  $('#s-orario .scroll > div').style.height = `${262 + $(`[data-line="${st.run}"]`).childElementCount * 38 + 100}px`;
  $('[data-others]').hidden = st.n === 1;
  $('[data-act="less"]').setAttribute('aria-disabled', st.n === 1); $('[data-act="more"]').setAttribute('aria-disabled', st.n === MAX);
}

const act = {
  swap: () => { [st.from, st.to] = [st.to, st.from]; },
  less: () => { st.n = Math.max(1, st.n - 1); },
  more: () => { if (st.n === MAX) say(`Puoi prenotare fino a ${MAX} posti.`); else st.n++; },
  oneway: () => say('Nel prototipo si prenota solo l’andata.'),
  mine: () => (st.last ? go(st.last) : say('Non hai ancora biglietti.')),
  buy: () => { st.ticket = { ...st }; st.last = 'biglietto'; render(); go('biglietto'); },
  pass: () => { st.card = { ...st }; st.last = 'tessera'; render(); go('tessera'); },
  wallet: () => say('Aggiunto a Wallet.'),
};

// The sign over the windscreen alternates with a second line, as on the real coaches.
let second = false;
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => {
  if (document.hidden) return;
  second = !second;
  $$('.s:not([hidden]) .led[data-b="sign"]').forEach((el) => { const local = el.closest('#s-abbonamenti, #s-tessera'); el.textContent = second ? (local ? 'DAI MONTI' : 'NO STOP') : local ? 'VASTO' : (el.closest('#s-biglietto') ? st.ticket : st).to.toUpperCase(); });
}, 2800);

prototype({
  home: 'prenota', parent: { corse: 'prenota', conferma: 'corse', biglietto: 'prenota', abbonamenti: 'prenota', orario: 'abbonamenti', tessera: 'abbonamenti' },
  tap(d) {
    act[d.act]?.();
    for (const key of ['day', 'trip', 'run']) if (d[key]) st[key] = +d[key];
    for (const key of ['method', 'pass']) if (d[key]) st[key] = d[key];
    render();
  },
  reset() { st = fresh(); render(); },
  blocked(to) {
    if (to === 'biglietto' && !st.ticket) return { instead: 'prenota', why: 'Non hai ancora biglietti.' };
    if (to === 'tessera' && !st.card) return { instead: 'abbonamenti', why: 'Non hai ancora un abbonamento.' };
  },
  shown(to, from) {
    const el = $(`#s-${to}`), pair = ['prenota', 'abbonamenti'];
    el.classList.remove('drive');
    if (!from || (pair.includes(to) && pair.includes(from)) || ['biglietto', 'tessera'].includes(to)) { void el.offsetWidth; el.classList.add('drive'); }
  },
});
