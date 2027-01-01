import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import test from 'node:test';
import assert from 'node:assert/strict';
import { validerDossier } from './validate-billets.mjs';

const execFileAsync = promisify(execFile);

function billet(recettes) {
  return {
    semaine: '2026-12-26',
    exemple: true,
    titre: 'EXEMPLE — Billet de démonstration',
    intro: 'Ceci est un EXEMPLE pour la mise en page.',
    circulaires: { debut: '2026-12-24', fin: '2026-12-30' },
    trouvailles: [{ id: 'maxi-lentilles', magasin: 'Maxi', produit: 'Lentilles', prix: '2,49 $' }],
    recettes,
  };
}

function recette(surcharge = {}) {
  return {
    id: 'soupe-exemple',
    titre: 'Soupe exemple',
    phrase: 'Je garde cette idée pour un soir pressé.',
    type: 'semaine',
    temps: 25,
    url: 'https://exemple.test/recette-source',
    ingredients_en_special: [{ item: 'lentilles', magasin: 'Maxi', prix: '2,49 $' }],
    ...surcharge,
  };
}

async function valider(contenu) {
  const racine = await mkdtemp(path.join(tmpdir(), 'vegetarien-'));
  const dossier = path.join(racine, 'billets');
  await mkdir(dossier);
  await writeFile(path.join(dossier, '2026-12-26.json'), JSON.stringify(contenu, null, 2));
  try {
    return await validerDossier(dossier);
  } finally {
    await rm(racine, { recursive: true, force: true });
  }
}

test('un billet sans le champ vegetarien reste valide', async () => {
  const resultat = await valider(billet([recette()]));
  assert.equal(resultat.ok, true, resultat.erreurs.join('\n'));
});

test('vegetarien true est accepté', async () => {
  const resultat = await valider(billet([recette({ vegetarien: true })]));
  assert.equal(resultat.ok, true, resultat.erreurs.join('\n'));
});

test('vegetarien doit être un booléen', async () => {
  const resultat = await valider(billet([recette({ vegetarien: 'oui' })]));
  assert.equal(resultat.ok, false);
  assert.match(resultat.erreurs.join('\n'), /vegetarien/);
});

test('un titre de recette qui commence par 🌿 reste accepté', async () => {
  const resultat = await valider(billet([recette({ titre: '🌿 Soupe exemple' })]));
  assert.equal(resultat.ok, true, resultat.erreurs.join('\n'));
});

test('la pastille Végé apparaît sur le billet, la recette et le PDF d’aperçu', async () => {
  const env = { ...process.env, APERCU: '1', VERCEL_ENV: '' };
  await execFileAsync('npm', ['run', 'build'], { cwd: process.cwd(), env, timeout: 120000 });
  const billetHtml = await readFile('dist/billets/2027-01-07/index.html', 'utf8');
  const recetteHtml = await readFile('dist/recettes/apercu-soupe-lentilles/index.html', 'utf8');
  const autreHtml = await readFile('dist/recettes/apercu-poulet-poivrons/index.html', 'utf8');
  const billetPaul = await readFile('dist/billets/2027-01-02/index.html', 'utf8');
  assert.match(billetHtml, /aria-label="Végétarien"/);
  assert.match(billetHtml, />Végé</);
  assert.match(billetHtml, /EXEMPLE — Soupe de lentilles et carottes/);
  assert.match(recetteHtml, /aria-label="Végétarien"/);
  assert.match(recetteHtml, /title="Végétarien"/);
  assert.match(recetteHtml, />Végé</);
  assert.doesNotMatch(autreHtml, /aria-label="Végétarien"/);
  assert.match(billetPaul, /🌿 Tofu croustillant/);
  assert.match(billetPaul, /Mes trouvailles par épicerie/);
  assert.match(billetPaul, /Astuces anti-gaspillage/);
  assert.match(billetPaul, /aria-label="Végétarien"|🌿/);
  assert.match(billetPaul, /laissez-moi vous dire que j'ai le sourire/);
  assert.match(billetPaul, /osso buco de veau à la gremolata/);
  assert.match(billetPaul, /j'ajoute cinq repas végétariens complets/);
  assert.doesNotMatch(billetPaul, /Les économies de la semaine/);
  assert.doesNotMatch(billetPaul, /Mon panier de la semaine/);
  assert.doesNotMatch(billetPaul, /Liste d'épicerie, par magasin/);
  const debutIntro = billetPaul.indexOf('article-intro');
  const introPaul = billetPaul.slice(
    debutIntro,
    billetPaul.indexOf('<p><a class="btn btn-discret"', debutIntro),
  );
  assert.equal((introPaul.match(/<p>/g) ?? []).length, 3);
  const introOrdre = billetPaul.indexOf('laissez-moi vous dire que j\'ai le sourire');
  const trouvaillesOrdre = billetPaul.indexOf('id="trouvailles"');
  const recettesOrdre = billetPaul.indexOf('id="recettes-semaine"');
  const occasionsOrdre = billetPaul.indexOf('id="occasions"');
  const astucesOrdre = billetPaul.indexOf('id="antigaspi"');
  assert.ok(introOrdre < trouvaillesOrdre);
  assert.ok(trouvaillesOrdre < recettesOrdre);
  assert.ok(occasionsOrdre < astucesOrdre);

  const { stdout } = await execFileAsync('pdftotext', ['-layout', 'dist/pdf/2027-01-07/apercu-soupe-lentilles.pdf', '-']);
  assert.match(stdout, /Végé/);
  const autrePdf = await execFileAsync('pdftotext', ['-layout', 'dist/pdf/2027-01-07/apercu-poulet-poivrons.pdf', '-']);
  assert.doesNotMatch(autrePdf.stdout, /Végé/);

  await execFileAsync('pdftoppm', ['-png', '-r', '120', '-f', '1', '-l', '1', 'dist/pdf/2027-01-07/apercu-soupe-lentilles.pdf', '/tmp/feuille-vegetarienne']);
  const image = await readFile('/tmp/feuille-vegetarienne-1.png');
  assert.ok(image.length > 1000);
});
