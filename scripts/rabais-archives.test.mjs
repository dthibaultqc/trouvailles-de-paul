import { mkdtemp, mkdir, writeFile, readFile, rm, cp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import test from 'node:test';
import assert from 'node:assert/strict';
import { billetEstArchive, masquerRabais } from '../src/lib/rabais.mjs';
import { enrichirBillet } from '../src/lib/billets.mjs';

const execFileAsync = promisify(execFile);
const RACINE = process.cwd();

function billetSemaine({ semaine, debut, fin, id }) {
  return {
    semaine,
    titre: `Billet ${semaine}`,
    intro: 'Intro conservée pour les archives.',
    circulaires: { debut, fin },
    trouvailles: [
      {
        id: 'superc-porc',
        magasin: 'Super C',
        produit: 'Filet de porc',
        prix: '2,99 $/lb',
        prix_regulier: '5,49 $/lb',
      },
    ],
    recettes: [
      {
        id,
        titre: 'Filet de porc poêlé',
        phrase: 'Une poêle, et c’est prêt.',
        type: 'semaine',
        temps: 25,
        original: true,
        photo: null,
        vegetarien: true,
        ingredients_en_special: [
          { item: 'filet de porc', magasin: 'Super C', prix: '2,99 $/lb', prix_regulier: '5,49 $/lb' },
        ],
        reutilisation: 'Le reste devient un riz sauté.',
        ingredients: [
          {
            quantite: '450 g',
            nom: 'filet de porc',
            special: { magasin: 'Super C', prix: '2,99 $/lb', prix_regulier: '5,49 $/lb' },
          },
          { quantite: '1', nom: 'couronne de brocoli' },
        ],
        etapes: ['Poêler le porc.', 'Servir avec le brocoli.'],
      },
    ],
  };
}

test('le billet du 2 janvier reste courant le 6 janvier et s’archive le 7 janvier, heure de Toronto', () => {
  const billet = { circulaires: { debut: '2026-12-31', fin: '2027-01-06' } };
  assert.equal(billetEstArchive(billet, new Date('2027-01-06T17:00:00Z')), false);
  assert.equal(billetEstArchive(billet, new Date('2027-01-07T05:30:00Z')), true);
  assert.equal(billetEstArchive(billet, new Date('2027-01-07T04:30:00Z')), false);
});

test('un billet archivé perd les rabais et garde la recette', () => {
  const enrichi = enrichirBillet(
    billetSemaine({
      semaine: '2026-12-26',
      debut: '2026-12-24',
      fin: '2026-12-30',
      id: 'archive-porc',
    }),
  );
  const avant = process.env.DATE_SITE;
  process.env.DATE_SITE = '2026-12-31';
  try {
    const archive = enrichirBillet(
      billetSemaine({
        semaine: '2026-12-26',
        debut: '2026-12-24',
        fin: '2026-12-30',
        id: 'archive-porc',
      }),
    );
    assert.equal(archive.rabais_visibles, false);
    assert.equal(archive.trouvailles.length, 0);
    assert.equal(archive.recettes[0].ingredients_en_special.length, 0);
    assert.equal(archive.recettes[0].ingredients[0].special, undefined);
    assert.equal(archive.recettes[0].ingredients[0].nom, 'filet de porc');
    assert.equal(archive.recettes[0].etapes.length, 2);
    assert.match(archive.intro, /Intro conservée/);
    assert.equal(archive.recettes[0].reutilisation, 'Le reste devient un riz sauté.');
  } finally {
    if (avant === undefined) delete process.env.DATE_SITE;
    else process.env.DATE_SITE = avant;
  }
  assert.equal(enrichi.recettes[0].ingredients[0].nom, 'filet de porc');
});

test('masquerRabais ne modifie pas l’objet d’origine', () => {
  const origine = billetSemaine({
    semaine: '2026-12-26',
    debut: '2026-12-24',
    fin: '2026-12-30',
    id: 'archive-porc',
  });
  masquerRabais(origine);
  assert.equal(origine.trouvailles.length, 1);
  assert.equal(origine.recettes[0].ingredients[0].special.prix, '2,99 $/lb');
});

async function textePdf(chemin) {
  const { stdout } = await execFileAsync('pdftotext', ['-layout', chemin, '-']);
  return stdout;
}

test('pages et PDF : billet courant avec rabais, billet archivé sans rabais', async () => {
  const dossier = await mkdtemp(path.join(tmpdir(), 'rabais-'));
  const billets = path.join(dossier, 'billets');
  await mkdir(billets);
  await writeFile(
    path.join(billets, '2026-12-26.json'),
    JSON.stringify(
      billetSemaine({
        semaine: '2026-12-26',
        debut: '2026-12-24',
        fin: '2026-12-30',
        id: 'archive-porc',
      }),
    ),
  );
  await writeFile(
    path.join(billets, '2027-01-02.json'),
    JSON.stringify(
      billetSemaine({
        semaine: '2027-01-02',
        debut: '2026-12-31',
        fin: '2027-01-06',
        id: 'courant-porc',
      }),
    ),
  );

  const env = {
    ...process.env,
    DATE_SITE: '2026-12-31',
    DOSSIER_BILLETS: billets,
    APERCU: '',
    VERCEL_ENV: '',
  };

  try {
    await execFileAsync('npm', ['run', 'build'], { cwd: RACINE, env, timeout: 120000 });

    const courant = await readFile(path.join(RACINE, 'dist/billets/2027-01-02/index.html'), 'utf8');
    const archive = await readFile(path.join(RACINE, 'dist/billets/2026-12-26/index.html'), 'utf8');
    const recetteArchive = await readFile(path.join(RACINE, 'dist/recettes/archive-porc/index.html'), 'utf8');
    const recetteCourante = await readFile(path.join(RACINE, 'dist/recettes/courant-porc/index.html'), 'utf8');
    const archives = await readFile(path.join(RACINE, 'dist/archives/index.html'), 'utf8');

    assert.match(courant, /2,99 \$\/lb/);
    assert.match(courant, /5,49 \$\/lb/);
    assert.match(courant, /Mes trouvailles par épicerie/);
    assert.match(courant, /Super C/);
    assert.match(courant, /Astuces anti-gaspillage/);
    assert.match(courant, /Recettes de semaine/);
    assert.doesNotMatch(courant, /Les économies de la semaine/);
    assert.doesNotMatch(courant, /Mon panier de la semaine/);
    assert.doesNotMatch(courant, /De la circulaire à l'assiette/);
    assert.doesNotMatch(courant, /Liste d'épicerie, par magasin/);
    const introCourant = courant.indexOf('Intro conservée');
    const trouvaillesCourant = courant.indexOf('id="trouvailles"');
    const recettesCourant = courant.indexOf('id="recettes-semaine"');
    const occasionsCourant = courant.indexOf('id="occasions"');
    const astucesCourant = courant.indexOf('id="antigaspi"');
    assert.ok(introCourant < trouvaillesCourant);
    assert.ok(trouvaillesCourant < recettesCourant);
    assert.ok(occasionsCourant < astucesCourant);
    assert.doesNotMatch(archive, /2,99 \$\/lb/);
    assert.doesNotMatch(archive, /5,49 \$\/lb/);
    assert.doesNotMatch(archive, /Mes trouvailles par épicerie/);
    assert.doesNotMatch(archive, /en spécial chez/);
    assert.match(archive, /Intro conservée/);
    assert.match(archive, /Filet de porc poêlé/);
    assert.match(archive, /Le reste devient un riz sauté/);

    assert.match(recetteCourante, /2,99 \$\/lb/);
    assert.match(recetteCourante, /Télécharger en PDF/);
    assert.doesNotMatch(recetteArchive, /2,99 \$\/lb/);
    assert.doesNotMatch(recetteArchive, /en spécial chez/);
    assert.doesNotMatch(recetteArchive, /Super C/);
    assert.match(recetteArchive, /filet de porc/);
    assert.match(recetteArchive, /Poêler le porc/);
    assert.match(recetteArchive, /Télécharger en PDF/);
    assert.match(recetteArchive, /\/pdf\/2026-12-26\/archive-porc\.pdf/);
    assert.match(recetteArchive, /aria-label="Végétarien"/);
    assert.match(archive, /aria-label="Végétarien"/);

    assert.match(archives, /\/pdf\/2026-12-26\/archive-porc\.pdf/);
    assert.match(archives, /Télécharger en PDF/);

    const pdfArchive = await textePdf(path.join(RACINE, 'dist/pdf/2026-12-26/archive-porc.pdf'));
    const pdfCourant = await textePdf(path.join(RACINE, 'dist/pdf/2027-01-02/courant-porc.pdf'));
    const pdfBilletArchive = await textePdf(path.join(RACINE, 'dist/pdf/billets/2026-12-26.pdf'));
    const pdfBilletCourant = await textePdf(path.join(RACINE, 'dist/pdf/billets/2027-01-02.pdf'));
    assert.match(pdfCourant, /2,99/);
    assert.match(pdfCourant, /Super C/);
    assert.doesNotMatch(pdfArchive, /2,99/);
    assert.doesNotMatch(pdfArchive, /5,49/);
    assert.doesNotMatch(pdfArchive, /Super C/);
    assert.doesNotMatch(pdfArchive, /en spécial/);
    assert.match(pdfArchive, /filet de porc/);
    assert.match(pdfArchive, /Poêler le porc/);
    assert.match(pdfArchive, /Végé/);
    assert.doesNotMatch(pdfBilletArchive, /2,99/);
    assert.doesNotMatch(pdfBilletArchive, /trouvailles en spécial/);
    assert.match(pdfBilletArchive, /Intro conservée/);
    assert.match(pdfBilletArchive, /Filet de porc poêlé/);
    assert.match(pdfBilletCourant, /trouvailles en spécial/);
    assert.match(pdfBilletCourant, /2,99/);
    assert.match(pdfBilletCourant, /5,49/);
    assert.doesNotMatch(pdfBilletCourant, /économies de la semaine/);
    assert.doesNotMatch(pdfBilletCourant, /Liste d'épicerie/);
    assert.doesNotMatch(pdfBilletCourant, /panier de la semaine/);
  } finally {
    await rm(dossier, { recursive: true, force: true });
    await execFileAsync('npm', ['run', 'build'], { cwd: RACINE, timeout: 120000 });
  }
});
