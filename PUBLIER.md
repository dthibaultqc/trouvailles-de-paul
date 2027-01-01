# Publier le billet de la semaine

Ce guide est pour Paul. Tu publies un billet en ajoutant le fichier du billet et les photos des recettes originales dans le dépôt `dthibaultqc/trouvailles-de-paul`, avec le connecteur GitHub du compte `dthibaultqc`.

Le samedi 2 janvier 2027, à 8 h, heure de l'Est, reste le dernier billet du samedi. À partir du jeudi 7 janvier 2027, le billet sort le jeudi à 10 h, parce que les spéciaux sortent le jeudi. Tant qu'aucun billet n'est publié, le site reste en ligne avec la photo de Paul et le message d'attente. Les billets EXEMPLE du dossier `exemples/` ne sont pas publiés.

Le schéma JSON est dans [`schema/billet.schema.json`](schema/billet.schema.json). La validation réelle, plus stricte que le schéma, est faite par `npm run valider`.

## Ce que tu ajoutes

- Branche : `billet/AAAA-MM-JJ`
- Fichier obligatoire : `billets/AAAA-MM-JJ.json`
- Photos des recettes originales : `assets/billets/AAAA-MM-JJ/<id>.jpg` ou `.webp`, dans la même pull request

`AAAA-MM-JJ` est la date du billet : un samedi jusqu'au 2027-01-02 inclus, puis un jeudi à partir du 2027-01-07. Le nom de la branche, le nom du fichier et le champ `semaine` doivent être identiques. Les billets archivés du samedi restent valides.

N'ajoute rien d'autre. Si la pull request touche un autre fichier, elle **n'est jamais fusionnée automatiquement**.

## Schéma du billet

| Champ | Obligatoire | Rôle |
| --- | --- | --- |
| `semaine` | oui | Date du billet, `AAAA-MM-JJ` : samedi jusqu'au 2027-01-02 inclus, jeudi à partir du 2027-01-07 |
| `titre` | oui | Titre du billet |
| `intro` | oui | Mot d'intro au « je » |
| `circulaires.debut` | oui | Jeudi d'ouverture des circulaires |
| `circulaires.fin` | oui | Mercredi de fermeture, six jours plus tard |
| `trouvailles` | oui | Spéciaux retenus |
| `recettes` | oui | Cartes de la semaine |

### Trouvaille

| Champ | Obligatoire | Rôle |
| --- | --- | --- |
| `id` | oui | Identifiant unique |
| `magasin` | oui | `IGA`, `Maxi`, `Super C` ou `Metro` |
| `produit` | oui | Nom du produit |
| `prix` | oui | Prix en spécial, par exemple `2,99 $/lb` |
| `prix_regulier` | non | Seulement si la circulaire l'indique. Ne jamais l'inventer |
| `format` | non | Format ou poids |
| `pourquoi_jaime` | non | Ton mot, facultatif |

### Recette

| Champ | Obligatoire | Rôle |
| --- | --- | --- |
| `id` | oui | Identifiant unique, utilisé dans l'URL |
| `titre` | oui | Titre |
| `phrase` | oui | Une phrase de toi, au « je » |
| `type` | oui | `semaine`, `fin-de-semaine` ou `occasion` |
| `temps` | oui | Minutes. Une recette `semaine` : 30 ou moins |
| `url` | non | Lien complémentaire seulement. S'il est externe, pas d'étapes ni d'ingrédients complets |
| `ingredients_en_special` | oui | `item`, `magasin`, `prix`, et au besoin `prix_regulier`, `pourquoi_jaime` |
| `reutilisation` | non | Astuce anti-gaspillage |
| `original` | oui pour tes recettes | `true` pour une recette que tu as écrite. Vise 8 à 10 originales sur environ 12 |
| `photo` | si originale | Chemin `assets/billets/AAAA-MM-JJ/<id>.jpg` ou `.webp`. Format 4:3, environ 400 Ko maximum |
| `ingredients` | si originale | Liste complète pour 2, avec `quantite` et `nom` |
| `etapes` | si originale | Étapes numérotées, rédigées par toi |

Règles importantes :

- La plupart des recettes de la semaine sont tes originales : `original: true`, ingrédients pour 2, étapes, temps.
- Un lien externe sert seulement de complément. Une recette avec une `url` externe ne doit contenir ni `etapes` ni liste complète d'`ingredients`. On ne recopie jamais le texte d'une source tierce.
- Une recette qui n'est pas originale doit avoir une `url` externe. Elle reste une carte-lien.
- Une recette complète doit avoir `original: true`, `ingredients` et `etapes`.
- Le fichier photo d'une recette originale doit exister dans la même pull request, en 4:3, environ 400 Ko maximum.
- Le prix spécial doit être plus bas que le prix régulier, avec la même unité.
- Aucune information personnelle : pas de nom réel, pas de courriel, pas de téléphone.
- Tu cherches toujours les circulaires des épiceries de Terrebonne : IGA, Maxi, Super C et Metro. Dans un billet publié, le nom de la ville ne doit jamais apparaître. Écris « Lanaudière ».
- N'inclus pas `"exemple": true` dans un vrai billet. Un billet marqué exemple n'est jamais publié.
- Les modèles de démonstration sont dans `exemples/`. Ne les copie pas dans `billets/`.

## Exemple complet

Les prix ci-dessous montrent seulement le format. Un vrai billet reprend les prix des circulaires de la semaine.

```json
{
  "semaine": "2027-01-02",
  "titre": "Saumon, poulet et un mijoté pour la fin de semaine",
  "intro": "Bon samedi ! J'ai fait le tour des circulaires de Lanaudière. Voici ce que je garderais cette semaine, avec des soupers pour deux.",
  "circulaires": {
    "debut": "2026-12-31",
    "fin": "2027-01-06"
  },
  "trouvailles": [
    {
      "id": "iga-poulet",
      "magasin": "IGA",
      "produit": "Poulet entier",
      "prix": "9,99 $",
      "prix_regulier": "13,99 $",
      "format": "environ 1,5 kg",
      "pourquoi_jaime": "Un poulet, deux soupers, et la carcasse pour un bouillon."
    },
    {
      "id": "maxi-poulet",
      "magasin": "Maxi",
      "produit": "Poulet entier",
      "prix": "11,49 $",
      "format": "environ 1,5 kg"
    },
    {
      "id": "superc-porc",
      "magasin": "Super C",
      "produit": "Filet de porc",
      "prix": "2,99 $/lb",
      "format": "au poids"
    }
  ],
  "recettes": [
    {
      "id": "poulet-roti-legumes",
      "titre": "Poulet rôti aux légumes",
      "phrase": "Je le mets au four et je m'occupe du reste pendant qu'il dore.",
      "type": "fin-de-semaine",
      "temps": 80,
      "url": "https://exemple-source.test/poulet-roti",
      "ingredients_en_special": [
        {
          "item": "poulet entier",
          "magasin": "IGA",
          "prix": "9,99 $",
          "prix_regulier": "13,99 $"
        }
      ],
      "reutilisation": "Le lendemain, le reste de poulet devient une soupe."
    },
    {
      "id": "filet-porc-brocoli",
      "titre": "Filet de porc poêlé, brocoli et riz",
      "phrase": "Un souper de semaine, une poêle et un chaudron de riz.",
      "type": "semaine",
      "temps": 25,
      "original": true,
      "photo": "assets/billets/2027-01-02/filet-porc-brocoli.jpg",
      "ingredients_en_special": [
        {
          "item": "filet de porc",
          "magasin": "Super C",
          "prix": "2,99 $/lb"
        }
      ],
      "reutilisation": "Le reste de porc et de brocoli finit dans un riz sauté.",
      "ingredients": [
        { "quantite": "450 g", "nom": "filet de porc" },
        { "quantite": "1", "nom": "couronne de brocoli" },
        { "quantite": "3/4 tasse", "nom": "riz blanc" }
      ],
      "etapes": [
        "Je cuis le riz dans l'eau salée.",
        "Je poêle le filet 3 minutes de chaque côté.",
        "Je sers avec le brocoli."
      ]
    }
  ]
}
```

Dans un vrai billet, remplace `https://exemple-source.test/poulet-roti` par l'adresse réelle de la source. N'ajoute pas les étapes de cette source.

## Vérifier le fichier avant d'ouvrir la pull request

```bash
npm install
npm run valider billets/2027-01-02.json
```

Si la commande affiche `Validation réussie`, le fichier peut partir. Sinon, elle liste chaque erreur.

## Procédure avec le connecteur GitHub

1. Crée la branche `billet/2027-01-02` à partir de `main`.
2. Ajoute `billets/2027-01-02.json` et, pour chaque recette originale, sa photo dans `assets/billets/2027-01-02/`. Format 4:3, `.jpg` ou `.webp`, environ 400 Ko maximum. Le nom du fichier reprend l'identifiant de la recette, par exemple `filet-porc-brocoli.jpg`.
3. Ouvre une pull request de `billet/2027-01-02` vers `main`.
4. Ne fusionne pas toi-même. Le workflow GitHub Actions valide le billet.
5. Si tout passe, la pull request est fusionnée en squash dans `main`. Vercel déploie alors la production.
6. Si la validation échoue, la pull request reste ouverte et un commentaire explique l'erreur.

## Vérifier que le billet est en ligne

Après la fusion, attends la fin du déploiement Vercel. Le billet est à cette adresse :

`https://trouvailles-de-paul.vercel.app/billets/AAAA-MM-JJ`

Exemple : `https://trouvailles-de-paul.vercel.app/billets/2027-01-02`

Le PDF du billet est à :

`https://trouvailles-de-paul.vercel.app/pdf/billets/AAAA-MM-JJ.pdf`

Une recette originale a aussi sa page et son PDF :

`https://trouvailles-de-paul.vercel.app/recettes/IDENTIFIANT`

`https://trouvailles-de-paul.vercel.app/pdf/AAAA-MM-JJ/IDENTIFIANT.pdf`

Les recettes en lien seulement n'ont pas de PDF de recette complète. Sous chaque photo, le site et le PDF affichent « Suggestion de présentation ». La validation refuse une recette originale si le fichier photo manque ou dépasse environ 400 Ko.

## Si la validation échoue

1. Lis le commentaire laissé sur la pull request.
2. Corrige `billets/AAAA-MM-JJ.json` sur la même branche.
3. Relance `npm run valider billets/AAAA-MM-JJ.json` si tu peux.
4. Pousse le commit. La validation recommence toute seule.
5. Ne change pas le nom de la branche et n'ajoute pas d'autre fichier.

Erreurs fréquentes :

- la date du billet n'est pas un samedi jusqu'au 2027-01-02, ou un jeudi à partir du 2027-01-07 ;
- la date ne correspond pas au nom du fichier ;
- les circulaires ne vont pas du jeudi au mercredi ;
- un prix régulier est plus bas que le prix spécial, ou l'unité change ;
- une recette liée à une source contient des étapes ;
- une recette tierce n'a pas d'url externe ;
- une recette complète n'a pas `original: true` ;
- la photo d'une recette originale est absente ou trop lourde ;
- le texte contient un nom, un courriel ou un téléphone ;
- le texte contient « Terrebonne » : un billet publié doit dire « Lanaudière ».
