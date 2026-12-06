// NDA credit: password dialog → derive the PBKDF2 key → decrypt the build-time blob → reveal.
// Unannounced credit: live countdown; the browser reveals it once the date has passed.
import { gsap } from 'gsap';
import { onPage, prefersReducedMotion, stopScroll, startScroll } from '../engine';

const SESSION = 'nda-key-v2';
type Pack = { salt: string; iterations: number; blobs: { iv: string; data: string }[] };
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function pack(url: string): Promise<Pack> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`nda ${res.status}`);
  return res.json();
}

async function keyFor(password: string, { salt, iterations }: Pack) {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations }, base, 256));
  return [...bits].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function open({ blobs }: Pack, keyHex: string) {
  const raw = Uint8Array.from(keyHex.match(/../g)!.map((b) => parseInt(b, 16)));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  for (const b of blobs) {
    try {
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(b.iv) }, key, fromB64(b.data));
      return JSON.parse(new TextDecoder().decode(plain)) as Payload;
    } catch { /* wrong key for this blob */ }
  }
  return null;
}

/** Type the real text in over the redaction, like a decoded string. Screen readers get the real
 *  text at once; the scrambling copy is hidden from them until it settles. */
function decode(el: HTMLElement, text: string) {
  if (prefersReducedMotion()) { el.textContent = text; return; }
  const sr = Object.assign(document.createElement('span'), { className: 'sr-only', textContent: text });
  const shown = document.createElement('span');
  shown.setAttribute('aria-hidden', 'true');
  el.replaceChildren(sr, shown);
  const glyphs = '█▓▒░#*+=';
  const o = { p: 0 };
  gsap.to(o, { p: 1, duration: 0.9, ease: 'none', onUpdate: () => {
    const n = Math.floor(o.p * text.length);
    shown.textContent = text.slice(0, n) + [...text.slice(n)].map((ch) => (ch === ' ' ? ' ' : glyphs[(Math.random() * glyphs.length) | 0])).join('');
  }, onComplete: () => { el.textContent = text; } });
}

/** Turn a revealed row into the same full-row link the other credits use. Returns the focus target. */
function linkRow(row: HTMLElement, href: string) {
  const a = Object.assign(document.createElement('a'), { className: 'credit__link', href, target: '_blank', rel: 'noopener' });
  a.append(...row.querySelectorAll(':scope > .credit__title, :scope > .credit__studio, :scope > .credit__role, :scope > .credit__year'));
  a.querySelector('.credit__title')?.insertAdjacentHTML('beforeend', '<span class="sr-only">, opens in a new tab</span>');
  a.querySelector('.credit__year')?.insertAdjacentHTML('beforeend', ' <span class="credit__arrow" aria-hidden="true">↗</span>');
  row.prepend(a);
  return a;
}

type Payload = { title: string; studio: string; year?: number; href?: string; image?: string };

function reveal(row: HTMLElement, p: Payload) {
  if (row.classList.contains('is-unlocked')) return; // auto-unlock and a submit can race
  row.classList.add('is-unlocked');
  const title = row.querySelector<HTMLElement>('[data-nda-title]')!;
  title.innerHTML = '';
  title.tabIndex = -1; // focus target after unlock when there is no link
  const t = document.createElement('span');
  title.append(t);
  decode(t, p.title);
  const studio = row.querySelector<HTMLElement>('[data-nda-studio]');
  if (studio) decode(studio, p.studio);
  const year = row.querySelector<HTMLElement>('.credit__year');
  if (year && p.year) year.textContent = String(p.year);
  row.querySelector('[data-nda-open]')?.remove();
  if (p.href) linkRow(row, p.href);
  if (p.image) {
    row.dataset.preview = p.image; row.dataset.previewLabel = `${p.title} · ${p.studio}`;
    // Touch layouts show covers inline (the hover preview is desktop only).
    const img = Object.assign(document.createElement('img'), { className: 'credit__thumb', src: p.image, alt: '', width: 480, height: 720, decoding: 'async' });
    row.append(img);
  }
}

export const nda = () => onPage(() => {
  const off: (() => void)[] = [];
  const dialog = document.querySelector<HTMLDialogElement>('[data-nda-dialog]');
  const rows = [...document.querySelectorAll<HTMLElement>('[data-nda]')];
  if (dialog && rows.length) {
    const form = dialog.querySelector('form')!;
    const input = dialog.querySelector<HTMLInputElement>('input[type="password"], input[name="password"]')!;
    const toggle = dialog.querySelector<HTMLButtonElement>('[data-nda-show]');
    const error = dialog.querySelector<HTMLElement>('[data-nda-error]')!;
    let current: HTMLElement | null = null;

    const unavailable = 'FAIL · This credit can\'t be unlocked right now.';
    const wrong = error.textContent;
    const packs = new Map<string, Promise<Pack>>(); // one fetch per payload per page
    const packOf = (row: HTMLElement) => {
      const url = row.dataset.nda!;
      if (!packs.has(url)) packs.set(url, pack(url).catch((err) => { packs.delete(url); throw err; }));
      return packs.get(url)!;
    };
    const unlockAll = async (keyHex: string) => {
      let any = false;
      for (const row of rows) {
        const p = await open(await packOf(row), keyHex);
        if (p) { reveal(row, p); any = true; }
      }
      return any;
    };
    try { const k = sessionStorage.getItem(SESSION); if (k) unlockAll(k).catch(() => {}); } catch {}

    const onOpen = (e: Event) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-nda-open]');
      if (!btn) return;
      current = btn.closest('[data-nda]');
      input.value = ''; input.type = 'password'; error.hidden = true;
      toggle?.setAttribute('aria-pressed', 'false');
      stopScroll();
      dialog.showModal();
    };
    const submit = form.querySelector<HTMLButtonElement>('button[value="unlock"]');
    let busy = false;
    const onSubmit = async (e: SubmitEvent) => {
      e.preventDefault();
      if ((e.submitter as HTMLButtonElement | null)?.value === 'cancel') return dialog.close();
      if (busy || !current) return;
      // Key derivation takes a moment on phones: show it and ignore repeat submits.
      busy = true; form.setAttribute('aria-busy', 'true'); if (submit) submit.disabled = true;
      error.hidden = true; error.textContent = ''; // re-announce the alert on every failed attempt
      let ok = false;
      let k = '';
      try {
        const own = await packOf(current);
        if (!own.blobs.length) throw new Error('nda: build has no keys');
        k = await keyFor(input.value, own);
        ok = await unlockAll(k);
        error.textContent = wrong;
      } catch { error.textContent = unavailable; }
      busy = false; form.removeAttribute('aria-busy'); if (submit) submit.disabled = false;
      if (ok) {
        try { sessionStorage.setItem(SESSION, k); } catch {}
        dialog.close();
        // The Unlock button was replaced; land focus on the revealed credit instead of <body>.
        // After the browser's own focus restore (to the removed Unlock button, so <body>).
        const target = current?.querySelector<HTMLElement>('.credit__link') ?? current?.querySelector<HTMLElement>('[data-nda-title]');
        // No focus ring: the user just unlocked it, so it shouldn't look selected.
        requestAnimationFrame(() => target?.focus({ focusVisible: false } as FocusOptions));
      } else {
        const msg = error.textContent;
        error.textContent = '';
        error.hidden = false;
        requestAnimationFrame(() => { error.textContent = msg; });
        input.select();
        if (!prefersReducedMotion()) gsap.fromTo(input, { x: -6 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
      }
    };
    const onToggle = () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      toggle!.setAttribute('aria-pressed', String(show));
    };
    // Close only on clicks outside the dialog box (its own padding also targets <dialog>).
    const onBackdrop = (e: MouseEvent) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    };
    const onClose = () => startScroll();
    dialog.addEventListener('close', onClose);
    document.addEventListener('click', onOpen);
    form.addEventListener('submit', onSubmit);
    toggle?.addEventListener('click', onToggle);
    dialog.addEventListener('click', onBackdrop);
    off.push(() => document.removeEventListener('click', onOpen));
  }

  // Countdown to an announcement.
  const timed = [...document.querySelectorAll<HTMLElement>('[data-reveal-at]')];
  const pending = new Set<HTMLElement>();
  const retryAt = new Map<HTMLElement, number>();
  const announce = (row: HTMLElement, p: Payload) => {
    row.classList.add('is-revealed');
    const t = row.querySelector<HTMLElement>('[data-reveal-title]');
    if (t) { const inner = document.createElement('span'); t.replaceChildren(inner); decode(inner, p.title); }
    const s = row.querySelector<HTMLElement>('[data-reveal-studio]');
    if (s) s.textContent = p.studio;
    const role = row.querySelector<HTMLElement>('.credit__role');
    if (role) role.textContent = 'Italian LQA · Credited';
    row.dataset.previewLabel = `${p.title} · ${p.studio}`;
    delete row.dataset.previewBlur;
    if (p.image) {
      row.dataset.preview = p.image;
      const thumb = row.querySelector<HTMLImageElement>('.credit__thumb');
      if (thumb) { thumb.src = p.image; thumb.classList.remove('credit__thumb--blur'); }
    }
    if (p.href) linkRow(row, p.href);
  };
  if (timed.length) {
    const pad = (n: number) => String(n).padStart(2, '0');
    const tick = () => {
      for (const row of timed) {
        const left = new Date(row.dataset.revealAt!).getTime() - Date.now();
        const out = row.querySelector<HTMLElement>('[data-countdown]');
        if (left <= 0) {
          // The announcement only exists in builds made on or after the date: fetch it, and retry
          // every minute until the rebuild that publishes it is live.
          if (!row.classList.contains('is-revealed') && !pending.has(row) && Date.now() >= (retryAt.get(row) ?? 0)) {
            pending.add(row);
            fetch(row.dataset.revealSrc!).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
              .then((p: Payload) => announce(row, p))
              .catch(() => {
                retryAt.set(row, Date.now() + 60_000);
                if (out) out.textContent = 'any minute now';
              })
              .finally(() => pending.delete(row));
          }
          continue;
        }
        const d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24, m = Math.floor(left / 6e4) % 60, s = Math.floor(left / 1e3) % 60;
        if (out) out.textContent = `in ${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`;
      }
    };
    tick();
    const done = () => timed.every((r) => r.classList.contains('is-revealed'));
    const loop = gsap.delayedCall(1, function again() { tick(); if (!done()) loop.restart(true); });
    off.push(() => loop.kill());
  }
  return () => off.forEach((f) => f());
});
