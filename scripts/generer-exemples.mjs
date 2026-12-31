#!/usr/bin/env node
import { writeFile } from 'node:fs/promises';

function billet({ semaine, debut, fin, titre, intro, trouvailles, recettes }) {
  return {
    semaine,
    exemple: true,
    titre,
    intro,
    circulaires: { debut, fin },
    trouvailles,
    recettes,
  };
}

const principal = billet({
  semaine: '2026-12-26',
  debut: '2026-12-24',
  fin: '2026-12-30',
  titre: 'EXEMPLE — Mes trouvailles pour une semaine simple',
  intro:
    "Bon samedi ! Ceci est un billet EXEMPLE, préparé seulement pour montrer la mise en page. Les prix sont fictifs et ne viennent d'aucune circulaire réelle. Dans un vrai billet, je raconterais mes trouvailles chez IGA, Maxi, Super C et Metro, dans Lanaudière.",
  trouvailles: [
    { id: 'iga-poulet-entier', magasin: 'IGA', produit: 'Poulet entier', prix: '9,99 $', prix_regulier: '13,99 $', format: 'environ 1,5 kg', pourquoi_jaime: "Un poulet, deux soupers, et la carcasse pour un bouillon." },
    { id: 'maxi-poulet-entier', magasin: 'Maxi', produit: 'Poulet entier', prix: '11,49 $', format: 'environ 1,5 kg' },
    { id: 'superc-porc', magasin: 'Super C', produit: 'Filet de porc', prix: '2,99 $/lb', prix_regulier: '5,49 $/lb', format: 'au poids', pourquoi_jaime: 'Je le poêle vite avec du brocoli.' },
    { id: 'maxi-brocoli', magasin: 'Maxi', produit: 'Brocoli', prix: '1,99 $', prix_regulier: '3,49 $', format: '1 couronne' },
    { id: 'metro-saumon', magasin: 'Metro', produit: 'Pavés de saumon', prix: '8,99 $', format: '2 pavés' },
    { id: 'iga-boeuf', magasin: 'IGA', produit: 'Bœuf à mijoter', prix: '7,99 $/lb', prix_regulier: '10,99 $/lb', format: 'au poids', pourquoi_jaime: 'Pour un mijoté de fin de semaine.' },
    { id: 'metro-pommes', magasin: 'Metro', produit: 'Pommes Cortland', prix: '3,99 $', prix_regulier: '5,49 $', format: 'sac de 3 lb' },
    { id: 'maxi-lentilles', magasin: 'Maxi', produit: 'Lentilles vertes', prix: '2,49 $', format: 'sac de 450 g', pourquoi_jaime: 'Un sac dure plusieurs soupes.' },
    { id: 'superc-dinde', magasin: 'Super C', produit: 'Dinde hachée', prix: '4,99 $', format: '450 g' },
    { id: 'iga-champignons', magasin: 'IGA', produit: 'Champignons', prix: '2,50 $', format: 'barquette 227 g' },
  ],
  recettes: [
    {
      id: 'exemple-filet-porc-brocoli',
      titre: 'EXEMPLE — Filet de porc poêlé, brocoli et riz',
      phrase: "Je fais ce souper quand le filet de porc est en spécial : une poêle, un chaudron de riz, et c'est prêt sans cérémonie.",
      type: 'semaine',
      temps: 25,
      original: true,
      ingredients_en_special: [
        { item: 'filet de porc', magasin: 'Super C', prix: '2,99 $/lb', prix_regulier: '5,49 $/lb', pourquoi_jaime: 'Le format nourrit deux personnes.' },
        { item: 'brocoli', magasin: 'Maxi', prix: '1,99 $', prix_regulier: '3,49 $' },
      ],
      reutilisation: "Le lendemain, je hache le reste de porc et de brocoli dans un riz sauté.",
      ingredients: [
        { quantite: '450 g', nom: 'filet de porc', special: { magasin: 'Super C', prix: '2,99 $/lb', prix_regulier: '5,49 $/lb' } },
        { quantite: '1', nom: 'couronne de brocoli', special: { magasin: 'Maxi', prix: '1,99 $', prix_regulier: '3,49 $' } },
        { quantite: '3/4 tasse', nom: 'riz blanc' },
        { quantite: '1 c. à soupe', nom: "huile d'olive" },
        { quantite: '1', nom: "gousse d'ail" },
        { quantite: 'au goût', nom: 'sel et poivre' },
      ],
      etapes: [
        "Je rince le riz et je le cuis dans deux fois son volume d'eau salée.",
        'Je coupe le filet en médaillons, je sale et je poivre.',
        "Dans une poêle chaude avec l'huile, je saisis le porc 3 minutes de chaque côté, puis je le laisse reposer.",
        "Dans la même poêle, je fais revenir l'ail et le brocoli 5 minutes avec un fond d'eau.",
        'Je sers le riz, le brocoli et le porc tranché.',
      ],
    },
    carte('exemple-poulet-poivrons', 'Poêlée de poulet aux poivrons', 'semaine', 30, 'Les hauts de cuisse restent juteux même un soir pressé.', [{ item: 'poulet entier', magasin: 'IGA', prix: '9,99 $', prix_regulier: '13,99 $' }], "Je garde les restes pour un wrap le midi."),
    carte('exemple-pates-champignons', 'Pâtes aux champignons', 'semaine', 25, "Un souper de placard quand les champignons sont à bon prix.", [{ item: 'champignons', magasin: 'IGA', prix: '2,50 $' }]),
    carte('exemple-soupe-lentilles', 'Soupe de lentilles et carottes', 'semaine', 30, 'Les lentilles n’ont pas besoin de tremper, et le bol tient au corps.', [{ item: 'lentilles vertes', magasin: 'Maxi', prix: '2,49 $' }], 'Je congèle une portion pour un soir encore plus pressé.'),
    carte('exemple-tacos-dinde', 'Tacos de dinde hachée', 'semaine', 25, 'La dinde prend bien les épices et chacun garnit son assiette.', [{ item: 'dinde hachée', magasin: 'Super C', prix: '4,99 $' }]),
    carte('exemple-riz-oeufs', 'Riz frit aux œufs', 'semaine', 20, 'Ma recette pour le riz de la veille et les légumes du frigo.'),
    carte('exemple-saumon-plaque', 'Saumon sur la plaque', 'semaine', 30, 'Tout va sur la même tôle, et je n’ai presque pas de vaisselle.', [{ item: 'pavés de saumon', magasin: 'Metro', prix: '8,99 $' }]),
    carte('exemple-omelette', 'Omelette aux pommes de terre', 'semaine', 20, 'Quand le souper doit être simple, je plie une grosse omelette paysanne.'),
    carte('exemple-tofu-legumes', 'Poêlée de tofu et légumes', 'semaine', 25, 'Un soir sans viande, avec ce qui est en spécial au comptoir des légumes.'),
    carte('exemple-poulet-roti', 'Poulet rôti aux légumes racines', 'fin-de-semaine', 80, 'Le samedi, j’aime un plat qui parfume la cuisine sans me coller au fourneau.', [{ item: 'poulet entier', magasin: 'IGA', prix: '9,99 $', prix_regulier: '13,99 $' }], 'Le deuxième soir, le poulet devient une soupe.'),
    carte('exemple-mijote-boeuf', 'Mijoté de bœuf aux carottes', 'fin-de-semaine', 85, 'Le bœuf à mijoter devient tendre si on lui laisse le temps.', [{ item: 'bœuf à mijoter', magasin: 'IGA', prix: '7,99 $/lb', prix_regulier: '10,99 $/lb' }]),
    carte('exemple-lasagne', 'Petite lasagne du dimanche', 'fin-de-semaine', 90, 'Je monte une petite lasagne pour deux, et le four fait le travail.'),
    carte('exemple-croustade', 'Croustade aux pommes', 'fin-de-semaine', 55, 'Les Cortland tiennent à la cuisson. On la mange encore tiède.', [{ item: 'pommes Cortland', magasin: 'Metro', prix: '3,99 $', prix_regulier: '5,49 $' }]),
    carte('exemple-brunch-oeufs', 'Brunch d’œufs et pommes de terre', 'occasion', 40, 'Pour un matin où l’on prend le temps, sans sortir le grand jeu.'),
    carte('exemple-souper-fete', 'Souper simple pour recevoir', 'occasion', 70, 'Quand on a deux invités, je mise sur un plat à partager plutôt que sur un menu compliqué.', [{ item: 'poulet entier', magasin: 'IGA', prix: '9,99 $' }]),
  ],
});

function carte(id, titre, type, temps, phrase, specials = [], reutilisation = null) {
  return {
    id,
    titre: `EXEMPLE — ${titre}`,
    phrase,
    type,
    temps,
    ingredients_en_special: specials,
    ...(reutilisation ? { reutilisation } : {}),
  };
}

const autres = [
  billet({
    semaine: '2026-12-05',
    debut: '2026-12-03',
    fin: '2026-12-09',
    titre: 'EXEMPLE — Une semaine de soupes et de plaques',
    intro: "EXEMPLE de billet pour montrer la frise des semaines. Les prix sont fictifs.",
    trouvailles: [
      { id: 'ex1205-carottes', magasin: 'Maxi', produit: 'Carottes', prix: '1,49 $', format: 'sac de 2 lb' },
    ],
    recettes: [
      carte('ex1205-soupe', 'Soupe de carottes', 'semaine', 30, 'Une soupe douce pour un soir froid.', [{ item: 'carottes', magasin: 'Maxi', prix: '1,49 $' }]),
    ],
  }),
  billet({
    semaine: '2026-12-12',
    debut: '2026-12-10',
    fin: '2026-12-16',
    titre: 'EXEMPLE — Des plaques et un mijoté',
    intro: "EXEMPLE de billet pour montrer la frise des semaines. Les prix sont fictifs.",
    trouvailles: [
      { id: 'ex1212-patates', magasin: 'Super C', produit: 'Pommes de terre', prix: '2,99 $', format: 'sac de 10 lb' },
    ],
    recettes: [
      carte('ex1212-patates', 'Pommes de terre rôties', 'semaine', 30, 'Je les coupe petit pour qu’elles dorent vite.', [{ item: 'pommes de terre', magasin: 'Super C', prix: '2,99 $' }]),
    ],
  }),
  billet({
    semaine: '2026-12-19',
    debut: '2026-12-17',
    fin: '2026-12-23',
    titre: 'EXEMPLE — Avant les Fêtes, sans se compliquer',
    intro: "EXEMPLE de billet pour montrer la frise des semaines. Les prix sont fictifs.",
    trouvailles: [
      { id: 'ex1219-oignons', magasin: 'Metro', produit: 'Oignons', prix: '1,99 $', format: 'sac de 3 lb' },
    ],
    recettes: [
      carte('ex1219-oignons', 'Tarte fine aux oignons', 'fin-de-semaine', 50, 'Les oignons fondent doucement, et ça sent bon dans la cuisine.', [{ item: 'oignons', magasin: 'Metro', prix: '1,99 $' }]),
    ],
  }),
];

await writeFile('exemples/billets/2026-12-26.json', JSON.stringify(principal, null, 2) + '\n');
for (const item of autres) {
  await writeFile(`exemples/billets/${item.semaine}.json`, JSON.stringify(item, null, 2) + '\n');
}
console.log('4 billets EXEMPLE écrits dans exemples/billets, hors publication.');
