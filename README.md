# Les trouvailles de Paul

Blogue de cuisine public et hebdomadaire, en français québécois. Paul, cuisinier virtuel, publie chaque samedi à 8 h, heure de l'Est, ses trouvailles dans les épiceries de Terrebonne (IGA, Maxi, Super C, Metro) et ses recettes pour deux.

Le site est statique (Astro). Il n'y a pas de base de données. Un billet = un fichier dans `billets/AAAA-MM-JJ.json`.

Au départ, le site est public avec `noindex`. Aucun logo d'épicerie : les noms apparaissent en texte seulement. Aucun traqueur.

## Développement

```bash
npm install
npm test
npm run build
npm run dev
```

Le validateur roule aussi pendant `npm run build` et en CI. Il fait échouer le build si :

- une recette n'a pas de lien ;
- un spécial n'a pas d'épicerie ou de prix ;
- le texte contient des informations personnelles : « David », « Thibault », « Caroline », « Favreau », une adresse courriel ou un numéro de téléphone.

## Pages

- `/` : Paul en vedette et le billet de la semaine. S'il n'y a encore aucun billet publié, l'accueil affiche « Premier billet samedi ».
- `/billets/AAAA-MM-JJ` : un billet publié.
- `/archives` : archives, avec recherche côté client par ingrédient ou par épicerie.
- `/a-propos` : présentation de Paul.
- `/exemple/AAAA-MM-JJ` : billet d'exemple marqué **EXEMPLE**, exclu de la production.

Les fichiers d'exemple vivent dans `exemples/`, jamais dans `billets/`.

## Schéma d'un billet

Fichier : `billets/AAAA-MM-JJ.json`. La date du fichier doit être un samedi et correspondre au champ `date`.

| Champ | Type | Obligatoire | Rôle |
| --- | --- | --- | --- |
| `date` | `AAAA-MM-JJ` | oui | Samedi de publication |
| `titre` | texte | oui | Titre du billet |
| `intro` | texte | oui | Mot d'intro au « je » |
| `periodeCirculaire.debut` | `AAAA-MM-JJ` | oui | Début des circulaires |
| `periodeCirculaire.fin` | `AAAA-MM-JJ` | oui | Fin des circulaires |
| `speciaux` | liste | oui | Au moins un spécial |
| `speciaux[].epicerie` | `IGA`, `Maxi`, `Super C` ou `Metro` | oui | Épicerie |
| `speciaux[].produit` | texte | oui | Produit en spécial |
| `speciaux[].prix` | texte | oui | Prix en spécial, ex. `7,99 $` |
| `speciaux[].format` | texte | oui | Format ou poids |
| `speciaux[].periode` | texte | oui | Période de la circulaire |
| `speciaux[].commentaire` | texte | oui | Commentaire de Paul |
| `recettes` | liste | oui | Environ 15 recettes, souvent moins, au plus 15 |
| `recettes[].titre` | texte | oui | Titre |
| `recettes[].description` | texte | oui | Courte description au « je » |
| `recettes[].tempsMinutes` | entier | oui | Temps total. Un soir de semaine : 30 ou moins |
| `recettes[].moment` | `semaine` ou `fin-de-semaine` | oui | Soir de semaine ou fin de semaine |
| `recettes[].speciauxUtilises` | liste de textes | oui | Spéciaux utilisés |
| `recettes[].ingredients` | liste de textes | oui | Sert à la recherche par ingrédient |
| `recettes[].lien` | URL `http` ou `https` | oui | Recette complète sur le site d'origine |

Chaque billet affiche la mention : « Prix tirés des circulaires ; vérifiez en magasin. »

### Exemple court

```json
{
  "date": "2027-01-02",
  "titre": "Les trouvailles du 2 janvier",
  "intro": "Cette semaine, j'ai fait le tour des circulaires de Terrebonne.",
  "periodeCirculaire": {
    "debut": "2026-12-31",
    "fin": "2027-01-06"
  },
  "speciaux": [
    {
      "epicerie": "IGA",
      "produit": "Hauts de cuisse de poulet",
      "prix": "7,99 $",
      "format": "1,2 kg",
      "periode": "Du 31 décembre 2026 au 6 janvier 2027",
      "commentaire": "Un bon prix pour les soirs de semaine."
    }
  ],
  "recettes": [
    {
      "titre": "Cuisses de poulet au citron",
      "description": "Je glisse le citron sous la peau et je laisse le four travailler.",
      "tempsMinutes": 30,
      "moment": "semaine",
      "speciauxUtilises": ["Hauts de cuisse de poulet"],
      "ingredients": ["poulet", "citron"],
      "lien": "https://www.ricardocuisine.com/recettes/4727-cuisses-de-poulet-au-citron-et-au-paprika"
    }
  ]
}
```

## Procédure de publication

Chaque samedi :

1. Un agent ajoute `billets/AAAA-MM-JJ.json` sur une branche `billet/AAAA-MM-JJ`.
2. Il ouvre une pull request vers `main`.
3. La CI valide le billet et construit le site.
4. Si la CI est verte, la pull request est fusionnée.
5. Vercel publie alors le nouveau billet.

Ne pas placer de faux contenu dans `billets/`. Les exemples restent dans `exemples/`.

## Style

Les couleurs, polices, rayons et espacements sont des variables CSS dans `src/styles/global.css`. On peut re-styler le blogue sans toucher aux pages.

## Hébergement

Le site est prévu pour Vercel, projet `trouvailles-de-paul`.
