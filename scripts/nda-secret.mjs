// Makes the secrets behind the private credits.
//   node scripts/nda-secret.mjs key       → prompts for a password, writes its key to .nda/NDA_KEYS.txt
//     (several passwords: join their keys with commas in the secret)
//   node scripts/nda-secret.mjs credits   → reads .nda/credits.src.json, writes src/data/private.enc (safe to
//     commit) and, the first time, its random key to .nda/PRIVATE_KEY.txt: gh secret set PRIVATE_KEY < .nda/PRIVATE_KEY.txt
// Netlify needs the same NDA_KEYS and PRIVATE_KEY as site env vars.
// .nda/credits.src.json (gitignored): [{ "id": "c1", "title": "…", "studio": "…", "year": 2025, "href": "…", "cover": ".nda/cover.webp" }]
// Ids match the nda/reveal ids in src/data/site.ts.
// Keep in sync with src/data/nda.ts.
import { createCipheriv, pbkdf2Sync, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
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
    const image = cover ? `data:image/webp;base64,${(await sharp(readFileSync(cover)).resize({ width: 480 }).webp({ quality: 80 }).toBuffer()).toString('base64')}` : undefined;
    out.push({ ...c, image });
  }
  const keyFile = '.nda/PRIVATE_KEY.txt';
  if (!existsSync(keyFile)) writeFileSync(keyFile, randomBytes(32).toString('hex'), { mode: 0o600 });
  const iv = randomBytes(12), seal = createCipheriv('aes-256-gcm', Buffer.from(readFileSync(keyFile, 'utf8').trim(), 'hex'), iv);
  const data = Buffer.concat([seal.update(JSON.stringify(out)), seal.final()]);
  writeFileSync('src/data/private.enc', Buffer.concat([iv, seal.getAuthTag(), data]));
  console.error('wrote src/data/private.enc');
} else {
  console.error('usage: node scripts/nda-secret.mjs key|credits');
  process.exit(1);
}
