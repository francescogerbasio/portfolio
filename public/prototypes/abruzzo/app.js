const $ = (s, r = document) => r.querySelector(s);
const q = new URLSearchParams(location.search);
if (q.has('shot')) document.documentElement.classList.add('shot');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const DAYS = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
const date = (d) => new Date(2024, 7, d);
const dm = (d) => `${date(d).getDate()} ${date(d).getMonth() === 7 ? 'agosto' : 'settembre'}`;
const long = (d) => `${DAYS[date(d).getDay()]} ${dm(d)}`;
const low = (s) => s[0].toLowerCase() + s.slice(1);
const ZONES = { montagna: ['Montagna', '#fff', '#7C8782', 'in montagna'], collina: ['Collina', '#0B7A43', '#0B7A43', 'in collina'], mare: ['Mare', '#0B5CAD', '#0B5CAD', 'al mare'] };
const KINDS = ['Sagre', 'Concerti', 'Storia', 'Bambini', 'Musei', 'Mangiare', 'Botteghe', 'Mare'];
const TODAY = 24;
const store = JSON.parse(sessionStorage.getItem('abruzzo') || 'null') ?? { day: TODAY, zone: '', pzone: '', saved: ['veneralia', 'lauro', 'guerriero'], kinds: ['Sagre', 'Concerti'], mine: [] };
const keep = () => sessionStorage.setItem('abruzzo', JSON.stringify(store));
const events = () => [...EVENTS, ...store.mine];
const find = (id) => [...events(), ...PLACES].find((e) => e.id === id);
const on = (d) => events().filter((e) => e.from <= d && d <= e.to).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'));

/** The next day an event is on: a festival already running counts as today. */
const next = (e) => (e.to >= TODAY ? Math.max(e.from, TODAY) : e.from);

const svg = (d, n = 26) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const I = {
  cal: '<rect x="4" y="5.500" width="16" height="14.500" rx="2.500"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>', find: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>', save: '<path d="M7 4h10v16l-5-4-5 4z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', share: '<path d="M12 15V4M8 7.500L12 3.500l4 4M6 11v8.500h12V11"/>', next: '<path d="M9 5l7 7-7 7"/>',
  eventi: '<path d="M4 7h16v3.500a1.500 1.500 0 000 3V17H4v-3.500a1.500 1.500 0 000-3z"/>', esperienze: '<circle class="line" cx="12" cy="12" r="8.500"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>', profilo: '<circle cx="12" cy="8.500" r="3.700"/><path d="M5 20c1-4 4-5 7-5s6 1 7 5"/>',
};
const swatch = (z) => `<svg class="sw" viewBox="0 0 18 11" aria-hidden="true"><path d="M6 .5h11.500l-5.500 10H.5z" fill="${ZONES[z][1]}" stroke="${ZONES[z][2]}"/></svg>`;
const where = (e) => `<p class="where">${swatch(e.zone)}${esc(e.town)}, ${e.zone}</p>`;
const saveBtn = (e) => `<button class="icon save" data-save="${e.id}" aria-pressed="${store.saved.includes(e.id)}" aria-label="Salva ${esc(e.name)}">${svg(I.save, 24)}</button>`;
const span = (e) => (e.from === e.to ? long(e.from) : date(e.from).getMonth() === date(e.to).getMonth() ? `Dal ${date(e.from).getDate()} al ${dm(e.to)}` : `Dal ${dm(e.from)} al ${dm(e.to)}`);
const when = (e) => (e.time ? `<time>${e.time}</time>` : `<time>${date(e.from).getDate()}–${date(e.to).getDate()}<small>${dm(e.to).split(' ')[1]}</small></time>`);
const row = (e) => `<li><div class="ev">${e.from ? when(e) : `<time><small style="font-size:.9375rem">${e.kind}</small></time>`}<div><h3><a class="hit" href="#/e/${e.id}">${esc(e.name)}</a></h3>${where(e)}</div>${saveBtn(e)}</div></li>`;
const big = (e, line) => `<article class="top"><img class="photo" src="img/${e.photo}.jpg" alt="${esc(e.alt)}"><div class="ev"><div><h2><a class="hit" href="#/e/${e.id}">${esc(e.name)}</a></h2><p style="margin-top:2px">${line}</p>${where(e)}</div>${saveBtn(e)}</div></article>`;
const flag = (list, zone, noun) => `<div class="flag ${zone ? 'pick' : ''}" role="group" aria-label="Filtra per zona">${Object.entries(ZONES).map(([z, [l]]) => { const n = list.filter((e) => e.zone === z).length; return `<button data-zone="${z}" aria-pressed="${z === zone}"><b>${l}</b><span>${n} ${noun[n === 1 ? 0 : 1]}</span></button>`; }).join('')}</div>`;
const empty = (h, p, a = '') => `<div class="empty"><h2>${h}</h2><p>${p}</p>${a}</div>`;
const backBar = (extra = '') => `<div class="bar"><button class="icon" data-back aria-label="Indietro">${svg(I.back)}</button>${extra}</div>`;

const V = {
  benvenuto: () => ({ html: `<img class="photo welcome" src="img/ferragosto.jpg" alt="Un ragazzo sale sul palo della cuccagna in spiaggia a Pescara, circondato dalla folla">
    <h1 tabindex="-1" style="margin-top:20px">Cosa ti piace fare?</h1><p class="where" style="font-size:1.0625rem">Lo mettiamo in cima. Puoi cambiarlo dal profilo.</p>${chips()}`,
    act: `<a class="btn alt" href="#/eventi">Salta</a><a class="btn" href="#/eventi">Vedi gli eventi</a>` }),
  eventi: () => {
    const head = `<header><h1 tabindex="-1">${long(store.day)}</h1><div style="display:flex;margin-right:-8px;gap:8px"><button class="icon" data-cal aria-label="Scegli un altro giorno">${svg(I.cal)}</button><a class="icon" href="#/cerca" aria-label="Cerca un evento">${svg(I.find)}</a></div></header>`;
    if (q.get('state') === 'loading') return { html: `${head}<div class="bones" role="status" style="margin-top:14px"><span class="sr">Carico gli eventi</span><div style="height:64px"></div><div style="height:222px"></div><div style="height:26px;width:75%"></div><div style="height:20px;width:45%"></div><div style="height:56px"></div><div style="height:56px"></div></div>` };
    if (q.get('state') === 'error') return { html: head + empty('Non riesco a caricare gli eventi', 'Controlla la connessione. Gli eventi salvati si vedono anche offline.', `<a class="btn" href="?#/eventi">Riprova</a> <a class="btn alt" href="#/salvati">Vedi i salvati</a>`) };
    const all = on(store.day), list = all.filter((e) => !store.zone || e.zone === store.zone);
    const liked = (e) => (store.kinds.includes(e.kind) ? 0 : 1), top = list.filter((e) => e.photo).sort((a, b) => liked(a) - liked(b))[0];
    if (!all.length) return { html: head + empty('Nessun evento in questo giorno', 'Prova un altro giorno, oppure guarda i posti sempre aperti.', `<button class="btn" data-cal>Scegli un giorno</button>`) };
    return { html: head + flag(all, store.zone, ['evento', 'eventi']) + (list.length ? '' : empty(`Niente ${ZONES[store.zone][3]}`, `Ci sono ${all.length} eventi nel resto della regione.`.replace('sono 1 eventi', 'è 1 evento'), '<button class="btn" data-zone="">Mostra tutta la regione</button>'))
      + (top ? big(top, top.time ? `Dalle <time>${top.time}</time>${top.place ? `, ${low(top.place)}` : ''}` : span(top)) : '') + (list.length > (top ? 1 : 0) ? `<ul>${list.filter((e) => e !== top).map(row).join('')}</ul>` : '') };
  },
  esperienze: () => {
    const list = PLACES.filter((e) => !store.pzone || e.zone === store.pzone);
    return { html: `<header style="min-height:44px"><h1 tabindex="-1">Esperienze</h1></header>${flag(PLACES, store.pzone, ['posto', 'posti'])}${list.map((e) => (e.photo ? `<div class="place">${big(e, esc(e.place))}</div>` : `<ul class="place">${row(e)}</ul>`)).join('')}` };
  },
  salvati: () => {
    const s = store.saved.map(find).filter(Boolean), ev = s.filter((e) => e.from).sort((a, b) => next(a) - next(b)), pl = s.filter((e) => !e.from), days = [...new Set(ev.map(next))];
    return { html: `<header style="min-height:44px"><h1 tabindex="-1">Salvati</h1></header>${s.length ? '' : empty('Non hai ancora salvato niente', 'Tocca il segnalibro accanto a un evento per ritrovarlo qui, anche offline.', '<a class="btn" href="#/eventi">Vedi gli eventi</a>')}
      ${days.map((d) => `<h2 class="day">${long(d)}</h2><ul>${ev.filter((e) => next(e) === d).map(row).join('')}</ul>`).join('')}${pl.length ? `<h2 class="day">Senza data</h2><ul>${pl.map(row).join('')}</ul>` : ''}` };
  },
  profilo: () => ({ html: `<header style="min-height:44px"><h1 tabindex="-1">Profilo</h1></header><h2 class="day">Cosa ti piace fare</h2>${chips()}
    <h2 class="day" style="margin-top:32px">Organizzi un evento?</h2><p>Pro loco, locali e associazioni lo pubblicano qui, nello stesso elenco che vedono turisti e residenti.</p><a class="btn" style="margin-top:14px" href="#/pubblica">Pubblica un evento</a>
    ${store.mine.length ? `<h2 class="day">I tuoi eventi</h2><ul>${store.mine.map(row).join('')}</ul>` : ''}<p class="demo">Questo è un prototipo. I tuoi dati restano nel browser.<br><a class="link" href="../../work/abruzzo.html">Torna al case study</a></p>` }),
  cerca: () => ({ html: `${backBar()}<h1 class="sr" tabindex="-1">Cerca</h1><label class="sr" for="s">Evento, paese o tipo</label><input id="s" type="search" placeholder="Evento, paese o tipo" autocomplete="off" enterkeyhint="search"><div id="res" aria-live="polite"></div>`, after: () => { const i = $('#s'); i.value = store.query ?? ''; i.oninput = () => { store.query = i.value; keep(); results(); }; results(); i.focus(); } }),
  e: (id) => {
    const e = find(id); if (!e) return { html: backBar() + empty('Questo evento non c’è più', 'Potrebbe essere stato ritirato da chi lo organizza.', '<a class="btn" href="#/eventi">Vedi gli eventi</a>') };
    const facts = [...(e.from ? [['Quando', span(e) + (e.time ? `, dalle ${e.time}${e.end ? ` all${e.end === '01:00' ? '’1:00' : `e ${e.end}`}` : ''}` : '')]] : []), ['Dove', [e.place, e.town].filter(Boolean).join(', ')], ...e.facts];
    return { html: `${backBar(`<button class="icon" data-share="${e.id}" aria-label="Condividi ${esc(e.name)}">${svg(I.share)}</button>`)}${e.photo ? `<img class="photo" src="img/${e.photo}.jpg" alt="${esc(e.alt)}">` : ''}<h1 tabindex="-1" style="margin-top:16px;text-wrap:balance">${esc(e.name)}</h1>${where(e)}${e.text ? `<p class="lead">${esc(e.text)}</p>` : ''}
      <dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}<div><dt>Fonte</dt><dd>${e.src ? `<a href="${e.src[1]}" target="_blank" rel="noopener">${e.src[0]}</a>` : 'Pubblicato da te'}</dd></div></dl>`,
      act: `<a class="btn alt" target="_blank" rel="noopener" href="https://www.openstreetmap.org/search?query=${encodeURIComponent(e.town.replace('’', "'") + ', Abruzzo')}">Apri la mappa</a><button class="btn" data-save="${e.id}" aria-pressed="${store.saved.includes(e.id)}">${store.saved.includes(e.id) ? 'Salvato' : 'Salva'}</button>` };
  },
  pubblica: () => ({ html: `${backBar()}<h1 tabindex="-1">Pubblica un evento</h1><form id="f" novalidate>
    <label for="name">Nome dell’evento</label><input id="name" name="name" maxlength="80" autocomplete="off" required data-e="Scrivi il nome dell’evento.">
    <label for="town">Paese o città</label><input id="town" name="town" maxlength="60" autocomplete="address-level2" required data-e="Scrivi dove si svolge.">
    <fieldset><legend>Zona</legend><div class="flag" style="margin:0">${Object.entries(ZONES).map(([z, [l]]) => `<label><input type="radio" name="zone" value="${z}" required data-e="Scegli una zona."><span>${l}</span></label>`).join('')}</div></fieldset>
    <div class="two"><div><label for="date">Giorno</label><input id="date" name="date" type="date" min="2024-08-24" max="2024-08-31" required data-e="Scegli un giorno tra il 24 e il 31 agosto."></div><div><label for="time">Inizio</label><input id="time" name="time" type="time" required data-e="Scegli l’ora di inizio."></div></div>
    <label for="text">Cosa succede</label><textarea id="text" name="text" rows="3" maxlength="300"></textarea></form>`,
    act: '<button class="btn" type="submit" form="f">Pubblica evento</button>', after: () => { $('#f').onsubmit = publish; if (store.draft) for (const [k, v] of Object.entries(store.draft)) { const c = $('#f').elements[k]; if (c) c.value = v; } $('#f').oninput = ({ target: c }) => { if (c.validity.valid) { c.removeAttribute('aria-invalid'); $(`#e-${c.name}`)?.remove(); } store.draft = Object.fromEntries(new FormData($('#f'))); keep(); }; } }),
};
function chips() { return `<div class="chips" role="group" aria-label="Cosa ti piace fare">${KINDS.map((k) => `<label class="chip"><input type="checkbox" data-kind="${k}" ${store.kinds.includes(k) ? 'checked' : ''}><span>${k}</span></label>`).join('')}</div>`; }
function results() {
  const t = (store.query ?? '').trim(), plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/’/g, "'").toLowerCase();
  const hit = [...events(), ...PLACES].filter((e) => plain([e.name, e.town, e.kind, e.zone, e.place].join(' ')).includes(plain(t)));
  const ev = hit.filter((e) => e.from && e.to >= TODAY).sort((a, b) => next(a) - next(b)), pl = hit.filter((e) => !e.from);
  $('#res').innerHTML = !t ? `<h2 class="day">Cerca per tipo</h2><div class="chips">${KINDS.map((k) => `<button class="chip" data-q="${k}">${k}</button>`).join('')}</div>`
    : !ev.length && !pl.length ? empty(`Nessun risultato per “${esc(t)}”`, 'Prova con il nome di un paese o con un tipo, come sagre o musei.', '<button class="btn" data-q="">Cancella la ricerca</button>')
    : [...new Set(ev.map(next))].map((d) => `<h2 class="day">${long(d)}</h2><ul>${ev.filter((e) => next(e) === d).map(row).join('')}</ul>`).join('') + (pl.length ? `<h2 class="day">Esperienze</h2><ul>${pl.map(row).join('')}</ul>` : '');
}
function publish(ev) {
  ev.preventDefault();
  const f = ev.target; f.querySelectorAll('.err').forEach((n) => n.remove());
  let first;
  for (const c of f.querySelectorAll('[data-e]')) {
    const bad = c.type === 'radio' ? !f.elements.zone.value : !c.value.trim() || !c.validity.valid;
    if (c.type === 'radio') { if (c.value !== 'montagna') continue; } else c.setAttribute('aria-invalid', bad);
    if (!bad) { c.removeAttribute('aria-describedby'); continue; }
    first ??= c; const id = `e-${c.name}`; c.setAttribute('aria-describedby', id);
    (c.type === 'radio' ? c.closest('fieldset') : c).insertAdjacentHTML(c.type === 'radio' ? 'beforeend' : 'afterend', `<p class="err" id="${id}">${c.dataset.e}</p>`);
  }
  if (first) return first.focus();
  const d = Object.fromEntries(new FormData(f)), day = Number(d.date.slice(8)), id = `mio${Date.now()}`;
  store.mine.push({ id, name: d.name.trim(), town: d.town.trim(), zone: d.zone, kind: '', from: day, to: day, time: d.time, text: d.text.trim(), facts: [] });
  Object.assign(store, { day, zone: '', draft: null }); keep();
  location.replace('#/eventi'); toast('Evento pubblicato');
}
let timer;
function toast(text, undo) {
  $('#toast').innerHTML = `<div class="toast"><span>${text}</span>${undo ? '<button>Annulla</button>' : ''}</div>`;
  if (undo) $('#toast button').onclick = () => { undo(); $('#toast').innerHTML = ''; };
  clearTimeout(timer); timer = setTimeout(() => { $('#toast').innerHTML = ''; }, 6000);
}
function calendar() {
  const first = (date(1).getDay() + 6) % 7;
  $('#cal').innerHTML = `<header style="margin:0"><h2 id="calT">Agosto 2024</h2><button class="icon" data-close aria-label="Chiudi">${svg(I.close)}</button></header><div class="cal">${['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map((d) => `<span aria-hidden="true">${d}</span>`).join('')}${'<span></span>'.repeat(first)}${Array.from({ length: 31 }, (_, i) => { const d = i + 1, z = Object.keys(ZONES).filter((k) => on(d).some((e) => e.zone === k)), n = on(d).length; return `<button data-day="${d}" aria-pressed="${d === store.day}" aria-label="${long(d)}, ${n === 1 ? '1 evento' : `${n} eventi`}">${d}<i>${z.map((k) => swatch(k)).join('')}</i></button>`; }).join('')}</div>`;
  $('#cal').showModal(); $(`#cal [data-day="${store.day}"]`).focus();
}
const TABS = ['eventi', 'esperienze', 'salvati', 'profilo'], scrolls = {};
let route = '';
function draw(move = true) {
  const [name, id] = location.hash.slice(2).split('/'), v = V[name] ? name : 'eventi', m = $('#view');
  if (move && route) scrolls[route] = m.scrollTop;
  if (location.hash.slice(2) !== route) $('#cal').close();
  const s = V[v](id);
  m.innerHTML = s.html; $('#act').innerHTML = s.act ? `<div class="act">${s.act}</div>` : '';
  $('#tabs').hidden = !TABS.includes(v);
  $('#tabs').innerHTML = TABS.map((t) => `<a href="#/${t}" ${t === v ? 'aria-current="page"' : ''}>${svg(I[t] ?? I.save)}${t[0].toUpperCase() + t.slice(1)}</a>`).join('');
  document.title = `${$('h1', m)?.textContent ?? 'Evento'}, Abruzzo Experience`;
  s.after?.();
  if (move) { route = location.hash.slice(2); m.scrollTop = TABS.includes(v) ? scrolls[route] ?? 0 : 0; if (v !== 'cerca' && started) $('h1', m)?.focus({ preventScroll: true }); }
}
let started = false;
/** Redraw in place: same scroll, same focused control. */
function redraw(sel) { const m = $('#view'), y = m.scrollTop; draw(false); m.scrollTop = y; (sel && $(sel))?.focus({ preventScroll: true }); }
function toggle(id) {
  const had = store.saved.includes(id), at = store.saved.indexOf(id);
  if (had) store.saved.splice(at, 1); else store.saved.push(id);
  keep(); redraw(`[data-save="${id}"]`);
  if (had && route === 'salvati') toast('Tolto dai salvati', () => { store.saved.splice(at, 0, id); keep(); redraw(`[data-save="${id}"]`); });
}
document.addEventListener('click', async (ev) => {
  const b = ev.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.save) toggle(d.save);
  else if ('restart' in d) { sessionStorage.removeItem('abruzzo'); location.hash = '#/benvenuto'; location.reload(); }
  else if ('zone' in d) { const k = route === 'esperienze' ? 'pzone' : 'zone'; store[k] = store[k] === d.zone ? '' : d.zone; keep(); redraw(`[data-zone="${d.zone}"]`); }
  else if ('cal' in d) calendar();
  else if ('close' in d) $('#cal').close();
  else if (d.day) { store.day = Number(d.day); store.zone = ''; keep(); $('#cal').close(); draw(); $('#view').scrollTop = 0; }
  else if ('q' in d) { store.query = d.q; keep(); $('#s').value = d.q; results(); $('#s').focus(); }
  else if ('back' in d) { if (history.state?.in) history.back(); else location.hash = '#/eventi'; }
  else if (d.share) { const e = find(d.share), data = { title: e.name, url: location.href }; try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); toast('Link copiato'); } } catch (x) { if (x.name !== 'AbortError') toast('Non riesco a condividere'); } }
});
document.addEventListener('change', (ev) => { const k = ev.target.dataset.kind; if (!k) return; store.kinds = ev.target.checked ? [...store.kinds, k] : store.kinds.filter((x) => x !== k); keep(); });
$('#cal').addEventListener('click', (ev) => { if (ev.target === ev.currentTarget) ev.currentTarget.close(); });
addEventListener('hashchange', () => { if (!history.state) history.replaceState({ in: true }, ''); draw(); });
if (!location.hash) history.replaceState(null, '', `${location.search}#/benvenuto`);
draw(); started = true;
