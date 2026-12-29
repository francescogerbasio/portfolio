const $ = (s, r = document) => r.querySelector(s);
const q = new URLSearchParams(location.search);
if (q.has('shot')) document.documentElement.classList.add('shot');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const svg = (d, n = 24) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  prenota: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', viaggi: '<path d="M3 7h18v3.500a1.500 1.500 0 000 3V17H3v-3.500a1.500 1.500 0 000-3zM14.500 7v10"/>', profilo: '<circle cx="12" cy="8" r="3.800"/><path d="M4.500 20c.8-3.800 3.800-5.500 7.500-5.500s6.700 1.700 7.500 5.500"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', swap: '<path d="M8 19V5M4.500 8.500L8 5l3.500 3.500M16 5v14M12.500 15.500L16 19l3.500-3.500"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', minus: '<path d="M6 12h12"/>', plus: '<path d="M6 12h12M12 6v12"/>',
};
const go = '<svg class="go" width="9" height="16" viewBox="0 0 9 16" aria-hidden="true"><path d="M1.500 2l6 6-6 6"/></svg>', down = '<svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1.500 1.500L6 6l4.500-4.500"/></svg>';
const TABS = { prenota: 'Prenota', viaggi: 'I miei viaggi', profilo: 'Profilo' };

// The prototype's clock is fixed: Tuesday 29 December 2026, 9:41.
const TODAY = '2026-12-29', LAST = '2027-01-31', NOW = 9 * 60 + 41;
const START = { mode: 'o', o: ['pescara', 'fiumicino'], b: ['castiglione', 'castelguidone'], day: TODAY, n: 1, pass: 'mensile', from: TODAY, who: { name: '', email: '' }, items: [], count: 41 };
const store = JSON.parse(sessionStorage.getItem('dicarlobus') || 'null') ?? structuredClone(START);
const keep = () => sessionStorage.setItem('dicarlobus', JSON.stringify(store));

const D = (iso) => new Date(`${iso}T12:00`);
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const add = (day, n) => { const d = D(day); d.setDate(d.getDate() + n); return iso(d); };
const fmt = (day, o) => D(day).toLocaleDateString('it-IT', o);
const long = (day) => fmt(day, { weekday: 'long', day: 'numeric', month: 'long' }).replace(/ 1 /, ' 1º '), short = (day) => fmt(day, { weekday: 'short', day: 'numeric', month: 'short' });
const rel = (day) => (day === TODAY ? 'oggi' : day === add(TODAY, 1) ? 'domani' : short(day));
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const min = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const span = (m) => [m >= 60 && `${Math.floor(m / 60)} h`, m % 60 && `${String(m % 60).padStart(m >= 60 ? 2 : 1, '0')} min`].filter(Boolean).join(' ');
const euro = (n) => `${n.toFixed(2).replace('.', ',')} €`;
const people = (n) => `${n} ${n === 1 ? 'passeggero' : 'passeggeri'}`;

const stop = (mode, id) => { if (mode === 'o') return { id, name: PLACES[id][0], sub: PLACES[id][1] }; return LINE.find((s) => s.id === id); };
const full = (s) => [s.name, s.sub].filter(Boolean).join(/^(Messer|di) /.test(s.sub) ? ' ' : ', ');
const title = (mode, r) => r.map((id) => stop(mode, id)).map((s) => (s.name.startsWith('Zona') ? s.sub : s.name)).join(' – ');

/** The local line runs on working days only; some runs depend on Saturdays and on school. */
function runsOn(kind, day) {
  const w = D(day).getDay(), md = day.slice(5), feast = w === 0 || ['12-25', '12-26', '01-01', '01-06'].includes(md), school = md > '01-06' && md < '12-23' && w !== 6;
  return !feast && (kind === 's' || (kind === 'v' && w !== 6) || (kind === 'a' && school) || (kind === 'n' && !school));
}
/** Departures between two stops on a day: { dep, arr, run, way }. null: the prototype has no times for this route. */
function trips(mode, [a, b], day) {
  if (mode === 'o') return COACH[`${a} ${b}`]?.map(([dep, arr]) => ({ dep, arr, day })) ?? null;
  const way = LINE.findIndex((s) => s.id === a) < LINE.findIndex((s) => s.id === b) ? 'out' : 'back', A = stop('b', a)[way], B = stop('b', b)[way];
  return (way === 'out' ? OUT : BACK).map((kind, run) => ({ dep: A[run], arr: B[run], run, way, day, kind })).filter((t) => t.dep !== '-' && t.arr !== '-' && runsOn(t.kind, day)).sort((x, y) => x.dep.localeCompare(y.dep));
}
/** The next n departures from now, over the following days when today is over. */
function upcoming(mode, route, n) {
  const list = [];
  for (let d = TODAY; list.length < n && d <= LAST; d = add(d, 1)) { const t = trips(mode, route, d); if (!t) return null; list.push(...t.filter((x) => d > TODAY || min(x.dep) > NOW)); }
  return list.slice(0, n);
}
const pass = () => store.items.find((i) => i.mode === 'b' && i.route.every((s) => store.b.includes(s)) && i.from <= TODAY && i.until >= TODAY);

const empty = (h, p, a = '') => `<div class="empty"><h2>${h}</h2><p>${p}</p>${a}</div>`;
const backBar = `<button class="icon" data-back aria-label="Indietro">${svg(I.back, 26)}</button>`;
const head = (h, p = '', big = '') => `<div class="top sub">${backBar}<h1 tabindex="-1" class="${big}">${h}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
const line = (t, note, price, href) => `<li><a href="${href}"><b>${t.dep} – ${t.arr}</b><span class="soft">${note}</span><span>${price}</span>${go}</a></li>`;
const dl = (rows) => `<dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const TEL = '<a href="tel:+390873342663">0873 342663</a>';

function departures() {
  const m = store.mode, r = store[m], blue = m === 'b';
  if (q.get('state') === 'loading') return '<div class="bones" role="status"><span class="sr">Carico le corse</span><div style="width:55%;height:22px"></div><div style="width:70%;height:40px"></div><div style="height:52px"></div><div style="height:44px"></div><div style="height:44px"></div></div>';
  if (q.get('state') === 'error') return empty('Non riesco a caricare le corse', 'Controlla la connessione. I biglietti che hai già si aprono anche offline.', '<a class="btn" href="?#/prenota">Riprova</a><a class="btn alt" href="#/viaggi">I miei viaggi</a>');
  const list = store.day === TODAY ? upcoming(m, r, 4) : trips(m, r, store.day);
  if (!list) return empty('Orari non inclusi nel prototipo', 'Per i biglietti ci sono solo le corse tra Pescara e Fiumicino.', '<button class="btn" data-reset>Torna a Pescara – Fiumicino</button>');
  const price = blue ? '' : euro(FARE * store.n), href = (t) => (blue ? `#/orario/${t.day}/${t.run}` : `#/acquista/${t.day}/${t.dep}`);
  if (!list.length) {
    let d = store.day; while (d < LAST && !trips(m, r, d).length) d = add(d, 1);
    const never = !trips(m, r, d).length;
    return empty(never ? 'Nessuna corsa tra queste fermate' : `Nessuna corsa ${long(store.day)}`, never ? 'Prova una fermata vicina.' : 'Questa linea non viaggia la domenica e nei festivi.', never ? '<a class="btn" href="#/fermata/a">Cambia fermata</a>' : `<button class="btn" data-day="${d}">Vedi ${long(d)}</button>`);
  }
  const buy = !blue ? '' : pass() ? `<a class="buy" href="#/t/${pass().id}"><span>Mostra l’abbonamento</span></a>` : `<a class="buy" href="#/abbonamento"><span>Scegli l’abbonamento</span></a>`;
  if (store.day !== TODAY) return `<div class="head"><h2>${cap(long(store.day))}</h2><p class="soft">${list.length} ${list.length === 1 ? 'corsa' : 'corse'}</p></div><ul>${list.map((t) => line(t, span(min(t.arr) - min(t.dep)), price, href(t))).join('')}</ul>${buy}`;
  const [t, ...rest] = list, wait = t.day === TODAY ? `Parte tra ${span(min(t.dep) - NOW)}` : `Parte ${rel(t.day)}`;
  return `<div class="head"><h2>Prossima partenza</h2><p class="soft">${blue ? 'Orario dal 7 settembre' : 'Orario aggiornato alle 9:41'}</p></div>
    <div class="next"><p>${t.dep} – ${t.arr}</p><p class="soft">${wait}. ${blue ? `${span(min(t.arr) - min(t.dep))} di viaggio` : `Diretto, ${span(min(t.arr) - min(t.dep))}`}</p>${blue ? buy : `<a class="buy" href="${href(t)}"><span>Acquista</span><span>${price}</span></a>`}</div>
    <ul>${rest.map((x) => line(x, x.day === TODAY ? span(min(x.arr) - min(x.dep)) : rel(x.day), price, href(x))).join('')}</ul>`;
}

const V = {
  prenota: () => {
    const m = store.mode, [a, b] = store[m].map((id) => stop(m, id)), tab = (k, l) => `<button data-mode="${k}" aria-pressed="${k === m}"><span>${l}</span></button>`;
    const end = (s, k) => `<a href="#/fermata/${k}"><b><i>${k}</i> <span>${s.name}</span></b>${s.sub ? `<span>${s.sub}</span>` : ''}</a>`;
    return { tone: m, html: `<div class="top"><h1 tabindex="-1"><img src="img/wordmark.webp" width="259" height="30" alt="Dicarlobus"></h1>
      <div class="kind" role="group" aria-label="Cosa ti serve">${tab('o', 'Biglietti')}${tab('b', 'Abbonamenti')}</div>
      <div class="trip">${end(a, 'da')}${end(b, 'a')}<button class="swap" data-swap aria-label="Inverti partenza e arrivo">${svg(I.swap)}</button></div>
      <div class="when"><button data-cal="day" aria-haspopup="dialog">${store.day === TODAY ? 'Oggi, ' : ''}${short(store.day)}${down}</button>${m === 'o' ? `<button data-people aria-haspopup="dialog">${people(store.n)}${down}</button>` : '<a href="#/orario">Tutto l’orario</a>'}</div></div><section class="pad">${departures()}</section>` };
  },
  fermata: (k) => {
    const m = store.mode, i = k === 'a' ? 1 : 0, list = m === 'o' ? Object.keys(PLACES).map((id) => stop('o', id)) : LINE;
    return { tone: m, html: `${head(i ? 'Dove vai?' : 'Da dove parti?')}<section class="pad"><ul>${list.map((s) => `<li><button class="pick" data-stop="${s.id}" data-i="${i}" aria-pressed="${store[m][i] === s.id}"><span><b>${s.name}</b>${s.sub ? `<span class="soft">${s.sub}</span>` : ''}</span>${store[m][i] === s.id ? svg(I.check) : ''}</button></li>`).join('')}</ul></section>` };
  },
  orario: (day = store.day, run) => {
    const r = store.b, list = trips('b', r, day), t = list.find((x) => String(x.run) === run) ?? list.find((x) => day > TODAY || min(x.dep) > NOW) ?? list[0];
    const h = head('Orario', `${title('b', r)}<br>${cap(long(day))}`);
    if (!t) return { tone: 'b', html: `${h}<section class="pad">${empty('Nessuna corsa in questo giorno', 'La linea non viaggia la domenica e nei festivi, e non tutte le corse fermano ovunque.', '<a class="btn" href="#/prenota">Scegli un altro giorno</a>')}</section>` };
    const stops = (t.way === 'out' ? LINE : [...LINE].reverse()).filter((s) => s[t.way][t.run] !== '-'), at = r.map((id) => stops.findIndex((s) => s.id === id));
    return { tone: 'b', html: `${h}<section class="pad"><div class="runs" role="group" aria-label="Partenza da ${stop('b', r[0]).name}">${list.map((x) => `<a class="chip" href="#/orario/${day}/${x.run}" ${x === t ? 'aria-current="true"' : ''}>${x.dep}</a>`).join('')}</div>
      <ol>${stops.map((s, n) => `<li class="${n < at[0] || n > at[1] ? 'out' : ''} ${at.includes(n) ? 'end' : ''}"><time>${s[t.way][t.run]}</time><span>${full(s)}</span>${n === at[0] ? '<span>Sali</span>' : n === at[1] ? '<span>Scendi</span>' : ''}</li>`).join('')}</ol>
      <p class="soft note">Orario valido dal 7 settembre 2026. La linea non viaggia la domenica e nei festivi.<br><a class="link" href="${PDF}" target="_blank" rel="noopener">Orario ufficiale in PDF</a></p></section>` };
  },
  abbonamento: () => ({ tone: 'b', html: `${head('Scegli l’abbonamento', `${title('b', store.b)}, nei due sensi`)}<section class="pad"><div role="radiogroup" aria-label="Tipo di abbonamento">${PASSES.map(([id, l, note, p]) => `<label class="opt"><input type="radio" name="pass" value="${id}" ${id === store.pass ? 'checked' : ''}><span><b>${l}</b><span class="soft">${note}</span></span><span>${euro(p)}</span></label>`).join('')}</div>
    <button class="row" data-cal="from" aria-haspopup="dialog"><span>Valido da</span><b>${store.from === TODAY ? 'oggi, ' : ''}${short(store.from)} ${down}</b></button></section>`, act: '<a class="btn" href="#/acquista/pass">Vai al pagamento</a>' }),
  acquista: (day, dep) => {
    const p = day === 'pass' && PASSES.find((x) => x[0] === store.pass), t = !p && trips('o', store.o, day)?.find((x) => x.dep === dep);
    if (!p && !t) return V.prenota();
    const total = p ? p[3] : FARE * store.n;
    return { tone: p ? 'b' : 'o', html: `${p ? head(p[1], `${title('b', store.b)}<br>Dal ${short(store.from)}`) : head(`${t.dep} – ${t.arr}`, `${title('o', store.o)}<br>${cap(long(day))}, ${people(store.n)}`, 'time')}
      <section class="pad"><form id="f" novalidate><label for="name">Nome e cognome</label><input id="name" name="name" autocomplete="name" maxlength="80" required data-e="Scrivi il nome di chi viaggia.">
      <label for="email">Email per la ricevuta</label><input id="email" name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" required data-e="Scrivi un’email valida, come nome@posta.it."></form><div id="pay" role="alert"></div>
      ${p ? dl([['Quando', p[0] === 'corsa' ? 'Una corsa entro un anno.' : `Fino a ${long(until(p[0]))}.`]]) : dl([['Bagagli', '2 in stiva e uno zaino piccolo, inclusi.'], ['Cambi', 'Data e ora si cambiano gratis sulla stessa tratta.'], ['Rimborsi', 'Fino a 48 ore prima, con penale del 20%.']])}</section>`,
      act: `<button class="btn" type="submit" form="f">Paga ${euro(total)}</button>`, after: () => form(() => buy(p, t, total)) };
  },
  viaggi: () => {
    const list = [...store.items].sort((a, b) => a.from.localeCompare(b.from) || (a.dep ?? '').localeCompare(b.dep ?? ''));
    const item = (i) => `<li class="mine ${i.mode}"><a href="#/t/${i.id}"><span><b>${title(i.mode, i.route)}</b><span class="soft">${i.mode === 'o' ? `${cap(rel(i.from))}, ${i.dep} – ${i.arr}` : `${i.name}, fino al ${fmt(i.until, { day: 'numeric', month: 'long', year: 'numeric' })}`}</span></span>${go}</a></li>`;
    const part = (m, l) => { const x = list.filter((i) => i.mode === m); return x.length ? `<h2 class="day">${l}</h2><ul>${x.map(item).join('')}</ul>` : ''; };
    return { html: `<section class="pad"><h1 tabindex="-1" class="plain">I miei viaggi</h1>${list.length ? part('b', 'Abbonamenti') + part('o', 'Biglietti') : empty('Non hai ancora biglietti', 'Quelli che compri restano qui e si aprono anche offline.', '<a class="btn" href="#/prenota">Cerca una corsa</a>')}</section>` };
  },
  t: (id) => {
    const i = store.items.find((x) => x.id === id); if (!i) return V.viaggi();
    const o = i.mode === 'o', [a, b] = i.route.map((s) => stop(i.mode, s));
    return { tone: i.mode, html: `${o ? head(`${i.dep} – ${i.arr}`, `${title('o', i.route)}<br>${cap(long(i.from))}`, 'time') : head(i.name, `${title('b', i.route)}<br>Dal ${fmt(i.from, { day: 'numeric', month: 'long' })} al ${fmt(i.until, { day: 'numeric', month: 'long', year: 'numeric' })}`)}
      <section class="pad"><div class="qr"><img src="img/qr.svg" width="232" height="232" alt="Codice QR ${i.code}"><p><b>Mostralo all’autista quando sali</b></p><p class="soft">${i.code}</p></div>
      ${dl([[o && i.n > 1 ? 'Passeggeri' : 'Passeggero', esc(i.who) + (o && i.n > 1 ? ` e altri ${i.n - 1}`.replace('altri 1', 'un’altra persona') : '')], ...(o ? [['Sali a', `${full(a)}<br><a href="https://www.openstreetmap.org/search?query=${encodeURIComponent(`${a.sub.split(', ').pop()}, ${a.name}`)}" target="_blank" rel="noopener">Apri la mappa</a>`], ['Scendi a', full(b)], ['Bagagli', '2 in stiva e uno zaino piccolo. Un bagaglio in più costa 5 € o 8 €.'], ['Rimborsi', `Fino a 48 ore prima, con penale del 20%. Fino alla partenza, un buono del 100%. Chiama ${TEL}.`]] : [['Tratta', `${full(a)} – ${full(b)}, nei due sensi`]])])}</section>`,
      act: o ? `<a class="btn alt" href="#/cambia/${id}">Cambia corsa</a>` : '<a class="btn alt" href="#/orario">Vedi l’orario</a>' };
  },
  cambia: (id) => {
    const i = store.items.find((x) => x.id === id); if (!i) return V.viaggi();
    const day = store.move ?? i.from, list = trips('o', i.route, day).filter((t) => day > TODAY || min(t.dep) > NOW);
    return { tone: 'o', html: `<div class="top sub">${backBar}<h1 tabindex="-1">Cambia corsa</h1><p>${title('o', i.route)}, gratis</p><div class="when flush"><button data-cal="move" aria-haspopup="dialog">${cap(long(day))}${down}</button></div></div><section class="pad">${list.length ? `<ul>${list.map((t) => { const mine = day === i.from && t.dep === i.dep; return `<li><button class="pick" data-move="${id}" data-dep="${t.dep}" data-date="${day}" ${mine ? 'disabled' : ''}><span><b>${t.dep} – ${t.arr}</b><span class="soft">${mine ? 'La tua corsa' : span(min(t.arr) - min(t.dep))}</span></span>${mine ? svg(I.check) : go}</button></li>`; }).join('')}</ul>` : empty('Per oggi non ci sono altre corse', 'Scegli un altro giorno.', '<button class="btn" data-cal="move">Scegli il giorno</button>')}</section>` };
  },
  profilo: () => ({ html: `<section class="pad"><h1 tabindex="-1" class="plain">Profilo</h1><p class="soft">Li trovi già scritti quando paghi.</p>
    <label for="pname">Nome e cognome</label><input id="pname" data-who="name" autocomplete="name" maxlength="80"><label for="pemail">Email</label><input id="pemail" data-who="email" type="email" inputmode="email" autocomplete="email" maxlength="120">
    <h2 class="day">Assistenza</h2>${dl([['Telefono', `${TEL}<br>Tutti i giorni, 8 – 20`], ['Bagagli', '2 in stiva e uno zaino piccolo, inclusi. Uno in più costa 5 € o 8 €.'], ['Cambi', 'Data e ora si cambiano gratis sulla stessa tratta, dal biglietto o al telefono.'], ['Rimborsi', 'Fino a 48 ore prima, con penale del 20%. Fino alla partenza, un buono del 100%.']])}
    <p class="soft note demo">Questo è un prototipo. I tuoi dati restano nel browser.<br><a class="link" href="../../work/dicarlobus.html">Torna al case study</a></p></section>`, after: () => document.querySelectorAll('[data-who]').forEach((c) => { c.value = store.who[c.dataset.who]; c.oninput = () => { store.who[c.dataset.who] = c.value; keep(); }; }) }),
};
function until(kind) { if (kind === 'settimanale') return add(store.from, 4); const d = D(store.from); if (kind === 'corsa') d.setFullYear(d.getFullYear() + 1); else { const day = d.getDate(); d.setMonth(d.getMonth() + 1); if (d.getDate() !== day) d.setDate(0); } d.setDate(d.getDate() - 1); return iso(d); }

function form(pay) {
  const f = $('#f'); for (const c of f.elements) if (c.name) c.value = store.who[c.name];
  f.oninput = ({ target: c }) => { store.who[c.name] = c.value; keep(); if (c.validity.valid) { c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); $(`#e-${c.name}`)?.remove(); } };
  f.onsubmit = (ev) => {
    ev.preventDefault(); f.querySelectorAll('.err').forEach((n) => n.remove());
    const bad = [...f.querySelectorAll('[data-e]')].filter((c) => { const no = !c.value.trim() || !c.validity.valid; c.toggleAttribute('aria-invalid', no); if (no) { c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', `e-${c.name}`); c.insertAdjacentHTML('afterend', `<p class="err" id="e-${c.name}">${c.dataset.e}</p>`); } return no; });
    if (bad.length) bad[0].focus(); else pay();
  };
}
let failed = false;
function buy(p, t, total) {
  const b = $('#act .btn'), at = location.hash; if (b.disabled) return;
  b.disabled = true; b.textContent = 'Pagamento in corso…'; $('#pay').innerHTML = '';
  setTimeout(() => {
    if (location.hash !== at) return; // left the page before the payment ended
    if (q.get('state') === 'payerror' && !failed) { failed = true; b.disabled = false; b.textContent = `Paga ${euro(total)}`; $('#pay').innerHTML = '<p class="err">Il pagamento non è riuscito. Non ti abbiamo addebitato niente. Riprova o usa un’altra carta.</p>'; b.focus(); return; }
    const id = String(++store.count), base = { id, code: `DEMO ${id.padStart(3, '0')}`, who: store.who.name.trim() };
    store.items.push(p ? { ...base, mode: 'b', route: [...store.b], name: p[1], from: store.from, until: until(p[0]) } : { ...base, mode: 'o', route: [...store.o], from: t.day, dep: t.dep, arr: t.arr, n: store.n }); keep();
    location.replace(`#/t/${id}`); toast(p && p[0] !== 'corsa' ? 'Abbonamento acquistato' : 'Biglietto acquistato');
  }, 900);
}
let timer;
function toast(text, undo) {
  $('#toast').innerHTML = `<div class="toast"><span>${text}</span>${undo ? '<button>Annulla</button>' : ''}</div>`;
  if (undo) $('#toast button').onclick = () => { undo(); $('#toast').innerHTML = ''; };
  clearTimeout(timer); timer = setTimeout(() => { $('#toast').innerHTML = ''; }, 6000);
}
const sheet = (html) => { const d = $('#sheet'); d.innerHTML = html; d.style.setProperty('--b', `${innerHeight - $('#app').getBoundingClientRect().bottom + 1}px`); if (!d.open) d.showModal(); };
const sheetHead = (t) => `<header><h2 id="sheetT">${t}</h2><button class="icon" data-close aria-label="Chiudi">${svg(I.close, 26)}</button></header>`;
function calendar(key) {
  const now = key === 'move' ? store.move ?? store.items.find((i) => i.id === location.hash.split('/')[2]).from : store[key], blue = store.mode === 'b' && key === 'day';
  const month = (first, last) => { let s = '<span></span>'.repeat((D(first).getDay() + 6) % 7); for (let d = first; d <= last; d = add(d, 1)) s += `<button data-${key === 'day' ? 'day' : key === 'from' ? 'start' : 'moveday'}="${d}" aria-pressed="${d === now}" ${blue && !trips('b', store.b, d).length ? 'disabled' : ''} aria-label="${long(d)}">${D(d).getDate()}</button>`; return `<h3>${cap(fmt(first, { month: 'long', year: 'numeric' }))}</h3><div class="cal">${s}</div>`; };
  sheet(`${sheetHead(key === 'from' ? 'Da che giorno?' : 'Quando parti?')}<div class="cal" aria-hidden="true">${['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map((d) => `<span>${d}</span>`).join('')}</div>${month(TODAY, '2026-12-31')}${month('2027-01-01', LAST)}${blue ? '<p class="soft">Nei giorni in grigio la linea non viaggia.</p>' : ''}`);
  $('#sheet [aria-pressed=true]')?.focus();
}
function passengers(sel) {
  sheet(`${sheetHead('Quanti siete?')}<div class="step"><button class="swap" data-n="-1" aria-label="Togli un passeggero" ${store.n === 1 ? 'disabled' : ''}>${svg(I.minus)}</button><p role="status">${people(store.n)}</p><button class="swap" data-n="1" aria-label="Aggiungi un passeggero" ${store.n === 9 ? 'disabled' : ''}>${svg(I.plus)}</button></div><button class="btn" data-close>Fatto</button>`);
  ($(`#sheet [data-n="${sel}"]:not(:disabled)`) ?? $('#sheet .swap:not(:disabled)')).focus();
}
const scrolls = {};
let route = '', started = false;
function draw(move = true) {
  const [name, ...args] = location.hash.slice(2).split('/').map(decodeURIComponent), v = V[name] ? name : 'prenota', m = $('#view');
  if (move && route) scrolls[route] = m.scrollTop;
  if (location.hash.slice(2) !== route) { $('#sheet').close(); if (v !== 'cambia') delete store.move; }
  const s = V[v](...args);
  $('#app').dataset.tone = s.tone ?? ''; m.innerHTML = s.html; $('#act').innerHTML = s.act ? `<div class="act">${s.act}</div>` : '';
  $('#tabs').hidden = !TABS[v];
  $('#tabs').innerHTML = Object.entries(TABS).map(([t, l]) => `<a href="#/${t}" ${t === v ? 'aria-current="page"' : ''}>${svg(I[t])}${l}</a>`).join('');
  document.title = v === 'prenota' ? 'Prenota, Dicarlobus' : `${$('h1', m).textContent}, Dicarlobus`;
  s.after?.();
  if (move) { route = location.hash.slice(2); m.scrollTop = TABS[v] ? scrolls[route] ?? 0 : 0; if (started) $('h1', m)?.focus({ preventScroll: true }); }
}
/** Redraw in place: same scroll, same focused control. */
function redraw(sel) { const m = $('#view'), y = m.scrollTop; draw(false); m.scrollTop = y; (sel && $(sel))?.focus({ preventScroll: true }); }
const leave = (to) => { if (history.state?.in) history.back(); else location.hash = to; };
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  const d = b.dataset, m = store.mode;
  if ('restart' in d) { sessionStorage.removeItem('dicarlobus'); location.hash = '#/prenota'; location.reload(); }
  else if (d.mode) { store.mode = d.mode; keep(); redraw(`[data-mode="${d.mode}"]`); $('#view').scrollTop = 0; }
  else if ('swap' in d) { store[m].reverse(); keep(); redraw('[data-swap]'); }
  else if ('reset' in d) { store.o = [...START.o]; keep(); redraw('[data-swap]'); }
  else if (d.stop) { const i = Number(d.i), r = store[m]; if (r[1 - i] === d.stop) r.reverse(); else r[i] = d.stop; keep(); leave('#/prenota'); }
  else if (d.cal) calendar(d.cal);
  else if ('people' in d) passengers();
  else if (d.n) { store.n += Number(d.n); keep(); redraw(); passengers(d.n); }
  else if ('close' in d) $('#sheet').close();
  else if (d.day) { store.day = d.day; keep(); $('#sheet').close(); redraw('[data-cal]'); }
  else if (d.start) { store.from = d.start; keep(); $('#sheet').close(); redraw('[data-cal]'); }
  else if (d.moveday) { store.move = d.moveday; $('#sheet').close(); redraw('[data-cal]'); }
  else if (d.move) {
    const i = store.items.find((x) => x.id === d.move), old = { from: i.from, dep: i.dep, arr: i.arr }, t = trips('o', i.route, d.date).find((x) => x.dep === d.dep);
    Object.assign(i, { from: d.date, dep: t.dep, arr: t.arr }); keep(); leave(`#/t/${i.id}`);
    toast('Corsa cambiata', () => { Object.assign(i, old); keep(); redraw(); });
  }
  else if ('back' in d) leave('#/prenota');
});
document.addEventListener('change', (ev) => { if (ev.target.name === 'pass') { store.pass = ev.target.value; keep(); } });
$('#sheet').addEventListener('click', (ev) => { if (ev.target === ev.currentTarget) ev.currentTarget.close(); });
addEventListener('hashchange', () => { if (!history.state) history.replaceState({ in: true }, ''); draw(); });
if (!location.hash) history.replaceState(null, '', `${location.search}#/prenota`);
draw(); started = true;
