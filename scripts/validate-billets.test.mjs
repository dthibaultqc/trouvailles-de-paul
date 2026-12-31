import assert from 'node:assert/strict';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { validerBillet, validerDossier, trouverInfosPersonnelles } from './validate-billets.mjs';

function billetValide(modifs = {}) {
  return {
    date: '2027-01-02',
    titre: 'Les trouvailles du 2 janvier',
    intro: "Cette semaine, j'ai fait le tour des circulaires de Terrebonne.",
    periodeCirculaire: { debut: '2026-12-31', fin: '2027-01-06' },
    speciaux: [
      {
        epicerie: 'IGA',
        produit: 'Hauts de cuisse de poulet',
        prix: '7,99 $',
        format: '1,2 kg',
        periode: 'Du 31 décembre 2026 au 6 janvier 2027',
        commentaire: 'Un bon prix pour les soirs de semaine.',
      },
    ],
    recettes: [
      {
        titre: 'Poulet citronné',
        description: "Je le sers avec ce qui reste de verdure dans le frigo.",
        tempsMinutes: 25,
        moment: 'semaine',
        speciauxUtilises: ['Hauts de cuisse de poulet'],
        ingredients: ['poulet', 'citron'],
        lien: 'https://www.ricardocuisine.com/recettes/4727-cuisses-de-poulet-au-citron-et-au-paprika',
      },
    ],
    ...modifs,
  };
}

describe('validerBillet', () => {
  it('accepte un billet complet', () => {
    assert.deepEqual(validerBillet(billetValide(), { fichier: '2027-01-02.json', dateAttendue: '2027-01-02' }), []);
  });

  it('échoue si une recette n’a pas de lien', () => {
    const billet = billetValide();
    delete billet.recettes[0].lien;
    const erreurs = validerBillet(billet, { fichier: '2027-01-02.json' });
    assert.ok(erreurs.some((erreur) => erreur.includes("n'a pas de lien")));
  });

  it('échoue si un spécial n’a pas d’épicerie', () => {
    const billet = billetValide();
    billet.speciaux[0].epicerie = '';
    const erreurs = validerBillet(billet, { fichier: '2027-01-02.json' });
    assert.ok(erreurs.some((erreur) => erreur.includes("n'a pas d'épicerie")));
  });

  it('échoue si un spécial n’a pas de prix', () => {
    const billet = billetValide();
    delete billet.speciaux[0].prix;
    const erreurs = validerBillet(billet, { fichier: '2027-01-02.json' });
    assert.ok(erreurs.some((erreur) => erreur.includes("n'a pas de prix")));
  });

  it('échoue si le texte contient un nom interdit', () => {
    const billet = billetValide({ intro: 'Merci à David pour les circulaires.' });
    const erreurs = validerBillet(billet, { fichier: '2027-01-02.json' });
    assert.ok(erreurs.some((erreur) => erreur.includes('David')));
  });

  it('échoue si le texte contient un courriel ou un téléphone', () => {
    const avecCourriel = validerBillet(billetValide({ intro: 'Écrivez-moi à paul@exemple.com' }), {
      fichier: '2027-01-02.json',
    });
    const avecTelephone = validerBillet(billetValide({ intro: 'Appelez au 450 555-0199' }), {
      fichier: '2027-01-02.json',
    });
    assert.ok(avecCourriel.some((erreur) => erreur.includes('courriel')));
    assert.ok(avecTelephone.some((erreur) => erreur.includes('téléphone')));
  });
});

describe('trouverInfosPersonnelles', () => {
  it('repère les quatre noms, un courriel et un numéro', () => {
    assert.ok(trouverInfosPersonnelles('Thibault').length);
    assert.ok(trouverInfosPersonnelles('Caroline').length);
    assert.ok(trouverInfosPersonnelles('Favreau').length);
    assert.ok(trouverInfosPersonnelles('bonjour@exemple.com').length);
    assert.ok(trouverInfosPersonnelles('(514) 555-0142').length);
  });
});

describe('validerDossier', () => {
  it('échoue si le nom de fichier ne suit pas AAAA-MM-JJ.json', async () => {
    const dossier = await mkdtemp(path.join(os.tmpdir(), 'billets-'));
    await mkdir(dossier, { recursive: true });
    await writeFile(path.join(dossier, 'semaine.json'), JSON.stringify(billetValide()));
    const { erreurs } = await validerDossier(dossier);
    assert.ok(erreurs.some((erreur) => erreur.includes('AAAA-MM-JJ.json')));
  });
});
