import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { Billet, BilletCharge, Epicerie, Recette, Special } from './types';
import { EPICERIES } from './types';

const RACINE = process.cwd();

export function exemplesAutorises(): boolean {
  return process.env.VERCEL_ENV !== 'production';
}

async function lireDossier(dossier: string, exemple: boolean): Promise<BilletCharge[]> {
  const chemin = path.join(RACINE, dossier);
  let noms: string[] = [];
  try {
    noms = (await readdir(chemin)).filter((nom) => nom.endsWith('.json')).sort();
  } catch (erreur) {
    if ((erreur as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw erreur;
  }

  const billets: BilletCharge[] = [];
  for (const nom of noms) {
    const brut = await readFile(path.join(chemin, nom), 'utf8');
    const billet = JSON.parse(brut) as Billet;
    billets.push({
      ...billet,
      slug: billet.date,
      exemple,
    });
  }

  return billets.sort((a, b) => b.date.localeCompare(a.date));
}

export async function chargerBilletsPublies(): Promise<BilletCharge[]> {
  return lireDossier('billets', false);
}

export async function chargerExemples(): Promise<BilletCharge[]> {
  if (!exemplesAutorises()) return [];
  return lireDossier('exemples', true);
}

export async function chargerBilletPublie(slug: string): Promise<BilletCharge | undefined> {
  const billets = await chargerBilletsPublies();
  return billets.find((billet) => billet.slug === slug);
}

export async function chargerExemple(slug: string): Promise<BilletCharge | undefined> {
  const exemples = await chargerExemples();
  return exemples.find((billet) => billet.slug === slug);
}

export function grouperSpeciaux(speciaux: Special[]): { epicerie: Epicerie; items: Special[] }[] {
  return EPICERIES.map((epicerie) => ({
    epicerie,
    items: speciaux.filter((special) => special.epicerie === epicerie),
  })).filter((groupe) => groupe.items.length > 0);
}

export function recettesParMoment(recettes: Recette[]): {
  semaine: Recette[];
  finDeSemaine: Recette[];
} {
  return {
    semaine: recettes.filter((recette) => recette.moment === 'semaine'),
    finDeSemaine: recettes.filter((recette) => recette.moment === 'fin-de-semaine'),
  };
}

export function indexRecherche(billet: BilletCharge) {
  const ingredients = new Set<string>();
  for (const recette of billet.recettes) {
    for (const ingredient of recette.ingredients) ingredients.add(ingredient);
  }
  for (const special of billet.speciaux) {
    ingredients.add(special.produit);
  }

  return {
    slug: billet.slug,
    date: billet.date,
    titre: billet.titre,
    intro: billet.intro,
    epiceries: [...new Set(billet.speciaux.map((special) => special.epicerie))],
    ingredients: [...ingredients],
    recettes: billet.recettes.map((recette) => recette.titre),
    href: `/billets/${billet.slug}`,
  };
}
