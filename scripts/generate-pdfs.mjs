#!/usr/bin/env node
import { createWriteStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { lireBilletsPublies, formaterDateLongue } from '../src/lib/billets.mjs';
import {
  economiesRecette,
  listeEpicerieParMagasin,
  meilleursRabaisParEpicerie,
  texteResumeSpecial,
  totalEconomiesCirculaire,
  trouvaillesParEpicerie,
} from '../src/lib/economies.mjs';
import { formatArgent } from '../src/lib/argent.mjs';
import { libelleType, libelleValidite } from '../src/lib/normaliser.mjs';
import { MENTION_PRIX, NOM_BLOGUE, SLOGAN } from '../src/lib/constants.mjs';
import { LEGENDE_PHOTO, resoudrePhoto } from '../src/lib/photo.mjs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const URL_SITE = 'https://trouvailles-de-paul.vercel.app';

const DIST = path.join(process.cwd(), 'dist');
const POLICES = path.join(process.cwd(), 'public', 'fonts');
const AVATAR = path.join(process.cwd(), 'public', 'avatar-paul.png');

const COULEURS = {
  encre: '#1E1B18',
  doux: '#595046',
  sapin: '#133A2A',
  tomate: '#B83D1D',
  or: '#9C6514',
  ligne: '#E3D9C7',
  fond: '#FAF6EE',
};

function creerDoc(titre) {
  const doc = new PDFDocument({
    size: 'LETTER',
    margins: { top: 86, bottom: 52, left: 48, right: 48 },
    info: { Title: titre, Author: 'Paul', Creator: NOM_BLOGUE },
  });
  doc.registerFont('Sans', path.join(POLICES, 'LiberationSans-Regular.ttf'));
  doc.registerFont('Sans-Bold', path.join(POLICES, 'LiberationSans-Bold.ttf'));
  doc.registerFont('Sans-Italic', path.join(POLICES, 'LiberationSans-Italic.ttf'));
  doc.registerFont('Serif', path.join(POLICES, 'LiberationSerif-Regular.ttf'));
  doc.registerFont('Serif-Bold', path.join(POLICES, 'LiberationSerif-Bold.ttf'));
  return doc;
}

function sansMarges(doc, dessin) {
  const haut = doc.page.margins.top;
  const bas = doc.page.margins.bottom;
  doc.page.margins.top = 0;
  doc.page.margins.bottom = 0;
  dessin();
  doc.page.margins.top = haut;
  doc.page.margins.bottom = bas;
}

function dessinerChrome(doc) {
  sansMarges(doc, () => {
    doc.save();
    doc.rect(0, 0, doc.page.width, 72).fill(COULEURS.fond);
    try {
      doc.image(AVATAR, 48, 12, { width: 48, height: 48 });
    } catch {
      // L'avatar manquant ne bloque pas le PDF.
    }
    doc.fillColor(COULEURS.sapin).font('Serif-Bold').fontSize(14).text(NOM_BLOGUE, 106, 18, {
      width: doc.page.width - 154,
      lineBreak: false,
    });
    doc.fillColor(COULEURS.or).font('Sans').fontSize(9).text(SLOGAN, 106, 38, {
      width: doc.page.width - 154,
      lineBreak: false,
    });
    doc.moveTo(48, 72).lineTo(doc.page.width - 48, 72).strokeColor(COULEURS.ligne).stroke();
    doc.font('Sans').fontSize(8).fillColor(COULEURS.doux).text(MENTION_PRIX, 48, doc.page.height - 34, {
      width: doc.page.width - 96,
      align: 'center',
      lineBreak: false,
    });
    doc.restore();
  });
  doc.x = 48;
  doc.y = 86;
}

function assurerPlace(doc, hauteur) {
  if (doc.y + hauteur > doc.page.height - 56) doc.addPage();
}

function dessinerFeuilleBlanche(doc, x, y, taille) {
  const s = taille / 12;
  doc.save();
  doc.fillColor('#FFFFFF');
  doc.moveTo(x + 3 * s, y + 10 * s)
    .quadraticCurveTo(x, y + 5 * s, x + 4 * s, y + 1 * s)
    .quadraticCurveTo(x + 12 * s, y + 1 * s, x + 11 * s, y + 7 * s)
    .quadraticCurveTo(x + 8 * s, y + 12 * s, x + 3 * s, y + 10 * s)
    .fill();
  doc.restore();
}

function dessinerPastilleVege(doc, x, y, hauteur) {
  const texte = 'Végé';
  doc.font('Sans-Bold').fontSize(Math.max(9, hauteur - 4));
  const largeurTexte = doc.widthOfString(texte);
  const largeur = 8 + hauteur - 2 + 4 + largeurTexte + 8;
  doc.save();
  doc.roundedRect(x, y, largeur, hauteur, hauteur / 2).fill('#128A3C');
  dessinerFeuilleBlanche(doc, x + 6, y + 2, hauteur - 4);
  doc.fillColor('#FFFFFF').font('Sans-Bold').fontSize(Math.max(9, hauteur - 5));
  doc.text(texte, x + hauteur + 4, y + (hauteur - Math.max(9, hauteur - 5)) / 2 - 0.5, {
    lineBreak: false,
  });
  doc.restore();
  return largeur;
}

function ecrireTitreRecette(doc, recette, options = {}) {
  const taille = options.taille ?? 11;
  const police = options.police ?? 'Sans-Bold';
  doc.font(police).fontSize(taille).fillColor(options.couleur ?? COULEURS.encre);
  if (recette.vegetarien !== true) {
    doc.text(recette.titre, { width: doc.page.width - 96 });
    return;
  }
  const hauteurPastille = Math.max(14, taille + 2);
  doc.font('Sans-Bold').fontSize(Math.max(9, hauteurPastille - 4));
  const largeurPastille = 8 + hauteurPastille - 2 + 4 + doc.widthOfString('Végé') + 8;
  doc.font(police).fontSize(taille).fillColor(options.couleur ?? COULEURS.encre);
  const y = doc.y;
  const largeurTitreMax = doc.page.width - 96 - largeurPastille - 8;
  doc.text(recette.titre, 48, y, { width: largeurTitreMax });
  const finTitre = Math.min(doc.widthOfString(recette.titre), largeurTitreMax);
  dessinerPastilleVege(doc, 48 + finTitre + 8, y - 1, hauteurPastille);
  doc.x = 48;
  doc.y = Math.max(doc.y, y + Math.max(taille, hauteurPastille) + 4);
}

function titreSection(doc, texte) {
  assurerPlace(doc, 28);
  doc.moveDown(0.4);
  doc.font('Serif-Bold').fontSize(13).fillColor(COULEURS.sapin).text(texte);
  doc.moveDown(0.25);
}

function paragraphe(doc, texte, options = {}) {
  doc
    .font(options.italique ? 'Sans-Italic' : options.gras ? 'Sans-Bold' : 'Sans')
    .fontSize(options.taille ?? 10)
    .fillColor(options.couleur ?? COULEURS.encre);
  doc.text(texte, { width: doc.page.width - 96 });
}

function ecrirePdf(doc, chemin) {
  return new Promise((resolve, reject) => {
    const flux = createWriteStream(chemin);
    doc.pipe(flux);
    flux.on('finish', resolve);
    flux.on('error', reject);
    doc.end();
  });
}

function preparerDoc(doc) {
  doc.on('pageAdded', () => dessinerChrome(doc));
  dessinerChrome(doc);
}

function ligneIngredient(ingredient) {
  const quantite = ingredient.quantite || '';
  const nom = ingredient.nom || '';
  let ligne = /^au goût$/i.test(quantite)
    ? `${nom}, au goût`
    : /^\d+$/.test(quantite)
      ? `${quantite} ${nom}`
      : `${quantite} de ${nom}`;
  const magasin = ingredient.special?.magasin || ingredient.special?.epicerie;
  if (magasin) {
    ligne += ` — en spécial chez ${magasin}, ${ingredient.special.prix}`;
    if (ingredient.special.prix_regulier) ligne += ` (rég. ${ingredient.special.prix_regulier})`;
  }
  return ligne;
}

function ecrireCarte(doc, recette) {
  assurerPlace(doc, 48);
  const badges = [libelleType(recette.type), `${recette.temps} min`, 'Pour 2'];
  if (recette.complete) badges.push('Recette de Paul');
  if (recette.exemple) badges.push('EXEMPLE');
  ecrireTitreRecette(doc, recette, { taille: 11 });
  paragraphe(doc, badges.join('  ·  '), { taille: 8, couleur: COULEURS.doux });
  paragraphe(doc, recette.phrase, { italique: true, taille: 9 });
  for (const item of recette.ingredients_en_special ?? []) {
    let ligne = `•  ${item.item} — ${item.magasin}, ${item.prix}`;
    if (item.prix_regulier) ligne += ` (rég. ${item.prix_regulier})`;
    paragraphe(doc, ligne, { taille: 8 });
  }
  if (recette.complete) {
    paragraphe(doc, 'Recette originale publiée au complet plus bas.', { taille: 8, couleur: COULEURS.sapin });
  } else if (recette.url) {
    paragraphe(doc, `Voir la recette complète : ${recette.url}`, { taille: 8, couleur: COULEURS.sapin });
  }
  doc.moveDown(0.25);
}

function ecrireOriginale(doc, recette) {
  assurerPlace(doc, 60);
  assurerPlace(doc, 28);
  doc.moveDown(0.4);
  ecrireTitreRecette(doc, recette, { taille: 13, police: 'Serif-Bold', couleur: COULEURS.sapin });
  doc.moveDown(0.25);
  paragraphe(doc, 'Recette de Paul', { gras: true, taille: 9, couleur: COULEURS.sapin });
  paragraphe(doc, recette.phrase, { italique: true, taille: 9 });
  const resume = texteResumeSpecial(recette);
  if (resume) paragraphe(doc, resume, { taille: 8 });
  const { cout, economie } = economiesRecette(recette);
  if (cout) paragraphe(doc, `Coût estimé pour deux : ${formatArgent(cout.montant)} (${cout.etiquette})`, { taille: 8 });
  if (economie) {
    paragraphe(doc, `Économie estimée : ${formatArgent(economie.montant)} (${economie.etiquette})`, { taille: 8 });
  }
  paragraphe(doc, 'Ingrédients', { gras: true, taille: 9 });
  for (const ingredient of recette.ingredients) {
    paragraphe(doc, `•  ${ligneIngredient(ingredient)}`, { taille: 8 });
  }
  paragraphe(doc, 'Préparation', { gras: true, taille: 9 });
  recette.etapes.forEach((etape, index) => {
    paragraphe(doc, `${index + 1}. ${etape}`, { taille: 8 });
  });
  if (recette.reutilisation) {
    paragraphe(doc, `Astuce anti-gaspillage : ${recette.reutilisation}`, { taille: 8 });
  }
}

async function imagePourPdf(photo) {
  const fichier = await resoudrePhoto(photo);
  if (!fichier) return null;
  if (fichier.toLowerCase().endsWith('.jpg') || fichier.toLowerCase().endsWith('.jpeg')) return fichier;
  const cible = path.join('/tmp', `paul-pdf-${path.basename(fichier)}.jpg`);
  try {
    await execFileAsync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', fichier, cible]);
    return cible;
  } catch {
    return null;
  }
}

function piedRecette(doc) {
  const x = doc.x;
  const y = doc.y;
  const bas = doc.page.margins.bottom;
  doc.page.margins.bottom = 0;
  doc.rect(0, doc.page.height - 52, doc.page.width, 52).fill('#FFFFFF');
  doc
    .font('Sans')
    .fontSize(7.5)
    .fillColor(COULEURS.doux)
    .text(MENTION_PRIX, 48, doc.page.height - 40, {
      width: doc.page.width - 96,
      align: 'center',
      lineBreak: false,
    });
  doc
    .font('Sans')
    .fontSize(8)
    .fillColor(COULEURS.doux)
    .text(`${NOM_BLOGUE}  ·  ${URL_SITE}`, 48, doc.page.height - 26, {
      width: doc.page.width - 96,
      align: 'center',
      lineBreak: false,
    });
  doc.page.margins.bottom = bas;
  doc.x = x;
  doc.y = y;
}

async function pdfRecette(recette, billet) {
  const doc = creerDoc(`${recette.titre} — ${NOM_BLOGUE}`);
  const chemin = path.join(DIST, 'pdf', billet.date, `${recette.slug}.pdf`);
  await mkdir(path.dirname(chemin), { recursive: true });

  dessinerChrome(doc);
  piedRecette(doc);

  if (billet.exemple) {
    paragraphe(doc, 'EXEMPLE — recette originale de démonstration.', { taille: 9, couleur: COULEURS.tomate });
  }

  const image = await imagePourPdf(recette.photo);
  const largeur = doc.page.width - 96;
  const hauteurPhoto = 210;
  if (image) {
    try {
      doc.image(image, 48, doc.y, { width: largeur, height: hauteurPhoto });
      doc.y += hauteurPhoto + 4;
    } catch {
      doc.rect(48, doc.y, largeur, 120).fill(COULEURS.sapin);
      doc.y += 128;
    }
  } else {
    const y = doc.y;
    doc.rect(48, y, largeur, 120).fill(COULEURS.sapin);
    doc.fillColor('#F4D594').font('Serif-Bold').fontSize(14).text(NOM_BLOGUE, 48, y + 50, {
      width: largeur,
      align: 'center',
    });
    doc.y = y + 128;
  }
  paragraphe(doc, LEGENDE_PHOTO, { taille: 8, couleur: COULEURS.doux });
  doc.moveDown(0.3);

  ecrireTitreRecette(doc, recette, { taille: 16, police: 'Serif-Bold' });
  paragraphe(doc, `Recette de Paul  ·  ${recette.temps} min  ·  Pour 2`, { taille: 10, couleur: COULEURS.doux });
  doc.moveDown(0.2);
  paragraphe(doc, `Note de Paul : ${recette.phrase}`, { italique: true, taille: 10 });

  titreSection(doc, 'Ingrédients');
  for (const ingredient of recette.ingredients) {
    paragraphe(doc, `•  ${ligneIngredient(ingredient)}`, { taille: 9 });
  }

  titreSection(doc, 'Préparation');
  recette.etapes.forEach((etape, index) => {
    paragraphe(doc, `${index + 1}. ${etape}`, { taille: 9 });
  });

  await ecrirePdf(doc, chemin);
}

async function pdfBillet(billet) {
  const doc = creerDoc(`${billet.titre} — ${NOM_BLOGUE}`);
  const chemin = path.join(DIST, 'pdf', 'billets', `${billet.date}.pdf`);
  await mkdir(path.dirname(chemin), { recursive: true });
  preparerDoc(doc);

  if (billet.exemple) {
    paragraphe(doc, 'EXEMPLE — contenu de démonstration, prix fictifs.', { taille: 9, couleur: COULEURS.tomate });
  }
  doc.font('Serif-Bold').fontSize(16).fillColor(COULEURS.encre).text(billet.titre);
  paragraphe(doc, formaterDateLongue(billet.date), { taille: 9, couleur: COULEURS.doux });
  const validite = libelleValidite(billet);
  if (validite) paragraphe(doc, validite, { taille: 9, couleur: COULEURS.doux });
  doc.moveDown(0.3);
  paragraphe(doc, billet.intro, { taille: 10 });

  if (billet.rabais_visibles !== false) {
    titreSection(doc, 'Les trouvailles en spécial');
    const deals = new Set(billet.meilleurs_deals ?? []);
    for (const groupe of trouvaillesParEpicerie(billet.trouvailles)) {
      assurerPlace(doc, 24);
      doc.font('Sans-Bold').fontSize(11).fillColor(COULEURS.sapin).text(groupe.epicerie);
      for (const item of groupe.items) {
        assurerPlace(doc, 40);
        const extra = deals.has(item.id) ? '  ·  Meilleur deal' : '';
        paragraphe(doc, `${item.produit} — ${item.prix}${extra}`, { taille: 10 });
        const details = [];
        if (item.format) details.push(`Format : ${item.format}`);
        if (item.prix_regulier) details.push(`Prix régulier : ${item.prix_regulier}`);
        if (details.length) paragraphe(doc, details.join('  ·  '), { taille: 8, couleur: COULEURS.doux });
        if (item.pourquoi_jaime) {
          paragraphe(doc, `Pourquoi j'aime : ${item.pourquoi_jaime}`, { italique: true, taille: 9 });
        }
        doc.moveDown(0.15);
      }
    }

    const total = totalEconomiesCirculaire(billet.trouvailles);
    if (total) {
      titreSection(doc, 'Les économies de la semaine');
      for (const item of meilleursRabaisParEpicerie(billet.trouvailles)) {
        paragraphe(
          doc,
          `${item.trouvaille.epicerie} : ${item.trouvaille.produit} — ${item.trouvaille.prix} (rég. ${item.trouvaille.prix_regulier})`,
          { taille: 9 },
        );
      }
      paragraphe(
        doc,
        `Somme des écarts relevés : ${formatArgent(total.montant)} (${total.etiquette}).`,
        { taille: 9 },
      );
    } else {
      titreSection(doc, 'Mes trouvailles phares');
      paragraphe(doc, "Aucun prix régulier n'était indiqué : aucun montant d'économie n'est affiché.", { taille: 9 });
    }

    titreSection(doc, "Liste d'épicerie, par magasin");
    for (const groupe of listeEpicerieParMagasin(billet)) {
      doc.font('Sans-Bold').fontSize(10).fillColor(COULEURS.encre).text(groupe.epicerie);
      for (const article of groupe.articles) {
        paragraphe(doc, `•  ${article.nom} — ${article.prix}  ·  ${article.recette}`, { taille: 8 });
      }
    }
  }

  titreSection(doc, 'Les cartes de la semaine');
  for (const recette of billet.recettes) ecrireCarte(doc, recette);

  const originales = billet.recettes.filter((recette) => recette.complete);
  if (originales.length) {
    titreSection(doc, 'Les recettes originales de Paul');
    for (const recette of originales) ecrireOriginale(doc, recette);
  }

  await ecrirePdf(doc, chemin);
}

async function main() {
  const billets = await lireBilletsPublies();
  await mkdir(path.join(DIST, 'pdf', 'billets'), { recursive: true });

  for (const billet of billets) {
    await pdfBillet(billet);
    for (const recette of billet.recettes.filter((item) => item.complete)) {
      await pdfRecette(recette, billet);
    }
  }

  console.log(`PDF générés pour ${billets.length} billet(s).`);
}

main().catch((erreur) => {
  console.error(erreur);
  process.exit(1);
});
