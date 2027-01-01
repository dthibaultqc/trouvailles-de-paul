import { TYPES_RECETTE } from './constants.mjs';

function texte(valeur) {
  return typeof valeur === 'string' ? valeur.trim() : '';
}

export function dateDuBillet(billet) {
  return billet?.semaine || billet?.date || '';
}

export function typeRecette(recette) {
  const type = recette?.type || recette?.moment;
  return TYPES_RECETTE.includes(type) ? type : 'semaine';
}

export function tempsRecette(recette) {
  if (typeof recette?.temps === 'number') return recette.temps;
  if (typeof recette?.temps_minutes === 'number') return recette.temps_minutes;
  return null;
}

export function phraseRecette(recette) {
  return texte(recette?.phrase) || texte(recette?.description);
}

export function idRecette(recette) {
  return texte(recette?.id) || texte(recette?.slug);
}

export function recetteComplete(recette) {
  return (
    recette?.original === true &&
    Array.isArray(recette?.ingredients) &&
    recette.ingredients.length > 0 &&
    Array.isArray(recette?.etapes) &&
    recette.etapes.length > 0
  );
}

export function urlExterne(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

export function specialsRecette(recette) {
  if (Array.isArray(recette?.ingredients_en_special)) {
    return recette.ingredients_en_special.map((item) => ({
      item: item.item || item.nom || '',
      magasin: item.magasin || item.epicerie || '',
      prix: item.prix || '',
      prix_regulier: item.prix_regulier || null,
      pourquoi_jaime: item.pourquoi_jaime || null,
    }));
  }
  return (recette?.ingredients ?? [])
    .filter((ingredient) => ingredient.special)
    .map((ingredient) => ({
      item: ingredient.nom,
      magasin: ingredient.special.epicerie,
      prix: ingredient.special.prix,
      prix_regulier: ingredient.special.prix_regulier || null,
      pourquoi_jaime: ingredient.special.pourquoi_jaime || null,
    }));
}

export function normaliserTrouvaille(trouvaille) {
  return {
    ...trouvaille,
    id: trouvaille.id,
    epicerie: trouvaille.epicerie || trouvaille.magasin,
    produit: trouvaille.produit || trouvaille.item,
    prix: trouvaille.prix,
    prix_regulier: trouvaille.prix_regulier || null,
    format: trouvaille.format || '',
    periode: trouvaille.periode || trouvaille.validite || '',
    validite: trouvaille.validite || trouvaille.periode || '',
    pourquoi_jaime: trouvaille.pourquoi_jaime || trouvaille.commentaire || null,
    prix_nombre: typeof trouvaille.prix_nombre === 'number' ? trouvaille.prix_nombre : null,
    prix_regulier_nombre:
      typeof trouvaille.prix_regulier_nombre === 'number' ? trouvaille.prix_regulier_nombre : null,
    unite: trouvaille.unite || null,
  };
}

export function normaliserRecette(recette, dateBillet, exemple) {
  const id = idRecette(recette);
  return {
    ...recette,
    id,
    slug: id,
    titre: recette.titre,
    type: typeRecette(recette),
    temps: tempsRecette(recette),
    phrase: phraseRecette(recette),
    url: texte(recette.url) || texte(recette.inspiration?.url) || null,
    ingredients_en_special: specialsRecette(recette),
    reutilisation: texte(recette.reutilisation) || null,
    ingredients: Array.isArray(recette.ingredients) ? recette.ingredients : [],
    etapes: Array.isArray(recette.etapes) ? recette.etapes : [],
    complete: recetteComplete(recette),
    photo: texte(recette.photo) || null,
    date_billet: dateBillet,
    exemple: Boolean(exemple),
    vegetarien: recette?.vegetarien === true,
    portions: 2,
  };
}

export function normaliserBillet(billet) {
  const date = dateDuBillet(billet);
  const circulaires = billet.circulaires || billet.periode_circulaire || null;
  return {
    ...billet,
    date,
    semaine: date,
    titre: billet.titre,
    intro: billet.intro,
    exemple: Boolean(billet.exemple),
    circulaires,
    trouvailles: (billet.trouvailles ?? []).map(normaliserTrouvaille),
    recettes: (billet.recettes ?? []).map((recette) =>
      normaliserRecette(recette, date, billet.exemple),
    ),
  };
}

export function libelleValidite(billet) {
  const debut = billet?.circulaires?.debut;
  const fin = billet?.circulaires?.fin;
  if (!debut || !fin) return billet?.circulaires?.libelle || null;
  const fmt = (iso) => {
    const [annee, mois, jour] = iso.split('-').map(Number);
    return new Intl.DateTimeFormat('fr-CA', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(annee, mois - 1, jour)));
  };
  return `Valide du jeudi au mercredi, du ${fmt(debut)} au ${fmt(fin)}`;
}

export function libelleType(type) {
  if (type === 'fin-de-semaine') return 'Fin de semaine';
  if (type === 'occasion') return 'Occasion';
  return 'Soir de semaine';
}
