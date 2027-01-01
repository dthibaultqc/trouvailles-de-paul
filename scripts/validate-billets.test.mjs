import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { validerDossier } from './validate-billets.mjs';

function billetValide(surcharge = {}) {
  return {
    semaine: '2026-12-26',
    exemple: true,
    titre: 'EXEMPLE — Billet de démonstration',
    intro: 'Ceci est un EXEMPLE pour la mise en page.',
    circulaires: { debut: '2026-12-24', fin: '2026-12-30' },
    trouvailles: [
      {
        id: 'superc-porc',
        magasin: 'Super C',
        produit: 'Filet de porc',
        prix: '2,99 $/lb',
      },
    ],
    recettes: [
      {
        id: 'porc-exemple',
        titre: 'Porc exemple',
        phrase: 'Je garde cette idée pour un soir pressé.',
        type: 'semaine',
        temps: 25,
        url: 'https://exemple.test/recette-source',
        ingredients_en_special: [
          { item: 'filet de porc', magasin: 'Super C', prix: '2,99 $/lb' },
        ],
        reutilisation: 'Le reste de brocoli devient une soupe le lendemain.',
      },
    ],
    ...surcharge,
  };
}

async function avecDossier(contenu, nom = '2026-12-26.json', photos = []) {
  const racine = await mkdtemp(path.join(tmpdir(), 'billets-'));
  const dossier = path.join(racine, 'billets');
  await mkdir(dossier);
  await writeFile(path.join(dossier, nom), JSON.stringify(contenu, null, 2));
  for (const photo of photos) {
    const cible = path.join(racine, photo);
    await mkdir(path.dirname(cible), { recursive: true });
    await writeFile(cible, Buffer.from('photo-exemple'));
  }
  try {
    return await validerDossier(dossier);
  } finally {
    await rm(racine, { recursive: true, force: true });
  }
}

test('accepte un billet valide', async () => {
  const resultat = await avecDossier(billetValide());
  assert.equal(resultat.ok, true, resultat.erreurs.join('\n'));
});

test('accepte un dossier de billets vide', async () => {
  const racine = await mkdtemp(path.join(tmpdir(), 'billets-vides-'));
  const dossier = path.join(racine, 'billets');
  await mkdir(dossier);
  try {
    const resultat = await validerDossier(dossier);
    assert.equal(resultat.ok, true, resultat.erreurs.join('\n'));
    assert.equal(resultat.fichiers, 0);
  } finally {
    await rm(racine, { recursive: true, force: true });
  }
});

test('échoue si un spécial n\'a pas d\'épicerie', async () => {
  const billet = billetValide();
  delete billet.trouvailles[0].magasin;
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /épicerie|magasin|spécial/);
});

test('échoue si un spécial n\'a pas de prix', async () => {
  const billet = billetValide();
  billet.recettes[0].ingredients_en_special[0].prix = '';
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /prix/);
});

test('échoue si le spécial n\'est pas une des 4 épiceries', async () => {
  const billet = billetValide();
  billet.recettes[0].ingredients_en_special[0].magasin = 'Autre marché';
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
});

test('échoue si une recette avec url externe contient des étapes', async () => {
  const billet = billetValide();
  billet.recettes[0].original = true;
  billet.recettes[0].ingredients = [{ quantite: '450 g', nom: 'filet de porc' }];
  billet.recettes[0].etapes = ['Je fais cuire le porc.'];
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /url externe/);
});

test('échoue si une recette complète n\'a pas original: true', async () => {
  const billet = billetValide();
  delete billet.recettes[0].url;
  billet.recettes[0].ingredients = [{ quantite: '450 g', nom: 'filet de porc' }];
  billet.recettes[0].etapes = ['Je fais cuire le porc.'];
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /original: true/);
});

test('accepte une recette originale complète sans url externe', async () => {
  const billet = billetValide();
  delete billet.recettes[0].url;
  billet.recettes[0].original = true;
  billet.recettes[0].photo = 'assets/billets/2026-12-26/porc-exemple.jpg';
  billet.recettes[0].ingredients = [{ quantite: '450 g', nom: 'filet de porc' }];
  billet.recettes[0].etapes = ['Je fais cuire le porc.'];
  const resultat = await avecDossier(billet, '2026-12-26.json', [billet.recettes[0].photo]);
  assert.equal(resultat.ok, true, resultat.erreurs.join('\n'));
});

test('échoue si une recette tierce n\'a pas d\'url externe', async () => {
  const billet = billetValide();
  delete billet.recettes[0].url;
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /url externe/);
});

test('échoue si le fichier photo d\'une recette originale est absent', async () => {
  const billet = billetValide();
  delete billet.recettes[0].url;
  billet.recettes[0].original = true;
  billet.recettes[0].photo = 'assets/billets/2026-12-26/porc-exemple.jpg';
  billet.recettes[0].ingredients = [{ quantite: '450 g', nom: 'filet de porc' }];
  billet.recettes[0].etapes = ['Je fais cuire le porc.'];
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /introuvable/);
});

test('échoue si une recette originale n\'a pas de photo', async () => {
  const billet = billetValide();
  delete billet.recettes[0].url;
  billet.recettes[0].original = true;
  billet.recettes[0].ingredients = [{ quantite: '450 g', nom: 'filet de porc' }];
  billet.recettes[0].etapes = ['Je fais cuire le porc.'];
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /photo/);
});

test('échoue si le texte contient Terrebonne', async () => {
  const billet = billetValide();
  billet.intro = 'EXEMPLE : les circulaires de Terrebonne.';
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /Lanaudière/);
});

test('échoue si le texte contient un nom personnel', async () => {
  const billet = billetValide();
  billet.intro = 'EXEMPLE écrit pour Caroline.';
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /Caroline/);
});

test('échoue si le texte contient un courriel', async () => {
  const billet = billetValide();
  billet.intro = 'EXEMPLE : écrire à chef@example.com';
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /courriel/);
});

test('échoue si le prix spécial n\'est pas plus bas que le prix régulier', async () => {
  const billet = billetValide();
  billet.trouvailles[0].prix_regulier = '1,99 $/lb';
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /plus bas/);
});

test('échoue si la semaine n\'est pas un samedi', async () => {
  const billet = billetValide({ semaine: '2026-12-25' });
  const resultat = await avecDossier(billet, '2026-12-25.json');
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /samedi/);
});

test('accepte le dernier samedi, 2027-01-02', async () => {
  const billet = billetValide({
    semaine: '2027-01-02',
    circulaires: { debut: '2026-12-31', fin: '2027-01-06' },
  });
  const resultat = await avecDossier(billet, '2027-01-02.json');
  assert.equal(resultat.ok, true, resultat.erreurs.join('\n'));
});

test('accepte un jeudi à partir du 2027-01-07', async () => {
  const billet = billetValide({
    semaine: '2027-01-07',
    circulaires: { debut: '2027-01-07', fin: '2027-01-13' },
  });
  const resultat = await avecDossier(billet, '2027-01-07.json');
  assert.equal(resultat.ok, true, resultat.erreurs.join('\n'));
});

test('échoue si un samedi arrive après le 2027-01-02', async () => {
  const billet = billetValide({
    semaine: '2027-01-09',
    circulaires: { debut: '2027-01-07', fin: '2027-01-13' },
  });
  const resultat = await avecDossier(billet, '2027-01-09.json');
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /jeudi/);
});

test('échoue si un jeudi arrive avant le 2027-01-07', async () => {
  const billet = billetValide({
    semaine: '2026-12-31',
    circulaires: { debut: '2026-12-31', fin: '2027-01-06' },
  });
  const resultat = await avecDossier(billet, '2026-12-31.json');
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /samedi/);
});

test('échoue si le texte contient un téléphone', async () => {
  const billet = billetValide();
  billet.intro = 'EXEMPLE : 450-555-0199';
  const resultat = await avecDossier(billet);
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /téléphone/);
});
