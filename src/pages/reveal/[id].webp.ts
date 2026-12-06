// Cover of an announced credit, resized at build time. Built only on or after the reveal date
// (see reveal/[id].json.ts); the source file sits outside src/assets/images so nothing imports it early.
import type { APIRoute } from 'astro';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { credited, isAnnounced, type Credit } from '../../data/site';

export function getStaticPaths() {
  return credited.filter((c) => c.reveal && c.cover && isAnnounced(c)).map((c) => ({ params: { id: c.reveal!.id }, props: { c } }));
}

export const GET: APIRoute = async ({ props }) => {
  const c = props.c as Credit;
  const out = await sharp(await readFile(`src/assets/unannounced/${c.cover}.webp`)).resize({ width: 480 }).webp({ quality: 80 }).toBuffer();
  return new Response(new Uint8Array(out), { headers: { 'content-type': 'image/webp' } });
};
