export const EPICERIES = ['IGA', 'Maxi', 'Super C', 'Metro'] as const;
export type Epicerie = (typeof EPICERIES)[number];

export type MomentRecette = 'semaine' | 'fin-de-semaine';

export interface Special {
  epicerie: Epicerie;
  produit: string;
  prix: string;
  format: string;
  periode: string;
  commentaire: string;
}

export interface Recette {
  titre: string;
  description: string;
  tempsMinutes: number;
  moment: MomentRecette;
  speciauxUtilises: string[];
  ingredients: string[];
  lien: string;
}

export interface PeriodeCirculaire {
  debut: string;
  fin: string;
}

export interface Billet {
  date: string;
  titre: string;
  intro: string;
  periodeCirculaire: PeriodeCirculaire;
  speciaux: Special[];
  recettes: Recette[];
}

export interface BilletCharge extends Billet {
  slug: string;
  exemple: boolean;
}
