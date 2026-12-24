// Dicarlobus screens. How to run: see ../shared/build.mjs. Fonts: Barlow and Doto (both OFL).
// The coaches, the 1961 date and the Castiglione-Vasto timetable come from dicarlobus.com; Rome trips and prices are the examples from the 2024 design.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { at, build, hot, uid } from '../shared/build.mjs';
import { LINE } from './line.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const png = async (f) => `data:image/png;base64,${(await readFile(join(here, 'img', f))).toString('base64')}`;
const WORDMARK = await png('wordmark.png'), STAR = await png('star.png'), qr = (await readFile(join(here, 'img/qr.svg'), 'utf8'));

const INK = '#14161C', ORANGE = '#F47C20', BLUE = '#3BA3DE', LED = '#FFB21A', SILVER = '#C5CDD5', NAVY = '#1C2A44';
const icon = (d, size = 24, c = INK, w = 2) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', swap: '<path d="M8 19V5M4.500 8.500L8 5l3.500 3.500M16 5v14M12.500 15.500L16 19l3.500-3.500"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4 4"/>', ticket: '<path d="M4 7h16v3.500a1.500 1.500 0 000 3V17H4v-3.500a1.500 1.500 0 000-3zM14 7.500v9"/>', user: '<circle cx="12" cy="8.500" r="3.500"/><path d="M5 20c1-4 4-5.500 7-5.500s6 1.500 7 5.500"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.500V12l3 2"/>', bag: '<rect x="6" y="8" width="12" height="12" rx="2"/><path d="M9.500 8V4.500h5V8M10 12v4M14 12v4"/>',
};
const status = (c = INK) => `<div class="a status row between b" style="color:${c}"><span>9:41</span><svg width="68" height="14" viewBox="0 0 68 14" fill="${c}"><rect y="8" width="3" height="5" rx="1"/><rect x="5" y="6" width="3" height="7" rx="1"/><rect x="10" y="3.500" width="3" height="9.500" rx="1"/><rect x="15" y="1" width="3" height="12" rx="1"/><path d="M31.500 13l-2.400-2.900a3.800 3.800 0 014.800 0zM27.300 8a6.800 6.800 0 018.400 0l1.400-1.700a9 9 0 00-11.200 0z"/><rect x="43.500" y="1.500" width="20" height="11" rx="3.500" fill="none" stroke="${c}"/><rect x="45.500" y="3.500" width="16" height="7" rx="2"/><rect x="65" y="5" width="2" height="4" rx="1"/></svg></div>`;
const homeBar = (c = INK) => `<div class="a home" style="background:${c}"></div>`;
const tabs = (on) => `<div class="a tabs">${[['Prenota', 'search', 'prenota'], ['Biglietti', 'ticket', 'mine'], ['Profilo', 'user']].map(([l, i, to]) => `<div class="${l === on ? 'on' : ''}" ${to ? hot(to === 'mine' ? 'act="mine"' : `go="${to}"`) : ''}${l === on ? ' aria-current="page"' : ''}>${icon(I[i], 28, l === on ? INK : '#56606B', l === on ? 2.4 : 1.8)}<span>${l}</span></div>`).join('')}</div>${homeBar()}`;
const seg = (on) => `<div class="seg">${[['Biglietti', 'prenota'], ['Abbonamenti', 'abbonamenti']].map(([t, to]) => `<div class="${t === on ? 'on' : ''}" ${hot(`go="${to}"`)}${t === on ? ' aria-current="true"' : ''}>${t}</div>`).join('')}</div>`;

/** The fan of stripes the real coaches wear: thick by the sun, thinner as it spreads. */
const fan = (cx, cy, r, n, step) => [...Array(n)].map((_, i) => `<circle cx="${cx}" cy="${cy}" r="${r + i * step}" stroke="${NAVY}" stroke-width="${(8 - i * 7 / n).toFixed(1)}"/>`).join('');

/** Double-decker seen from the side, front to the left. 620 x 246. */
function coach(w, body) {
  const clip = uid('k');
  return `<svg width="${w}" height="${Math.round(w * 246 / 620)}" viewBox="0 0 620 246" fill="none"><defs><clipPath id="${clip}"><path d="M134 82H620V122H104Q116 100 134 82ZM21 164H620V218H26Q21 218 21 212Z"/></clipPath></defs>
    <path d="M21 212V112Q24 50 62 24Q76 13 104 12H620V218H27Q21 218 21 212Z" fill="${INK}"/>
    <path d="M30 104Q34 56 68 33Q80 24 106 23H620V76H138Q112 88 96 116L30 118Z" fill="#2B3442"/><path d="M34 124H92L84 158H34ZM112 128H620V158H104Z" fill="#2B3442"/>
    <path d="M250 23V76M346 23V76M442 23V76M200 128V158M296 128V158M392 128V158" stroke="${INK}" stroke-width="5"/>
    <g clip-path="url(#${clip})"><rect width="620" height="246" fill="${body}"/><circle cx="486" cy="150" r="62" fill="#EC5C8E"/><circle cx="486" cy="150" r="36" fill="#FFC45A"/>${fan(486, 150, 72, 9, 11)}</g>
    <path d="M620 13H196C152 14 122 66 88 146C126 82 156 26 204 23H620Z" fill="${SILVER}"/>
    <path d="M40 30Q8 34 8 66V100" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><rect x="1" y="84" width="14" height="34" rx="6" fill="${INK}"/>
    <path d="M21 172H46Q50 172 48 178L44 186H21Z" fill="#FFF3C9"/>
    <path d="M118 218A42 42 0 01202 218Z" fill="${INK}"/><circle cx="160" cy="216" r="30" fill="#0B0C10"/><circle cx="160" cy="216" r="18" fill="${SILVER}"/><circle cx="160" cy="216" r="7" fill="${INK}"/>
    <image x="142" y="87" width="222" height="${(222 * RATIO).toFixed(1)}" href="${WORDMARK}"/></svg>`;
}
/** Doto's colon is two crosses, so signs borrow Barlow's. In the prototype a unicode-range does the same. */
const led = (time) => time.replace(':', '<span style="font-family:Barlow;font-weight:800">:</span>');
const RATIO = 0.12;
/** The pass in the demo runs between these two stops. */
const MINE = ['Castiglione', 'Castelguidone'];

/** Sky, the Majella and the road, with the coach pulled up at the stop. */
const scene = (body, sign) => `${at(0, 0, 402, `<svg width="402" height="340" viewBox="0 0 402 340" fill="none"><rect width="402" height="340" fill="#0B74C4"/><path d="M0 206L52 168L92 186L176 132L214 150L318 58L362 98L402 74V340H0Z" fill="#3F95D6"/><path d="M318 58L362 98L346 94L330 108L314 90L286 100L284 88Z" fill="#E9F3FA"/><path d="M0 226Q90 196 190 222T402 206V340H0Z" fill="#2A6F58"/><rect y="298" width="402" height="42" fill="#343A45"/></svg>`)}
  ${at(26, 118, 502, `<div data-coach>${coach(502, body)}<div class="a led" style="left:146px;top:21px;width:228px;font-size:30px;line-height:38px;white-space:nowrap;overflow:hidden" data-b="sign">${sign}</div></div>`)}`;

const place = (l, v, sub, y, b) => at(16, y, 370, `<div class="row between" style="height:66px;padding:0 16px"><div><div class="sm muted">${l}</div><div class="h" data-b="${b}">${v}</div></div><div class="sm muted" style="width:120px;text-align:right" data-b="${b}Stop">${sub}</div></div>`);

async function prenota() {
  return `${scene(ORANGE, 'FIUMICINO')}${status('#FFFFFF')}
  ${at(16, 64, 370, '<div class="big" style="color:#FFFFFF">Dove vai?</div>')}
  ${at(0, 326, 402, '', 'height:548px;background:#FFFFFF;border-radius:22px 22px 0 0;')}
  ${at(16, 342, 370, seg('Biglietti'))}
  ${at(16, 404, 370, '', 'height:133px;border-radius:14px;background:#EEF1F4;')}
  ${place('Da', 'Pescara', 'P.zza Repubblica', 404, 'from')}${at(32, 470, 338, '', 'height:1px;background:#C3CBD3;')}${place('A', 'Fiumicino', 'Aeroporto, T3', 471, 'to')}
  ${at(180, 448, 44, `<div class="round" ${hot('act="swap"', 'Inverti partenza e arrivo')}>${icon(I.swap, 24, '#FFFFFF')}</div>`)}
  ${at(16, 547, 181, '<div class="box" data-go="corse" role="button" tabindex="0" style="height:66px;padding:11px 16px"><div class="sm muted">Andata</div><div class="b" style="font-size:19px;line-height:24px" data-b="dateShort">Mar 15 set</div></div>')}
  ${at(205, 547, 181, '<div class="box" data-act="oneway" role="button" tabindex="0" style="height:66px;padding:11px 16px"><div class="sm muted">Ritorno</div><div style="font-size:19px;line-height:24px">Solo andata</div></div>')}
  ${at(16, 623, 370, `<div class="row between box" style="height:66px;padding:0 11px 0 16px"><div><div class="sm muted">Passeggeri</div><div class="b" style="font-size:19px;line-height:24px" data-b="people">2 adulti</div></div><div class="row" style="gap:8px">${[['−', 'less', 'Un passeggero in meno'], ['+', 'more', 'Un passeggero in più']].map(([t, a, l]) => `<div class="b" ${hot(`act="${a}"`, l)} style="width:44px;height:44px;border-radius:12px;background:#FFFFFF;font-size:24px;line-height:44px;text-align:center">${t}</div>`).join('')}</div></div>`)}
  ${at(16, 706, 370, `<div class="btn" ${hot('go="corse"')}>Cerca corse</div>`)}
  ${tabs('Prenota')}`;
}

const TRIPS = [['03:30', '06:25', '2 h 55 min'], ['05:45', '09:10', '3 h 25 min'], ['07:25', '10:45', '3 h 20 min'], ['10:15', '13:40', '3 h 25 min'], ['11:55', '15:00', '3 h 05 min']];
const DAYS = [['Lun', 14], ['Mar', 15], ['Mer', 16], ['Gio', 17], ['Ven', 18], ['Sab', 19]];

/** The list is the side of the coach: every departure is a window, its time on an amber sign. */
async function corse() {
  const clip = uid('k');
  return `${at(0, 0, 402, '', 'height:874px;background:#F47C20;')}${status()}
  ${at(16, 58, 370, `<div class="row" style="gap:14px"><div class="round" ${hot('act="back"', 'Indietro')}>${icon(I.back, 24, '#FFFFFF')}</div><div><div class="h" data-b="route">Pescara – Fiumicino</div><div data-b="stops">P.zza Repubblica, Aeroporto T3</div></div></div>`)}
  ${at(12, 112, 420, `<div class="row" style="gap:2px">${DAYS.map(([d, n]) => `<div class="day ${n === 15 ? 'on' : ''}" data-day="${n}"><div class="sm">${d}</div><div class="n">${n}</div><div class="sm">${n === 17 ? '15,90' : '19,90'}</div></div>`).join('')}</div>`)}
  ${at(0, 192, 402, `<svg width="402" height="598" viewBox="0 0 402 598" fill="none"><defs><clipPath id="${clip}"><rect y="530" width="402" height="68"/></clipPath></defs><path d="M0 34Q40 4 120 4H402V530H0Z" fill="${INK}"/><path d="M0 28Q44 0 124 0H402V6H124Q50 6 0 40Z" fill="${SILVER}"/><g clip-path="url(#${clip})"><circle cx="402" cy="600" r="70" fill="#EC5C8E"/><circle cx="402" cy="600" r="42" fill="#FFC45A"/>${fan(402, 600, 82, 12, 13)}</g></svg>`)}
  ${TRIPS.map(([a, b, d], i) => at(12, 216 + i * 100, 378, `<div class="row" ${hot(`go="conferma" data-trip="${i}"`)} style="height:92px;border-radius:12px;background:#2B3442;color:#FFFFFF;padding:0 14px"><div class="led" style="width:134px;font-size:44px;line-height:48px">${led(a)}</div><div style="width:122px"><div class="b" style="font-size:18px;line-height:24px">Arrivo ${b}</div><div class="sm" style="color:#C5CDD5">${d}, diretto</div></div><div class="b" style="width:72px;font-size:20px;line-height:24px;text-align:right" data-b="fare">19,90 €</div><div style="margin-left:4px">${icon(I.next, 18, '#C5CDD5')}</div></div>`)).join('')}
  ${tabs('Prenota')}`;
}

const bar = (title) => at(16, 58, 370, `<div class="row" style="gap:14px"><div class="round" ${hot('act="back"', 'Indietro')}>${icon(I.back, 24, '#FFFFFF')}</div><div class="h">${title}</div></div>`);

async function conferma() {
  return `${status()}${bar('Riepilogo')}
  ${at(16, 120, 370, '', 'height:138px;border-radius:14px;background:#14161C;')}
  ${at(32, 134, 338, `<div class="row between" style="color:#FFFFFF"><div class="led" style="font-size:42px;line-height:46px" data-b="dep">${led('07:25')}</div><svg width="78" height="12" viewBox="0 0 78 12" fill="none"><path d="M0 6H70M65 1l5 5-5 5" stroke="${SILVER}" stroke-width="2"/></svg><div class="led" style="font-size:42px;line-height:46px" data-b="arr">${led('10:45')}</div></div>`)}
  ${at(32, 186, 338, '<div class="row between" style="color:#FFFFFF"><div class="b" style="font-size:19px;line-height:24px" data-b="from">Pescara</div><div class="b" style="font-size:19px;line-height:24px" data-b="to">Fiumicino</div></div><div class="row between sm" style="color:#C5CDD5"><div data-b="fromStop">P.zza Repubblica</div><div data-b="toStop">Aeroporto, T3</div></div>')}
  ${at(16, 272, 370, '<div class="b" data-b="date">Martedì 15 settembre 2026</div>')}
  ${at(16, 312, 370, '<div class="h">Passeggeri</div>')}
  ${[['Giulia Bianchi', 'Adulto'], ['Marco Bianchi', 'Adulto']].map(([n, l], i) => at(16, 346 + i * 52, 370, `<div class="row between" ${i ? 'data-others' : ''} style="height:52px;border-top:1px solid #D5DBE1"><div style="font-size:18px;line-height:22px"${i ? ' data-b="others"' : ''}>${n}</div><div class="muted"${i ? ' data-b="othersKind"' : ''}>${l}</div></div>`)).join('')}
  ${at(16, 462, 370, `<div class="row box" style="height:56px;padding:0 14px;gap:12px">${icon(I.bag)}<span>2 bagagli in stiva a testa, inclusi</span></div>`)}
  ${at(16, 544, 370, '<div class="h">Pagamento</div>')}
  ${at(16, 580, 370, `<div>${[['Apple Pay', 'apple'], ['Carta', 'card']].map(([t, m], i) => `<div class="row pick ${i ? '' : 'on'}" data-method="${m}" style="gap:12px;margin-bottom:8px"><div class="dot"></div><span style="font-size:18px;line-height:22px">${t}</span></div>`).join('')}</div>`)}
  ${at(0, 744, 402, '', 'height:130px;background:#FFFFFF;border-top:1px solid #D5DBE1;')}
  ${at(16, 764, 120, '<div class="sm muted" data-b="each">2 × 19,90 €</div><div style="font-size:26px;line-height:30px;font-weight:800" data-b="total">39,80 €</div>')}
  ${at(146, 762, 240, `<div class="btn" ${hot('act="buy"')}><span data-b="payCta">Paga con Apple Pay</span></div>`)}
  ${homeBar()}`;
}

/** The ticket is the front of the coach: route on the sign, ticket behind the windscreen, booking code on the plate. */
function front({ body, sign, paper, code, y = 104 }) {
  const eye = (x) => `<path d="M${x} 584h58q6 0 6 6v18q0 6-6 6h-58q-6 0-6-6v-18q0-6 6-6z" fill="#FFF3C9"/><path d="M${x + 6} 599h46" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`;
  return `<div data-front>${at(0, y, 402, `<svg width="402" height="690" viewBox="0 0 402 690" fill="none"><path d="M34 40Q8 44 8 78V150" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><rect y="112" width="18" height="62" rx="8" fill="${INK}"/><path d="M368 40Q394 44 394 78V150" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><rect x="384" y="112" width="18" height="62" rx="8" fill="${INK}"/>
    <rect x="48" y="650" width="62" height="40" rx="8" fill="#0B0C10"/><rect x="292" y="650" width="62" height="40" rx="8" fill="#0B0C10"/>
    <path d="M26 74Q28 0 96 0H306Q374 0 376 74V640Q376 662 354 662H48Q26 662 26 640Z" fill="${INK}"/>
    <path d="M26 520Q90 552 201 552T376 520V640Q376 662 354 662H48Q26 662 26 640Z" fill="${body}"/>
    <path d="M34 66Q38 10 94 9H308Q364 10 368 66" stroke="${SILVER}" stroke-width="5"/><path d="M26 520Q90 552 201 552T376 520" stroke="${SILVER}" stroke-width="5"/>
    <path d="M62 536L150 516M340 536L252 516" stroke="#4B5361" stroke-width="5" stroke-linecap="round"/>
    ${eye(44)}${eye(300)}<image x="164" y="564" width="74" height="54" href="${STAR}"/>
    <rect x="131" y="626" width="140" height="28" rx="4" fill="#FFFFFF"/><rect x="131" y="626" width="12" height="28" rx="3" fill="#1D4FA3"/><rect x="259" y="626" width="12" height="28" rx="3" fill="#1D4FA3"/></svg>`)}
  ${at(56, y + 18, 290, `<div class="led" style="font-size:34px;line-height:40px;text-align:center;white-space:nowrap;overflow:hidden" data-b="sign">${sign}</div>`)}
  ${at(46, y + 68, 310, '', 'height:438px;border-radius:14px;background:#FFFFFF;')}
  ${paper}
  ${at(143, y + 629, 116, `<div class="b" style="font-size:18px;line-height:22px;text-align:center;letter-spacing:1px">${code}</div>`)}</div>`;
}
const road = (sky) => at(0, 0, 402, `<svg width="402" height="874" viewBox="0 0 402 874"><rect width="402" height="874" fill="${sky}"/><path d="M0 420L70 350L130 392L196 330L262 386L330 344L402 400V600H0Z" fill="#fff" fill-opacity="0.22"/><rect y="700" width="402" height="174" fill="#343A45"/></svg>`);
const kv = (l, v, b, align = 'left') => `<div style="text-align:${align}"><div class="sm muted">${l}</div><div class="b" style="font-size:18px;line-height:22px" data-b="${b}">${v}</div></div>`;
const code = (size) => qr.replace('<svg ', `<svg width="${size}" height="${size}" `);
const top = (title) => at(16, 52, 370, `<div class="row between"><div class="round" ${hot('go="prenota"', 'Chiudi')}>${icon(I.close, 24, '#FFFFFF')}</div><div class="h" style="color:#FFFFFF">${title}</div><div style="width:44px"></div></div>`);
const wallet = (to) => at(16, 804, 370, `<div class="btn" ${hot(`act="wallet"`)} style="background:#FFFFFF;height:52px">Aggiungi a Wallet</div>`);

async function biglietto() {
  return `${road('#0B74C4')}${status('#FFFFFF')}${top('Il tuo biglietto')}
  ${front({ body: ORANGE, sign: 'FIUMICINO', code: 'DEMO 042', paper: `
  ${at(62, 186, 278, '<div class="row between"><div style="font-size:36px;line-height:38px;font-weight:800" data-b="dep">07:25</div><div style="font-size:36px;line-height:38px;font-weight:800" data-b="arr">10:45</div></div><div class="row between b" style="font-size:18px;line-height:22px"><div data-b="from">Pescara</div><div data-b="to">Fiumicino</div></div><div class="row between sm muted"><div data-b="fromStop">P.zza Repubblica</div><div data-b="toStop">Aeroporto, T3</div></div>')}
  ${at(62, 276, 278, '', 'height:2px;background:#D5DBE1;')}
  ${at(62, 288, 278, `<div class="row between">${kv('Data', 'Mar 15 set', 'dateShort')}${kv('Passeggeri', '2 adulti', 'people', 'right')}</div>`)}
  ${at(96, 342, 210, code(210))}
  ${at(62, 562, 278, '<div class="sm b" style="text-align:center">Mostralo all’autista quando sali</div>')}` })}
  ${wallet()}${homeBar('#FFFFFF')}`;
}

const PASSES = [['1 corsa', 'Un viaggio, solo andata', '2,30 €', 'single'], ['Settimanale', '5 giorni, corse illimitate', '10,20 €', 'week'], ['Mensile', 'Un mese, corse illimitate', '35,90 €', 'month']];
async function abbonamenti() {
  return `${scene(BLUE, 'VASTO')}${status('#FFFFFF')}
  ${at(16, 64, 370, '<div class="big" style="color:#FFFFFF">Viaggi spesso?</div>')}
  ${at(0, 326, 402, '', 'height:548px;background:#FFFFFF;border-radius:22px 22px 0 0;')}
  ${at(16, 342, 370, seg('Abbonamenti'))}
  ${at(16, 400, 370, `<div class="row between box" ${hot('go="orario"')} style="height:82px;padding:0 12px 0 16px"><div><div class="b" style="font-size:18px;line-height:23px">Castiglione Messer Marino</div><div class="b" style="font-size:18px;line-height:23px">Castelguidone</div></div><div class="row b" style="gap:6px">${icon(I.clock, 22)}<span>Orario</span></div></div>`)}
  ${at(16, 492, 370, `<div>${PASSES.map(([t, d, p, k], i) => `<div class="row pick ${i === 2 ? 'on' : ''}" data-pass="${k}" style="gap:12px;margin-bottom:8px"><div class="dot"></div><div style="width:200px"><div class="b" style="font-size:18px;line-height:21px">${t}</div><div class="sm muted">${d}</div></div><div class="b" style="width:86px;font-size:20px;line-height:24px;text-align:right">${p}</div></div>`).join('')}</div>`)}
  ${at(16, 712, 370, `<div class="btn" ${hot('act="pass"')} style="background:#3BA3DE"><span data-b="passCta">Paga 35,90 € con Apple Pay</span></div>`)}
  ${tabs('Prenota')}`;
}

/** The line itself: a road that winds down from the mountains and straightens out on the SS 650 towards the sea. */
const FIRST_RUN = 1, STEP = 38;
const line = (run) => {
  const stops = LINE.stops.filter(([, times]) => times[run]);
  const hills = stops.findIndex(([n]) => n === 'Svincolo San Giovanni'), h = stops.length * STEP;
  const x = (i) => (i < hills ? [30, 48, 26, 50, 28, 46, 34][i] : 38), y = (i) => i * STEP + 10;
  const path = stops.map((_, i) => (i ? `C${x(i - 1)} ${y(i - 1) + 22} ${x(i)} ${y(i) - 22} ${x(i)} ${y(i)}` : `M${x(0)} ${y(0)}`)).join('');
  return `<div data-line="${run}"${run === FIRST_RUN ? '' : ' hidden'}>${at(0, 262, 80, `<svg width="80" height="${h}" viewBox="0 0 80 ${h}" fill="none"><path d="${path}" stroke="#343A45" stroke-width="12" stroke-linecap="round"/><path d="${path}" stroke="#FFFFFF" stroke-width="1.500" stroke-dasharray="6 6"/>${stops.map(([n], i) => `<circle cx="${x(i)}" cy="${y(i)}" r="${MINE.includes(n) ? 9 : 6}" fill="${MINE.includes(n) ? BLUE : '#FFFFFF'}" stroke="${INK}" stroke-width="3"/>`).join('')}</svg>`)}
  ${stops.map(([n, t], i) => at(80, 262 + i * STEP, 306, `<div class="row between ${MINE.includes(n) ? 'b' : ''}" style="font-size:18px;line-height:22px"><div>${n}</div><div class="b">${t[run]}</div></div>`)).join('')}</div>`;
};
async function orario() {
  return `${at(0, 0, 402, '', 'height:246px;background:#3BA3DE;')}${status()}
  ${at(16, 58, 370, `<div class="row" style="gap:14px"><div class="round" ${hot('act="back"', 'Indietro')}>${icon(I.back, 24, '#FFFFFF')}</div><div><div class="h">Castiglione – Vasto</div><div>75 km, dai monti al mare</div></div></div>`)}
  ${at(16, 120, 370, `<div class="row between" style="height:46px;border-radius:12px;background:#FFFFFF;padding:0 14px"><div class="b">In vigore dal 7 settembre 2026</div><div class="muted">Feriale</div></div>`)}
  ${at(12, 184, 400, `<div class="row" style="gap:2px">${LINE.runs.map((t, i) => `<div class="chip ${i === FIRST_RUN ? 'on' : ''}" data-run="${i}">${t}</div>`).join('')}</div>`)}
  ${LINE.runs.map((_, i) => line(i)).join('')}
  ${at(0, 760, 402, '', 'height:114px;background:#FFFFFF;border-top:1px solid #D5DBE1;')}
  ${at(16, 776, 370, `<div class="btn" ${hot('go="abbonamenti"')} style="background:#3BA3DE">Scegli l’abbonamento</div>`)}
  ${homeBar()}`;
}

async function tessera() {
  return `${road('#0A5F9E')}${status('#FFFFFF')}${top('Il tuo abbonamento')}
  ${front({ body: BLUE, sign: 'VASTO', code: 'DEMO 198', paper: `
  ${at(62, 186, 278, '<div class="b" style="font-size:20px;line-height:24px">Castiglione Messer Marino</div><div class="b" style="font-size:20px;line-height:24px">Castelguidone</div><div class="muted" data-b="passName">Mensile, corse illimitate</div>')}
  ${at(62, 270, 278, '', 'height:2px;background:#D5DBE1;')}
  ${at(62, 282, 278, `<div class="row between">${kv('Titolare', 'Giulia Bianchi', 'holder')}${kv('Valido fino al', '14 ott 2026', 'until', 'right')}</div>`)}
  ${at(96, 340, 210, code(210))}
  ${at(62, 560, 278, '<div class="sm b" style="text-align:center">Mostralo all’autista quando sali</div>')}` })}
  ${wallet()}${homeBar('#FFFFFF')}`;
}

await build({
  here, slug: 'dicarlobus', out: 'Dicarlobus',
  screens: { prenota: [prenota, 'it'], corse: [corse, 'it'], conferma: [conferma, 'it'], biglietto: [biglietto, 'it'], abbonamenti: [abbonamenti, 'it'], orario: [orario, 'it'], tessera: [tessera, 'it'] },
  stray: /\b(search|home|ticket|pay|add|lorem|gerbasio|XSB138432)\b/i, allow: 'Apple Pay',
  proto: {
    title: 'Dicarlobus prototype', lang: 'it',
    intro: 'Book a coach from Pescara to Fiumicino airport, or a pass for the mountain line. The app is in Italian and no payment is taken.',
    layout: { prenota: [790, 874], corse: [790, 874], conferma: [744, 874], biglietto: [796, 874], abbonamenti: [790, 874], orario: [760, 1090], tessera: [796, 874] },
    titles: { prenota: 'Prenota', corse: 'Corse', conferma: 'Riepilogo', biglietto: 'Il tuo biglietto', abbonamenti: 'Abbonamenti', orario: 'Orario Castiglione – Vasto', tessera: 'Il tuo abbonamento' },
  },
});
