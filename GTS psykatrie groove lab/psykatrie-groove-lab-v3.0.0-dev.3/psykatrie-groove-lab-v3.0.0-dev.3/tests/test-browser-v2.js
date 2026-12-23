#!/usr/bin/env node
'use strict';
/* Test de fumée navigateur v2 (OPTIONNEL, Playwright) : `node tests/test-browser-v2.js`
   Parcours : chargement, changement de style Acidcore puis Tribe, macros, annuler/rétablir, évolution en lecture
   (le son interne n'est pas vérifié), export « Cycle exact » avec vrai téléchargement. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), errs = [];
  const ctx = await b.newContext({ acceptDownloads: true, viewport: { width: 1100, height: 1600 } });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(String(e)));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '..', process.argv[2] || 'index.html')); await p.waitForTimeout(500);
  const out = {};
  await p.selectOption('#style', 'tribe'); await p.waitForTimeout(150);
  out.tribeLens = await p.evaluate(() => S.tracks.map(t => t.id + ':' + t.len).join(' '));
  out.tribeCycle = await p.textContent('#cycleInfo');
  await p.evaluate(() => { const e = document.getElementById('cCplx'); e.value = 100; e.dispatchEvent(new Event('change')); });
  out.cplx = await p.evaluate(() => S.char.cplx);
  await p.click('#undo'); out.afterUndo = await p.evaluate(() => S.char.cplx);
  await p.click('#redo'); out.afterRedo = await p.evaluate(() => S.char.cplx);
  await p.selectOption('#style', 'core'); out.coreScale = await p.evaluate(() => S.scale + ' / acid ' + S.tracks[4].len);
  await p.check('#evoOn'); await p.selectOption('#evoBars', '1');
  await p.click('#play'); await p.waitForTimeout(400);
  out.capEvoEnabled = await p.evaluate(() => !document.getElementById('capEvo').disabled);
  await p.click('#play'); await p.waitForTimeout(100);
  await p.selectOption('#bars', 'cycle');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pgl2-'));
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('#expMid')]);
  const f = path.join(dir, d.suggestedFilename()); await d.saveAs(f);
  out.zip = path.basename(f) + ' ' + fs.statSync(f).size + ' o'; out.msg = await p.textContent('#msg');
  out.overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await p.screenshot({ path: path.join(dir, 'v2.png'), fullPage: true });
  console.log(JSON.stringify(out, null, 1)); console.log('erreurs JS :', errs.length ? errs : 'aucune'); console.log('dossier :', dir);
  await b.close(); process.exit(errs.length ? 1 : 0);
})();
