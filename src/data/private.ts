// Credits that can't be public yet (NDA, unannounced). They sit in private.enc, AES-GCM encrypted with a
// random 256-bit key: PRIVATE_KEY in the build environment, .nda/PRIVATE_KEY.txt locally.
// scripts/nda-secret.mjs writes both. Without the key the build still works and the credits stay redacted.
import { createDecipheriv } from 'node:crypto';
import { readFile } from 'node:fs/promises';

export type PrivateCredit = { id: string; title: string; studio: string; year?: number; href?: string; image?: string };

/** The bytes of a data: URI. */
export const bytes = (uri: string) => Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64');

export async function privateCredits(): Promise<PrivateCredit[]> {
  const key = String(import.meta.env.PRIVATE_KEY ?? process.env.PRIVATE_KEY ?? (await readFile('.nda/PRIVATE_KEY.txt', 'utf8').catch(() => ''))).trim();
  if (!key) {
    if (process.env.GITHUB_ACTIONS || process.env.NETLIFY) console.warn('\n⚠ PRIVATE_KEY is missing: NDA and unannounced credits stay redacted (GitHub repo secrets / Netlify env vars).\n');
    return [];
  }
  // Layout: 12-byte iv, 16-byte tag, ciphertext. A wrong key throws and fails the build.
  const file = await readFile('src/data/private.enc');
  const open = createDecipheriv('aes-256-gcm', Buffer.from(key, 'hex'), file.subarray(0, 12)).setAuthTag(file.subarray(12, 28));
  return JSON.parse(Buffer.concat([open.update(file.subarray(28)), open.final()]).toString('utf8'));
}
