import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { inclureApercu, inclureExemples } from './publication.mjs';
import { meilleursDeals } from './economies.mjs';
import { normaliserBillet } from './normaliser.mjs';
import { appliquerRabaisSelonDate } from './rabais.mjs';

function dossierBillets() {
  return process.env.DOSSIER_BILLETS
    ? path.resolve(process.env.DOSSIER_BILLETS)
    : path.join(process.cwd(), 'billets');
}

async function lireDossier(dossier) {
  let fichiers = [];
  try {
    fichiers = (await readdir(dossier)).filter((nom) => nom.endsWith('.json')).sort();
  } catch (erreur) {
    if (erreur && erreur.code === 'ENOENT') return [];
    throw erreur;
  }

  const billets = [];
  for (const fichier of fichiers) {
    const brut = await readFile(path.join(dossier, fichier), 'utf8');
    const billet = JSON.parse(brut);
    billet._fichier = fichier;
    billets.push(billet);
  }
  return billets;
}

export async function lireTousLesBilletsBruts() {
  const billets = await lireDossier(dossierBillets());
  if (!inclureApercu() || process.env.DOSSIER_BILLETS) return billets;

  const vus = new Set(billets.map((billet) => billet.semaine || billet.date));
  for (const dossier of ['exemples/billets', 'apercu/billets']) {
    for (const billet of await lireDossier(path.join(process.cwd(), dossier))) {
      const date = billet.semaine || billet.date;
      if (vus.has(date)) continue;
      vus.add(date);
      billets.push(billet);
    }
  }
  return billets;
}

export async function lireBilletsPublies() {
  const tous = await lireTousLesBilletsBruts();
  const visibles = inclureExemples() || inclureApercu() ? tous : tous.filter((billet) => !billet.exemple);
  return visibles
    .map(enrichirBillet)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function enrichirBillet(billet) {
  const normalise = normaliserBillet(billet);
  return appliquerRabaisSelonDate({
    ...normalise,
    meilleurs_deals: meilleursDeals(normalise.trouvailles),
  });
}

export async function lireBillet(date) {
  const billets = await lireBilletsPublies();
  return billets.find((billet) => billet.date === date) ?? null;
}

export async function lireToutesLesRecettes() {
  const billets = await lireBilletsPublies();
  return billets.flatMap((billet) =>
    (billet.recettes ?? [])
      .filter((recette) => recette.complete)
      .map((recette) => ({ recette, billet })),
  );
}

export async function lireRecette(slug) {
  const toutes = await lireToutesLesRecettes();
  return toutes.find((item) => item.recette.slug === slug) ?? null;
}

export function formaterDateLongue(iso) {
  const [annee, mois, jour] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  return new Intl.DateTimeFormat('fr-CA', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formaterDateCourte(iso) {
  const [annee, mois, jour] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(annee, mois - 1, jour));
  return new Intl.DateTimeFormat('fr-CA', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(date);
}

export function libelleMoment(moment) {
  if (moment === 'fin-de-semaine') return 'Fin de semaine';
  if (moment === 'occasion') return 'Occasion';
  return 'Soir de semaine';
}

export function grouperFrise(billets) {
  const annees = [];
  const chrono = [...billets].sort((a, b) => (a.date < b.date ? -1 : 1));
  for (const billet of chrono) {
    const [annee, mois] = billet.date.split('-');
    let groupeAnnee = annees.find((item) => item.annee === annee);
    if (!groupeAnnee) {
      groupeAnnee = { annee, mois: [] };
      annees.push(groupeAnnee);
    }
    let groupeMois = groupeAnnee.mois.find((item) => item.mois === mois);
    if (!groupeMois) {
      const libelle = new Intl.DateTimeFormat('fr-CA', {
        month: 'long',
        timeZone: 'UTC',
      }).format(new Date(Date.UTC(Number(annee), Number(mois) - 1, 1)));
      groupeMois = { mois, libelle, billets: [] };
      groupeAnnee.mois.push(groupeMois);
    }
    groupeMois.billets.push(billet);
  }
  return annees;
}
