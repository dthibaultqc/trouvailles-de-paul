import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import test from 'node:test';
import assert from 'node:assert/strict';

const execFileAsync = promisify(execFile);

const LOGOS = [
  ['public/logos/iga.svg', '#E2131F'],
  ['public/logos/maxi.svg', '#FCE200'],
  ['public/logos/superc.svg', '#ffd300'],
  ['public/logos/metro.svg', '#d81e05'],
];

test('les logos officiels des épiceries sont des SVG locaux aux couleurs de la marque', async () => {
  for (const [chemin, couleur] of LOGOS) {
    const svg = await readFile(chemin, 'utf8');
    assert.match(svg, /<svg[\s>]/);
    assert.match(svg, new RegExp(couleur, 'i'));
    assert.doesNotMatch(svg, /favicon/i);
    assert.doesNotMatch(svg, /currentColor|mix-blend|filter:|invert\(/i);
    assert.doesNotMatch(svg, /fill="white"/i);
  }
  const css = await readFile('src/styles/global.css', 'utf8');
  assert.match(css, /\.store-tab \{[\s\S]*?background: #FFFFFF;/);
  assert.match(css, /\.store-tab-maxi \{[\s\S]*?background: #111111;/);
  assert.match(css, /\.store-tab-super-c \{[\s\S]*?background: #d81e05;/);
  assert.match(css, /\.store-tab \{[\s\S]*?color-scheme: only light;/);
  assert.match(css, /\.store-tab img \{[\s\S]*?color-scheme: only light;/);
  assert.doesNotMatch(css, /prefers-color-scheme/);
});

test('le billet courant affiche des onglets de rabais, le PDF et les archives restent inchangés', async () => {
  await execFileAsync('npm', ['run', 'build'], { cwd: process.cwd(), timeout: 120000 });
  const courant = await readFile('dist/billets/2027-01-02/index.html', 'utf8');
  assert.match(courant, /role="tablist"/);
  assert.match(courant, /aria-label="Rabais par épicerie"/);
  assert.match(courant, /src="\/logos\/iga\.svg"/);
  assert.match(courant, /src="\/logos\/maxi\.svg"/);
  assert.match(courant, /src="\/logos\/superc\.svg"/);
  assert.match(courant, /src="\/logos\/metro\.svg"/);
  assert.match(courant, /alt="IGA"/);
  assert.match(courant, /alt="Maxi"/);
  assert.match(courant, /alt="Super C"/);
  assert.match(courant, /alt="Metro"/);
  assert.match(courant, /role="tab"/);
  assert.match(courant, /role="tabpanel"/);
  const iga = courant.indexOf('alt="IGA"');
  const maxi = courant.indexOf('alt="Maxi"');
  const superc = courant.indexOf('alt="Super C"');
  const metro = courant.indexOf('alt="Metro"');
  assert.ok(iga < maxi && maxi < superc && superc < metro);

  const archives = await readFile('dist/archives/index.html', 'utf8');
  assert.doesNotMatch(archives, /role="tablist"/);

  const { stdout: pdf } = await execFileAsync('pdftotext', ['-layout', 'dist/pdf/billets/2027-01-02.pdf', '-']);
  assert.match(pdf, /IGA/);
  assert.match(pdf, /Maxi/);
  assert.match(pdf, /Super C/);
  assert.match(pdf, /Metro/);
  assert.doesNotMatch(pdf, /role="tablist"/);
});
