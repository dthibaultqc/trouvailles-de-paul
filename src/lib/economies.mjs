import { arrondirSous } from './argent.mjs';
import { economieDepuisPrix, pourcentageDepuisPrix, prixComparable } from './prix.mjs';

function coutIngredient(ingredient) {
  const cout = ingredient?.cout;
  if (!cout || typeof cout.prix_nombre !== 'number' || !Number.isFinite(cout.prix_nombre)) {
    return null;
  }
  return cout;
}

/** Coût seulement si la recette originale a un prix pour chaque ingrédient. */
export function estimerCoutRecette(recette) {
  if (!recette?.complete) return null;
  const ingredients = recette.ingredients ?? [];
  if (ingredients.length === 0) return null;
  let total = 0;
  for (const ingredient of ingredients) {
    const cout = coutIngredient(ingredient);
    if (!cout) return null;
    total += cout.prix_nombre;
  }
  return { montant: arrondirSous(total), etiquette: 'ESTIMATION' };
}

export function estimerEconomieRecette(recette) {
  const speciaux = recette?.ingredients_en_special ?? [];
  if (speciaux.length === 0) return null;
  let total = 0;
  for (const item of speciaux) {
    if (!item.prix_regulier) return null;
    const eco = economieDepuisPrix(item.prix, item.prix_regulier);
    if (eco == null) return null;
    total += eco;
  }
  return { montant: arrondirSous(total), etiquette: 'ESTIMATION' };
}

export function economiesRecette(recette) {
  return {
    cout: estimerCoutRecette(recette),
    economie: estimerEconomieRecette(recette),
  };
}

export function rabaisTrouvaille(trouvaille) {
  if (!trouvaille?.prix_regulier) return null;
  return economieDepuisPrix(trouvaille.prix, trouvaille.prix_regulier);
}

/**
 * Meilleur deal : le plus bas prix au kg ou à l'unité pour un même produit
 * présent dans au moins deux épiceries, avec des prix comparables.
 */
export function meilleursDeals(trouvailles) {
  const groupes = new Map();
  for (const trouvaille of trouvailles ?? []) {
    const comparable = prixComparable(trouvaille);
    if (!comparable?.cle) continue;
    const cle = `${comparable.cle}|${comparable.base}`;
    if (!groupes.has(cle)) groupes.set(cle, []);
    groupes.get(cle).push({ trouvaille, valeur: comparable.valeur });
  }

  const ids = [];
  for (const items of groupes.values()) {
    const magasins = new Set(items.map((item) => item.trouvaille.epicerie));
    if (items.length < 2 || magasins.size < 2) continue;
    const minimum = Math.min(...items.map((item) => item.valeur));
    for (const item of items) {
      if (item.valeur === minimum) ids.push(item.trouvaille.id);
    }
  }
  return ids;
}

export function pourcentageRabais(item) {
  if (!item?.prix_regulier) return null;
  return pourcentageDepuisPrix(item.prix, item.prix_regulier);
}

export function meilleursRabaisParEpicerie(trouvailles) {
  const parEpicerie = new Map();
  for (const trouvaille of trouvailles ?? []) {
    const rabais = rabaisTrouvaille(trouvaille);
    if (rabais == null) continue;
    const actuel = parEpicerie.get(trouvaille.epicerie);
    if (!actuel || rabais > actuel.rabais) {
      parEpicerie.set(trouvaille.epicerie, { trouvaille, rabais });
    }
  }
  return [...parEpicerie.values()].sort((a, b) => b.rabais - a.rabais);
}

export function totalEconomiesCirculaire(trouvailles) {
  const rabais = (trouvailles ?? [])
    .map((trouvaille) => rabaisTrouvaille(trouvaille))
    .filter((valeur) => valeur != null);
  if (rabais.length === 0) return null;
  return {
    montant: arrondirSous(rabais.reduce((somme, valeur) => somme + valeur, 0)),
    etiquette: 'ESTIMATION',
    nombre: rabais.length,
  };
}

export function totalEstimeToutesRecettes(recettes) {
  const completes = (recettes ?? []).filter((recette) => recette.complete);
  if (completes.length === 0) return null;
  let cout = 0;
  for (const recette of completes) {
    const estime = estimerCoutRecette(recette);
    if (!estime) return null;
    cout += estime.montant;
  }
  return { cout: { montant: arrondirSous(cout), etiquette: 'ESTIMATION' }, economie: null };
}

export function texteResumeSpecial(recette) {
  const groupes = new Map();
  for (const item of recette?.ingredients_en_special ?? []) {
    if (!item.magasin) continue;
    const liste = groupes.get(item.magasin) ?? [];
    if (!liste.includes(item.item)) liste.push(item.item);
    groupes.set(item.magasin, liste);
  }
  if (groupes.size === 0) return null;
  const morceaux = [...groupes.entries()].map(
    ([magasin, produits]) => `${magasin} (${produits.join(', ')})`,
  );
  return `À acheter en spécial : ${morceaux.join(', ')}`;
}

export function listeEpicerieParMagasin(billet) {
  const magasins = new Map();
  for (const recette of billet?.recettes ?? []) {
    for (const item of recette.ingredients_en_special ?? []) {
      if (!item.magasin) continue;
      if (!magasins.has(item.magasin)) magasins.set(item.magasin, []);
      magasins.get(item.magasin).push({
        nom: item.item,
        prix: item.prix,
        prix_regulier: item.prix_regulier,
        recette: recette.titre,
        slug: recette.slug,
        complete: recette.complete,
        url: recette.url,
      });
    }
  }
  return [...magasins.entries()].map(([epicerie, articles]) => ({ epicerie, articles }));
}

export function trouvaillesParEpicerie(trouvailles) {
  const magasins = new Map();
  for (const trouvaille of trouvailles ?? []) {
    if (!magasins.has(trouvaille.epicerie)) magasins.set(trouvaille.epicerie, []);
    magasins.get(trouvaille.epicerie).push(trouvaille);
  }
  return [...magasins.entries()].map(([epicerie, items]) => ({ epicerie, items }));
}

export function coupsDeCoeur(billet, limite = 4) {
  const deals = new Set(billet?.meilleurs_deals ?? meilleursDeals(billet?.trouvailles));
  const tries = [...(billet?.trouvailles ?? [])].sort((a, b) => {
    const da = deals.has(a.id) ? 1 : 0;
    const db = deals.has(b.id) ? 1 : 0;
    return db - da;
  });
  const choisis = [];
  const vus = new Set();
  for (const trouvaille of tries) {
    if (vus.has(trouvaille.epicerie)) continue;
    choisis.push(trouvaille);
    vus.add(trouvaille.epicerie);
    if (choisis.length >= limite) return choisis;
  }
  return choisis;
}

export function panierDeLaSemaine(billet) {
  return (billet?.recettes ?? [])
    .map((recette) => {
      const speciaux = (recette.ingredients_en_special ?? []).map((item) => ({
        nom: item.item,
        epicerie: item.magasin,
        prix: item.prix,
      }));
      if (speciaux.length === 0) return null;
      return { recette, speciaux };
    })
    .filter(Boolean);
}

export function astucesAntigaspi(billet) {
  return (billet?.recettes ?? [])
    .filter((recette) => recette.reutilisation)
    .map((recette) => ({ titre: recette.titre, texte: recette.reutilisation, slug: recette.slug }));
}
