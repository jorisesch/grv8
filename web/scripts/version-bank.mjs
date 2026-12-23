// Keep the HTML preload and offline cache on the same bank as the app.
// A previous cached gb_master accepts unknown controls silently.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const dist = new URL('../dist/', import.meta.url);
const bank = readFileSync(new URL('synthdefs.json', dist));
const version = createHash('sha256').update(bank).digest('hex').slice(0, 16);
const file = `synthdefs-${version}.json`;
writeFileSync(new URL(file, dist), bank);
for (const name of ['index.html', 'sw.js']) {
  const path = new URL(name, dist);
  const source = readFileSync(path, 'utf8');
  if (!source.includes('synthdefs.json')) throw new Error(`Missing bank reference in ${name}`);
  writeFileSync(path, source.replaceAll('synthdefs.json', file));
}
