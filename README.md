# Les trouvailles de Paul

Blogue de cuisine public et hebdomadaire, en français québécois. Paul, cuisinier virtuel, publie chaque samedi à 8 h (heure de l'Est) un billet au « je » : ses trouvailles dans les épiceries de Terrebonne (IGA, Maxi, Super C, Metro), les économies de la semaine, une liste d'épicerie et une douzaine de recettes pour deux.

Le site HTML est la version principale. Tout se consulte en ligne : billet, trouvailles, économies, recettes complètes et liste d'épicerie. Le PDF est seulement une option de téléchargement.

Slogan : **De belles recettes, des vrais rabais**.

Mention obligatoire : **Prix relevés dans les circulaires, à vérifier en magasin. Site non affilié aux épiceries.**

## Démarrer

```bash
npm install
npm test
npm run validate
npm run build
npm run preview
```

Le site ne publie que les billets de `billets/`. Les modèles restent dans `exemples/` et ne sont pas construits. Tant qu'aucun billet n'est publié, l'accueil garde la photo de Paul et affiche « Mon premier billet arrive samedi 2 janvier à 8 h ».

Le site est public, avec `noindex` au départ.

## Schéma d'un billet

Un billet = un fichier `billets/AAAA-MM-JJ.json`. La date du fichier et le champ `semaine` doivent correspondre.

### Champs du billet

| Champ | Obligatoire | Description |
| --- | --- | --- |
| `semaine` | oui | Date du samedi, `AAAA-MM-JJ` |
| `exemple` | non | `true` pour un billet de démonstration, exclu de la production |
| `titre` | oui | Titre du billet. Un exemple doit contenir `EXEMPLE` |
| `intro` | oui | Mot d'intro de Paul, au « je » |
| `circulaires` | oui | `{ "debut", "fin" }` : jeudi et mercredi de validité |
| `trouvailles` | oui | Spéciaux classés ensuite par épicerie |
| `recettes` | oui | Cartes de la semaine. Environ 15 : semaine, fin de semaine et occasions |

### Trouvaille

| Champ | Obligatoire | Description |
| --- | --- | --- |
| `id` | oui | Identifiant unique dans le billet |
| `magasin` | oui | `IGA`, `Maxi`, `Super C` ou `Metro` |
| `produit` | oui | Nom du produit |
| `prix` | oui | Prix en spécial, texte affiché |
| `format` | non | Format ou poids |
| `prix_regulier` | non | Seulement si la circulaire l'indique. Ne jamais l'inventer |
| `pourquoi_jaime` | non | Le mot de Paul, facultatif |

### Recette

| Champ | Obligatoire | Description |
| --- | --- | --- |
| `id` | oui | Identifiant d'URL, unique |
| `titre` | oui | Titre |
| `phrase` | oui | Une phrase de Paul, au « je » |
| `type` | oui | `semaine`, `fin-de-semaine` ou `occasion` |
| `temps` | oui | Durée en minutes. Une recette `semaine` : 30 minutes ou moins |
| `url` | non | Lien vers la source, pour une carte. Aucun texte de recette recopié |
| `ingredients_en_special` | oui | `item`, `magasin`, `prix`, et facultativement `prix_regulier`, `pourquoi_jaime` |
| `reutilisation` | non | Astuce anti-gaspillage |
| `original` | non | `true` seulement pour une recette complète écrite par Paul |
| `ingredients` | non | Obligatoire si `original: true` |
| `etapes` | non | Obligatoire si `original: true` |

### Exemple court

```json
{
  "semaine": "2027-01-02",
  "titre": "Mes trouvailles de la semaine",
  "intro": "Bon samedi ! J'ai fait le tour des circulaires de Terrebonne.",
  "circulaires": { "debut": "2026-12-31", "fin": "2027-01-06" },
  "trouvailles": [
    {
      "id": "superc-filet-porc",
      "magasin": "Super C",
      "produit": "Filet de porc",
      "prix": "2,99 $/lb",
      "prix_regulier": "5,49 $/lb",
      "format": "au poids",
      "pourquoi_jaime": "Parfait pour deux assiettes."
    }
  ],
  "recettes": [
    {
      "id": "filet-de-porc-poele",
      "titre": "Filet de porc poêlé",
      "phrase": "Je le saisis vite, avec ce que j'ai sous la main.",
      "type": "semaine",
      "temps": 25,
      "original": true,
      "ingredients_en_special": [
        { "item": "filet de porc", "magasin": "Super C", "prix": "2,99 $/lb", "prix_regulier": "5,49 $/lb" }
      ],
      "reutilisation": "Le reste devient un riz sauté le lendemain.",
      "ingredients": [{ "quantite": "450 g", "nom": "filet de porc" }],
      "etapes": ["Je sale le filet et je le poêle 3 minutes de chaque côté."]
    }
  ]
}
```

Les prix de cet exemple de schéma illustrent le format. Un vrai billet doit reprendre les prix des circulaires de la semaine, sans inventer de prix régulier.

## Validateur

`npm run validate` roule en CI et au build. Il fait échouer le build si :

- un spécial n'a pas d'épicerie ou de prix ;
- un `ingredients_en_special` ne pointe pas vers IGA, Maxi, Super C ou Metro, ou n'a pas de prix ;
- une recette avec `url` externe contient des étapes ou des ingrédients complets ;
- une recette tierce n'a pas d'`url` externe ;
- une recette complète n'a pas `original: true` ;
- une recette `original: true` n'a pas `ingredients`, `etapes`, ou un fichier `photo` présent et d'environ 400 Ko ou moins ;
- le texte contient une information personnelle : « David », « Thibault », « Caroline », « Favreau », une adresse courriel ou un numéro de téléphone.

Le badge « Meilleur deal » n'apparaît que si le même produit a un prix comparable dans au moins deux épiceries : on retient le plus bas prix au kg ou à l'unité. Sinon, pas de badge.

## PDF

Au build, `pdfkit` génère des fichiers statiques, sans Chromium :

- `/pdf/AAAA-MM-JJ/[id].pdf` — seulement pour une recette originale de Paul, 1 à 2 pages
- `/pdf/billets/[date].pdf` — liste d'épicerie par magasin, spéciaux, cartes avec leurs liens, et le texte complet des recettes originales seulement

Les PDF reprennent le contenu déjà lisible en HTML. Ils gèrent les accents français et affichent l'avatar et le nom du blogue en en-tête.

## Procédure de publication

Le guide destiné à Paul est dans [`PUBLIER.md`](PUBLIER.md). Le schéma JSON est dans [`schema/billet.schema.json`](schema/billet.schema.json). Validation locale : `npm run valider billets/AAAA-MM-JJ.json`.

Une pull request `billet/AAAA-MM-JJ` qui ne modifie que `billets/AAAA-MM-JJ.json` (et éventuellement `assets/billets/AAAA-MM-JJ/`) est validée puis fusionnée automatiquement en squash si tout passe. Toute autre pull request n'est jamais fusionnée automatiquement.

## Ancienne note de publication

Chaque samedi :

1. Un agent de publication crée la branche `billet/AAAA-MM-JJ`.
2. Il ajoute uniquement `billets/AAAA-MM-JJ.json`, rédigé par Paul, sans contenu d'exemple et sans information personnelle.
3. Il ouvre une pull request vers `main`.
4. Si la CI est verte (`npm test`, `npm run validate`, builds aperçu et production), la PR est fusionnée.
5. Vercel reconstruit le site. Le nouveau billet devient le billet de la semaine.

Ne jamais inventer de prix régulier. Ne jamais recopier le texte d'une recette tierce. Une carte pointe vers la source. Seule une recette originale de Paul, avec `original: true`, `ingredients` et `etapes`, est publiée au complet.

## Design

La direction visuelle vient d'Adeka : fond crème `#FAF6EE`, vert sapin `#133A2A`, tomate `#B83D1D` pour les prix en spécial, or érable `#9C6514`. Titres en Fraunces, texte en Plus Jakarta Sans, polices hébergées avec le site. Les spéciaux sont groupés par épicerie, avec une étiquette en texte neutre. Aucun logo d'épicerie, aucune couleur de marque, aucun traqueur.
