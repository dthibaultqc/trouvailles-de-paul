#!/usr/bin/env node
import path from 'node:path';
import { validerFichier } from './validate-billets.mjs';

const cible = process.argv[2];
if (!cible) {
  console.error('Usage : npm run valider billets/AAAA-MM-JJ.json');
  process.exit(1);
}

const resultat = await validerFichier(cible);
if (!resultat.ok) {
  console.error(`Validation échouée pour ${path.basename(cible)} :`);
  for (const message of resultat.erreurs) console.error(`- ${message}`);
  process.exit(1);
}
console.log(`Validation réussie : ${resultat.fichier}`);
