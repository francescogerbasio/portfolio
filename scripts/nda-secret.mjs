// Makes the two NDA secrets. Nothing here is written to the repo.
//   node scripts/nda-secret.mjs key       → prompts for a password, writes its key to .nda/NDA_KEYS.txt
//     (several passwords: join their keys with commas in the secret)
//   node scripts/nda-secret.mjs credits   → reads .nda/credits.src.json, writes .nda/NDA_CREDITS.txt
//     (plaintext, base64: upload with `gh secret set NDA_CREDITS < .nda/NDA_CREDITS.txt`)
// .nda/credits.src.json (gitignored): [{ "id": "c1", "title": "…", "studio": "…", "year": 2025, "href": "…", "cover": ".nda/cover.webp" }]
// The cover is resized to 360px so NDA_CREDITS stays under GitHub's 48 KB secret limit.
// Keep in sync with src/data/nda.ts.
import { pbkdf2Sync } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import sharp from 'sharp';

const NDA_SALT = 'gerbas.io/nda/v2';
const NDA_ITERATIONS = 600_000;
const [mode] = process.argv.slice(2);

if (mode === 'key') {
  if (!process.stdin.isTTY) { console.error('needs an interactive terminal: run it in a normal terminal window'); process.exit(1); }
  const rl = createInterface({ input: process.stdin, output: process.stderr, terminal: true });
  rl._writeToOutput = () => {}; // don't echo the password
  process.stderr.write('Password: ');
  let answered = false;
  rl.on('close', () => { if (!answered) { console.error('\nno password entered'); process.exit(1); } });
  rl.question('', (pw) => {
    answered = true;
    rl.close();
    process.stderr.write('\n');
    if (!pw) { console.error('empty password'); process.exit(1); }
    // The key decrypts the published payload without the password: keep it out of stdout/scrollback.
    writeFileSync('.nda/NDA_KEYS.txt', pbkdf2Sync(pw, NDA_SALT, NDA_ITERATIONS, 32, 'sha256').toString('hex'));
    console.error('wrote .nda/NDA_KEYS.txt; upload with: gh secret set NDA_KEYS < .nda/NDA_KEYS.txt');
  });
} else if (mode === 'credits') {
  const src = JSON.parse(readFileSync('.nda/credits.src.json', 'utf8'));
  const out = [];
  for (const { cover, ...c } of src) {
    const image = cover ? `data:image/webp;base64,${(await sharp(readFileSync(cover)).resize({ width: 360 }).webp({ quality: 55 }).toBuffer()).toString('base64')}` : undefined;
    out.push({ ...c, image });
  }
  writeFileSync('.nda/credits.json', JSON.stringify(out)); // local builds read this
  const secret = Buffer.from(JSON.stringify(out)).toString('base64');
  if (secret.length > 48_000) console.error(`warning: ${secret.length} bytes, over GitHub's 48 KB secret limit`);
  writeFileSync('.nda/NDA_CREDITS.txt', secret); // not stdout: keeps the plaintext out of terminal scrollback
  console.error(`wrote .nda/NDA_CREDITS.txt (${secret.length} bytes)`);
} else {
  console.error('usage: node scripts/nda-secret.mjs key|credits');
  process.exit(1);
}
