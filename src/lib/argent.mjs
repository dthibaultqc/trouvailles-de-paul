export function formatArgent(valeur) {
  if (typeof valeur !== 'number' || !Number.isFinite(valeur)) return null;
  return `${valeur.toFixed(2).replace('.', ',')} $`;
}

export function arrondirSous(valeur) {
  return Math.round(valeur * 100) / 100;
}
