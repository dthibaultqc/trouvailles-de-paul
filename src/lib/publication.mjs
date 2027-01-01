/**
 * Les billets marqués « exemple » ne sont jamais publiés en production.
 * Les modèles restent dans exemples/, hors du build de production.
 * L'aperçu Vercel peut les montrer pour vérifier un billet archivé et un billet courant.
 */
export function inclureExemples() {
  return false;
}

export function inclureApercu() {
  return process.env.VERCEL_ENV === 'preview' || process.env.APERCU === '1';
}

export function estProductionPublique() {
  return true;
}
