// Cines Callao screens. How to run: see ../shared/build.mjs. Needs macOS (uses the system SF font).
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { at, build, hot, pic as crop, uid } from '../shared/build.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const pic = (file, ...rest) => crop(join(here, 'img', file), ...rest);
const fade = (w, h, from, to, color = '#15101A') => { const id = uid('g'); return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${color}" stop-opacity="${from}"/><stop offset="1" stop-color="${color}" stop-opacity="${to}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${id})"/></svg>`; };
const icon = (d, size = 24, c = '#F7F0EA', w = 1.8) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', share: '<path d="M12 15V4M8 7.5L12 3.5l4 4M6 11v8.5h12V11"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0112 0v5.500l1.500 1.500h-15zM10 20.500h4"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4 4"/>', save: '<path d="M7 4h10v16l-5-4-5 4z"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', film: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 9.500h16M9 5l-1.500 4.500M15 5l-1.500 4.500"/>',
  ticket: '<path d="M4 7h16v3.500a1.500 1.500 0 000 3V17H4v-3.500a1.500 1.500 0 000-3z"/>', user: '<circle cx="12" cy="9" r="3.500"/><path d="M5 20c1-4 4-5 7-5s6 1 7 5"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', play: '<path d="M8 5.500v13l11-6.500z" fill="#15101A"/>', card: '<rect x="3.500" y="6" width="17" height="12.500" rx="2"/><path d="M3.500 10h17"/>',
};
const status = (c = '#F7F0EA') => `<div class="a status row between b" style="color:${c}"><span>9:41</span><svg width="68" height="14" viewBox="0 0 68 14" fill="${c}"><rect y="8" width="3" height="5" rx="1"/><rect x="5" y="6" width="3" height="7" rx="1"/><rect x="10" y="3.500" width="3" height="9.500" rx="1"/><rect x="15" y="1" width="3" height="12" rx="1"/><path d="M31.500 13l-2.400-2.900a3.800 3.800 0 014.800 0zM27.300 8a6.800 6.800 0 018.400 0l1.400-1.700a9 9 0 00-11.200 0z"/><rect x="43.500" y="1.500" width="20" height="11" rx="3.500" fill="none" stroke="${c}"/><rect x="45.500" y="3.500" width="16" height="7" rx="2"/><rect x="65" y="5" width="2" height="4" rx="1"/></svg></div>`;
const homeBar = (c = '#F7F0EA') => `<div class="a home" style="background:${c}"></div>`;
const tabs = (on) => `<div class="a tabs">${[['Inicio', 'home'], ['Cartelera', 'film'], ['Entradas', 'ticket'], ['Perfil', 'user']].map(([l, i]) => `<div class="${l === on ? 'on' : ''}" ${l === 'Perfil' ? '' : hot(`go="${{ Inicio: 'inicio', Cartelera: 'cartelera', Entradas: 'entrada' }[l]}"`)}${l === on ? ' aria-current="page"' : ''}>${icon(I[i], 26, l === on ? '#EB4E92' : '#B9ABBD')}<span>${l}</span></div>`).join('')}</div>${homeBar()}`;
/** The logo's dot matrix as an occupancy meter: bright dots are free seats, in twelfths. */
const meter = (free) => `<svg width="68" height="20" viewBox="0 0 68 20">${[...Array(12)].map((_, i) => `<circle cx="${5 + Math.floor(i / 2) * 11.500}" cy="${5 + (i % 2) * 10}" r="${i < free ? 4 : 2}" fill="${i < free ? '#F7F0EA' : '#7D6E83'}"/>`).join('')}</svg>`;
const seg = (on) => `<div class="seg">${['Por película', 'Por hora'].map((t) => `<div class="${t === on ? 'on' : ''}" ${hot(`go="${t === 'Por hora' ? 'inicio' : 'cartelera'}"`)}${t === on ? ' aria-current="true"' : ''}>${t}</div>`).join('')}</div>`;

const logo = `<svg width="46" height="36" viewBox="0 0 46 36"><image width="46" height="36" href="data:image/png;base64,${(await readFile(join(here, 'img/logo.png'))).toString('base64')}"/></svg>`;
const still = (w, h, o) => pic('brutalist-still.jpg', w, h, o);

async function inicio() {
  const s = [['16:00', 'The Brutalist', 5, 'Quedan butacas'], ['17:15', 'Flow', 9, 'Muchas libres'], ['18:30', 'La fiebre de los ricos', 2, 'Casi llena']];
  return `${status()}
  ${at(16, 60, 370, `<div class="row between"><div class="row" style="gap:14px">${logo}<div><div class="sm muted">Hola, Lucía</div><div class="h">¿Qué ves hoy?</div></div></div><div class="round">${icon(I.bell)}</div></div>`)}
  ${at(16, 122, 370, `<div class="h">Recomendado</div>`)}
  ${at(16, 156, 370, await still(370, 292, { r: 24, focus: [0.5, 0.16] }))}
  ${at(16, 268, 370, `${fade(370, 180, 0, 0.92)}`, 'height:180px;border-radius:0 0 24px 24px;overflow:hidden;')}
  ${at(34, 274, 250, `<div class="film" style="font-size:58px;line-height:52px">The Brutalist</div>`, 'width:300px;')}
  ${at(34, 386, 220, `<div class="m">Drama · 3 h 34 min · +16</div><div class="muted sm">Hoy, 3 sesiones</div>`)}
  ${at(16, 156, 370, `<div style="height:220px" ${hot('go="detalle"', 'The Brutalist, ver la película')}></div>`)}
  ${at(262, 384, 108, `<div class="btn" ${hot('go="detalle"', 'Ver horas de The Brutalist')} style="height:44px;border-radius:22px;font-size:15px">Ver horas</div>`)}
  ${at(16, 466, 370, seg('Por hora'))}
  ${at(16, 524, 370, `<div class="row between"><div class="h">Hoy, viernes 24</div></div>`)}
  ${s.map(([t, f, n, l], i) => at(16, 558 + i * 74, 370, `<div class="row show" ${i ? '' : hot('go="butacas" data-pick="16:00"')} style="height:74px;${i ? 'border-top:1px solid #33273A;' : ''}"><div class="b" style="width:84px;font-size:26px;line-height:30px;letter-spacing:-0.5px">${t}</div><div style="width:200px"><div class="m" style="font-size:17px;line-height:22px">${f}</div><div class="sm muted">${l}</div></div><div style="margin-left:18px">${meter(n)}</div></div>`)).join('')}
  ${tabs('Inicio')}`;
}

async function cartelera() {
  const f = [['p-brutalist.jpg', 'The Brutalist', 'Drama · +16', '16:00  19:00  22:00'], ['p-flow.jpg', 'Flow', 'Animación · +3', '17:15  20:00'], ['p-fiebre.jpg', 'La fiebre de los ricos', 'Thriller · +16', '18:30'], ['p-mala.jpg', 'Mala influencia', 'Romance · +12', '19:45']];
  const cells = await Promise.all(f.map(async ([p, t, g, h], i) => at(16 + (i % 2) * 191, 270 + Math.floor(i / 2) * 346, 179, `<div ${i ? '' : hot('go="detalle"')}>${await pic(p, 179, 262, { r: 18, focus: [0.5, 0.3] })}<div class="b" style="margin-top:10px;font-size:17px;line-height:22px">${t}</div><div class="sm muted">${g}</div><div class="m" style="margin-top:2px">${h.split('  ').join(' · ')}</div></div>`)));
  return `${status()}
  ${at(16, 62, 370, `<div class="b" style="font-size:32px;line-height:38px;letter-spacing:-0.8px">Cartelera</div>`)}
  ${at(16, 110, 370, `<div class="row chip" style="height:44px;border-radius:22px;gap:10px;color:#B9ABBD">${icon(I.search, 20, '#B9ABBD')}<span>Buscar película, director o género</span></div>`)}
  ${at(16, 164, 370, seg('Por película'))}
  ${at(16, 220, 500, `<div class="row" style="gap:8px"><div class="chip on-bone b">Todas</div>${['Drama', 'Acción', 'Fantasía', 'Aventura', 'Comedia'].map((c) => `<div class="chip">${c}</div>`).join('')}</div>`)}
  ${cells.join('')}
  ${tabs('Cartelera')}`;
}

async function detalle() {
  const cast = [['Adrien', 'Brody'], ['Felicity', 'Jones'], ['Guy', 'Pearce'], ['Joe', 'Alwyn'], ['Raffey', 'Cassidy']];
  return `${at(0, 0, 402, await still(402, 421))}
  ${at(0, 0, 402, fade(402, 120, 0.7, 0))}${at(0, 181, 402, fade(402, 241, 0, 1))}
  ${status()}
  ${at(16, 60, 370, `<div class="row between"><div class="round" ${hot('act="back"', 'Atrás')}>${icon(I.back)}</div><div class="round">${icon(I.save)}</div></div>`)}
  ${at(16, 248, 330, `<div class="film" style="font-size:88px;line-height:78px">The Brutalist</div>`, 'width:372px;')}
  ${at(16, 412, 370, `<div class="row between"><div class="m">Drama · 3 h 34 min · +16 · VOSE</div><div class="row b" style="gap:8px"><div class="round" style="width:32px;height:32px;border-radius:16px;background:#F7F0EA">${icon(I.play, 18, '#15101A')}</div><span>Tráiler</span></div></div>`)}
  ${at(16, 464, 370, `<p style="font-size:16px;line-height:24px">Tras sobrevivir al Holocausto, el arquitecto húngaro László Tóth emigra a Estados Unidos en 1947. Allí, un industrial de Pensilvania reconoce su talento y le encarga el edificio que cambiará su vida.</p>`)}
  ${at(16, 600, 370, `<div class="h">Reparto</div>`)}
  ${(await Promise.all(cast.map(async ([a, b], i) => at(16 + i * 77, 636, 62, `${await pic(`c${i + 1}.jpg`, 62, 62, { r: 31 })}<div class="xs m" style="margin-top:8px">${a}</div><div class="xs muted">${b}</div>`)))).join('')}
  ${at(0, 766, 402, '', 'height:108px;background:#231A29;')}
  ${at(16, 782, 130, `<div class="sm muted">Desde</div><div class="b" style="font-size:22px;line-height:26px">7,45 €</div>`)}
  ${at(136, 778, 250, `<div class="btn" ${hot('go="butacas"')}>Comprar entradas</div>`)}
  ${homeBar()}`;
}

// Same screen, three languages. `butaca` is feminine in Spanish, `posto` masculine in Italian.
const L = {
  es: { days: ['Vie', 'Sáb', 'Dom', 'Lun', 'Mar', 'Mié'], times: ['16:00', '19:00', '22:00'], day: 'Viernes, 24 de enero', room: 'Sala', screen: 'Pantalla', key: ['Libre', 'Seleccionada', 'Ocupada'], pick: 'Fila F, butacas 4 y 5', each: '2 × 7,45 €', cta: 'Pagar 14,90 €' },
  en: { days: ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'], times: ['4:00 PM', '7:00 PM', '10:00 PM'], day: 'Friday, January 24', room: 'Auditorium', screen: 'Screen', key: ['Available', 'Selected', 'Taken'], pick: 'Row F, seats 4 and 5', each: '2 × €7.45', cta: 'Pay €14.90' },
  it: { days: ['Ven', 'Sab', 'Dom', 'Lun', 'Mar', 'Mer'], times: ['16:00', '19:00', '22:00'], day: 'Venerdì 24 gennaio', room: 'Sala', screen: 'Schermo', key: ['Libero', 'Selezionato', 'Occupato'], pick: 'Fila F, posti 4 e 5', each: '2 × 7,45 €', cta: 'Paga 14,90 €' },
};
/** The film runs 3 h 34 min, so back-to-back sessions need two rooms. Same order as `times`. */
const ROOMS = [2, 1, 2];
const TAKEN = { A: [], B: [3, 6], C: [1, 2, 4, 5, 6], D: [3, 4, 5, 6, 7, 8], E: [2, 4, 5, 6], F: [1, 2, 7], G: [5, 6] };
const seat = (n, state) => (state === 'taken' ? '<div class="seat"><svg width="12" height="12" viewBox="0 0 12 12"><circle cx="6" cy="6" r="5" fill="#A394A9"/></svg></div>' : `<div class="seat ${state}">${n}</div>`);
async function butacas(lang) {
  const t = L[lang];
  const curve = '<path d="M0 0Q151 18 302 0L294 88Q151 106 8 88Z"/>';
  const rows = Object.entries(TAKEN).map(([r, taken], y) => {
    const label = (x) => at(x, 382 + y * 44, 14, `<div class="sm b" data-row="${r}" style="line-height:44px;text-align:center;color:${r === 'F' ? '#EB4E92' : '#B9ABBD'}">${r}</div>`);
    return label(6) + label(382) + [...Array(8)].map((_, i) => at(20 + i * 44 + (i > 1 ? 5 : 0) + (i > 5 ? 5 : 0), 382 + y * 44, 44, `<div class="cell" data-seat="${r}${i + 1}">${seat(i + 1, r === 'F' && (i === 3 || i === 4) ? 'sel' : taken.includes(i + 1) ? 'taken' : 'free')}</div>`)).join('');
  }).join('');
  return `${status()}
  ${at(16, 58, 370, `<div class="row" style="gap:12px"><div class="round" ${hot('act="back"', 'Atrás')}>${icon(I.back)}</div><div><div class="h">The Brutalist</div><div class="sm muted"><span data-b="day">${t.day}</span> · ${t.room} <span data-b="room">${ROOMS[1]}</span></div></div></div>`)}
  ${at(16, 118, 420, `<div class="row" style="gap:9px">${t.days.map((d, i) => `<div class="day ${i ? '' : 'on-bone'}" data-day="${i}"><div class="xs ${i ? 'muted' : 'b'}">${d}</div><div class="n">${24 + i}</div></div>`).join('')}</div>`)}
  ${at(16, 194, 370, `<div class="row" style="gap:9px">${t.times.map((h, i) => `<div class="time ${i === 1 ? 'on' : ''}" data-time="${h}" data-room="${ROOMS[i]}" style="gap:6px">${i === 1 ? icon(I.check, 18, '#15101A', 2.6) : ''}<div style="text-align:center"><div style="line-height:20px">${h}</div><div class="xs" style="font-weight:500">${t.room} ${ROOMS[i]}</div></div></div>`).join('')}</div>`)}
  ${at(0, 338, 402, `<svg width="402" height="352" viewBox="0 0 402 330" preserveAspectRatio="none" fill="none"><defs><linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#5E8794" stop-opacity="0.3"/><stop offset="1" stop-color="#5E8794" stop-opacity="0"/></linearGradient></defs><path d="M58 4Q201 22 344 4L402 330H0Z" fill="url(#spill)"/></svg>`)}
  ${at(50, 254, 302, await still(302, 98, { focus: [0.5, 0.29], clip: curve }))}
  ${at(50, 361, 302, `<div class="sm muted" style="text-align:center">${t.screen}</div>`)}
  ${rows}
  ${at(16, 699, 370, `<div class="row sm" style="justify-content:center;gap:20px">${t.key.map((k, i) => `<div class="row" style="gap:7px"><svg width="16" height="16" viewBox="0 0 16 16">${['<circle cx="8" cy="8" r="7" fill="none" stroke="#F7F0EA" stroke-width="1.5"/>', '<circle cx="8" cy="8" r="7.500" fill="#EB4E92"/>', '<circle cx="8" cy="8" r="4" fill="#A394A9"/>'][i]}</svg><span>${k}</span></div>`).join('')}</div>`)}
  ${at(0, 726, 402, '', 'height:148px;background:#231A29;')}
  ${at(16, 740, 370, `<div class="row between"><div class="b" style="font-size:17px;line-height:22px" data-b="pick">${t.pick}</div><div class="muted" data-b="each">${t.each}</div></div>`)}
  ${at(16, 778, 370, `<div class="btn" ${hot('go="pago"')}><span data-b="pay">${t.cta}</span></div>`)}
  ${homeBar()}`;
}

async function pago() {
  const field = (l, v, c = '') => `<div class="field"><div class="xs muted">${l}</div><div style="font-size:17px;line-height:22px" class="${c}">${v}</div></div>`;
  return `${status()}
  ${at(16, 58, 370, `<div class="row between"><div style="width:72px"><div class="round" ${hot('act="back"', 'Atrás')}>${icon(I.back)}</div></div><div class="h">Pago</div><div class="m" ${hot('go="detalle"')} style="width:72px;text-align:right">Cancelar</div></div>`)}
  ${at(16, 118, 370, '', 'height:112px;border-radius:20px;background:#F7F0EA;')}
  ${at(26, 128, 66, await pic('p-brutalist.jpg', 66, 92, { r: 12, focus: [0.5, 0.3] }))}
  ${at(106, 128, 270, `<div class="film" style="font-size:32px;line-height:32px">The Brutalist</div><div class="m" style="margin-top:4px" data-b="when">Vie, 24 de enero · 19:00</div><div>Sala <span data-b="room">1</span> · <span data-b="pick">Fila F, butacas 4 y 5</span></div>`, 'color:#15101A;')}
  ${at(16, 252, 370, `<div class="h">Tus datos</div>`)}
  ${at(16, 286, 370, field('Nombre y apellidos', 'Lucía Martín'))}
  ${at(16, 350, 370, field('Correo electrónico', 'lucia@example.com'))}
  ${at(32, 411, 350, `<div class="sm muted">Te enviamos las entradas a este correo.</div>`)}
  ${at(16, 450, 370, `<div class="h">Método de pago</div>`)}
  ${at(16, 484, 370, `<div class="row" style="gap:9px"><div class="time" data-method="apple">Apple Pay</div><div class="time" data-method="card" style="border:2px solid #EB4E92;gap:8px;font-weight:700">${icon(I.card, 22)}<span>Tarjeta</span></div></div>`)}
  ${at(16, 544, 370, `<div data-card>${field('Número de tarjeta', '•••• •••• •••• 4242')}</div>`)}
  ${at(16, 608, 181, `<div data-card>${field('Caducidad', '08/28')}</div>`)}
  ${at(205, 608, 181, `<div data-card>${field('CVV', '•••')}</div>`)}
  ${at(16, 682, 370, `<div class="row" data-card data-save style="gap:12px"><div style="width:26px;height:26px;border-radius:8px;border:1.5px solid #B9ABBD"></div><span>Guardar tarjeta para la próxima compra</span></div>`)}
  ${at(0, 726, 402, '', 'height:148px;background:#231A29;')}
  ${at(16, 740, 370, `<div class="row between"><div data-b="sum">2 entradas × 7,45 €</div><div class="b" style="font-size:17px;line-height:22px" data-b="total">Total 14,90 €</div></div>`)}
  ${at(16, 778, 370, `<div class="btn" ${hot('act="book"')}><span data-b="pay">Pagar 14,90 €</span></div>`)}
  ${homeBar()}`;
}

async function entrada() {
  const kv = (l, v, b = '') => `<div><div class="sm" style="color:#65586B">${l}</div><div class="b" style="font-size:24px;line-height:28px"${b && ` data-b="${b}"`}>${v}</div></div>`;
  const qr = (await readFile(join(here, 'img/qr.svg'), 'utf8')).replace('<svg ', '<svg width="196" height="196" ');
  return `<div class="a" style="left:0;top:0;width:402px;height:874px;background:#EB4E92"></div>${status('#15101A')}
  ${at(16, 58, 370, `<div class="row between" style="color:#15101A"><div class="round" ${hot('go="inicio"', 'Cerrar')} style="background:#F7F0EA">${icon(I.close, 22, '#15101A')}</div><div class="h">Tu entrada</div><div class="round" style="background:#F7F0EA">${icon(I.share, 22, '#15101A')}</div></div>`)}
  ${at(20, 118, 362, '', 'height:650px;border-radius:28px;background:#F7F0EA;')}
  ${at(20, 118, 362, await still(362, 150, { focus: [0.5, 0.22], clip: '<path d="M0 28A28 28 0 0128 0H334A28 28 0 01362 28V150H0Z"/>' }))}
  <div style="color:#15101A">
  ${at(40, 284, 322, `<div class="film" style="font-size:56px;line-height:50px">The Brutalist</div>`)}
  ${at(40, 344, 322, `<div class="b" style="font-size:17px;line-height:22px">Cines Callao</div><div style="color:#65586B">Plaza del Callao, 3, Madrid</div>`)}
  ${at(40, 400, 322, `<div class="row between"><div class="b" style="font-size:17px;line-height:22px"><span data-b="day">Viernes, 24 de enero</span> de 2025</div></div>`)}
  ${at(40, 434, 322, `<div class="row between">${kv('Hora', '19:00', 'time')}${kv('Sala', '1', 'room')}${kv('Fila', 'F', 'rows')}${kv('Butacas', '4 y 5', 'nums')}</div>`)}
  ${at(20, 498, 362, `<svg width="362" height="24" viewBox="0 0 362 24"><circle cx="0" cy="12" r="12" fill="#EB4E92"/><circle cx="362" cy="12" r="12" fill="#EB4E92"/>${[...Array(21)].map((_, i) => `<circle cx="${31 + i * 15}" cy="12" r="2.500" fill="#C9BCC9"/>`).join('')}</svg>`)}
  ${at(103, 532, 196, qr)}
  ${at(40, 736, 322, `<div class="sm m" style="text-align:center">Válida sin conexión · <span data-b="people">2 personas</span></div>`)}
  </div>
  ${at(16, 784, 370, `<div class="btn" ${hot('act="wallet"')} style="background:#15101A;color:#F7F0EA">Añadir a Cartera de Apple</div>`)}
  ${homeBar('#15101A')}`;
}

const screens = {
  'inicio': [inicio, 'es'], 'cartelera': [cartelera, 'es'], 'detalle': [detalle, 'es'], 'butacas': [() => butacas('es'), 'es'],
  'pago': [pago, 'es'], 'entrada': [entrada, 'es'], 'seats-en': [() => butacas('en'), 'en'], 'posti-it': [() => butacas('it'), 'it'],
};

await build({
  here, slug: 'callao', out: 'Callao', screens,
  stray: /\b(search|home|cast|save|seat|pay|lorem|asiento|gerbasio)\b/i, allow: 'Apple Pay',
  proto: {
    title: 'Cines Callao prototype', lang: 'es',
    intro: 'Book The Brutalist, from choosing a time to the ticket. The app is in Spanish and no payment is taken.',
    // y from which a screen's elements stay pinned to the bottom edge, and the full height of its content.
    layout: { inicio: [790, 874], cartelera: [790, 1060], detalle: [766, 874], butacas: [726, 874], pago: [726, 874], entrada: [840, 874] },
    titles: { inicio: 'Inicio', cartelera: 'Cartelera', detalle: 'The Brutalist', butacas: 'Elige tus butacas', pago: 'Pago', entrada: 'Tu entrada' },
  },
});
