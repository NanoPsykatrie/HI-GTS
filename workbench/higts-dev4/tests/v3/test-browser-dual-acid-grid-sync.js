#!/usr/bin/env node
'use strict';
/* Dual Acid : synchronisation grille Acid V2 → pistes V3 + verrou Évolution (UI).
   Vérifie à trois niveaux (donnée S / patterns V3 / événements planifiés) ; AUCUNE écoute humaine, AUCUN matériel :
   la concordance d'événements simulés n'est pas une preuve auditive. Playwright + Chromium, horloge Web Audio réelle. */
const { chromium } = require('playwright');
const path = require('path');
let fail = 0;
const ok = (v, label, extra) => { if (v) console.log('ok     ' + label); else { fail++; console.error('ÉCHEC  ' + label + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); } };
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await (await browser.newContext({ viewport: { width: 1300, height: 2200 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_TUNNEL|fonts\.g|net::/.test(m.text())) errors.push(m.text().slice(0, 200)); });

  async function fresh() {
    await page.goto(URL); await page.evaluate(() => localStorage.clear()); await page.goto(URL);
    await page.waitForSelector('#v3dualacid');
    await installHooks();
  }
  async function installHooks() {
    await page.evaluate(() => {
      window.__v2 = []; window.__v3 = []; window.__leg = [];
      const o = tickEvents;
      tickEvents = function (S_, P, B, tk) { const r = o(S_, P, B, tk); r.forEach(e => { if (e.id === 'acid' || e.id === 'lead') window.__v2.push({ tk, id: e.id, note: e.note }); }); return r; };
      if (!window.__poll) window.__poll = setInterval(() => {
        const c = typeof V3DUAL !== 'undefined' && V3DUAL.manager && V3DUAL.manager.current;
        if (c && !c.__hooked) {
          c.__hooked = true; const pt = c.processTick;
          c.processTick = function (...a) { const r = pt.apply(this, a); (r && r.events || []).forEach(e => window.__v3.push({ tk: a[1], inst: e.instrumentId, note: e.note })); return r; };
        }
        if (typeof I5 !== 'undefined' && I5.runtime && !I5.runtime.__hooked) {
          I5.runtime.__hooked = true; const pe = I5.runtime.processEvents;
          I5.runtime.processEvents = function (st, ev, ...r) { (ev || []).forEach(e => window.__leg.push({ id: e.id, note: e.note })); return pe.call(this, st, ev, ...r); };
        }
      }, 5);
    });
  }
  const clear = () => page.evaluate(() => { window.__v2.length = 0; window.__v3.length = 0; window.__leg.length = 0; });
  const play = async () => { await page.click('#play'); await page.waitForTimeout(1200); };
  const stop = async () => { await page.click('#play'); await page.waitForTimeout(150); };
  const acidStep = () => page.evaluate(() => S.tracks.find(t => t.id === 'acid').steps.findIndex(s => s.on && s.p === 100 && !s.s));
  const pitchOf = i => page.evaluate(i => { const t = S.tracks.find(x => x.id === 'acid'); return pitch(S, t, t.steps[i]); }, i);
  const clickCell = async (id, i) => { await page.locator('.trk[data-id="' + id + '"] .cell').nth(i).click(); await page.waitForTimeout(80); };
  const noteAt = (arr, i, id) => [...new Set(arr.filter(e => (id ? e.id === id : true) && e.tk % 16 === i).map(e => e.note))];
  const ev = () => page.evaluate(() => ({ v2: window.__v2.slice(), v3: window.__v3.slice(), leg: window.__leg.slice() }));
  /* attente de 2 cycles complets (≥ 32 pas) après chaque édition */
  const settle = () => page.waitForTimeout(4600);

  /* ---------- A. Avant Dual Acid : édition de note en lecture (référence) ---------- */
  await fresh();
  let i = await acidStep();
  await play(); await clickCell('acid', i);
  const a0 = await pitchOf(i);
  await page.click('#insp [aria-label="Note plus"]'); await clear(); await settle();
  const a1 = await pitchOf(i), ea = await ev();
  ok(a1 === a0 + 1 || a1 === a0 + 2, 'A. avant Dual Acid : Note + modifie S (pitch ' + a0 + ' → ' + a1 + ')');
  ok(noteAt(ea.v2, i, 'acid').every(n => n === a1) && noteAt(ea.v2, i, 'acid').length === 1, 'A. événements MIDI/V2 = pitch S', noteAt(ea.v2, i, 'acid'));
  ok(noteAt(ea.leg, i % 16 ? i : i).length >= 0 && ea.leg.filter(e => e.id === 'acid').some(e => e.note === a1), 'A. audio legacy Acid reçoit le nouveau pitch');
  ok(ea.v3.length === 0, 'A. aucun événement V3 sans instances Dual Acid');

  /* ---------- B. Après Dual Acid : Note +/− en lecture ---------- */
  await fresh();
  await page.click('button:has-text("Créer deux Acid indépendants")');
  ok(await page.evaluate(() => S.v3tracks.length === 2 && S.v3tracks.every(t => t.generator.params.linkGrid === true)), 'B. paire créée avec linkGrid=true (grille non vide)');
  i = await acidStep();
  await play(); await clickCell('acid', i);
  const b0 = await pitchOf(i);
  await page.click('#insp [aria-label="Note plus"]'); await page.click('#insp [aria-label="Note plus"]'); await clear(); await settle();
  const b1 = await pitchOf(i), eb = await ev();
  const patNotes = await page.evaluate(i => S.v3tracks.map(t => t.pattern.steps[i].note), i);
  ok(b1 === b0 + 2 || b1 === b0 + 3 || b1 > b0, 'B. Note + ×2 modifie S (' + b0 + ' → ' + b1 + ')');
  ok(patNotes.every(n => n === b1), 'B. patterns V3 A et B = pitch S', patNotes);
  ok(noteAt(eb.v2, i, 'acid').length === 1 && noteAt(eb.v2, i, 'acid')[0] === b1, 'B. événements MIDI/V2 = pitch S', noteAt(eb.v2, i, 'acid'));
  const v3n = noteAt(eb.v3, i);
  ok(v3n.length === 1 && v3n[0] === b1, 'B. événements du moteur V3 = pitch S (les deux instances)', v3n);
  ok(new Set(eb.v3.filter(e => e.tk % 16 === i).map(e => e.inst)).size === 2, 'B. les DEUX instances jouent le pas édité');
  ok(!eb.leg.some(e => e.id === 'acid'), 'B. aucun Acid dans l\'audio legacy (pas de double déclenchement)');
  for (let k = 0; k < 3; k++) await page.click('#insp [aria-label="Note moins"]'); await clear(); await settle();
  const b2 = await pitchOf(i), eb2 = await ev();
  ok(b2 < b1 && noteAt(eb2.v3, i).length === 1 && noteAt(eb2.v3, i)[0] === b2, 'B. Note − : V3 suit S (' + b1 + ' → ' + b2 + ')', noteAt(eb2.v3, i));
  /* toggle d'un pas (on → off) */
  const before = await page.evaluate(() => S.v3tracks[0].pattern.steps.filter(s => s.on).length);
  await clickCell('acid', i); // second clic sur le pas sélectionné = coupe le pas
  const after = await page.evaluate(() => S.v3tracks[0].pattern.steps.filter(s => s.on).length);
  ok(after === before - 1, 'B. coupe d\'un pas : pattern V3 mis à jour (' + before + ' → ' + after + ')');

  /* ---------- B2. Mut / Gen en lecture ---------- */
  const sig = () => page.evaluate(() => JSON.stringify(S.tracks.find(t => t.id === 'acid').steps.map(s => [s.on, s.n, s.o])));
  const projOk = () => page.evaluate(() => { const src = v3DualSourcePattern({ demo: false }); return S.v3tracks.every(t => v3DualSamePattern(t.pattern, src)); });
  const s0 = await sig();
  await page.locator('.trk[data-id="acid"] [aria-label^="Générer"]').click(); await page.waitForTimeout(150);
  ok(await sig() !== s0 && await projOk(), 'B2. Gen : grille changée ET patterns V3 = projection de la grille');
  const s1 = await sig();
  await page.locator('.trk[data-id="acid"] [aria-label^="Muter"]').click(); await page.waitForTimeout(150);
  ok(await sig() !== s1 && await projOk(), 'B2. Mut : grille changée ET patterns V3 = projection de la grille');

  /* ---------- C. Morph A/B 0/50/100 % ---------- */
  await stop();
  await page.click('#capA');
  await page.locator('.trk[data-id="acid"] [aria-label^="Générer"]').click(); await page.waitForTimeout(100);
  await page.click('#capB');
  await play();
  for (const q of ['0 %', '50 %', '100 %']) {
    await page.locator('#mq button', { hasText: new RegExp('^' + q + '$') }).click(); await page.waitForTimeout(150);
    await clear(); await settle();
    const r = await page.evaluate(() => {
      const t = S.tracks.find(x => x.id === 'acid'), exp = {};
      t.steps.forEach((s, k) => { if (s.on && s.p === 100) exp[k] = pitch(S, t, s); });
      const e = window.__v3, miss = [];
      Object.keys(exp).forEach(k => { const got = [...new Set(e.filter(x => x.tk % t.len === +k).map(x => x.note))]; if (!(got.length === 1 && got[0] === exp[k])) miss.push([k, exp[k], got]); });
      const sameProj = (function () { const src = v3DualSourcePattern({ demo: false }); return S.v3tracks.every(x => v3DualSamePattern(x.pattern, src)); })();
      return { n: Object.keys(exp).length, miss, sameProj, len: t.len };
    });
    ok(r.sameProj && r.miss.length === 0 && r.n > 0, 'C. Morph ' + q + ' : grille = patterns V3 = événements V3 (' + r.n + ' pas p=100)', r);
  }

  /* ---------- D. Persistance ---------- */
  await stop(); await page.waitForTimeout(700);
  const saved = await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('pgl1')); return { inst: (p.v3instances || (p.v3 && p.v3.instances) || []).length, raw: Object.keys(p).filter(k => /v3/.test(k)) }; });
  const gridProj = await page.evaluate(() => JSON.stringify(v3DualSourcePattern({ demo: false }).steps.map(s => [s.on, s.note])));
  await page.reload(); await page.waitForSelector('#v3dualacid'); await installHooks();
  const d = await page.evaluate(() => ({ inst: S.v3instances.length, tr: S.v3tracks.length, linked: S.v3tracks.every(t => t.generator.params.linkGrid === true),
    proj: JSON.stringify(v3DualSourcePattern({ demo: false }).steps.map(s => [s.on, s.note])), same: S.v3tracks.every(t => v3DualSamePattern(t.pattern, v3DualSourcePattern({ demo: false }))) }));
  ok(d.inst === 2 && d.tr === 2 && d.linked, 'D. rechargement : 2 instances, 2 pistes, lien conservé', { d, saved });
  ok(d.proj === gridProj && d.same, 'D. rechargement : patterns V3 = grille persistée');
  await play(); await clear(); await settle();
  const ed = await ev();
  ok(ed.v3.length > 0 && !ed.leg.some(e => e.id === 'acid'), 'D. après rechargement : V3 joue, pas d\'Acid legacy');
  await stop();

  /* ---------- E. Régression : LEAD, indépendance (lien coupé), V2 ---------- */
  await fresh();
  await page.click('button:has-text("Créer deux Acid indépendants")');
  await play();
  const li = await page.evaluate(() => S.tracks.find(t => t.id === 'lead').steps.findIndex(s => s.on && s.p === 100));
  await clickCell('lead', li);
  const patBefore = await page.evaluate(() => JSON.stringify(S.v3tracks.map(t => t.pattern)));
  const l0 = await page.evaluate(li => { const t = S.tracks.find(x => x.id === 'lead'); return pitch(S, t, t.steps[li]); }, li);
  await page.click('#insp [aria-label="Note plus"]'); await clear(); await settle();
  const l1 = await page.evaluate(li => { const t = S.tracks.find(x => x.id === 'lead'); return pitch(S, t, t.steps[li]); }, li), el = await ev();
  const llen = await page.evaluate(() => S.tracks.find(x => x.id === 'lead').len);
  const ln = [...new Set(el.v2.filter(e => e.id === 'lead' && e.tk % llen === li).map(e => e.note))];
  ok(l1 > l0 && ln.length === 1 && ln[0] === l1, 'E. LEAD : Note + reste audible côté V2 (' + l0 + ' → ' + l1 + ')', ln);
  ok(await page.evaluate(() => JSON.stringify(S.v3tracks.map(t => t.pattern))) === patBefore, 'E. LEAD : les patterns Acid V3 ne sont pas touchés');
  await stop();
  await page.evaluate(() => { S.v3tracks.forEach(t => { t.generator.params = Object.assign({}, t.generator.params, { linkGrid: false }); }); });
  const ind0 = await page.evaluate(() => JSON.stringify(S.v3tracks.map(t => t.pattern)));
  const ai = await acidStep(); await clickCell('acid', ai); await page.click('#insp [aria-label="Note plus"]');
  ok(await page.evaluate(() => JSON.stringify(S.v3tracks.map(t => t.pattern))) === ind0, 'E. linkGrid=false : patterns V3 indépendants jamais écrasés');
  await page.evaluate(() => v3DualRender());
  ok(!(await page.locator('#v3dualLink').isChecked()), 'E. case « Patterns liés » reflète linkGrid=false');
  await page.check('#v3dualLink');
  ok(await page.evaluate(() => S.v3tracks.every(t => t.generator.params.linkGrid === true && v3DualSamePattern(t.pattern, v3DualSourcePattern({ demo: false })))), 'E. case « Patterns liés » : relie et resynchronise immédiatement');
  /* Undo / Redo */
  const uBase = await page.evaluate(() => JSON.stringify(S.v3tracks[0].pattern.steps.map(s => s.note)));
  await page.locator('.trk[data-id="acid"] [aria-label^="Générer"]').click(); await page.waitForTimeout(150);
  const uPat = await page.evaluate(() => JSON.stringify(S.v3tracks[0].pattern.steps.map(s => s.note)));
  ok(uPat !== uBase, 'E. Gen hors lecture : patterns V3 suivent');
  await page.click('#undo'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => S.v3tracks.every(t => v3DualSamePattern(t.pattern, v3DualSourcePattern({ demo: false })))) && await page.evaluate(() => JSON.stringify(S.v3tracks[0].pattern.steps.map(s => s.note))) === uBase, 'E. Undo : patterns V3 = grille restaurée');
  await page.click('#redo'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => S.v3tracks.every(t => v3DualSamePattern(t.pattern, v3DualSourcePattern({ demo: false })))) && await page.evaluate(() => JSON.stringify(S.v3tracks[0].pattern.steps.map(s => s.note))) === uPat, 'E. Redo : patterns V3 = grille rétablie');

  /* ---------- F. Évolution : verrou intentionnel, expliqué, sortie possible ---------- */
  await fresh();
  await page.check('#evoOn'); await page.waitForTimeout(100);
  const insp0 = await page.locator('#insp').innerText();
  await play();
  const insp1 = await page.locator('#insp').innerText();
  ok(/Touche un pas/.test(insp0) && /verrouill/.test(insp1) && /décoche/.test(insp1) && !/Touche un pas/.test(insp1), 'F. inspecteur : message de verrou + sortie dès le démarrage de la lecture', insp1);
  const gs = await sig();
  await page.locator('.trk[data-id="acid"] .cell').nth(await acidStep()).click(); await page.waitForTimeout(100);
  ok(await sig() === gs && /Lecture avec évolution/.test(await page.locator('#msg').innerText()), 'F. clic sur un pas : refusé, S inchangé, message explicite');
  await page.uncheck('#evoOn'); await page.waitForTimeout(100);
  ok(/arrêt de la lecture/.test(await page.locator('#msg').innerText()), 'F. décocher Évolution en lecture : message « verrou actif jusqu\'à l\'arrêt »');
  await stop();
  ok(/Touche un pas/.test(await page.locator('#insp').innerText()), 'F. arrêt : inspecteur redevient éditable');
  await play();
  const fi = await acidStep(); await clickCell('acid', fi);
  const f0 = await pitchOf(fi); await page.click('#insp [aria-label="Note plus"]');
  ok(await pitchOf(fi) > f0, 'F. évolution décochée + relance : édition en lecture de nouveau possible');
  await stop();
  /* évolution restaurée après rechargement */
  await page.check('#evoOn'); await page.waitForTimeout(600); await page.reload(); await page.waitForTimeout(600);
  ok(await page.evaluate(() => S.evo.on === 1 && document.getElementById('evoOn').checked), 'F. évolution restaurée après rechargement (cause identifiable du verrou)');

  ok(errors.length === 0, 'aucune erreur console / page', errors);
  await browser.close();
  console.log(fail ? fail + ' échec(s)' : 'Tous les tests Dual Acid grille↔V3 passent.');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('HARNESS', e); process.exit(2); });
