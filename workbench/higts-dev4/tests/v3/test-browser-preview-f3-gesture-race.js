#!/usr/bin/env node
'use strict';
/* F3/H1 — course entre un slider Dual Acid local (input différé rAF) et un geste global plus récent.
   Le dernier geste utilisateur valide doit prévaloir ; un flush différé ancien ne doit jamais recréer
   une exception H1 ni écraser un aperçu global, un neutre ou une neutralisation de mode V2.
   Tous les gestes passent par de vrais événements DOM sur les vrais curseurs et le vrai sélecteur #i5snd. */
const { chromium } = require('playwright');
const path = require('path');
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
const near = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6;
const EFFECTIVE = 'Valeurs persistantes effectives';
const MASKED = 'Aperçu FX actif — valeur persistante masquée';
const hasWinner = (st, ids, index, key) => st.winners.includes(ids[index] + '|' + key);

const installHelpers = () => {
  window.__dsd = {
    setMode(mode) {
      const sel = $('i5snd'); sel.value = mode; sel.dispatchEvent(new Event('change', { bubbles: true }));
    },
    setGlobal(key, value) {
      const el = $(key); el.value = String(value); el.dispatchEvent(new Event('input', { bubbles: true }));
    },
    fire(el, value) {
      el.value = String(value); el.dispatchEvent(new Event('input', { bubbles: true }));
    },
    setup() {
      if (!ac) initAudio();
      this.setMode('gts');
      const gts = i5Engine();
      gts.setParam('acid.cut', 0.71); gts.setParam('acid.res', 0.27); gts.setParam('lead.dly', 0.44);
      S.v3instances = []; S.v3tracks = [];
      v3DualCreatePair();
      const hydrated = v3DualHydrate();
      const ids = S.v3instances.map(x => x.instanceId);
      const sliderA = V3DUAL.panel.querySelector('input[aria-label="Acid A cutoff"]');
      const sliderB = V3DUAL.panel.querySelector('input[aria-label="Acid B cutoff"]');
      const sliderARes = V3DUAL.panel.querySelector('input[aria-label="Acid A resonance"]');
      if (!sliderA || !sliderB || !sliderARes) throw new Error('curseurs Dual Acid introuvables');
      return { gts, hydrated, ids, sliderA, sliderB, sliderARes };
    },
    state(ids) {
      const engA = V3DUAL.manager.get(ids[0]).engine, engB = V3DUAL.manager.get(ids[1]).engine, gts = I5.eng;
      const pv = (e, key) => { const v = e.getPreviewParam(key); return v === undefined ? null : v; };
      const badge = id => { const el = V3DUAL.panel.querySelector('[data-preview-status="' + id + '"]'); return el ? el.textContent : null; };
      const desc = (id, key) => { const inst = (S.v3instances || []).find(x => x.instanceId === id); return inst ? inst.params[key] : null; };
      return {
        snd: I5.snd, pfxCut: I5.previewFx.cut, pfxRes: I5.previewFx.res,
        globalCut: $('cut').value, globalRes: $('res').value,
        winners: Array.from(V3DUAL.previewWinners).sort(),
        pending: Array.from(V3DUAL.pending.values()).map(x => ({ id: x.instanceId, key: x.key, value: x.value, stale: !!x.stale })),
        pvA: pv(engA, 'acid.cut'), pvB: pv(engB, 'acid.cut'), pvG: pv(gts, 'acid.cut'),
        pvARes: pv(engA, 'acid.res'), pvBRes: pv(engB, 'acid.res'), pvGRes: pv(gts, 'acid.res'),
        descA: desc(ids[0], 'acid.cut'), engA: engA.getParam('acid.cut'),
        descB: desc(ids[1], 'acid.cut'), engB: engB.getParam('acid.cut'),
        gtsStored: gts.getParam('acid.cut'), gtsRes: gts.getParam('acid.res'),
        badgeA: badge(ids[0]), badgeB: badge(ids[1]),
        fxCut: fx.cut, fxVol: fx.vol
      };
    }
  };
};

const scenarioA = async () => {
  const D = window.__dsd;
  const { hydrated, ids, sliderA } = D.setup();
  D.setGlobal('cut', 73);
  const initial = D.state(ids);
  D.fire(sliderA, 0.70);
  const afterLocalInput = D.state(ids);
  const frameScheduled = !!V3DUAL.frame;
  const pendingBeforeGlobal = V3DUAL.pending.size;
  D.setGlobal('cut', 77);
  const afterGlobal = D.state(ids);
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  const afterFlush = D.state(ids);
  return { ids, hydrated, frameScheduled, pendingBeforeGlobal, initial, afterLocalInput, afterGlobal, afterFlush };
};

const scenarioB = () => {
  const D = window.__dsd;
  const { hydrated, ids, sliderA } = D.setup();
  D.setGlobal('cut', 73);
  D.fire(sliderA, 0.70);
  const beforeNeutral = D.state(ids);
  D.setGlobal('cut', 50);
  const afterNeutral = D.state(ids);
  v3DualFlushPending();
  const afterFlush = D.state(ids);
  return { ids, hydrated, beforeNeutral, afterNeutral, afterFlush };
};

const scenarioC = () => {
  const D = window.__dsd;
  const { hydrated, ids, sliderA } = D.setup();
  D.setGlobal('cut', 73);
  D.fire(sliderA, 0.70);
  const beforeSwitch = D.state(ids);
  D.setMode('v2');
  const afterSwitch = D.state(ids);
  v3DualFlushPending();
  const afterFlush = D.state(ids);
  D.setMode('gts');
  const afterReturn = D.state(ids);
  D.setGlobal('cut', 65);
  const afterGesture = D.state(ids);
  return { ids, hydrated, beforeSwitch, afterSwitch, afterFlush, afterReturn, afterGesture };
};

const scenarioD = () => {
  const D = window.__dsd;
  const { hydrated, ids, sliderA } = D.setup();
  D.setGlobal('cut', 73);
  D.fire(sliderA, 0.70);
  D.setGlobal('cut', 77);
  const afterGlobal = D.state(ids);
  D.fire(sliderA, 0.74);
  const afterLocal2 = D.state(ids);
  v3DualFlushPending();
  const afterFlush = D.state(ids);
  return { ids, hydrated, afterGlobal, afterLocal2, afterFlush };
};

const scenarioE = () => {
  const D = window.__dsd;
  const { hydrated, ids, sliderA } = D.setup();
  D.setGlobal('cut', 73);
  D.fire(sliderA, 0.70);
  const afterInput = D.state(ids);
  const pendingAfterInput = V3DUAL.pending.size;
  sliderA.dispatchEvent(new Event('change', { bubbles: true }));
  const afterChange = D.state(ids);
  return { ids, hydrated, afterInput, pendingAfterInput, afterChange };
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));

  const fresh = async (scenario) => {
    await page.goto(URL);
    await page.waitForSelector('#i5panel');
    await page.waitForSelector('#v3dualacid');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector('#i5panel');
    await page.waitForSelector('#v3dualacid');
    await page.evaluate(installHelpers);
    return page.evaluate(scenario);
  };

  // Scénario A : input local A, geste global cut, flush rAF réel.
  const a = await fresh(scenarioA);
  ok(a.hydrated && a.ids.length === 2 && near(a.initial.pvA, 0.73) && near(a.initial.pvB, 0.73) && near(a.initial.pvG, 0.73) &&
      near(a.initial.pfxCut, 0.73) && a.initial.globalCut === '73' && a.initial.winners.length === 0,
    'F3-A préconditions : aperçu global cut 0,73 actif sur A, B et GTS');
  ok(a.frameScheduled && a.pendingBeforeGlobal === 1 && near(a.afterLocalInput.descA, 0.70) && near(a.afterLocalInput.engA, 0.68) &&
      a.afterLocalInput.pvA === null && near(a.afterLocalInput.pvB, 0.73) && near(a.afterLocalInput.pvG, 0.73) &&
      hasWinner(a.afterLocalInput, a.ids, 0, 'acid.cut') && !hasWinner(a.afterLocalInput, a.ids, 1, 'acid.cut') &&
      a.afterLocalInput.badgeA === EFFECTIVE && a.afterLocalInput.badgeB === MASKED,
    'F3-A1 : input local réel sur A — exception A locale, flush rAF programmé, B et GTS inchangés');
  ok(near(a.afterGlobal.pfxCut, 0.77) && a.afterGlobal.globalCut === '77' && near(a.afterGlobal.pvA, 0.77) &&
      near(a.afterGlobal.pvB, 0.77) && near(a.afterGlobal.pvG, 0.77) && a.afterGlobal.winners.length === 0 &&
      a.afterGlobal.badgeA === MASKED && a.afterGlobal.badgeB === MASKED,
    'F3-A2 : geste global cut 0,77 avant le flush — aperçu appliqué à A, B et GTS, exception purgée');
  ok(near(a.afterFlush.pvA, 0.77) && near(a.afterFlush.pvB, 0.77) && near(a.afterFlush.pvG, 0.77) &&
      a.afterFlush.winners.length === 0 && near(a.afterFlush.descA, 0.70) && near(a.afterFlush.engA, 0.70) &&
      near(a.afterFlush.descB, 0.32) && near(a.afterFlush.engB, 0.32) && near(a.afterFlush.gtsStored, 0.71) &&
      near(a.afterFlush.pfxCut, 0.77) && a.afterFlush.globalCut === '77' &&
      a.afterFlush.badgeA === MASKED && a.afterFlush.badgeB === MASKED && a.afterFlush.pending.length === 0,
    'F3-A3 : après flush rAF réel, le geste global 0,77 prévaut toujours sur A (dernier geste gagnant), la valeur persistante 0,70 est appliquée sous l’overlay');

  // Scénario B : input local, retour au neutre global avant le flush.
  const b = await fresh(scenarioB);
  ok(b.hydrated && near(b.beforeNeutral.descA, 0.70) && b.beforeNeutral.pvA === null &&
      hasWinner(b.beforeNeutral, b.ids, 0, 'acid.cut') && near(b.afterNeutral.pfxCut, 0.5) &&
      b.afterNeutral.globalCut === '50' && b.afterNeutral.pvA === null && b.afterNeutral.pvB === null &&
      b.afterNeutral.pvG === null && b.afterNeutral.winners.length === 0,
    'F3-B1 : input local A puis neutre global cut 0,50 — overlays retirés et exception purgée avant le flush');
  ok(near(b.afterFlush.pfxCut, 0.5) && b.afterFlush.globalCut === '50' && b.afterFlush.pvA === null && b.afterFlush.pvB === null &&
      b.afterFlush.pvG === null && b.afterFlush.winners.length === 0 && b.afterFlush.pending.length === 0 &&
      near(b.afterFlush.descA, 0.70) && near(b.afterFlush.engA, 0.70) && near(b.afterFlush.descB, 0.32) &&
      near(b.afterFlush.engB, 0.32) && b.afterFlush.badgeA === EFFECTIVE && b.afterFlush.badgeB === EFFECTIVE,
    'F3-B2 : après flush, aucun overlay ni jeton H1 obsolète recréé ; la valeur persistante locale 0,70 est appliquée');

  // Scénario C : input local, passage en V2 par le sélecteur réel avant le flush.
  const c = await fresh(scenarioC);
  ok(c.hydrated && c.beforeSwitch.snd === 'gts' && c.beforeSwitch.pvA === null &&
      hasWinner(c.beforeSwitch, c.ids, 0, 'acid.cut') && c.afterSwitch.snd === 'v2' &&
      near(c.afterSwitch.pfxCut, 0.5) && c.afterSwitch.globalCut === '50' && c.afterSwitch.pvA === null &&
      c.afterSwitch.pvB === null && c.afterSwitch.pvG === null && c.afterSwitch.winners.length === 0 &&
      c.afterSwitch.pending.length === 1 && near(c.afterSwitch.descA, 0.70) && near(c.afterSwitch.engA, 0.68),
    'F3-C1 : input local A puis bascule réelle en V2 avant flush — mode V2 actif, overlays neutralisés, exception purgée');
  ok(c.afterFlush.snd === 'v2' && near(c.afterFlush.pfxCut, 0.5) && c.afterFlush.globalCut === '50' &&
      c.afterFlush.pvA === null && c.afterFlush.pvB === null && c.afterFlush.pvG === null &&
      c.afterFlush.winners.length === 0 && c.afterFlush.pending.length === 0 &&
      near(c.afterFlush.descA, 0.70) && near(c.afterFlush.engA, 0.70) && near(c.afterFlush.descB, 0.32) &&
      near(c.afterFlush.engB, 0.32) && c.afterFlush.badgeA === EFFECTIVE && c.afterFlush.badgeB === EFFECTIVE,
    'F3-C2 : après flush en V2, overlays restent neutralisés et aucune exception H1 obsolète ne réapparaît');
  ok(c.afterReturn.snd === 'gts' && near(c.afterReturn.pfxCut, 0.5) && c.afterReturn.globalCut === '50' &&
      c.afterReturn.pvA === null && c.afterReturn.pvB === null && c.afterReturn.pvG === null &&
      c.afterReturn.winners.length === 0 && near(c.afterReturn.descA, 0.70) && near(c.afterReturn.engA, 0.70) &&
      near(c.afterReturn.descB, 0.32) && near(c.afterReturn.engB, 0.32) && near(c.afterReturn.gtsStored, 0.71) &&
      c.afterReturn.badgeA === EFFECTIVE && c.afterReturn.badgeB === EFFECTIVE,
    'F3-C3 : retour GTS réel — aucun overlay ni exception résiduelle, persistants conservés');
  ok(c.afterGesture.snd === 'gts' && near(c.afterGesture.pfxCut, 0.65) && c.afterGesture.globalCut === '65' &&
      near(c.afterGesture.pvA, 0.65) && near(c.afterGesture.pvB, 0.65) && near(c.afterGesture.pvG, 0.65) &&
      c.afterGesture.winners.length === 0 && near(c.afterGesture.descA, 0.70) && near(c.afterGesture.engA, 0.70) &&
      near(c.afterGesture.descB, 0.32) && near(c.afterGesture.engB, 0.32) && near(c.afterGesture.gtsStored, 0.71) &&
      c.afterGesture.badgeA === MASKED && c.afterGesture.badgeB === MASKED,
    'F3-C4 : après retour GTS, un geste global réel 0,65 s’applique de nouveau à A et B sans modifier les persistants');

  // Scénario D : input local A, geste global, nouvel input local A après le geste global.
  const d = await fresh(scenarioD);
  ok(d.hydrated && near(d.afterGlobal.pfxCut, 0.77) && near(d.afterGlobal.pvA, 0.77) && near(d.afterGlobal.pvB, 0.77) &&
      near(d.afterGlobal.pvG, 0.77) && d.afterGlobal.winners.length === 0 &&
      near(d.afterLocal2.descA, 0.74) && near(d.afterLocal2.engA, 0.68) && d.afterLocal2.pvA === null &&
      near(d.afterLocal2.pvB, 0.77) && near(d.afterLocal2.pvG, 0.77) &&
      hasWinner(d.afterLocal2, d.ids, 0, 'acid.cut') && d.afterLocal2.pending.length === 1 &&
      d.afterLocal2.pending[0].value === 0.74 && d.afterLocal2.badgeA === EFFECTIVE && d.afterLocal2.badgeB === MASKED,
    'F3-D1 : nouvel input local A 0,74 après le geste global 0,77 — la nouvelle exception locale est prise en compte');
  ok(d.afterFlush.pvA === null && near(d.afterFlush.pvB, 0.77) && near(d.afterFlush.pvG, 0.77) &&
      hasWinner(d.afterFlush, d.ids, 0, 'acid.cut') && !hasWinner(d.afterFlush, d.ids, 1, 'acid.cut') &&
      near(d.afterFlush.descA, 0.74) && near(d.afterFlush.engA, 0.74) && near(d.afterFlush.descB, 0.32) &&
      near(d.afterFlush.engB, 0.32) && near(d.afterFlush.gtsStored, 0.71) && near(d.afterFlush.pfxCut, 0.77) &&
      d.afterFlush.globalCut === '77' && d.afterFlush.badgeA === EFFECTIVE && d.afterFlush.badgeB === MASKED &&
      d.afterFlush.pending.length === 0,
    'F3-D2 : après flush, le nouvel input local A 0,74 gagne sur A ; B et GTS restent sous l’aperçu global 0,77');

  // Scénario E : fonctionnement normal input puis change sur le curseur local A.
  const e = await fresh(scenarioE);
  ok(e.hydrated && e.pendingAfterInput === 1 && near(e.afterInput.descA, 0.70) && near(e.afterInput.engA, 0.68) &&
      e.afterInput.pvA === null && near(e.afterInput.pvB, 0.73) && near(e.afterInput.pvG, 0.73) &&
      hasWinner(e.afterInput, e.ids, 0, 'acid.cut'),
    'F3-E1 : input seul sur le curseur A — écriture différée en attente, exception locale immédiate');
  ok(e.afterChange.pending.length === 0 && near(e.afterChange.descA, 0.70) && near(e.afterChange.engA, 0.70) &&
      e.afterChange.pvA === null && near(e.afterChange.pvB, 0.73) && near(e.afterChange.pvG, 0.73) &&
      hasWinner(e.afterChange, e.ids, 0, 'acid.cut') && e.afterChange.badgeA === EFFECTIVE && e.afterChange.badgeB === MASKED,
    'F3-E2 : change sur le curseur A — application immédiate au moteur, exception locale et aperçu global préservés');

  ok(errors.length === 0, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fail ? fail + ' échec(s) sur ' + (pass + fail) : 'tout est vert (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERREUR navigateur F3 course geste global : ' + (e.stack || e)); process.exit(2); });
