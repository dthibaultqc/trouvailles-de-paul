/**
 * Les billets marqués « exemple » ne paraissent qu'en aperçu et en local.
 * En production Vercel (ou PUBLICATION=production), ils sont exclus.
 */
export function inclureExemples() {
  if (process.env.PUBLICATION === 'production') return false;
  if (process.env.PUBLICATION === 'preview') return true;
  if (process.env.VERCEL_ENV === 'production') return false;
  return true;
}

export function estProductionPublique() {
  return !inclureExemples();
}
