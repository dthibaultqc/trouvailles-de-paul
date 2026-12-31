const formatteurDate = new Intl.DateTimeFormat('fr-CA', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const formatteurDateCourte = new Intl.DateTimeFormat('fr-CA', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function parserDateLocale(iso: string): Date {
  const [annee, mois, jour] = iso.split('-').map(Number);
  return new Date(annee, mois - 1, jour);
}

export function formaterDateLongue(iso: string): string {
  return formatteurDate.format(parserDateLocale(iso));
}

export function formaterDateCourte(iso: string): string {
  return formatteurDateCourte.format(parserDateLocale(iso));
}

export function formaterPeriode(debut: string, fin: string): string {
  return `Du ${formaterDateCourte(debut)} au ${formaterDateCourte(fin)}`;
}

export function formaterTemps(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const heures = Math.floor(minutes / 60);
  const reste = minutes % 60;
  if (reste === 0) return heures === 1 ? '1 h' : `${heures} h`;
  return `${heures} h ${reste}`;
}

export function libelleMoment(moment: 'semaine' | 'fin-de-semaine'): string {
  return moment === 'semaine' ? 'Soir de semaine' : 'Fin de semaine';
}

export function normaliserRecherche(valeur: string): string {
  return valeur
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}
