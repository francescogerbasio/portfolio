// NDA payloads: the credit's title, studio, link and cover are encrypted at build time with
// AES-GCM. The key is the SHA-256 of an accepted password, given to the build as hex in
// NDA_KEY_HASHES (comma-separated; set it in CI / Netlify, never in the repo). The browser
// derives the same key from what the visitor types and tries each blob: a wrong password
// fails authentication, so nothing readable about the project ships in plain text.
// Without NDA_KEY_HASHES the build ships no blobs and the credit stays locked.
import type { APIRoute } from 'astro';
import { webcrypto as crypto } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { credited } from '../../data/site';

export function getStaticPaths() {
  return credited.filter((c) => c.nda).map((c) => ({ params: { id: c.nda!.id }, props: { c } }));
}

const hex = (h: string) => Uint8Array.from(h.match(/../g)!.map((b) => parseInt(b, 16)));
const b64 = (u: Uint8Array) => Buffer.from(u).toString('base64');

export const GET: APIRoute = async ({ props }) => {
  const c = props.c as (typeof credited)[number];
  const keys = String(import.meta.env.NDA_KEY_HASHES ?? process.env.NDA_KEY_HASHES ?? '')
    .split(',').map((k) => k.trim()).filter((k) => /^[0-9a-f]{64}$/i.test(k));
  let image = '';
  if (c.cover) {
    const src = await readFile(path.join(process.cwd(), 'src/assets/images', `${c.cover}.webp`));
    image = `data:image/webp;base64,${b64(await sharp(src).resize({ width: 480 }).webp({ quality: 78 }).toBuffer())}`;
  }
  const plain = new TextEncoder().encode(JSON.stringify({ title: c.title, studio: c.studio, href: c.href, image }));
  const blobs = await Promise.all(keys.map(async (k) => {
    const key = await crypto.subtle.importKey('raw', hex(k), 'AES-GCM', false, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
    return { iv: b64(iv), data: b64(data) };
  }));
  return new Response(JSON.stringify({ v: 1, blobs }), { headers: { 'content-type': 'application/json' } });
};
