// Key derivation for NDA credits, shared by the build (pages/nda/[id].json.ts), the browser
// (motion/nda.ts) and scripts/nda-secret.mjs. Changing either value invalidates every NDA_KEYS entry.
export const NDA_SALT = 'gerbas.io/nda/v2';
export const NDA_ITERATIONS = 600_000;
