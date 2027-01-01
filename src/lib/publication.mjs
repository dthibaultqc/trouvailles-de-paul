/**
 * Les billets marqués « exemple » ne sont jamais publiés.
 * Les modèles restent dans exemples/, hors du build.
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
