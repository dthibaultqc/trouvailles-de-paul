import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import test from 'node:test';
import assert from 'node:assert/strict';

const execFileAsync = promisify(execFile);

test('la page À propos remplit l’encadré et pointe vers le dernier billet', async () => {
  await execFileAsync('npm', ['run', 'build'], { cwd: process.cwd(), timeout: 120000 });
  const html = await readFile('dist/a-propos/index.html', 'utf8');
  assert.match(html, /Le cuisinier du jeudi/);
  assert.doesNotMatch(html, /Le cuisinier du samedi/);
  assert.match(html, /Allô, moi c'est Paul/);
  assert.match(html, /En bref/);
  assert.match(html, /Nouveau billet chaque jeudi à 10 h/);
  assert.match(html, /Une douzaine de recettes pour deux par semaine/);
  assert.match(html, /Rabais d(?:'|&#39;)IGA, Maxi, Super C et Metro/);
  assert.match(html, /Les archives restent consultables/);
  assert.match(html, /Épiceries suivies dans Lanaudière/);
  assert.match(html, /href="\/billets\/2027-01-02"/);
  assert.match(html, /Voir le dernier billet/);
  assert.match(html, /width="128"/);
});
