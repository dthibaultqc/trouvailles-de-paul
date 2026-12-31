/** Lit un prix déjà écrit dans le fichier. N'invente aucun chiffre. */
export function lirePrix(texte) {
  if (typeof texte !== 'string') return null;
  const normalise = texte.replace(/\s/g, ' ').trim();
  const match = normalise.match(/(\d+(?:[.,]\d+)?)\s*\$\s*(?:\/\s*(kg|lb|g))?/i);
  if (!match) return null;
  const montant = Number(match[1].replace(',', '.'));
  if (!Number.isFinite(montant)) return null;
  const uniteBrute = (match[2] || '').toLowerCase();
  if (uniteBrute === 'kg') return { montant, base: 'kg', facteurKg: 1 };
  if (uniteBrute === 'lb') return { montant, base: 'kg', facteurKg: 1 / 0.45359237 };
  if (uniteBrute === 'g') return { montant, base: 'kg', facteurKg: 1000 };
  return { montant, base: 'unite', facteurKg: null };
}

export function prixComparable(item) {
  const lu = lirePrix(item?.prix);
  if (!lu) return null;
  if (item?.unite === 'kg' && lu.base === 'kg') {
    return { cle: normaliserProduit(item.produit || item.item), valeur: lu.montant * lu.facteurKg, base: 'kg' };
  }
  if (lu.base === 'kg') {
    return { cle: normaliserProduit(item.produit || item.item), valeur: lu.montant * lu.facteurKg, base: 'kg' };
  }
  return { cle: normaliserProduit(item.produit || item.item), valeur: lu.montant, base: 'unite' };
}

export function normaliserProduit(nom) {
  return String(nom || '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function pourcentageDepuisPrix(prix, prixRegulier) {
  const special = lirePrix(prix);
  const regulier = lirePrix(prixRegulier);
  if (!special || !regulier) return null;
  if (special.base !== regulier.base) return null;
  if (regulier.montant <= 0 || special.montant >= regulier.montant) return null;
  return Math.round((1 - special.montant / regulier.montant) * 100);
}

export function economieDepuisPrix(prix, prixRegulier) {
  const special = lirePrix(prix);
  const regulier = lirePrix(prixRegulier);
  if (!special || !regulier || special.base !== regulier.base) return null;
  const delta = regulier.montant - special.montant;
  if (delta <= 0) return null;
  return Math.round(delta * 100) / 100;
}
