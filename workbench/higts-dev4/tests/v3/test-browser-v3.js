#!/usr/bin/env node
'use strict';
/* V3 — tests navigateur (Playwright + Chromium) : `NODE_PATH=$(npm root -g) node tests/v3/test-browser-v3.js [index.html]`
   Parcours réel de l'interface : bascule V2/V3 sans perte, Gen individuel, Recomposer, Recoordonner, forces de relations, Lock/Mute,
   sauvegarde/chargement V3, autosave, comparaison V2/V3, export compatible V2, lecture, verrouillage pendant l'évolution, mise en page 400 px.
   LIMITE : Chromium headless uniquement ; aucune écoute ; pas de MIDI matériel. Capture d'écran écrite dans /tmp/gts3-shots. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const URL = 'file://' + path.resolve(__dirname, '../..', process.argv[2] || 'index.html');
let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
const J = o => JSON.stringify(o);
(async () => {
  fs.mkdirSync('/tmp/gts3-shots', { recursive: true });
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1100, height: 900 } }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/fonts\.|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(URL); await p.waitForTimeout(300);
  const ev = (f, a) => p.evaluate(f, a);
  const tracksJ = () => ev(() => JSON.stringify(S.tracks)), tr1 = id => ev(i => JSON.stringify(S.tracks.find(t => t.id === i)), id);
  await ev(() => { window.__saved = []; window.saveFile = (name, data, note) => { window.__saved.push({ name, data, note }); }; });

  console.log('== B1 démarrage et mode V2');
  ok(await ev(() => !document.getElementById('v3panel').hidden && !!document.getElementById('v3toggle')), 'panneau V3 présent et visible');
  ok(await ev(() => S.genVersion !== 3 && document.getElementById('v3toggle').getAttribute('aria-pressed') === 'false'), 'mode V2 par défaut');
  await ev(() => { S.seed = 303; applyStyle(S, 'hardtek'); generateAll(S); refreshControls(); syncAll(); });
  // Gen en mode V2 ≡ V2 pur
  const expect = await ev(() => { const t = tr(S, 'hat'); const c = JSON.parse(JSON.stringify(S)); const tc = tr(c, 'hat'); return JSON.stringify(genTrack(c, tc, trackRng(c, tc, c.gen + 1))); });
  await p.locator('.trk[data-id="hat"] button:text("Gen")').click();
  ok(J(await ev(() => S.tracks.find(t => t.id === 'hat').steps)) === expect, 'mode V2 : « Gen » produit exactement la sortie du générateur V2 (graine V2)');
  await p.locator('#genall').click(); ok(await ev(() => S.genVersion !== 3 && S.tracks.every(t => !t.steps.some(s => s.on === undefined))), 'mode V2 : « Tout générer » inchangé');

  console.log('== B2 bascule V3 sans perte et réversible');
  await ev(() => { S.seed = 303; refreshControls(); }); await p.locator('#seed').fill('303'); await p.locator('#seed').dispatchEvent('change');
  const before = await tracksJ();
  await p.locator('#v3toggle').click();
  ok(await ev(() => S.genVersion === 3 && !!S.dna && S.dna.grammar === 'hardtek'), 'bascule : genVersion 3 + DNA préréglage Hardtek');
  ok(await tracksJ() === before, 'bascule V2→V3 : AUCUNE piste modifiée (sans perte)');
  await p.locator('#undo').click(); ok(await ev(() => S.genVersion !== 3) && await tracksJ() === before, 'Annuler : retour au mode V2, pistes identiques');
  await p.locator('#v3toggle').click(); await p.locator('#v3toggle').click(); ok(await ev(() => S.genVersion === 2 && !!S.dna), 'retour V3→V2 explicite : DNA conservé en mémoire'); await p.locator('#v3toggle').click();

  console.log('== B3 Gen individuel, Recomposer, déterminisme');
  const all0 = JSON.parse(await tracksJ());
  await p.locator('.trk[data-id="hat"] button:text("Gen")').click();
  const after = JSON.parse(await tracksJ());
  ok(after.filter(t => t.id !== 'hat').every((t, i) => J(t) === J(all0.filter(x => x.id !== 'hat')[i])), 'Gen hat (V3) : les 5 autres pistes sont octet pour octet identiques');
  ok(J(after.find(t => t.id === 'hat').steps) !== J(all0.find(t => t.id === 'hat').steps), 'Gen hat (V3) : le hat change');
  await p.locator('#v3comp').click(); const c1 = await tracksJ(); await p.locator('#v3comp').click(); const c2 = await tracksJ();
  ok(c1 === c2, 'Recomposer deux fois avec la même graine : résultat identique (déterminisme dans l\'interface)');
  ok(await ev(() => ['kick', 'clap', 'hat'].every(i => S.tracks.find(t => t.id === i).len === 32) && S.tracks.find(t => t.id === 'perc').len === 16), 'KICK/CLAP/HAT sur 32 pas, PERC garde sa longueur V2 (polymétrie)');
  ok(await ev(() => document.querySelectorAll('#v3rels .v3rel').length === 4), '4 relations affichées avec leur compteur de collisions');
  ok(await ev(() => /relation kick>hat:avoid/.test(document.getElementById('v3rep').textContent)), 'rapport de composition rempli');
  await p.locator('#genall').click(); const gnew = await tracksJ(); ok(gnew !== c2 && await ev(() => S.genVersion === 3), '« Tout générer » (nouvelle graine) compose en V3 et change le résultat');

  console.log('== B4 relations : force, recoordonner');
  await p.locator('#v3comp').click(); const base = await tracksJ();
  await ev(() => { const r = document.querySelector('#v3rels .v3rel:nth-child(3) input'); r.value = 0; r.dispatchEvent(new Event('change')); });
  ok(await ev(() => S.dna.relations[2].strength === 0) && await tracksJ() === base, 'curseur de relation à 0 % : DNA mis à jour, pistes NON modifiées');
  ok(await ev(() => /libre/.test(document.querySelector('#v3rels .v3rel:nth-child(3) .sc').textContent)), 'la relation à 0 % est affichée « libre »');
  await ev(() => { const r = document.querySelector('#v3rels .v3rel:nth-child(3) input'); r.value = 100; r.dispatchEvent(new Event('change')); });
  await ev(() => { const k = S.tracks.find(t => t.id === 'kick'), hh = S.tracks.find(t => t.id === 'hat'); k.steps.forEach((s, i) => { if (s.on && i % 4) { hh.steps[i].on = 1; hh.steps[i].v = 60; } }); syncAll(); v3Sync(); });
  const viol = () => ev(() => GTS3.analyze(S).relations.find(r => r.key === 'kick>hat:avoid').violations);
  const v0 = await viol(); await p.locator('#v3reco').click(); const v1 = await viol();
  ok(v0 > 0 ? v1 < v0 : true, 'Recoordonner : collisions kick/hat ' + v0 + ' → ' + v1);
  ok(await ev(() => /Recoordonner/.test(document.getElementById('msg').textContent)), 'message de retour affiché');
  await p.locator('#undo').click(); ok(await viol() === v0, 'Annuler après Recoordonner restaure l\'état saboté');

  console.log('== B5 Lock / Mute');
  await p.locator('#v3comp').click();
  await p.locator('.trk[data-id="hat"] button:text("Lock")').click(); const hatLocked = await tr1('hat');
  await p.locator('#v3comp').click(); ok(await tr1('hat') === hatLocked, 'Recomposer : piste HAT verrouillée octet pour octet identique');
  await p.locator('#v3reco').click(); ok(await tr1('hat') === hatLocked, 'Recoordonner : piste HAT verrouillée jamais modifiée');
  await p.locator('.trk[data-id="hat"] button:text("Lock")').click();
  const hatPlain = await ev(() => { const c = JSON.parse(JSON.stringify(S)); return JSON.stringify(GTS3.compose(c, { mode: 'one', role: 'hat', salt: 99 }).tracks); });
  await p.locator('.trk[data-id="kick"] button:text("Mute")').click();
  const hatMuted = await ev(() => { const c = JSON.parse(JSON.stringify(S)); return JSON.stringify(GTS3.compose(c, { mode: 'one', role: 'hat', salt: 99 }).tracks); });
  ok(hatPlain === hatMuted, 'Mute du KICK : le HAT composé reste identique (la piste muette reste dans le contexte)'); await p.locator('.trk[data-id="kick"] button:text("Mute")').click();

  console.log('== B6 sauvegarde / chargement / autosave');
  await p.locator('#expJson').click(); const saved = await ev(() => window.__saved.pop());
  const file = JSON.parse(saved.data); ok(file.v === 3 && file.genVersion === 3 && file.dna.grammar === 'hardtek' && !!file.v3, 'Sauver le projet : fichier v:3 avec genVersion, DNA, v3{…}');
  const now = await tracksJ();
  await p.locator('#v3toggle').click(); await p.locator('#genall').click();
  await p.locator('#loadJson').setInputFiles({ name: 'p.json', mimeType: 'application/json', buffer: Buffer.from(saved.data) }); await p.waitForTimeout(250);
  ok(await ev(() => S.genVersion === 3 && !!S.dna) && await tracksJ() === now, 'Charger le fichier V3 : mode V3, DNA et pistes restaurés à l\'identique');
  ok(await ev(() => /Projet chargé/.test(document.getElementById('msg').textContent) && !/correction/.test(document.getElementById('msg').textContent)), 'chargement sans correction automatique');
  await p.waitForTimeout(600); await p.reload(); await p.waitForTimeout(400);
  ok(await ev(() => S.genVersion === 3 && !!S.dna && document.getElementById('v3toggle').getAttribute('aria-pressed') === 'true') && await tracksJ() === now, 'Autosave : après rechargement de la page, le mode V3, le DNA et les pistes sont restaurés');
  await ev(() => { window.__saved = []; window.saveFile = (name, data) => { window.__saved.push({ name, data }); }; });
  await p.locator('#v3exp').click(); const ex = JSON.parse(await ev(() => window.__saved.pop().data));
  ok(ex.v === 2 && !('dna' in ex) && !('genVersion' in ex), 'Exporter compatible V2 : v:2 sans DNA ni genVersion');
  ok(await ev(e => sanitizeState(e).ok && sanitizeState(e).notes.length === 0, ex), 'ce fichier est accepté tel quel par sanitizeState V2.2 (aucune note)');
  const v2file = await ev(() => { const c = newState(); return JSON.stringify(c); });
  await p.locator('#loadJson').setInputFiles({ name: 'v2.json', mimeType: 'application/json', buffer: Buffer.from(v2file) }); await p.waitForTimeout(250);
  ok(await ev(() => S.genVersion !== 3), 'charger un projet V2 : mode V2, aucun DNA imposé');
  await p.locator('#loadJson').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"v":4,"tracks":[]}') }); await p.waitForTimeout(250);
  ok(await ev(() => /refusé/.test(document.getElementById('msg').textContent) && /v4|inconnu/.test(document.getElementById('msg').textContent)), 'fichier de format inconnu (v:4) : refus explicite, rien modifié');

  console.log('== B7 comparaison V2/V3 et lecture');
  await p.locator('#v3toggle').click(); await p.locator('#v3comp').click();
  await p.locator('#v3cmp').click();
  ok(await ev(() => !!S.A && !!S.B && S.morph === 0), 'Comparer : A (V2) et B (V3) capturés, position 0 %');
  const m0 = await ev(() => { const hatA = JSON.stringify(S.A.tracks.find(t => t.id === 'hat').steps), hatNow = JSON.stringify(S.tracks.find(t => t.id === 'hat').steps); return hatA === hatNow; });
  ok(m0, 'position 0 % = génération V2'); await p.locator('#mq button:text("100 %")').click();
  ok(await ev(() => JSON.stringify(S.tracks.find(t => t.id === 'hat').steps) === JSON.stringify(S.B.tracks.find(t => t.id === 'hat').steps)), 'position 100 % = génération V3');
  await ev(() => { startPlay(); }); await p.waitForTimeout(400); ok(await ev(() => playing), 'lecture d\'un projet V3 (32/32/32/16/16/32) : démarre'); await ev(() => { stopPlay(); });
  await ev(() => { S.evo.on = 1; startPlay(); }); await p.waitForTimeout(300);
  const lockedBefore = await tracksJ(); await p.locator('#v3comp').click({ force: true }).catch(() => {});
  ok(await tracksJ() === lockedBefore, 'pendant une lecture avec évolution : « Recomposer » est bloqué (la base n\'est pas modifiée en silence)');
  ok(await ev(() => /verrouillé/.test(document.getElementById('msg').textContent)), 'message explicite de verrouillage'); await ev(() => { stopPlay(); S.evo.on = 0; });

  console.log('== B8 mise en page');
  await p.screenshot({ path: '/tmp/gts3-shots/desktop.png', fullPage: true });
  await p.setViewportSize({ width: 400, height: 900 }); await p.waitForTimeout(200);
  ok(await ev(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'largeur 400 px : pas de défilement horizontal de la page');
  await p.locator('#v3panel').screenshot({ path: '/tmp/gts3-shots/panel-400.png' });
  ok(errs.length === 0, 'erreurs JS : ' + (errs.length ? errs.slice(0, 3).join(' | ') : 'aucune'));
  await b.close();
  console.log(fail ? fail + ' échec(s) sur ' + n : 'tout est vert (' + n + ')'); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('ERREUR  ' + e.stack); process.exit(2); });
