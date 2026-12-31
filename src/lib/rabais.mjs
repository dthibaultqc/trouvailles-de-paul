const FUSEAU = 'America/Toronto';

export function maintenantSite() {
  const brut = process.env.DATE_SITE;
  if (brut && /^\d{4}-\d{2}-\d{2}$/.test(brut)) {
    return new Date(`${brut}T17:00:00Z`);
  }
  if (brut) {
    const date = new Date(brut);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return new Date();
}

export function dateToronto(maintenant = maintenantSite()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSEAU,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(maintenant);
}

export function billetEstArchive(billet, maintenant = maintenantSite()) {
  const fin = billet?.circulaires?.fin;
  if (!fin) return false;
  return dateToronto(maintenant) > fin;
}

function ingredientSansRabais(ingredient) {
  if (!ingredient || typeof ingredient !== 'object') return ingredient;
  const { special, cout, prix, prix_regulier, magasin, epicerie, ...reste } = ingredient;
  return reste;
}

function recetteSansRabais(recette) {
  return {
    ...recette,
    ingredients_en_special: [],
    ingredients: Array.isArray(recette.ingredients)
      ? recette.ingredients.map(ingredientSansRabais)
      : [],
  };
}

export function masquerRabais(billet) {
  return {
    ...billet,
    rabais_visibles: false,
    trouvailles: [],
    meilleurs_deals: [],
    recettes: (billet.recettes ?? []).map(recetteSansRabais),
  };
}

export function appliquerRabaisSelonDate(billet, maintenant = maintenantSite()) {
  if (billetEstArchive(billet, maintenant)) return masquerRabais(billet);
  return { ...billet, rabais_visibles: true };
}
