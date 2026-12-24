// Cines Callao screens: node design/callao/render.mjs [--figma] [--proto]
// Writes the eight .webp screens to public/Assets/Images/CaseStudies/Callao. --figma also writes .shots/callao-figma/*.json,
// the layer trees for the Figma bridge's import_html_layers. --proto writes only the interactive prototype to
// public/prototypes/callao, from these same screens plus proto.css and proto.js. Needs macOS (uses the system SF font).
import { chromium } from 'playwright';
import sharp from 'sharp';
import { execSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '../..');
const out = join(root, 'public/Assets/Images/CaseStudies/Callao');

/** An image cropped to exactly w x h (3x), so it survives as a plain <image> in the Figma import. */
let uid = 0;
async function pic(file, w, h, { r = 0, focus = [0.5, 0.5], zoom = 1, clip } = {}) {
  const src = sharp(join(here, 'img', file));
  const m = await src.metadata();
  const k = Math.min(m.width / w, m.height / h) / zoom;
  const cw = Math.floor(w * k), ch = Math.floor(h * k);
  const buf = await src.extract({ left: Math.round((m.width - cw) * focus[0]), top: Math.round((m.height - ch) * focus[1]), width: cw, height: ch })
    .resize(w * 3, h * 3).jpeg({ quality: 88 }).toBuffer();
  const id = `c${++uid}`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none"><defs><clipPath id="${id}">${clip ?? `<rect width="${w}" height="${h}" rx="${r}"/>`}</clipPath></defs><g clip-path="url(#${id})"><image width="${w}" height="${h}" href="data:image/jpeg;base64,${buf.toString('base64')}"/></g></svg>`;
}
const fade = (w, h, from, to, color = '#5A0A14') => { const id = `g${++uid}`; return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${color}" stop-opacity="${from}"/><stop offset="1" stop-color="${color}" stop-opacity="${to}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${id})"/></svg>`; };
const icon = (d, size = 24, c = '#FBEFD9', w = 1.8) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', share: '<path d="M12 15V4M8 7.5L12 3.5l4 4M6 11v8.5h12V11"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0112 0v5.500l1.500 1.500h-15zM10 20.500h4"/>', search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4 4"/>', save: '<path d="M7 4h10v16l-5-4-5 4z"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', film: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 9.500h16M9 5l-1.500 4.500M15 5l-1.500 4.500"/>',
  ticket: '<path d="M4 7h16v3.500a1.500 1.500 0 000 3V17H4v-3.500a1.500 1.500 0 000-3z"/>', user: '<circle cx="12" cy="9" r="3.500"/><path d="M5 20c1-4 4-5 7-5s6 1 7 5"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', play: '<path d="M8 5.500v13l11-6.500z" fill="#2A0508"/>', card: '<rect x="3.500" y="6" width="17" height="12.500" rx="2"/><path d="M3.500 10h17"/>',
};
/** Prototype hooks: ignored in the still screens, wired up by proto.js. */
const hot = (attr, label = '') => `data-${attr} role="button" tabindex="0"${label ? ` aria-label="${label}"` : ''}`;
const status = (c = '#FBEFD9') => `<div class="a status row between b" style="color:${c}"><span>9:41</span><svg width="68" height="14" viewBox="0 0 68 14" fill="${c}"><rect y="8" width="3" height="5" rx="1"/><rect x="5" y="6" width="3" height="7" rx="1"/><rect x="10" y="3.500" width="3" height="9.500" rx="1"/><rect x="15" y="1" width="3" height="12" rx="1"/><path d="M31.500 13l-2.400-2.900a3.800 3.800 0 014.800 0zM27.300 8a6.800 6.800 0 018.400 0l1.400-1.700a9 9 0 00-11.200 0z"/><rect x="43.500" y="1.500" width="20" height="11" rx="3.500" fill="none" stroke="${c}"/><rect x="45.500" y="3.500" width="16" height="7" rx="2"/><rect x="65" y="5" width="2" height="4" rx="1"/></svg></div>`;
const homeBar = (c = '#FBEFD9') => `<div class="a home" style="background:${c}"></div>`;
const tabs = (on) => `<div class="a tabs">${[['Inicio', 'home'], ['Cartelera', 'film'], ['Entradas', 'ticket'], ['Perfil', 'user']].map(([l, i]) => `<div class="${l === on ? 'on' : ''}" ${l === 'Perfil' ? '' : hot(`go="${{ Inicio: 'inicio', Cartelera: 'cartelera', Entradas: 'entrada' }[l]}"`)}${l === on ? ' aria-current="page"' : ''}>${icon(I[i], 26, l === on ? '#E8B04B' : '#E9BFB0')}<span>${l}</span></div>`).join('')}</div>${homeBar()}`;
/** The logo's dot matrix as an occupancy meter: bright dots are free seats, in twelfths. */
const meter = (free) => `<svg width="68" height="20" viewBox="0 0 68 20">${[...Array(12)].map((_, i) => `<circle cx="${5 + Math.floor(i / 2) * 11.500}" cy="${5 + (i % 2) * 10}" r="${i < free ? 4 : 2}" fill="${i < free ? '#FBEFD9' : '#A04A50'}"/>`).join('')}</svg>`;
const seg = (on) => `<div class="seg">${['Por película', 'Por hora'].map((t) => `<div class="${t === on ? 'on' : ''}" ${hot(`go="${t === 'Por hora' ? 'inicio' : 'cartelera'}"`)}${t === on ? ' aria-current="true"' : ''}>${t}</div>`).join('')}</div>`;
const at = (x, y, w, html, extra = '') => `<div class="a" style="left:${x}px;top:${y}px;width:${w}px;${extra}">${html}</div>`;

const still = (w, h, o) => pic('brutalist-still.jpg', w, h, o);

/** The corner of Plaza del Callao: turret, vertical sign and the two big screens showing what is on. */
async function building(w, h, left, right) {
  const img = async (f, focus) => { const u = await pic(f, 122, 176, { focus }); return u.match(/href="([^"]+)"/)[1]; };
  const [a, b] = [await img(left, [0.5, 0.1]), await img(right, [0.5, 0.2])];
  const id = `b${++uid}`;
  const side = (href, flip) => `<g transform="${flip ? 'translate(402 0) scale(-1 1)' : ''}">
    <path d="M0 176L166 146V400H0Z" fill="#E7CDA0"/><path d="M0 168L166 137V149L0 181Z" fill="#FBEFD9"/>
    ${[22, 62, 102].map((x) => `<rect x="${x}" y="${(190 - x * 0.18).toFixed(1)}" width="14" height="16" fill="#8C5A2E"/><rect x="${x + 2}" y="${(192 - x * 0.18).toFixed(1)}" width="10" height="12" fill="#FFD98A"/>`).join('')}
    <path d="M146 180L158 178V384H146Z" fill="#A81C2A"/><path d="M152 186V380" stroke="#E7CDA0" stroke-width="1.5" stroke-dasharray="3 4"/>
  </g>`;
  const screen = (href, x, sk) => `<g transform="translate(${x} ${sk < 0 ? 228 : 206.500}) skewY(${sk})"><rect x="-4" y="-4" width="130" height="184" fill="#1B0306"/><image width="122" height="176" href="${href}"/></g>`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 402 ${Math.round(402 * h / w)}" fill="none"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1D1030"/><stop offset="0.6" stop-color="#8E2A3C"/><stop offset="1" stop-color="#E58A4E"/></linearGradient></defs>
    <rect width="402" height="430" fill="url(#${id})"/>
    ${side(a, false)}${side(b, true)}
    <path d="M162 132H240V400H162Z" fill="#F3DDB4"/><path d="M162 132H176V400H162Z" fill="#D9B983"/><path d="M226 132H240V400H226Z" fill="#D9B983"/>
    <rect x="156" y="124" width="90" height="12" rx="2" fill="#FBEFD9"/>
    <rect x="172" y="66" width="58" height="60" fill="#F3DDB4"/>${[178, 193, 208].map((x) => `<rect x="${x}" y="74" width="${x === 193 ? 15 : 11}" height="44" rx="2" fill="#FFD98A"/>`).join('')}
    <rect x="167" y="58" width="68" height="9" rx="2" fill="#FBEFD9"/><path d="M174 58C176 44 226 44 228 58Z" fill="#E7CDA0"/><path d="M186 47V36H216V47M196 36V47M206 36V47" stroke="#2A0508" stroke-width="1.500"/>
    ${screen(a, 16, -10.4)}${screen(b, 264, 10.4)}
    <path d="M0 400H402V430H0Z" fill="#1B0306"/><path d="M0 400H402" stroke="#E8B04B" stroke-width="2"/></svg>`;
}
const sign = (x, y, size, step, c = '#C2182B') => [...'CALLAO'].map((l, i) => at(x, y + i * step, 40, `<div class="film" style="font-size:${size}px;line-height:${step}px;text-align:center;color:${c}">${l}</div>`)).join('');

async function inicio() {
  const s = [['16:00', 'The Brutalist', 5, 'Quedan butacas'], ['17:15', 'Flow', 9, 'Muchas libres'], ['18:30', 'La fiebre de los ricos', 2, 'Casi llena']];
  return `${at(0, 0, 402, await building(402, 430, 'brutalist-still.jpg', 'p-flow.jpg'))}${at(12, 204, 132, `<div style="height:196px" ${hot('go="detalle"', 'The Brutalist, en la pantalla izquierda')}></div>`)}
  ${sign(181, 150, 40, 40)}
  ${status()}
  ${at(16, 60, 140, `<div class="sm">Plaza del Callao</div><div class="b" style="font-size:17px;line-height:22px">Madrid</div>`)}
  ${at(342, 58, 44, `<div class="round">${icon(I.bell)}</div>`)}
  ${at(0, 404, 402, `<div class="b" style="text-align:center;font-size:15px;line-height:22px;letter-spacing:3px;color:#FF6A5C">CINES CALLAO</div>`)}
  ${at(16, 444, 240, `<div class="b" style="color:#E8B04B">Estreno en Callao</div><div class="film" style="font-size:44px;line-height:42px">The Brutalist</div>`)}
  ${at(262, 456, 124, `<div class="btn" ${hot('go="detalle"', 'Ver horas de The Brutalist')} style="height:48px;border-radius:24px;font-size:16px">Ver horas</div>`)}
  ${at(16, 522, 370, seg('Por hora'))}
  ${s.map(([t, f, n, l], i) => at(16, 576 + i * 70, 370, `<div class="row" ${i ? '' : hot('go="butacas" data-pick="16:00"')} style="height:70px;${i ? 'border-top:1px solid #8A2A34;' : ''}"><div class="b" style="width:84px;font-size:26px;line-height:30px;letter-spacing:-0.5px">${t}</div><div style="width:200px"><div class="m" style="font-size:17px;line-height:22px">${f}</div><div class="sm muted">${l}</div></div><div style="margin-left:18px">${meter(n)}</div></div>`)).join('')}
  ${tabs('Inicio')}`;
}

async function cartelera() {
  const f = [['p-brutalist.jpg', 'The Brutalist', 'Drama · +16', '16:00  19:00  22:00'], ['p-flow.jpg', 'Flow', 'Animación · +3', '17:15  20:00'], ['p-fiebre.jpg', 'La fiebre de los ricos', 'Thriller · +16', '18:30'], ['p-mala.jpg', 'Mala influencia', 'Romance · +12', '19:45']];
  const cells = await Promise.all(f.map(async ([p, t, g, h], i) => at(16 + (i % 2) * 191, 270 + Math.floor(i / 2) * 346, 179, `<div ${i ? '' : hot('go="detalle"')}>${await pic(p, 179, 262, { r: 18, focus: [0.5, 0.3] })}<div class="b" style="margin-top:10px;font-size:17px;line-height:22px">${t}</div><div class="sm muted">${g}</div><div class="m" style="margin-top:2px">${h.split('  ').join(' · ')}</div></div>`)));
  return `${status()}
  ${at(16, 62, 370, `<div class="b" style="font-size:32px;line-height:38px;letter-spacing:-0.8px">Cartelera</div>`)}
  ${at(16, 110, 370, `<div class="row chip" style="height:44px;border-radius:22px;gap:10px;color:#E9BFB0">${icon(I.search, 20, '#E9BFB0')}<span>Buscar película, director o género</span></div>`)}
  ${at(16, 164, 370, seg('Por película'))}
  ${at(16, 220, 500, `<div class="row" style="gap:8px"><div class="chip on-bone b">Todas</div>${['Premieres', 'Drama', 'Acción', 'Fantasía', 'Comedia'].map((c) => `<div class="chip">${c}</div>`).join('')}</div>`)}
  ${cells.join('')}
  ${tabs('Cartelera')}`;
}

async function detalle() {
  const cast = [['Adrien', 'Brody'], ['Felicity', 'Jones'], ['Guy', 'Pearce'], ['Joe', 'Alwyn'], ['Raffey', 'Cassidy']];
  return `${at(0, 0, 402, await still(402, 421))}
  ${at(0, 0, 402, fade(402, 120, 0.7, 0))}${at(0, 181, 402, fade(402, 241, 0, 1))}
  ${status()}
  ${at(16, 60, 370, `<div class="row between"><div class="round" ${hot('act="back"', 'Atrás')}>${icon(I.back)}</div><div class="round">${icon(I.save)}</div></div>`)}
  ${at(16, 206, 148, `<div class="b" style="height:30px;border-radius:15px;background:#E8B04B;color:#2A0508;display:flex;align-items:center;justify-content:center">Estreno en Callao</div>`)}
  ${at(16, 248, 330, `<div class="film" style="font-size:88px;line-height:78px">The Brutalist</div>`, 'width:372px;')}
  ${at(16, 412, 370, `<div class="row between"><div class="m">Drama · 3 h 34 min · +16 · VOSE</div><div class="row b" style="gap:8px"><div class="round" style="width:32px;height:32px;border-radius:16px;background:#FBEFD9">${icon(I.play, 18, '#2A0508')}</div><span>Tráiler</span></div></div>`)}
  ${at(16, 464, 370, `<p style="font-size:16px;line-height:24px">Tras sobrevivir al Holocausto, el arquitecto húngaro László Tóth emigra a Estados Unidos en 1947. Allí, un industrial de Pensilvania reconoce su talento y le encarga el edificio que cambiará su vida.</p>`)}
  ${at(16, 600, 370, `<div class="h">Reparto</div>`)}
  ${(await Promise.all(cast.map(async ([a, b], i) => at(16 + i * 77, 636, 62, `${await pic(`c${i + 1}.jpg`, 62, 62, { r: 31 })}<div class="xs m" style="margin-top:8px">${a}</div><div class="xs muted">${b}</div>`)))).join('')}
  ${at(0, 766, 402, '', 'height:108px;background:#3D060D;')}
  ${at(16, 782, 130, `<div class="sm muted">Desde</div><div class="b" style="font-size:22px;line-height:26px">7,45 €</div>`)}
  ${at(136, 778, 250, `<div class="btn" ${hot('go="butacas"')}>Comprar entradas</div>`)}
  ${homeBar()}`;
}

// Same screen, three languages. `butaca` is feminine in Spanish, `posto` masculine in Italian.
const L = {
  es: { days: ['Vie', 'Sáb', 'Dom', 'Lun', 'Mar', 'Mié'], times: ['16:00', '19:00', '22:00'], day: 'Viernes, 24 de enero', room: 'Sala 1', screen: 'Pantalla', key: ['Libre', 'Seleccionada', 'Ocupada'], pick: 'Fila F, butacas 3 y 4', each: '2 × 7,45 €', cta: 'Pagar 14,90 €' },
  en: { days: ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed'], times: ['4:00 PM', '7:00 PM', '10:00 PM'], day: 'Friday, January 24', room: 'Auditorium 1', screen: 'Screen', key: ['Available', 'Selected', 'Taken'], pick: 'Row F, seats 3 and 4', each: '2 × €7.45', cta: 'Pay €14.90' },
  it: { days: ['Ven', 'Sab', 'Dom', 'Lun', 'Mar', 'Mer'], times: ['16:00', '19:00', '22:00'], day: 'Venerdì 24 gennaio', room: 'Sala 1', screen: 'Schermo', key: ['Libero', 'Selezionato', 'Occupato'], pick: 'Fila F, posti 3 e 4', each: '2 × 7,45 €', cta: 'Paga 14,90 €' },
};
const TAKEN = { A: [], B: [3, 6], C: [1, 2, 4, 5, 6], D: [3, 4, 5, 6, 7, 8], E: [2, 4, 5, 6], F: [1, 6, 7], G: [5, 6] };
const seat = (n, state) => (state === 'taken' ? '<div class="seat"><div style="width:16px;height:14px;border-radius:5px 5px 3px 3px;background:#2A0508"></div></div>' : `<div class="seat ${state}">${n}</div>`);
async function butacas(lang) {
  const t = L[lang];
  const curve = '<path d="M0 0Q151 18 302 0L294 88Q151 106 8 88Z"/>';
  const rows = Object.entries(TAKEN).map(([r, taken], y) => {
    const label = (x) => at(x, 408 + y * 38, 18, `<div class="sm b" data-row="${r}" style="line-height:30px;text-align:center;color:${r === 'F' ? '#E8B04B' : '#E9BFB0'}">${r}</div>`);
    return label(12) + label(372) + [...Array(8)].map((_, i) => at(36 + i * 38 + (i > 3 ? 30 : 0), 407 + y * 38, 34, `<div data-seat="${r}${i + 1}">${seat(i + 1, r === 'F' && (i === 2 || i === 3) ? 'sel' : taken.includes(i + 1) ? 'taken' : 'free')}</div>`)).join('');
  }).join('');
  return `${status()}
  ${at(16, 58, 370, `<div class="row" style="gap:12px"><div class="round" ${hot('act="back"', 'Atrás')}>${icon(I.back)}</div><div><div class="h">The Brutalist</div><div class="sm muted"><span data-b="day">${t.day}</span> · ${t.room}</div></div></div>`)}
  ${at(16, 118, 420, `<div class="row" style="gap:9px">${t.days.map((d, i) => `<div class="day ${i ? '' : 'on-bone'}" data-day="${i}"><div class="xs ${i ? 'muted' : 'b'}">${d}</div><div class="n">${24 + i}</div></div>`).join('')}</div>`)}
  ${at(16, 194, 370, `<div class="row" style="gap:9px">${t.times.map((h, i) => `<div class="time ${i === 1 ? 'on' : ''}" data-time="${h}" style="gap:6px">${i === 1 ? icon(I.check, 18, '#2A0508', 2.6) : ''}<span>${h}</span></div>`).join('')}</div>`)}
  ${at(0, 252, 402, `<svg width="402" height="474" viewBox="0 0 402 474" fill="none"><defs><linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#FFC98A" stop-opacity="0.34"/><stop offset="1" stop-color="#FFC98A" stop-opacity="0"/></linearGradient></defs>
    <rect width="402" height="474" fill="#6E0E1A"/><rect width="402" height="128" fill="#3D060D"/>
    ${[0, 1, 2, 3].map((i) => `<rect x="${i * 13}" width="13" height="128" fill="${i % 2 ? '#8C1420' : '#B01E2D'}"/><rect x="${389 - i * 13}" width="13" height="128" fill="${i % 2 ? '#8C1420' : '#B01E2D'}"/>`).join('')}
    <path d="M0 128H402" stroke="#E8B04B" stroke-width="2"/>
    <path d="M188 142H214V430H188Z" fill="#C2182B"/><path d="M188 142V430M214 142V430" stroke="#E8B04B" stroke-width="1.500"/>
    <path d="M58 106Q201 124 344 106L402 340H0Z" fill="url(#spill)"/></svg>`)}
  ${at(50, 262, 302, await still(302, 98, { focus: [0.5, 0.29], clip: curve }))}
  ${at(66, 382, 122, `<div class="sm" style="text-align:center">${t.screen}</div>`)}
  ${rows}
  ${at(16, 688, 370, `<div class="row sm" style="justify-content:center;gap:20px">${t.key.map((k, i) => `<div class="row" style="gap:7px">${['#C4283A', '#E8B04B', '#2A0508'].map((c, j) => `<div style="width:${j === 2 ? 12 : 18}px;height:${j === 2 ? 11 : 17}px;border-radius:6px 6px 4px 4px;background:${c}"></div>`)[i]}<span>${k}</span></div>`).join('')}</div>`)}
  ${at(0, 726, 402, '', 'height:148px;background:#3D060D;')}
  ${at(16, 740, 370, `<div class="row between"><div class="b" style="font-size:17px;line-height:22px" data-b="pick">${t.pick}</div><div class="muted" data-b="each">${t.each}</div></div>`)}
  ${at(16, 778, 370, `<div class="btn" ${hot('go="pago"')}><span data-b="pay">${t.cta}</span></div>`)}
  ${homeBar()}`;
}

async function pago() {
  const field = (l, v, c = '') => `<div class="field"><div class="xs muted">${l}</div><div style="font-size:17px;line-height:22px" class="${c}">${v}</div></div>`;
  return `${status()}
  ${at(16, 58, 370, `<div class="row between"><div style="width:72px"><div class="round" ${hot('act="back"', 'Atrás')}>${icon(I.back)}</div></div><div class="h">Pago</div><div class="m" ${hot('go="detalle"')} style="width:72px;text-align:right">Cancelar</div></div>`)}
  ${at(16, 118, 370, '', 'height:112px;border-radius:20px;background:#FBEFD9;')}
  ${at(26, 128, 66, await pic('p-brutalist.jpg', 66, 92, { r: 12, focus: [0.5, 0.3] }))}
  ${at(106, 128, 270, `<div class="film" style="font-size:32px;line-height:32px">The Brutalist</div><div class="m" style="margin-top:4px" data-b="when">Vie, 24 de enero · 19:00</div><div>Sala 1 · <span data-b="pick">Fila F, butacas 3 y 4</span></div>`, 'color:#2A0508;')}
  ${at(16, 252, 370, `<div class="h">Tus datos</div>`)}
  ${at(16, 286, 370, field('Nombre y apellidos', 'Lucía Martín'))}
  ${at(16, 350, 370, field('Correo electrónico', 'lucia@example.com'))}
  ${at(32, 411, 350, `<div class="sm muted">Te enviamos las entradas a este correo.</div>`)}
  ${at(16, 450, 370, `<div class="h">Método de pago</div>`)}
  ${at(16, 484, 370, `<div class="row" style="gap:9px"><div class="time" data-method="apple">Apple Pay</div><div class="time" data-method="card" style="border:2px solid #E8B04B;gap:8px;font-weight:700">${icon(I.card, 22)}<span>Tarjeta</span></div></div>`)}
  ${at(16, 544, 370, `<div data-card>${field('Número de tarjeta', '•••• •••• •••• 4242')}</div>`)}
  ${at(16, 608, 181, `<div data-card>${field('Caducidad', '08/28')}</div>`)}
  ${at(205, 608, 181, `<div data-card>${field('CVV', '•••')}</div>`)}
  ${at(16, 682, 370, `<div class="row" data-card data-save style="gap:12px"><div style="width:26px;height:26px;border-radius:8px;border:1.5px solid #E9BFB0"></div><span>Guardar tarjeta para la próxima compra</span></div>`)}
  ${at(0, 726, 402, '', 'height:148px;background:#3D060D;')}
  ${at(16, 740, 370, `<div class="row between"><div data-b="sum">2 entradas × 7,45 €</div><div class="b" style="font-size:17px;line-height:22px" data-b="total">Total 14,90 €</div></div>`)}
  ${at(16, 778, 370, `<div class="btn" ${hot('act="book"')}><span data-b="pay">Pagar 14,90 €</span></div>`)}
  ${homeBar()}`;
}

async function entrada() {
  const kv = (l, v, b = '') => `<div><div class="sm" style="color:#7A3B3A">${l}</div><div class="b" style="font-size:24px;line-height:28px"${b && ` data-b="${b}"`}>${v}</div></div>`;
  const qr = (await readFile(join(here, 'img/qr.svg'), 'utf8')).replace('<svg ', '<svg width="196" height="196" ');
  return `<div class="a" style="left:0;top:0;width:402px;height:874px;background:#B01E2D"></div>${status()}
  ${at(16, 58, 370, `<div class="row between"><div class="round" ${hot('go="inicio"', 'Cerrar')} style="background:#FBEFD9">${icon(I.close, 22, '#2A0508')}</div><div class="h">Tu entrada</div><div class="round" style="background:#FBEFD9">${icon(I.share, 22, '#2A0508')}</div></div>`)}
  ${at(20, 118, 362, '', 'height:650px;border-radius:28px;background:#FBEFD9;')}
  ${at(20, 118, 362, `<div style="width:362px;height:150px;overflow:hidden;border-radius:28px 28px 0 0"><div style="margin-top:-186px;width:362px;height:387px">${await building(362, 387, 'brutalist-still.jpg', 'brutalist-still.jpg')}</div></div>`)}
  ${sign(181, 134, 20, 20)}
  <div style="color:#2A0508">
  ${at(40, 284, 322, `<div class="film" style="font-size:56px;line-height:50px">The Brutalist</div>`)}
  ${at(40, 344, 322, `<div class="b" style="font-size:17px;line-height:22px">Cines Callao</div><div style="color:#7A3B3A">Plaza del Callao, 3 · Metro Callao, líneas 3 y 5</div>`)}
  ${at(40, 400, 322, `<div class="row between"><div class="b" style="font-size:17px;line-height:22px"><span data-b="day">Viernes, 24 de enero</span> de 2025</div></div>`)}
  ${at(40, 434, 322, `<div class="row between">${kv('Hora', '19:00', 'time')}${kv('Sala', '1')}${kv('Fila', 'F', 'rows')}${kv('Butacas', '3 y 4', 'nums')}</div>`)}
  ${at(20, 498, 362, `<svg width="362" height="24" viewBox="0 0 362 24"><circle cx="0" cy="12" r="12" fill="#B01E2D"/><circle cx="362" cy="12" r="12" fill="#B01E2D"/>${[...Array(21)].map((_, i) => `<circle cx="${31 + i * 15}" cy="12" r="2.500" fill="#C98F7F"/>`).join('')}</svg>`)}
  ${at(103, 532, 196, qr)}
  ${at(40, 736, 322, `<div class="sm m" style="text-align:center">Válida sin conexión · <span data-b="people">2 personas</span></div>`)}
  </div>
  ${at(16, 784, 370, `<div class="btn" ${hot('act="wallet"')} style="background:#2A0508;color:#FBEFD9">Añadir a Cartera de Apple</div>`)}
  ${homeBar()}`;
}

const screens = {
  'inicio': [inicio, 'es'], 'cartelera': [cartelera, 'es'], 'detalle': [detalle, 'es'], 'butacas': [() => butacas('es'), 'es'],
  'pago': [pago, 'es'], 'entrada': [entrada, 'es'], 'seats-en': [() => butacas('en'), 'en'], 'posti-it': [() => butacas('it'), 'it'],
};

/** One page with the six Spanish screens. Images become shared files; proto.js handles state and navigation. */
async function proto() {
  const dir = join(root, 'public/prototypes/callao');
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const files = new Map();
  // y from which a screen's elements stay pinned to the bottom edge, and the full height of its content.
  const layout = { inicio: [790, 874], cartelera: [790, 1060], detalle: [766, 874], butacas: [726, 874], pago: [726, 874], entrada: [840, 874] };
  const titles = { inicio: 'Inicio', cartelera: 'Cartelera', detalle: 'The Brutalist', butacas: 'Elige tus butacas', pago: 'Pago', entrada: 'Tu entrada' };
  let html = '';
  for (const [name, [foot, height]] of Object.entries(layout)) html += `<section class="s" id="s-${name}" data-foot="${foot}" data-h="${height}" aria-label="${titles[name]}" tabindex="-1" hidden>${await screens[name][0]()}</section>`;
  for (const uri of new Set(html.match(/data:image\/jpeg;base64,[^"]+/g))) {
    const file = `${files.size + 1}.webp`;
    files.set(uri, file);
    await sharp(Buffer.from(uri.split(',')[1], 'base64')).webp({ quality: 80 }).toFile(join(dir, file));
  }
  html = html.replace(/data:image\/jpeg;base64,[^"]+/g, (u) => files.get(u)).replace(/<svg /g, '<svg aria-hidden="true" ');
  const [shell, style, script] = await Promise.all(['proto.html', 'proto.css', 'proto.js'].map((f) => readFile(join(here, f), 'utf8')));
  const base = css.replace(/@font-face[^}]*}\n/, '').replace(/^(\*|body) \{.*\n/gm, '');
  await writeFile(join(dir, 'index.html'), shell.replace('/*css*/', () => base + style).replace('<!--screens-->', () => html).replace('/*js*/', () => script));
  console.log('ok prototype', files.size, 'images');
}

/** Paint-ordered layer tree. The importer appends children in reverse, so each list is reversed here. */
const toLayers = () => {
  // One layer per sentence: fold the prototype's text hooks back into their parent.
  document.querySelectorAll('span[data-b]').forEach((e) => { const p = e.parentElement; e.replaceWith(e.textContent); p.normalize(); });
  const rgb = (c) => { const [r, g, b, a = 1] = c.match(/[\d.]+/g).map(Number); return a ? { type: 'SOLID', color: { r: r / 255, g: g / 255, b: b / 255 }, opacity: a } : null; };
  const walk = (n, ox, oy) => {
    if (n.nodeType === 3) {
      if (!n.textContent.trim()) return null;
      const range = document.createRange(); range.selectNodeContents(n);
      const b = range.getBoundingClientRect(), cs = getComputedStyle(n.parentElement), lh = parseFloat(cs.lineHeight), size = parseFloat(cs.fontSize);
      const lines = Math.max(1, Math.round((b.height - size * 1.2) / lh) + 1), h = lines * lh;
      const film = !!n.parentElement.closest('.film');
      return { type: 'TEXT', name: (film ? 'film ' : '') + n.textContent.trim().slice(0, 40), characters: n.textContent.trim(), x: b.x - ox, y: b.y + b.height / 2 - h / 2 - oy, width: Math.ceil(b.width) + 2, height: h, fills: [rgb(cs.color)], fontFamily: 'SF Pro', fontWeight: Number(cs.fontWeight), fontSize: size, lineHeight: { unit: 'PIXELS', value: lh }, letterSpacing: { unit: 'PIXELS', value: parseFloat(cs.letterSpacing) || 0 }, ...(film && { textCase: 'UPPER' }) };
    }
    if (n.nodeType !== 1) return null;
    const b = n.getBoundingClientRect(), cs = getComputedStyle(n);
    if (n.tagName === 'svg') return { type: 'SVG', name: 'art', svg: n.outerHTML, x: b.x - ox, y: b.y - oy, width: b.width, height: b.height };
    const kids = [...n.childNodes].map((c) => walk(c, b.x, b.y)).filter(Boolean);
    const fill = rgb(cs.backgroundColor), bw = parseFloat(cs.borderTopWidth), edge = bw && parseFloat(cs.borderLeftWidth);
    if (bw && !edge) kids.unshift({ type: 'RECTANGLE', name: 'divider', x: 0, y: 0, width: b.width, height: bw, fills: [rgb(cs.borderTopColor)] });
    if (!kids.length && !fill && !edge) return null;
    return { type: 'FRAME', name: n.className || 'group', x: b.x - ox, y: b.y - oy, width: b.width, height: b.height || 1, clipsContent: cs.overflow !== 'visible', fills: fill ? [fill] : [], cornerRadius: parseFloat(cs.borderTopLeftRadius) || 0, ...(edge && { strokes: [rgb(cs.borderTopColor)], strokeWeight: bw, strokeAlign: 'INSIDE' }), children: kids.reverse() };
  };
  const s = document.querySelector('.s');
  return walk(s, 0, 0);
};

const css = await readFile(join(here, 'screens.css'), 'utf8');
if (process.argv.includes('--proto')) { await proto(); process.exit(); }

const page = join(tmpdir(), `callao-${process.pid}.html`);
// Any cached Playwright build will do, as in scripts/qa-fit.mjs.
let exe; // undefined: Playwright's default browser
try { exe = execSync(`ls ${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell 2>/dev/null`).toString().trim().split('\n').pop() || undefined; } catch {}
const browser = await chromium.launch({ executablePath: exe });
const p = await browser.newPage({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2 });
const figmaDir = join(root, '.shots/callao-figma');
if (process.argv.includes('--figma')) await mkdir(figmaDir, { recursive: true });
try {
  for (const [name, [make, lang]] of Object.entries(screens)) {
    await writeFile(page, `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>${css}</style><div class="s">${await make()}</div></html>`);
    await p.goto(pathToFileURL(page).href);
    await p.evaluate(() => document.fonts.ready);
    const { text, spill } = await p.evaluate(() => ({
      text: document.querySelector('.s').innerText,
      // Text wider than its own box, or crossing the right edge outside the two rows that scroll sideways.
      spill: [...document.querySelectorAll('.s *')].filter((e) => !e.closest('svg') && [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())).filter((e) => { const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(), o = e.getBoundingClientRect(); return b.right > o.right + 1 || (b.right > 392 && !e.closest('.chip, .day')); }).map((e) => e.textContent),
    }));
    assert.deepEqual(spill, [], `${name}: text overflows`);
    if (lang === 'es') assert.doesNotMatch(text.replace('Apple Pay', ''), /\b(search|home|cast|save|seat|pay|lorem|asiento|gerbasio)\b/i, `${name}: stray string`);
    await sharp(await p.screenshot()).webp({ quality: 86 }).toFile(join(out, `${name}.webp`));
    if (process.argv.includes('--figma')) await writeFile(join(figmaDir, `${name}.json`), JSON.stringify(await p.evaluate(toLayers)));
    console.log('ok', name);
  }
} finally { await browser.close(); await rm(page, { force: true }); }
