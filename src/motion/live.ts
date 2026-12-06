// Real data in the corners: Madrid local time and current weather (open-meteo, 30 min cache).
import { gsap } from 'gsap';
import { onPage } from '../engine';
import { normalizeWeather } from '../lib/weatherScene';

const CACHE = 'qa-weather';
type W = { t: number; code: number };

async function weather(lat: number, lon: number): Promise<W | null> {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE) || 'null');
    if (c && Date.now() - c.ts < 30 * 60e3) return c.data;
  } catch {}
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`);
    if (!r.ok) return null;
    const j = await r.json();
    const data = { t: Math.round(j.current_weather.temperature), code: j.current_weather.weathercode };
    try { sessionStorage.setItem(CACHE, JSON.stringify({ data, ts: Date.now() })); } catch {}
    return data;
  } catch { return null; }
}

export const liveMeta = () => onPage(() => {
  const clock = document.querySelectorAll<HTMLElement>('[data-time]');
  const wx = document.querySelectorAll<HTMLElement>('[data-weather]');
  if (!clock.length && !wx.length) return;
  const fmt = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Madrid' });
  const update = () => clock.forEach((el) => { el.textContent = fmt.format(new Date()); });
  update();
  const loop = gsap.delayedCall(15, function again() { update(); loop.restart(true); });
  if (wx.length) {
    const el = wx[0];
    weather(+el.dataset.lat!, +el.dataset.lon!).then((w) => {
      if (!w) return;
      wx.forEach((n) => { n.textContent = `${w.t}°C, ${normalizeWeather(w.code).label.toLowerCase()}`; });
    });
  }
  return () => loop.kill();
});
