// NDA payloads. The credit (title, studio, link, cover) comes from src/data/private.enc and is
// encrypted here with AES-GCM once per key in NDA_KEYS (comma-separated hex). Each key is
// PBKDF2-SHA256(password, NDA_SALT, NDA_ITERATIONS): the browser derives the same key from what the
// visitor types, so a wrong password fails authentication. Missing secrets ship no blobs and the
// credit stays locked.
import type { APIRoute } from 'astro';
import { webcrypto as crypto } from 'node:crypto';
import { credited } from '../../data/site';
import { privateCredits } from '../../data/private';
import { NDA_SALT, NDA_ITERATIONS } from '../../data/nda';

export function getStaticPaths() {
  return credited.filter((c) => c.nda).map((c) => ({ params: { id: c.nda!.id } }));
}

const hex = (h: string) => Uint8Array.from(h.match(/../g)!.map((b) => parseInt(b, 16)));
const b64 = (u: Uint8Array) => Buffer.from(u).toString('base64');

export const GET: APIRoute = async ({ params }) => {
  const keys = String(import.meta.env.NDA_KEYS ?? process.env.NDA_KEYS ?? '')
    .split(',').map((k) => k.trim()).filter((k) => /^[0-9a-f]{64}$/i.test(k));
  const s = (await privateCredits()).find((x) => x.id === params.id);
  // A deploy without the secrets still builds, but the credit can never be unlocked: say so loudly.
  if ((!s || !keys.length) && (process.env.GITHUB_ACTIONS || process.env.NETLIFY)) {
    console.warn(`\n⚠ NDA credit "${params.id}" ships LOCKED: ${!s ? 'PRIVATE_KEY' : 'NDA_KEYS'} is missing or invalid in this CI environment (GitHub repo secrets / Netlify env vars).\n`);
  }
  const blobs = !s ? [] : await Promise.all(keys.map(async (k) => {
    const plain = new TextEncoder().encode(JSON.stringify({ title: s.title, studio: s.studio, year: s.year, href: s.href, image: s.image }));
    const key = await crypto.subtle.importKey('raw', hex(k), 'AES-GCM', false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
    return { iv: b64(iv), data: b64(data) };
  }));
  return new Response(JSON.stringify({ v: 2, salt: NDA_SALT, iterations: NDA_ITERATIONS, blobs }), { headers: { 'content-type': 'application/json' } });
};
