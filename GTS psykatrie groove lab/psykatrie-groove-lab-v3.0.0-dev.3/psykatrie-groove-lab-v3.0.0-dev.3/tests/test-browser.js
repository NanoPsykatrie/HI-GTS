#!/usr/bin/env node
'use strict';
/* Test de fumée navigateur (OPTIONNEL, nécessite Playwright : `npm i -D playwright`).
   Vérifie sur index.html ouvert en file:// : aucune erreur JS, pas de débordement horizontal, clic sur un pas,
   morph, et téléchargement réel du zip MIDI et du projet JSON via le shim.
   Les erreurs réseau vers Google Fonts sont ignorées (hors ligne). */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1100, height: 1500 } });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(String(e)));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const page = process.argv[2] || 'index.html';
  await p.goto('file://' + path.resolve(__dirname, '..', page)); await p.waitForTimeout(500);
  await p.click('#seq .trk[data-id=acid] .cell:nth-child(7)');
  await p.click('#derive'); await p.evaluate(() => { const m = document.getElementById('morph'); m.value = 60; m.dispatchEvent(new Event('input')); });
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pgl-'));
  const dl = async sel => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(sel)]); const f = path.join(dir, d.suggestedFilename()); await d.saveAs(f); return f; };
  const zip = await dl('#expMid'), json = await dl('#expJson');
  console.log('titre            :', await p.title());
  console.log('débordement px   :', overflow);
  console.log('zip              :', path.basename(zip), fs.statSync(zip).size, 'octets');
  console.log('projet           :', path.basename(json), JSON.parse(fs.readFileSync(json, 'utf8')).v === 1 ? 'JSON valide v1' : 'INVALIDE');
  console.log('message UI       :', await p.textContent('#msg'));
  console.log('erreurs JS       :', errs.length ? errs : 'aucune');
  console.log('dossier de sortie:', dir);
  await b.close(); process.exit(errs.length || overflow ? 1 : 0);
})();
