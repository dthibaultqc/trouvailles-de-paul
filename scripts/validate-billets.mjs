#!/usr/bin/env node
/**
 * Valide les billets de Paul avant le build et en CI.
 * Échoue si une recette n'a pas de lien, si un spécial n'a pas
 * d'épicerie ou de prix, ou si le texte contient des informations personnelles.
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const EPICERIES = ['IGA', 'Maxi', 'Super C', 'Metro'];
export const MOMENTS = ['semaine', 'fin-de-semaine'];

const DATE_FICHIER = /^(\d{4}-\d{2}-\d{2})\.json$/;
const DATE_ISO = /^\d{4}-\d{2}-\d{2}$/;
const COURRIEL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const TELEPHONE =
  /(?:\+?1[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/;
const NOMS_INTERDITS = ['David', 'Thibault', 'Caroline', 'Favreau'];

function estObjet(valeur) {
  return Boolean(valeur) && typeof valeur === 'object' && !Array.isArray(valeur);
}

function texteNonVide(valeur) {
  return typeof valeur === 'string' && valeur.trim().length > 0;
}

function dateValide(valeur) {
  if (!texteNonVide(valeur) || !DATE_ISO.test(valeur)) return false;
  const [annee, mois, jour] = valeur.split('-').map(Number);
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  return (
    date.getUTCFullYear() === annee &&
    date.getUTCMonth() === mois - 1 &&
    date.getUTCDate() === jour
  );
}

function estSamedi(valeur) {
  const [annee, mois, jour] = valeur.split('-').map(Number);
  return new Date(Date.UTC(annee, mois - 1, jour)).getUTCDay() === 6;
}

function lienValide(valeur) {
  if (!texteNonVide(valeur)) return false;
  try {
    const url = new URL(valeur);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function collecterTextes(valeur, chemin, textes) {
  if (typeof valeur === 'string') {
    textes.push({ chemin, texte: valeur });
    return;
  }
  if (Array.isArray(valeur)) {
    valeur.forEach((item, index) => collecterTextes(item, `${chemin}[${index}]`, textes));
    return;
  }
  if (estObjet(valeur)) {
    for (const [cle, item] of Object.entries(valeur)) {
      collecterTextes(item, chemin ? `${chemin}.${cle}` : cle, textes);
    }
  }
}

export function trouverInfosPersonnelles(texte) {
  const trouvailles = [];
  for (const nom of NOMS_INTERDITS) {
    const motif = new RegExp(`\\b${nom}\\b`, 'i');
    if (motif.test(texte)) trouvailles.push(`nom interdit « ${nom} »`);
  }
  if (COURRIEL.test(texte)) trouvailles.push('adresse courriel');
  if (TELEPHONE.test(texte)) trouvailles.push('numéro de téléphone');
  return trouvailles;
}

export function validerBillet(billet, options = {}) {
  const erreurs = [];
  const fichier = options.fichier ?? 'billet';
  const dateAttendue = options.dateAttendue;

  if (!estObjet(billet)) {
    return [`${fichier} : le contenu doit être un objet JSON.`];
  }

  if (!dateValide(billet.date)) {
    erreurs.push(`${fichier} : « date » doit être une date AAAA-MM-JJ valide.`);
  } else {
    if (dateAttendue && billet.date !== dateAttendue) {
      erreurs.push(
        `${fichier} : la date « ${billet.date} » ne correspond pas au nom du fichier (${dateAttendue}).`,
      );
    }
    if (!estSamedi(billet.date)) {
      erreurs.push(`${fichier} : « date » doit être un samedi (jour de publication).`);
    }
  }

  if (!texteNonVide(billet.titre)) {
    erreurs.push(`${fichier} : « titre » est obligatoire.`);
  }
  if (!texteNonVide(billet.intro)) {
    erreurs.push(`${fichier} : « intro » est obligatoire.`);
  }

  if (!estObjet(billet.periodeCirculaire)) {
    erreurs.push(`${fichier} : « periodeCirculaire » est obligatoire.`);
  } else {
    if (!dateValide(billet.periodeCirculaire.debut)) {
      erreurs.push(`${fichier} : « periodeCirculaire.debut » doit être une date AAAA-MM-JJ.`);
    }
    if (!dateValide(billet.periodeCirculaire.fin)) {
      erreurs.push(`${fichier} : « periodeCirculaire.fin » doit être une date AAAA-MM-JJ.`);
    }
  }

  if (!Array.isArray(billet.speciaux) || billet.speciaux.length === 0) {
    erreurs.push(`${fichier} : « speciaux » doit contenir au moins un spécial.`);
  } else {
    billet.speciaux.forEach((special, index) => {
      const prefixe = `${fichier} : spécial ${index + 1}`;
      if (!estObjet(special)) {
        erreurs.push(`${prefixe} doit être un objet.`);
        return;
      }
      if (!texteNonVide(special.epicerie)) {
        erreurs.push(`${prefixe} n'a pas d'épicerie.`);
      } else if (!EPICERIES.includes(special.epicerie)) {
        erreurs.push(
          `${prefixe} : épicerie « ${special.epicerie} » inconnue. Valeurs permises : ${EPICERIES.join(', ')}.`,
        );
      }
      if (!texteNonVide(special.prix)) {
        erreurs.push(`${prefixe} n'a pas de prix.`);
      }
      if (!texteNonVide(special.produit)) {
        erreurs.push(`${prefixe} n'a pas de produit.`);
      }
      if (!texteNonVide(special.format)) {
        erreurs.push(`${prefixe} n'a pas de format.`);
      }
      if (!texteNonVide(special.periode)) {
        erreurs.push(`${prefixe} n'a pas de période de circulaire.`);
      }
      if (!texteNonVide(special.commentaire)) {
        erreurs.push(`${prefixe} n'a pas de commentaire de Paul.`);
      }
    });
  }

  if (!Array.isArray(billet.recettes) || billet.recettes.length === 0) {
    erreurs.push(`${fichier} : « recettes » doit contenir au moins une recette.`);
  } else {
    if (billet.recettes.length > 15) {
      erreurs.push(`${fichier} : un billet compte au plus 15 recettes.`);
    }
    billet.recettes.forEach((recette, index) => {
      const prefixe = `${fichier} : recette ${index + 1}`;
      if (!estObjet(recette)) {
        erreurs.push(`${prefixe} doit être un objet.`);
        return;
      }
      if (!texteNonVide(recette.titre)) {
        erreurs.push(`${prefixe} n'a pas de titre.`);
      }
      if (!texteNonVide(recette.description)) {
        erreurs.push(`${prefixe} n'a pas de description.`);
      }
      if (!Number.isInteger(recette.tempsMinutes) || recette.tempsMinutes <= 0) {
        erreurs.push(`${prefixe} : « tempsMinutes » doit être un entier positif.`);
      }
      if (!MOMENTS.includes(recette.moment)) {
        erreurs.push(`${prefixe} : « moment » doit être « semaine » ou « fin-de-semaine ».`);
      }
      if (
        recette.moment === 'semaine' &&
        Number.isInteger(recette.tempsMinutes) &&
        recette.tempsMinutes > 30
      ) {
        erreurs.push(`${prefixe} : un soir de semaine doit prendre 30 minutes ou moins.`);
      }
      if (!Array.isArray(recette.speciauxUtilises)) {
        erreurs.push(`${prefixe} : « speciauxUtilises » doit être une liste.`);
      }
      if (!Array.isArray(recette.ingredients) || recette.ingredients.length === 0) {
        erreurs.push(`${prefixe} : « ingredients » doit contenir au moins un ingrédient.`);
      }
      if (!lienValide(recette.lien)) {
        erreurs.push(`${prefixe} n'a pas de lien valide vers la recette complète.`);
      }
    });
  }

  const textes = [];
  collecterTextes(billet, '', textes);
  for (const { chemin, texte } of textes) {
    const infos = trouverInfosPersonnelles(texte);
    for (const info of infos) {
      erreurs.push(`${fichier} : information personnelle (${info}) dans « ${chemin || 'racine'} ».`);
    }
  }

  return erreurs;
}

export async function listerFichiersJson(dossier) {
  try {
    const noms = await readdir(dossier);
    return noms.filter((nom) => nom.endsWith('.json')).sort();
  } catch (erreur) {
    if (erreur && erreur.code === 'ENOENT') return [];
    throw erreur;
  }
}

export async function validerDossier(dossier, options = {}) {
  const erreurs = [];
  const fichiers = await listerFichiersJson(dossier);
  const datesVues = new Set();

  for (const nom of fichiers) {
    const correspondance = nom.match(DATE_FICHIER);
    if (!correspondance) {
      erreurs.push(`${path.join(dossier, nom)} : le nom doit suivre billets/AAAA-MM-JJ.json.`);
      continue;
    }
    const dateFichier = correspondance[1];
    if (datesVues.has(dateFichier)) {
      erreurs.push(`${nom} : date en double.`);
    }
    datesVues.add(dateFichier);

    const chemin = path.join(dossier, nom);
    let brut;
    try {
      brut = await readFile(chemin, 'utf8');
    } catch (erreur) {
      erreurs.push(`${chemin} : lecture impossible (${erreur.message}).`);
      continue;
    }

    let billet;
    try {
      billet = JSON.parse(brut);
    } catch (erreur) {
      erreurs.push(`${chemin} : JSON invalide (${erreur.message}).`);
      continue;
    }

    erreurs.push(
      ...validerBillet(billet, {
        fichier: options.prefixe ? `${options.prefixe}/${nom}` : nom,
        dateAttendue: dateFichier,
      }),
    );
  }

  return { fichiers, erreurs };
}

export async function validerProjet(racine = process.cwd()) {
  const billets = await validerDossier(path.join(racine, 'billets'));
  const exemples = await validerDossier(path.join(racine, 'exemples'), { prefixe: 'exemples' });
  return {
    fichiersBillets: billets.fichiers,
    fichiersExemples: exemples.fichiers,
    erreurs: [...billets.erreurs, ...exemples.erreurs],
  };
}

async function principal() {
  const resultat = await validerProjet();
  if (resultat.erreurs.length > 0) {
    console.error('Validation des billets échouée :');
    for (const erreur of resultat.erreurs) {
      console.error(`- ${erreur}`);
    }
    process.exit(1);
  }

  const nbBillets = resultat.fichiersBillets.length;
  const nbExemples = resultat.fichiersExemples.length;
  console.log(
    `Validation réussie : ${nbBillets} billet${nbBillets === 1 ? '' : 's'} publié${nbBillets === 1 ? '' : 's'}, ${nbExemples} exemple${nbExemples === 1 ? '' : 's'}.`,
  );
}

const estScriptPrincipal =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (estScriptPrincipal) {
  principal().catch((erreur) => {
    console.error(erreur);
    process.exit(1);
  });
}
