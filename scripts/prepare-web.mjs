import { cp, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'www');
await mkdir(out, { recursive: true });
const files = [
  'index.html', 'credix.js', 'config.js', 'manifest.webmanifest',
  'icon-192.webp', 'icon-512.webp', 'icon-maskable-512.webp', 'sw.js'
];
for (const file of files) await cp(path.join(root, file), path.join(out, file));
console.log(`Credix web bundle preparado em ${out}`);
