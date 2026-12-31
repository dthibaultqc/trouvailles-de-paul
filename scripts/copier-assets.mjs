#!/usr/bin/env node
import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';

const sources = [path.join(process.cwd(), 'assets')];
if (process.env.VERCEL_ENV === 'preview' || process.env.APERCU === '1') {
  sources.push(path.join(process.cwd(), 'exemples', 'assets'));
}
const destinations = [
  path.join(process.cwd(), 'public', 'assets'),
  path.join(process.cwd(), 'dist', 'assets'),
];

for (const destination of destinations) {
  await mkdir(path.dirname(destination), { recursive: true });
  for (const source of sources) {
    try {
      await cp(source, destination, {
        recursive: true,
        filter: (chemin) => !chemin.split('/').some((partie) => partie.startsWith('.')),
      });
    } catch (erreur) {
      if (erreur && erreur.code === 'ENOENT') continue;
      throw erreur;
    }
  }
}

console.log('Assets copiés.');
