#!/usr/bin/env node
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { EPICERIES, TYPES_RECETTE } from '../src/lib/constants.mjs';
import { urlExterne } from '../src/lib/normaliser.mjs';
import { lirePrix } from '../src/lib/prix.mjs';
import { photoValide } from '../src/lib/photo.mjs';

const TAILLE_PHOTO_MAX = 400 * 1024;

const DOSSIER = path.join(process.cwd(), 'billets');
const NOM_FICHIER = /^\d{4}-\d{2}-\d{2}\.json$/;

const MOTS_INTERDITS = ['David', 'Thibault', 'Caroline', 'Favreau'];
const COURRIEL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const TELEPHONE =
  /(?:\+?1[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/;

function erreur(fichier, message) {
  return `${fichier} : ${message}`;
}

function texteContientInfosPerso(texte) {
  const problemes = [];
  for (const mot of MOTS_INTERDITS) {
    const motif = new RegExp(`\\b${mot}\\b`, 'i');
    if (motif.test(texte)) {
      problemes.push(`information personnelle interdite (« ${mot} »)`);
    }
  }
  if (COURRIEL.test(texte)) problemes.push('adresse courriel interdite');
  if (TELEPHONE.test(texte)) problemes.push('numéro de téléphone interdit');
  if (/terrebonne/i.test(texte)) {
    problemes.push('le nom de la ville est interdit dans un billet publié : dis « Lanaudière »');
  }
  return problemes;
}

function prixPresent(valeur) {
  return typeof valeur === 'string' && valeur.trim().length > 0;
}

async function fichierPhoto(photo, dossierBillets) {
  const relatif = String(photo || '').replace(/^\/+/, '');
  const candidats = [
    path.join(process.cwd(), relatif),
    path.join(process.cwd(), 'public', relatif),
    path.join(path.dirname(dossierBillets), relatif),
  ];
  for (const candidat of candidats) {
    try {
      const info = await stat(candidat);
      if (info.isFile()) return { chemin: candidat, taille: info.size };
    } catch {
      // On essaie le prochain emplacement.
    }
  }
  return null;
}

function magasinDe(item) {
  return item?.epicerie || item?.magasin;
}

function jourUtc(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return null;
  const [annee, mois, jour] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  if (date.getUTCFullYear() !== annee || date.getUTCMonth() !== mois - 1 || date.getUTCDate() !== jour) {
    return null;
  }
  return date;
}

function validerPrixCoherent(prix, prixRegulier, fichier, contexte, erreurs) {
  if (!prixPresent(prix)) return;
  if (!lirePrix(prix)) {
    erreurs.push(erreur(fichier, `${contexte} : prix illisible (« ${prix} »)`));
  }
  if (!prixRegulier) return;
  if (!prixPresent(prixRegulier) || !lirePrix(prixRegulier)) {
    erreurs.push(erreur(fichier, `${contexte} : prix régulier illisible`));
    return;
  }
  const special = lirePrix(prix);
  const regulier = lirePrix(prixRegulier);
  if (special && regulier && special.base !== regulier.base) {
    erreurs.push(erreur(fichier, `${contexte} : le prix spécial et le prix régulier n'ont pas la même unité`));
  } else if (special && regulier && special.montant >= regulier.montant) {
    erreurs.push(erreur(fichier, `${contexte} : le prix spécial doit être plus bas que le prix régulier`));
  }
}

export async function validerFichier(cheminFichier) {
  const absolu = path.resolve(cheminFichier);
  const dossier = path.dirname(absolu);
  const nom = path.basename(absolu);
  const resultat = await validerDossier(dossier);
  const erreurs = resultat.erreurs.filter((message) => message.startsWith(`${nom} :`));
  return { ok: erreurs.length === 0, erreurs, fichier: nom };
}

export async function validerDossier(dossier = DOSSIER) {
  const erreurs = [];
  let fichiers = [];

  try {
    fichiers = (await readdir(dossier)).filter((nom) => nom.endsWith('.json'));
  } catch (e) {
    if (e && e.code === 'ENOENT') {
      return { ok: true, erreurs: [], fichiers: 0 };
    }
    throw e;
  }

  const slugs = new Map();

  for (const nom of fichiers.sort()) {
    if (!NOM_FICHIER.test(nom)) {
      erreurs.push(erreur(nom, 'le nom du fichier doit être AAAA-MM-JJ.json'));
      continue;
    }

    const chemin = path.join(dossier, nom);
    const brut = await readFile(chemin, 'utf8');

    for (const probleme of texteContientInfosPerso(brut)) {
      erreurs.push(erreur(nom, probleme));
    }

    let billet;
    try {
      billet = JSON.parse(brut);
    } catch {
      erreurs.push(erreur(nom, 'JSON invalide'));
      continue;
    }

    const dateAttendue = nom.replace(/\.json$/, '');
    const dateBillet = billet.semaine || billet.date;
    if (dateBillet !== dateAttendue) {
      erreurs.push(erreur(nom, `la semaine du billet doit être ${dateAttendue}`));
    }
    if (!billet.titre || typeof billet.titre !== 'string') {
      erreurs.push(erreur(nom, 'titre manquant'));
    }
    if (!billet.intro || typeof billet.intro !== 'string') {
      erreurs.push(erreur(nom, 'intro manquante'));
    }
    if (billet.exemple) {
      const marque = `${billet.titre ?? ''} ${billet.intro ?? ''}`;
      if (!/EXEMPLE/.test(marque)) {
        erreurs.push(erreur(nom, "un billet d'exemple doit être clairement marqué EXEMPLE"));
      }
    }
    if (!billet.circulaires?.debut || !billet.circulaires?.fin) {
      erreurs.push(erreur(nom, 'circulaires.debut et circulaires.fin sont obligatoires'));
    } else {
      const jourBillet = jourUtc(dateBillet);
      const debut = jourUtc(billet.circulaires.debut);
      const fin = jourUtc(billet.circulaires.fin);
      const samediArchive = Boolean(jourBillet && jourBillet.getUTCDay() === 6 && dateBillet <= '2027-01-02');
      const jeudiNouveau = Boolean(jourBillet && jourBillet.getUTCDay() === 4 && dateBillet >= '2027-01-07');
      if (!samediArchive && !jeudiNouveau) {
        erreurs.push(
          erreur(nom, 'la semaine doit être un samedi jusqu’au 2027-01-02 inclus, puis un jeudi à partir du 2027-01-07'),
        );
      }
      if (!debut || debut.getUTCDay() !== 4) {
        erreurs.push(erreur(nom, 'circulaires.debut doit être un jeudi'));
      }
      if (!fin || fin.getUTCDay() !== 3) {
        erreurs.push(erreur(nom, 'circulaires.fin doit être un mercredi'));
      }
      if (debut && fin && fin.getTime() - debut.getTime() !== 6 * 24 * 60 * 60 * 1000) {
        erreurs.push(erreur(nom, 'les circulaires doivent aller du jeudi au mercredi suivant'));
      }
      if (jourBillet && debut && fin && (jourBillet < debut || jourBillet > fin)) {
        erreurs.push(erreur(nom, 'la date du billet doit tomber dans la période des circulaires'));
      }
    }

    if (!Array.isArray(billet.trouvailles) || billet.trouvailles.length === 0) {
      erreurs.push(erreur(nom, 'le billet doit contenir des trouvailles'));
    } else {
      const ids = new Set();
      billet.trouvailles.forEach((trouvaille, index) => {
        const ctx = `trouvaille ${index + 1}`;
        if (!trouvaille?.id) erreurs.push(erreur(nom, `${ctx} : id manquant`));
        else if (ids.has(trouvaille.id)) erreurs.push(erreur(nom, `${ctx} : id en double`));
        else ids.add(trouvaille.id);

        if (!EPICERIES.includes(magasinDe(trouvaille))) {
          erreurs.push(erreur(nom, `${ctx} : épicerie manquante ou invalide`));
        }
        if (!prixPresent(trouvaille?.prix)) {
          erreurs.push(erreur(nom, `${ctx} : le spécial n'a pas de prix`));
        }
        if (!trouvaille?.produit && !trouvaille?.item) {
          erreurs.push(erreur(nom, `${ctx} : produit manquant`));
        }
        validerPrixCoherent(trouvaille?.prix, trouvaille?.prix_regulier, nom, ctx, erreurs);
      });
    }

    if (!Array.isArray(billet.recettes) || billet.recettes.length === 0) {
      erreurs.push(erreur(nom, 'le billet doit contenir des recettes'));
    } else {
      for (const [index, recette] of billet.recettes.entries()) {
        const ctx = `recette ${index + 1}${recette?.titre ? ` (${recette.titre})` : ''}`;
        const id = recette?.id || recette?.slug;
        if (!id) erreurs.push(erreur(nom, `${ctx} : id manquant`));
        else if (slugs.has(id)) {
          erreurs.push(erreur(nom, `${ctx} : id déjà utilisé dans ${slugs.get(id)}`));
        } else slugs.set(id, nom);

        if (!recette?.titre) erreurs.push(erreur(nom, `${ctx} : titre manquant`));
        if (recette?.vegetarien !== undefined && typeof recette.vegetarien !== 'boolean') {
          erreurs.push(erreur(nom, `${ctx} : vegetarien doit être vrai ou faux`));
        }
        if (!recette?.phrase && !recette?.description) {
          erreurs.push(erreur(nom, `${ctx} : phrase de Paul manquante`));
        }
        const type = recette?.type || recette?.moment;
        if (!TYPES_RECETTE.includes(type)) {
          erreurs.push(erreur(nom, `${ctx} : type doit être semaine, fin-de-semaine ou occasion`));
        }
        const temps = recette?.temps ?? recette?.temps_minutes;
        if (typeof temps !== 'number' || temps <= 0) {
          erreurs.push(erreur(nom, `${ctx} : temps manquant`));
        }
        if (type === 'semaine' && temps > 30) {
          erreurs.push(erreur(nom, `${ctx} : une recette de semaine doit prendre 30 minutes ou moins`));
        }

        const aIngredients = Array.isArray(recette?.ingredients) && recette.ingredients.length > 0;
        const aEtapes = Array.isArray(recette?.etapes) && recette.etapes.length > 0;
        const complete = aIngredients && aEtapes;

        if (urlExterne(recette?.url) && (aEtapes || aIngredients)) {
          erreurs.push(
            erreur(nom, `${ctx} : une recette avec url externe ne doit pas contenir d'étapes ni d'ingrédients complets`),
          );
        }
        if (complete && recette?.original !== true) {
          erreurs.push(erreur(nom, `${ctx} : une recette complète doit avoir original: true`));
        }
        if (recette?.original === true && !complete) {
          erreurs.push(erreur(nom, `${ctx} : une recette originale doit avoir ingredients et etapes`));
        }
        if (recette?.original !== true && !urlExterne(recette?.url)) {
          erreurs.push(
            erreur(nom, `${ctx} : une recette tierce doit seulement pointer vers une url externe, sans texte recopié`),
          );
        }
        if (recette?.original === true && !photoValide(recette?.photo, dateAttendue, id)) {
          erreurs.push(
            erreur(
              nom,
              `${ctx} : une recette originale doit avoir photo = assets/billets/${dateAttendue}/${id}.jpg ou .webp`,
            ),
          );
        } else if (recette?.original === true) {
          const fichier = await fichierPhoto(recette.photo, dossier);
          if (!fichier) {
            erreurs.push(erreur(nom, `${ctx} : le fichier photo ${recette.photo} est introuvable`));
          } else if (fichier.taille > TAILLE_PHOTO_MAX) {
            erreurs.push(erreur(nom, `${ctx} : la photo doit peser environ 400 Ko ou moins`));
          }
        }
        if (recette?.original !== true && recette?.photo) {
          erreurs.push(erreur(nom, `${ctx} : seules les recettes originales ont une photo de plat`));
        }
        if ((aIngredients && !aEtapes) || (!aIngredients && aEtapes)) {
          erreurs.push(erreur(nom, `${ctx} : ingredients et etapes vont ensemble`));
        }

        if (aIngredients) {
          recette.ingredients.forEach((ingredient, iIngredient) => {
            const ictx = `${ctx}, ingrédient ${iIngredient + 1}`;
            if (!ingredient?.nom) erreurs.push(erreur(nom, `${ictx} : nom manquant`));
            if (!ingredient?.quantite) erreurs.push(erreur(nom, `${ictx} : quantité manquante`));
          });
        }
        if (aEtapes && recette.etapes.some((etape) => !etape || typeof etape !== 'string')) {
          erreurs.push(erreur(nom, `${ctx} : chaque étape doit être un texte`));
        }

        if (!Array.isArray(recette?.ingredients_en_special)) {
          erreurs.push(erreur(nom, `${ctx} : ingredients_en_special manquant`));
        } else {
          recette.ingredients_en_special.forEach((item, iSpecial) => {
            const sctx = `${ctx}, spécial ${iSpecial + 1}`;
            if (!item?.item) erreurs.push(erreur(nom, `${sctx} : item manquant`));
            if (!EPICERIES.includes(item?.magasin)) {
              erreurs.push(erreur(nom, `${sctx} : le spécial doit pointer vers IGA, Maxi, Super C ou Metro`));
            }
            if (!prixPresent(item?.prix)) {
              erreurs.push(erreur(nom, `${sctx} : le spécial n'a pas de prix`));
            }
            validerPrixCoherent(item?.prix, item?.prix_regulier, nom, sctx, erreurs);
          });
        }
      }
    }
  }

  return { ok: erreurs.length === 0, erreurs, fichiers: fichiers.length };
}

async function main() {
  const resultat = await validerDossier();
  if (!resultat.ok) {
    console.error('Validation des billets échouée :');
    for (const message of resultat.erreurs) console.error(`- ${message}`);
    process.exit(1);
  }
  console.log(`Validation réussie : ${resultat.fichiers} billet(s).`);
}

const lanceDirectement =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (lanceDirectement) {
  main().catch((erreur) => {
    console.error(erreur);
    process.exit(1);
  });
}
