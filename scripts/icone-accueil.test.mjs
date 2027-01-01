import { readFile } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';

function taillePng(buffer) {
  assert.equal(buffer.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  return {
    largeur: buffer.readUInt32BE(16),
    hauteur: buffer.readUInt32BE(20),
    couleur: buffer[25],
  };
}

const ICONES = [
  ['public/apple-touch-icon.png', 180],
  ['public/apple-touch-icon-167x167.png', 167],
  ['public/apple-touch-icon-152x152.png', 152],
  ['public/icon-192.png', 192],
  ['public/icon-512.png', 512],
];

test('les icônes d’écran d’accueil sont opaques et à la bonne taille', async () => {
  for (const [chemin, taille] of ICONES) {
    const png = taillePng(await readFile(chemin));
    assert.equal(png.largeur, taille, chemin);
    assert.equal(png.hauteur, taille, chemin);
    assert.equal(png.couleur, 2, `${chemin} doit être en RVB opaque, sans transparence`);
  }
});

test('le manifeste et l’en-tête utilisent le titre court À la bouffe', async () => {
  const manifeste = JSON.parse(await readFile('public/site.webmanifest', 'utf8'));
  assert.equal(manifeste.name, 'Les trouvailles de Paul');
  assert.equal(manifeste.short_name, 'À la bouffe');
  assert.equal(manifeste.theme_color, '#133A2A');
  assert.deepEqual(
    manifeste.icons.map((icone) => icone.sizes),
    ['192x192', '512x512'],
  );

  const base = await readFile('src/layouts/Base.astro', 'utf8');
  assert.match(base, /<link rel="icon" href="\/avatar-paul\.png" \/>/);
  assert.match(base, /apple-touch-icon" sizes="180x180" href="\/apple-touch-icon\.png"/);
  assert.match(base, /apple-touch-icon" sizes="167x167"/);
  assert.match(base, /apple-touch-icon" sizes="152x152"/);
  assert.match(base, /apple-mobile-web-app-title" content="À la bouffe"/);
  assert.match(base, /rel="manifest" href="\/site\.webmanifest"/);
});
