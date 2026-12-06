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
      return JSON.parse(new TextDecoder().decode(plain)) as { title: string; studio: string; href?: string; image?: string };
    } catch { /* wrong key for this blob */ }
  }
  return null;
}

/** Type the real text in over the redaction, like a decoded string. */
function decode(el: HTMLElement, text: string) {
  if (prefersReducedMotion()) { el.textContent = text; return; }
  const glyphs = '█▓▒░#*+=';
  const o = { p: 0 };
  gsap.to(o, { p: 1, duration: 0.9, ease: 'none', onUpdate: () => {
    const n = Math.floor(o.p * text.length);
    el.textContent = text.slice(0, n) + [...text.slice(n)].map((ch) => (ch === ' ' ? ' ' : glyphs[(Math.random() * glyphs.length) | 0])).join('');
  }, onComplete: () => { el.textContent = text; } });
}

function reveal(row: HTMLElement, p: { title: string; studio: string; href?: string; image?: string }) {
  row.classList.add('is-unlocked');
  const title = row.querySelector<HTMLElement>('[data-nda-title]')!;
  title.innerHTML = '';
  title.tabIndex = -1; // focus target after unlock when there is no link
  const t = document.createElement('span');
  title.append(t);
  decode(t, p.title);
  const studio = row.querySelector<HTMLElement>('[data-nda-studio]');
  if (studio) decode(studio, p.studio);
  const btn = row.querySelector<HTMLElement>('[data-nda-open]');
  if (p.href && btn) {
    const a = document.createElement('a');
    a.href = p.href; a.target = '_blank'; a.rel = 'noopener';
    a.className = 'credit__ext'; a.innerHTML = 'Visit <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span>';
    btn.replaceWith(a);
  } else btn?.remove();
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

    const unavailable = 'FAIL · Can\'t verify right now. Try again later.';
    const wrong = error.textContent;
    const unlockAll = async (keyHex: string) => {
      let any = false;
      for (const row of rows) {
        const p = await open(await pack(row.dataset.nda!), keyHex);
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
    const onSubmit = async (e: SubmitEvent) => {
      e.preventDefault();
      if ((e.submitter as HTMLButtonElement | null)?.value === 'cancel') return dialog.close();
      let ok = false;
      let k = '';
      try {
        const first = await pack(rows[0].dataset.nda!);
        if (!first.blobs.length) throw new Error('nda: build has no keys');
        k = await keyFor(input.value, first);
        ok = Boolean(current) && await unlockAll(k);
        error.textContent = wrong;
      } catch { error.textContent = unavailable; }
      if (ok) {
        try { sessionStorage.setItem(SESSION, k); } catch {}
        dialog.close();
        // The Unlock button was replaced; land focus on the revealed credit instead of <body>.
        (current?.querySelector<HTMLElement>('.credit__ext') ?? current?.querySelector<HTMLElement>('[data-nda-title]'))?.focus();
      } else {
        error.hidden = false;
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
  if (timed.length) {
    const pad = (n: number) => String(n).padStart(2, '0');
    const tick = () => {
      for (const row of timed) {
        const left = new Date(row.dataset.revealAt!).getTime() - Date.now();
        const out = row.querySelector<HTMLElement>('[data-countdown]');
        if (left <= 0) {
          if (!row.classList.contains('is-revealed')) {
            row.classList.add('is-revealed');
            const t = row.querySelector<HTMLElement>('[data-reveal-title]');
            if (t) decode(t, t.dataset.revealTitle!);
            const s = row.querySelector<HTMLElement>('[data-reveal-studio]');
            if (s) s.textContent = s.dataset.revealStudio!;
            const role = row.querySelector<HTMLElement>('.credit__role');
            if (role) role.textContent = 'Italian LQA · Credited';
            row.dataset.previewLabel = `${t?.dataset.revealTitle} · ${s?.dataset.revealStudio}`;
            delete row.dataset.previewBlur;
            if (row.dataset.revealHref) {
              const a = Object.assign(document.createElement('a'), { href: row.dataset.revealHref, target: '_blank', rel: 'noopener', className: 'credit__ext' });
              a.innerHTML = 'Visit <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span>';
              row.append(a);
            }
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
