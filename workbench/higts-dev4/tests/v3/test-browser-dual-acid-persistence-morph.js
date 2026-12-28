#!/usr/bin/env node
'use strict';
/* Dual Acid : persistance runtime (pas seulement JSON) et commandes MORPH A/B réelles de l'interface. Niveau L1. */
const { chromium } = require('playwright');
const path = require('path');
let fail = 0;
const ok = (v, label, extra) => { if (v) console.log('ok     ' + label); else { fail++; console.error('ÉCHEC  ' + label + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 500) : '')); } };
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 2200 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts\.g|net::/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  async function hooks() {
    await page.evaluate(() => {
      window.__v2 = []; window.__v3 = [];
      const o = tickEvents; tickEvents = function (S_, P, B, tk) { const r = o(S_, P, B, tk); r.forEach(e => { if (e.id === 'acid') window.__v2.push({ tk, note: e.note }); }); return r; };
      if (!window.__poll) window.__poll = setInterval(() => {
        const c = typeof V3DUAL !== 'undefined' && V3DUAL.manager && V3DUAL.manager.current;
        if (c && !c.__hooked) { c.__hooked = true; const pt = c.processTick;
          c.processTick = function (...a) { const r = pt.apply(this, a); (r && r.events || []).forEach(e => window.__v3.push({ tk: a[1], inst: e.instrumentId, note: e.note })); return r; }; }
      }, 5);
    });
  }
  async function fresh() { await page.goto(URL); await page.evaluate(() => localStorage.clear()); await page.goto(URL); await page.waitForSelector('#v3dualacid'); await hooks(); }
  const play = async () => { await page.click('#play'); await page.waitForTimeout(900); };
  const stop = async () => { await page.click('#play'); await page.waitForTimeout(200); };
  const clear = () => page.evaluate(() => { window.__v2.length = 0; window.__v3.length = 0; });
  const projSame = () => page.evaluate(() => S.v3tracks.every(t => v3DualSamePattern(t.pattern, v3DualSourcePattern({ demo: false }))));
  /* événements planifiés (steps p=100) : V3 (2 instances) = grille, sur ≥ 1 cycle */
  const evMatch = () => page.evaluate(() => {
    const t = S.tracks.find(x => x.id === 'acid'), exp = {}; t.steps.forEach((s, k) => { if (s.on && s.p === 100) exp[k] = pitch(S, t, s); });
    const miss = []; Object.keys(exp).forEach(k => { ['v3', 'v2'].forEach(src => { const g = window['__' + src].filter(x => x.tk % t.len === +k); const notes = [...new Set(g.map(x => x.note))];
      if (!(notes.length === 1 && notes[0] === exp[k]) || (src === 'v3' && new Set(g.map(x => x.inst)).size !== 2)) miss.push([src, k, exp[k], notes]); }); });
    return { n: Object.keys(exp).length, miss: miss.slice(0, 4), nmiss: miss.length };
  });
  const sleepCycle = () => page.waitForTimeout(4800);

  /* ===== PHASE 3 : persistance ===== */
  await fresh();
  await page.click('button:has-text("Créer deux Acid indépendants")');
  await page.evaluate(() => { v3DualCommit(S.v3instances[0].instanceId, 'acid.cut', 0.22); v3DualCommit(S.v3instances[1].instanceId, 'acid.cut', 0.77); v3DualCommit(S.v3instances[1].instanceId, 'acid.res', 0.31); });
  const ids0 = await page.evaluate(() => S.v3instances.map(i => i.instanceId));
  const acidStep = await page.evaluate(() => S.tracks.find(t => t.id === 'acid').steps.findIndex(s => s.on && s.p === 100 && !s.s));
  await page.locator('.trk[data-id="acid"] .cell').nth(acidStep).click(); await page.click('#insp [aria-label="Note plus"]'); await page.click('#insp [aria-label="Note plus"]');
  const snap0 = await page.evaluate(() => JSON.stringify({ p: S.v3tracks.map(t => t.pattern.steps.map(s => [s.on, s.note])), prm: S.v3instances.map(i => i.params) }));
  await page.waitForTimeout(700);
  await page.reload(); await page.waitForSelector('#v3dualacid'); await hooks();
  const r1 = await page.evaluate(() => ({ ids: S.v3instances.map(i => i.instanceId), link: S.v3tracks.map(t => t.generator.params.linkGrid), snap: JSON.stringify({ p: S.v3tracks.map(t => t.pattern.steps.map(s => [s.on, s.note])), prm: S.v3instances.map(i => i.params) }) }));
  ok(JSON.stringify(r1.ids) === JSON.stringify(ids0) && r1.link.every(x => x === true) && r1.snap === snap0, 'P1. rechargement : identifiants, linkGrid, paramètres A/B, patterns A/B identiques', { ids0, r1 });
  await play(); await clear(); await sleepCycle();
  const rt = await page.evaluate(() => { const m = V3DUAL.manager, hs = S.v3instances.map(i => m.get(i.instanceId));
    return { hosts: m.list().length, distinct: hs[0] && hs[1] && hs[0].engine !== hs[1].engine, cut: hs.map(h => h.engine.getParam('acid.cut')), res: hs.map(h => h.engine.getParam('acid.res')), gen: m.generation }; });
  ok(rt.hosts === 2 && rt.distinct && Math.abs(rt.cut[0] - 0.22) < 1e-6 && Math.abs(rt.cut[1] - 0.77) < 1e-6 && Math.abs(rt.res[1] - 0.31) < 1e-6, 'P2. runtime après hydrate : 2 moteurs distincts, paramètres A/B réellement appliqués (pas de remise à zéro)', rt);
  const m1 = await evMatch(); ok(m1.nmiss === 0 && m1.n > 5, 'P3. événements V3 + V2 = grille persistée (' + m1.n + ' pas)', m1);

  /* P4 : ancienne paire sans linkGrid */
  await stop(); await page.waitForTimeout(500);
  await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('pgl1')); const tr = p.v3tracks || (p.v3 && p.v3.tracks); tr.forEach(t => { delete t.generator.params.linkGrid; }); localStorage.setItem('pgl1', JSON.stringify(p)); window.__strip = tr.length; });
  const stripped = await page.evaluate(() => window.__strip);
  await page.reload(); await page.waitForSelector('#v3dualacid'); await hooks();
  const old0 = await page.evaluate(() => JSON.stringify(S.v3tracks.map(t => t.pattern.steps.map(s => [s.on, s.note]))));
  const oldLink = await page.evaluate(() => S.v3tracks.map(t => t.generator.params.linkGrid));
  await page.locator('.trk[data-id="acid"] .cell').nth(acidStep).click(); await page.click('#insp [aria-label="Note plus"]');
  ok(stripped === 2 && oldLink.every(x => x === undefined) && await page.evaluate(() => JSON.stringify(S.v3tracks.map(t => t.pattern.steps.map(s => [s.on, s.note])))) === old0, 'P4. ancienne paire (linkGrid absent) : non liée, patterns jamais écrasés par la grille', { stripped, oldLink });
  ok(!(await page.locator('#v3dualLink').isChecked()), 'P4. case « Patterns liés » décochée pour l\'ancienne paire');

  /* P5 : suppression / recréation (aucune UI de suppression n'existe : chemin données + hydrate) */
  await fresh(); await page.click('button:has-text("Créer deux Acid indépendants")'); await play();
  const idsA = await page.evaluate(() => S.v3instances.map(i => i.instanceId)); await stop();
  await page.evaluate(() => { S.v3instances = []; S.v3tracks = []; V3DUAL.dirty = true; changed(); v3DualHydrate(); v3DualRender(); });
  ok(await page.evaluate(() => V3DUAL.manager.list().length === 0 && !v3DualHasAcid()), 'P5. suppression de la paire : runtime vidé, retour au chemin legacy');
  await clear(); await play(); await page.waitForTimeout(2500);
  ok(await page.evaluate(() => window.__v3.length === 0 && window.__v2.length > 0), 'P5. sans paire : seul le chemin V2 joue l\'Acid'); await stop();
  await page.waitForTimeout(5); await page.evaluate(() => new Promise(r => setTimeout(r, 5)));
  await page.click('button:has-text("Créer deux Acid indépendants")'); await play(); await clear(); await sleepCycle();
  const idsB = await page.evaluate(() => S.v3instances.map(i => i.instanceId));
  const m2 = await evMatch();
  ok(idsB.length === 2 && idsB.every(x => !idsA.includes(x)) && await page.evaluate(() => V3DUAL.manager.list().length === 2) && m2.nmiss === 0, 'P5. recréation : nouveaux identifiants, 2 hôtes, V3 = grille', { idsA, idsB, m2 });

  /* P6 : Undo/Redo, restoreState avec identifiant réutilisé, RAF en attente */
  await stop();
  await page.evaluate(() => { pushUndo(); v3DualCommit(S.v3instances[0].instanceId, 'acid.cut', 0.9); });
  await play();
  const before = await page.evaluate(() => V3DUAL.manager.get(S.v3instances[0].instanceId).engine.getParam('acid.cut'));
  await page.evaluate(() => { v3DualUpdate(S.v3instances[0].instanceId, 'acid.cut', 0.15); undo(); });   // RAF en attente au moment du restore
  await page.waitForTimeout(150);
  const afterUndo = await page.evaluate(() => ({ data: S.v3instances[0].params['acid.cut'], eng: V3DUAL.manager.get(S.v3instances[0].instanceId).engine.getParam('acid.cut'), pend: V3DUAL.pending.size }));
  ok(Math.abs(before - 0.9) < 1e-6 && Math.abs(afterUndo.eng - afterUndo.data) < 1e-6 && Math.abs(afterUndo.eng - 0.15) > 1e-3 && afterUndo.pend === 0, 'P6. Undo (id réutilisé) avec écriture RAF en attente : moteur = donnée restaurée, la valeur périmée 0.15 n\'atteint pas le moteur', { before, afterUndo });
  await page.evaluate(() => { redo(); }); await page.waitForTimeout(150);
  ok(await page.evaluate(() => { const d = S.v3instances[0].params['acid.cut']; const h = V3DUAL.manager.get(S.v3instances[0].instanceId); return !!h && Math.abs(h.engine.getParam('acid.cut') - d) < 1e-6; }), 'P6. Redo : moteur = donnée');
  await page.evaluate(() => { if (playing) togglePlay(); });
  await page.evaluate(() => { pushUndo(); S.tracks.find(t => t.id === 'acid').steps.forEach((s, i) => { s.on = i % 3 === 0; }); changed(); });
  const g1 = await projSame(); await page.evaluate(() => { undo(); }); await page.waitForTimeout(100);
  ok(g1 && await projSame(), 'P6. Undo d\'une modification de grille : patterns V3 resynchronisés');

  /* ===== PHASE 4 : MORPH A/B via les commandes visibles ===== */
  await fresh(); await page.click('button:has-text("Créer deux Acid indépendants")');
  const disabled0 = await page.evaluate(() => ({ morph: $('morph').disabled, mq: [...$('mq').children].every(b => b.disabled) }));
  ok(disabled0.morph && disabled0.mq, 'M0. sans A/B : slider et boutons % désactivés (comportement documenté)');
  await page.click('#capA');
  ok(await page.evaluate(() => !!S.A && S.A.tracks.some(t => t.id === 'acid')), 'M1. Capturer A : S.A contient la piste Acid de la grille');
  const A_sig = await page.evaluate(() => JSON.stringify(S.A.tracks.find(t => t.id === 'acid').steps.map(s => [s.on, s.n])));
  await page.selectOption('#dAmt', '80'); await page.click('#derive'); await page.waitForTimeout(100);
  const d1 = await page.evaluate(() => ({ B: !!S.B, morph: S.morph, same: JSON.stringify(S.B.tracks.find(t => t.id === 'acid').steps.map(s => [s.on, s.n])) }));
  ok(d1.B && d1.morph === 0 && d1.same !== A_sig, 'M2. Dériver B de A (80 %) : B ≠ A', { A_sig, d1 });
  ok(await page.evaluate(() => JSON.stringify(S.tracks.find(t => t.id === 'acid').steps.map(s => [s.on, s.n]))) === A_sig && await projSame(), 'M2. après dérivation (position 0) : grille = A, patterns V3 = grille');
  await play();
  for (const q of ['0 %', '30 %', '50 %', '80 %', '100 %']) {
    await page.locator('#mq button', { hasText: new RegExp('^' + q + '$') }).click(); await page.waitForTimeout(120);
    await clear(); await sleepCycle();
    const m = await evMatch(); const pr = await projSame();
    ok(m.nmiss === 0 && pr && m.n > 0, 'M3. bouton ' + q + ' : grille = patterns V3 = événements V3 et V2 (' + m.n + ' pas p=100)', m);
  }
  await page.locator('#morph').fill('37'); await page.waitForTimeout(150); await clear(); await sleepCycle();
  const ms = await evMatch(); ok(ms.nmiss === 0 && await projSame() && await page.evaluate(() => S.morph === 37), 'M4. curseur Position = 37 : S.morph, grille, patterns V3, événements cohérents', ms);
  /* B différent de A prouvé audible : au moins un pas diffère entre 0 % et 100 % côté événements V3 */
  await page.locator('#mq button', { hasText: /^0 %$/ }).click(); await page.waitForTimeout(100); await clear(); await sleepCycle();
  const v0 = await page.evaluate(() => JSON.stringify([...new Set(window.__v3.map(e => e.tk % 16 + ':' + e.note))].sort()));
  await page.locator('#mq button', { hasText: /^100 %$/ }).click(); await page.waitForTimeout(100); await clear(); await sleepCycle();
  const v100 = await page.evaluate(() => JSON.stringify([...new Set(window.__v3.map(e => e.tk % 16 + ':' + e.note))].sort()));
  ok(v0 !== v100, 'M5. A (0 %) et B (100 %) produisent des événements V3 différents');
  /* sauvegarde / rechargement après MORPH */
  await stop(); await page.locator('#mq button', { hasText: /^50 %$/ }).click(); await page.waitForTimeout(800);
  const mp = await page.evaluate(() => JSON.stringify({ g: S.tracks.find(t => t.id === 'acid').steps.map(s => [s.on, s.n]), m: S.morph }));
  await page.reload(); await page.waitForSelector('#v3dualacid'); await hooks();
  const rl = await page.evaluate(() => ({ s: JSON.stringify({ g: S.tracks.find(t => t.id === 'acid').steps.map(s => [s.on, s.n]), m: S.morph }), AB: !!(S.A && S.B), proj: S.v3tracks.every(t => v3DualSamePattern(t.pattern, v3DualSourcePattern({ demo: false }))), dis: $('morph').disabled }));
  ok(rl.s === mp && rl.AB && rl.proj && !rl.dis, 'M6. rechargement après MORPH : grille, position, A/B, patterns V3 restaurés ; contrôles actifs', rl);
  await play(); await clear(); await sleepCycle(); const mr = await evMatch(); ok(mr.nmiss === 0, 'M6. après rechargement : événements V3/V2 = grille', mr);
  /* gamme / tonalité : hauteur résolue */
  await page.selectOption('#scale', await page.evaluate(() => Object.keys(SCALES).find(k => k !== S.scale)));
  await page.selectOption('#root', '5'); await page.waitForTimeout(150); await clear(); await sleepCycle();
  const mk = await evMatch(); ok(mk.nmiss === 0 && await projSame(), 'M7. changement de tonalité/gamme : V3 suit la hauteur résolue', mk);
  await stop();
  ok(errors.length === 0, 'aucune erreur console / page', errors);
  await browser.close();
  console.log(fail ? fail + ' échec(s)' : 'Tous les tests persistance + MORPH Dual Acid passent (niveau L1).');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('HARNESS', e); process.exit(2); });
