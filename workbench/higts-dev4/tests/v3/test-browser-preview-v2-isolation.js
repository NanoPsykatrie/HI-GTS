#!/usr/bin/env node
'use strict';
/* S12 — isolation réelle V2 / GTS / Dual Acid, via le véritable sélecteur I5.snd. */
const { chromium } = require('playwright');
const path = require('path');
let pass = 0, fail = 0;
const ok = (value, label) => { if (value) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
const near = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6;
const sameFx = (a, b) => ['cut', 'res', 'dly', 'vol', 'bus', 'dlySend'].every(k => near(a[k], b[k]));
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL);
  await page.waitForSelector('#i5panel');
  await page.waitForSelector('#v3dualacid');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#i5panel');
  await page.waitForSelector('#v3dualacid');

  const flow = await page.evaluate(() => {
    const lsObj = () => JSON.parse(localStorage.getItem(I5_SND_KEY) || '{}');
    const lsParams = () => Object.assign({}, lsObj().params || {});
    const setSlider = (id, v) => { const el = $(id); el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    const setMode = mode => { const sel = $('i5snd'); sel.value = mode; sel.dispatchEvent(new Event('change', { bubbles: true })); };
    const pv = e => ['acid.cut', 'acid.res', 'lead.dly'].map(id => { const v = e.getPreviewParam(id); return v === undefined ? null : v; });
    const sliders = () => [$('cut').value, $('res').value, $('dly').value, $('vol').value];
    const fxState = () => ({ cut: fx.cut, res: fx.res, dly: fx.dly, vol: fx.vol, bus: bus.gain.value, dlySend: dlySend.gain.value });
    const previewFxState = () => ({ cut: I5.previewFx.cut, res: I5.previewFx.res, dly: I5.previewFx.dly, vol: I5.previewFx.vol });
    const dualState = () => {
      const out = {};
      (S.v3instances || []).forEach(inst => {
        const host = V3DUAL.manager.get(inst.instanceId), engine = host && host.engine;
        out[inst.instanceId] = {
          descCut: inst.params['acid.cut'], descRes: inst.params['acid.res'],
          cut: engine ? engine.getParam('acid.cut') : null, res: engine ? engine.getParam('acid.res') : null,
          preview: engine ? pv(engine) : null
        };
      });
      return out;
    };
    const gtsState = engine => ({
      p: [engine.getParam('acid.cut'), engine.getParam('acid.res'), engine.getParam('lead.dly')],
      preview: pv(engine)
    });

    I5.snd = 'gts';
    if (!ac) initAudio();
    const gts = i5Engine();
    gts.setParam('acid.cut', 0.71); gts.setParam('acid.res', 0.27); gts.setParam('lead.dly', 0.44);
    S.v3instances = []; S.v3tracks = []; v3DualCreatePair();
    const dualHydrated = v3DualHydrate();
    I5.tab = 'acid'; i5Panel();

    // Overlays GTS + Dual actifs avant le passage en V2.
    setSlider('cut', 73); setSlider('res', 57); setSlider('dly', 61); setSlider('vol', 35);
    const active = {
      snd: I5.snd, gts: gtsState(gts), dual: dualState(), previewFx: previewFxState(),
      previewGain: I5.previewMaster.gain.value, sliders: sliders(), fx: fxState(),
      lsParams: lsParams()
    };

    // 1) Passage effectif en V2 par le sélecteur réel.
    setMode('v2');
    const afterSwitchV2 = {
      snd: I5.snd, storedSnd: lsObj().snd || null,
      gts: gtsState(gts), dual: dualState(), previewFx: previewFxState(),
      previewGain: I5.previewMaster.gain.value, sliders: sliders(), fx: fxState(),
      winners: Array.from(V3DUAL.previewWinners),
      i5params: Object.assign({}, I5.params), lsParams: lsParams(), lsRaw: localStorage.getItem(I5_SND_KEY)
    };

    // 2) Sliders FX en V2 : le son V2 change, GTS/Dual/stockage GTS restent intacts.
    const beforeV2Fx = {
      gts: gtsState(gts), dual: dualState(), previewFx: previewFxState(),
      previewGain: I5.previewMaster.gain.value, i5params: Object.assign({}, I5.params),
      lsParams: lsParams(), lsRaw: localStorage.getItem(I5_SND_KEY)
    };
    setSlider('cut', 66); setSlider('res', 40); setSlider('dly', 62); setSlider('vol', 35);
    const afterV2Fx = {
      snd: I5.snd, storedSnd: lsObj().snd || null, fx: fxState(), previewFx: previewFxState(),
      gts: gtsState(gts), dual: dualState(), previewGain: I5.previewMaster.gain.value,
      sliders: sliders(), i5params: Object.assign({}, I5.params), lsParams: lsParams(),
      lsRaw: localStorage.getItem(I5_SND_KEY)
    };

    // 3) Potard GTS en V2 : paramètres persistants GTS seulement.
    const knob = document.querySelector('#i5panel [data-id="acid.cut"]');
    knob._set(0.27);
    const afterKnobV2 = {
      snd: I5.snd, storedSnd: lsObj().snd || null, fx: fxState(), previewFx: previewFxState(),
      gts: gtsState(gts), dual: dualState(), sliders: sliders(),
      previewGain: I5.previewMaster.gain.value, i5cut: I5.params['acid.cut'],
      lscut: lsParams()['acid.cut'], knob: Number(knob.getAttribute('aria-valuenow'))
    };

    // 4) Retour en GTS par le sélecteur réel : aucun overlay résiduel.
    setMode('gts');
    const afterReturnGts = {
      snd: I5.snd, storedSnd: lsObj().snd || null, fx: fxState(), previewFx: previewFxState(),
      gts: gtsState(gts), dual: dualState(), sliders: sliders(),
      previewGain: I5.previewMaster.gain.value, i5cut: I5.params['acid.cut'],
      lscut: lsParams()['acid.cut'], lsRaw: localStorage.getItem(I5_SND_KEY),
      winners: Array.from(V3DUAL.previewWinners),
      rows: Array.from(V3DUAL.panel.querySelectorAll('.row'))
        .filter(row => row.querySelector('[data-preview-status]')).map(row => row.textContent)
    };

    // 5) Geste GTS après retour : overlays GTS/Dual, état V2 fx isolé.
    setSlider('cut', 64); setSlider('res', 58); setSlider('dly', 52); setSlider('vol', 45);
    const afterGtsGesture = {
      snd: I5.snd, storedSnd: lsObj().snd || null, fx: fxState(), previewFx: previewFxState(),
      gts: gtsState(gts), dual: dualState(), sliders: sliders(),
      previewGain: I5.previewMaster.gain.value,
      gtsStored: [gts.getParam('acid.cut'), gts.getParam('acid.res'), gts.getParam('lead.dly')],
      i5cut: I5.params['acid.cut'], lscut: lsParams()['acid.cut'], lsRaw: localStorage.getItem(I5_SND_KEY),
      winners: Array.from(V3DUAL.previewWinners),
      rows: Array.from(V3DUAL.panel.querySelectorAll('.row'))
        .filter(row => row.querySelector('[data-preview-status]')).map(row => row.textContent)
    };

    // 6) En GTS, une écriture persistante locale sur A suit H1 : seul l'overlay du paramètre concerné est effacé.
    const ids = S.v3instances.map(i => i.instanceId);
    const localA = V3DUAL.manager.get(ids[0]).engine, localB = V3DUAL.manager.get(ids[1]).engine;
    const localRows = () => Array.from(V3DUAL.panel.querySelectorAll('.row'))
      .filter(row => row.querySelector('[data-preview-status]')).map(row => row.textContent);
    v3DualCommit(ids[0], 'acid.cut', 0.70);
    const afterDualLocalCut = {
      descriptorA: S.v3instances[0].params['acid.cut'], engineA: localA.getParam('acid.cut'),
      engineB: localB.getParam('acid.cut'), previewACut: localA.getPreviewParam('acid.cut'),
      previewARes: localA.getPreviewParam('acid.res'), previewBCut: localB.getPreviewParam('acid.cut'),
      previewBRes: localB.getPreviewParam('acid.res'), gtsPreviewCut: gts.getPreviewParam('acid.cut'),
      gtsPreviewRes: gts.getPreviewParam('acid.res'), rows: localRows()
    };
    v3DualCommit(ids[0], 'acid.res', 0.42);
    const afterDualLocal = {
      descriptorARes: S.v3instances[0].params['acid.res'], engineARes: localA.getParam('acid.res'),
      previewACut: localA.getPreviewParam('acid.cut'), previewARes: localA.getPreviewParam('acid.res'),
      previewBCut: localB.getPreviewParam('acid.cut'), previewBRes: localB.getPreviewParam('acid.res'),
      gtsPreviewCut: gts.getPreviewParam('acid.cut'), gtsPreviewRes: gts.getPreviewParam('acid.res'),
      gtsStored: [gts.getParam('acid.cut'), gts.getParam('acid.res'), gts.getParam('lead.dly')],
      fx: fxState(), rows: localRows()
    };

    return { dualHydrated, active, afterSwitchV2, beforeV2Fx, afterV2Fx, afterKnobV2, afterReturnGts, afterGtsGesture, afterDualLocalCut, afterDualLocal };
  });

  ok(flow.dualHydrated && flow.active.snd === 'gts', 'S12 préconditions : moteur GTS et Dual Acid hydraté avec deux instances');
  ok(flow.active.gts.p[0] === 0.71 && flow.active.gts.p[1] === 0.27 && flow.active.gts.p[2] === 0.44 &&
      flow.active.dual && Object.keys(flow.active.dual).length === 2 &&
      flow.active.dual[Object.keys(flow.active.dual)[0]].cut === 0.68 && flow.active.dual[Object.keys(flow.active.dual)[1]].cut === 0.32,
    'S12 préconditions : valeurs persistantes distinctes GTS (0,71 / 0,27 / 0,44) et Dual (0,68 vs 0,32)');
  ok(near(flow.active.previewFx.cut, 0.73) && near(flow.active.previewFx.res, 0.57) && near(flow.active.previewFx.dly, 0.61) &&
      near(flow.active.previewGain, 0.35) && near(flow.active.gts.preview[0], 0.73) &&
      near(flow.active.gts.preview[1], 0.57) && near(flow.active.gts.preview[2], 0.61) &&
      Object.values(flow.active.dual).every(d => near(d.preview[0], 0.73) && near(d.preview[1], 0.57)),
    'S12 préconditions : overlays cut/res/dly actifs sur GTS et Dual, volume de monitoring à 0,35');
  ok(flow.afterSwitchV2.snd === 'v2' && flow.afterSwitchV2.storedSnd === 'v2',
    'S12-1 : le sélecteur réel bascule effectivement en mode V2 (état et stockage)');
  const neutralFx = p => near(p.cut, 0.5) && near(p.res, 0.55) && near(p.dly, 0.25) && near(p.vol, 0.8);
  ok(neutralFx(flow.afterSwitchV2.previewFx) && near(flow.afterSwitchV2.previewGain, 0.8),
    'S12-2 : le passage en V2 neutralise I5.previewFx et le volume de monitoring');
  ok(flow.afterSwitchV2.gts.preview.every(v => v === null) &&
      Object.values(flow.afterSwitchV2.dual).every(d => d.preview.every(v => v === null)) &&
      flow.afterSwitchV2.winners.length === 0,
    'S12-3 : le passage en V2 ne laisse aucun preview GTS ni Dual actif ni d’exception locale');
  const persistentDual = state => Object.fromEntries(Object.entries(state).map(([id, d]) => [id, {
    descCut: d.descCut, descRes: d.descRes, cut: d.cut, res: d.res
  }]));
  ok(flow.afterSwitchV2.gts.p[0] === 0.71 && flow.afterSwitchV2.gts.p[1] === 0.27 && flow.afterSwitchV2.gts.p[2] === 0.44 &&
      JSON.stringify(persistentDual(flow.afterSwitchV2.dual)) === JSON.stringify(persistentDual(flow.active.dual)) &&
      JSON.stringify(flow.afterSwitchV2.lsParams) === JSON.stringify(flow.active.lsParams),
    'S12-4 : le passage en V2 ne modifie ni les paramètres persistants GTS ni les descripteurs/moteurs Dual');
  ok(flow.afterSwitchV2.sliders.join(',') === '50,55,25,80' && flow.afterSwitchV2.i5params && Object.keys(flow.afterSwitchV2.i5params).length >= 3,
    'S12-5 : après passage en V2, les sliders reflètent fx (50/55/25/80) et I5.params reste présent');

  ok(near(flow.afterV2Fx.fx.cut, 0.66) && near(flow.afterV2Fx.fx.res, 0.40) &&
      near(flow.afterV2Fx.fx.dly, 0.62) && near(flow.afterV2Fx.fx.vol, 0.35) &&
      near(flow.afterV2Fx.fx.bus, 0.35) && near(flow.afterV2Fx.fx.dlySend, 0.62),
    'S12-6 : en V2, #cut/#res/#dly/#vol pilotent fx et le bus audio V2 (gain 0,35, envoi delay 0,62)');
  ok(neutralFx(flow.afterV2Fx.previewFx) && near(flow.afterV2Fx.previewGain, 0.8),
    'S12-7 : en V2, les sliders FX n’écrivent pas dans I5.previewFx et ne touchent pas le monitoring GTS');
  ok(flow.afterV2Fx.gts.preview.every(v => v === null) &&
      Object.values(flow.afterV2Fx.dual).every(d => d.preview.every(v => v === null)),
    'S12-8 : en V2, les sliders FX ne créent aucun preview GTS ni Dual');
  ok(JSON.stringify(flow.afterV2Fx.gts) === JSON.stringify(flow.beforeV2Fx.gts) &&
      JSON.stringify(flow.afterV2Fx.dual) === JSON.stringify(flow.beforeV2Fx.dual) &&
      JSON.stringify(flow.afterV2Fx.i5params) === JSON.stringify(flow.beforeV2Fx.i5params) &&
      JSON.stringify(flow.afterV2Fx.lsParams) === JSON.stringify(flow.beforeV2Fx.lsParams) &&
      flow.afterV2Fx.lsRaw === flow.beforeV2Fx.lsRaw && flow.afterV2Fx.storedSnd === 'v2',
    'S12-9 : en V2, les sliders FX ne modifient ni GTS, ni Dual, ni I5.params, ni le stockage gts3-sound');

  ok(flow.afterKnobV2.gts.p[0] === 0.27 && flow.afterKnobV2.i5cut === 0.27 && flow.afterKnobV2.lscut === 0.27 &&
      flow.afterKnobV2.knob === 0.27 && flow.afterKnobV2.storedSnd === 'v2',
    'S12-10 : un potard GTS manipulé en V2 met à jour P, I5.params et gts3-sound (mode V2 conservé)');
  ok(flow.afterKnobV2.sliders.join(',') === flow.afterV2Fx.sliders.join(',') &&
      flow.afterKnobV2.sliders.join(',') === '66,40,62,35',
    'S12-11 : un potard GTS manipulé en V2 ne déplace pas les sliders FX');
  ok(near(flow.afterKnobV2.fx.cut, 0.66) && near(flow.afterKnobV2.fx.res, 0.40) &&
      near(flow.afterKnobV2.fx.dly, 0.62) && near(flow.afterKnobV2.fx.vol, 0.35) &&
      near(flow.afterKnobV2.fx.bus, 0.35) && near(flow.afterKnobV2.fx.dlySend, 0.62),
    'S12-12 : un potard GTS manipulé en V2 ne modifie pas fx ni le son V2');
  ok(neutralFx(flow.afterKnobV2.previewFx) && flow.afterKnobV2.gts.preview.every(v => v === null) &&
      Object.values(flow.afterKnobV2.dual).every(d => d.preview.every(v => v === null)) &&
      JSON.stringify(flow.afterKnobV2.dual) === JSON.stringify(flow.beforeV2Fx.dual),
    'S12-13 : un potard GTS manipulé en V2 ne contamine aucun preview GTS/Dual et ne change pas les Dual');

  ok(flow.afterReturnGts.snd === 'gts' && flow.afterReturnGts.storedSnd === 'gts',
    'S12-14 : le sélecteur réel rebascule en mode GTS (état et stockage)');
  ok(neutralFx(flow.afterReturnGts.previewFx) && flow.afterReturnGts.gts.preview.every(v => v === null) &&
      Object.values(flow.afterReturnGts.dual).every(d => d.preview.every(v => v === null)) &&
      near(flow.afterReturnGts.previewGain, 0.8) && flow.afterReturnGts.winners.length === 0,
    'S12-15 : le retour en GTS ne réactive aucun overlay V2/GTS/Dual résiduel ni exception locale');
  ok(flow.afterReturnGts.gts.p[0] === 0.27 && flow.afterReturnGts.gts.p[1] === 0.27 && flow.afterReturnGts.gts.p[2] === 0.44 &&
      flow.afterReturnGts.i5cut === 0.27 && flow.afterReturnGts.lscut === 0.27 &&
      flow.afterReturnGts.dual[Object.keys(flow.afterReturnGts.dual)[0]].cut === 0.68 &&
      flow.afterReturnGts.dual[Object.keys(flow.afterReturnGts.dual)[1]].cut === 0.32,
    'S12-16 : en GTS, les valeurs persistantes effectives sont celles de P (GTS 0,27/0,27/0,44 ; Dual 0,68 et 0,32)');
  ok(flow.afterReturnGts.sliders.join(',') === '50,55,25,80' &&
      flow.afterReturnGts.rows.length === 2 && flow.afterReturnGts.rows.every(row => row.includes('Valeurs persistantes effectives')) &&
      !flow.afterReturnGts.rows.some(row => row.includes('Aperçu FX actif')),
    'S12-17 : retour en GTS avec sliders au neutre et badges Dual « Valeurs persistantes effectives »');
  ok(near(flow.afterReturnGts.fx.cut, 0.66) && near(flow.afterReturnGts.fx.res, 0.40) &&
      near(flow.afterReturnGts.fx.dly, 0.62) && near(flow.afterReturnGts.fx.vol, 0.35) &&
      near(flow.afterReturnGts.fx.bus, 0.35) && near(flow.afterReturnGts.fx.dlySend, 0.62),
    'S12-17b : le retour en GTS conserve l’état V2 fx/bus isolé sans l’exposer comme aperçu');
  const gNext = flow.afterGtsGesture;
  ok(gNext.snd === 'gts' && gNext.storedSnd === 'gts' && near(gNext.previewFx.cut, 0.64) &&
      near(gNext.previewFx.res, 0.58) && near(gNext.previewFx.dly, 0.52) && near(gNext.previewFx.vol, 0.45) &&
      near(gNext.previewGain, 0.45) && near(gNext.gts.preview[0], 0.64) &&
      near(gNext.gts.preview[1], 0.58) && near(gNext.gts.preview[2], 0.52) &&
      Object.values(gNext.dual).every(d => near(d.preview[0], 0.64) && near(d.preview[1], 0.58)) &&
      gNext.rows.length === 2 && gNext.rows.every(row => row.includes('Aperçu FX actif')),
    'S12-21 : après retour en GTS, les sliders pilotent les overlays GTS et Dual selon H1');
  ok(gNext.gtsStored[0] === 0.27 && gNext.gtsStored[1] === 0.27 && gNext.gtsStored[2] === 0.44 &&
      gNext.i5cut === 0.27 && gNext.lscut === 0.27 && gNext.lsRaw === flow.afterReturnGts.lsRaw &&
      gNext.dual[Object.keys(gNext.dual)[0]].cut === 0.68 &&
      gNext.dual[Object.keys(gNext.dual)[1]].cut === 0.32 &&
      near(gNext.fx.cut, 0.66) && near(gNext.fx.res, 0.40) && near(gNext.fx.dly, 0.62) &&
      near(gNext.fx.vol, 0.35) && near(gNext.fx.bus, 0.35) && near(gNext.fx.dlySend, 0.62) &&
      gNext.winners.length === 0,
    'S12-22 : le geste GTS après retour ne modifie ni les persistants, ni le stockage, ni l’état FX V2 isolé');
  const localCut = flow.afterDualLocalCut;
  ok(localCut.descriptorA === 0.70 && localCut.engineA === 0.70 && localCut.engineB === 0.32 &&
      localCut.previewACut === undefined && near(localCut.previewARes, 0.58) &&
      near(localCut.previewBCut, 0.64) && near(localCut.previewBRes, 0.58) &&
      near(localCut.gtsPreviewCut, 0.64) && near(localCut.gtsPreviewRes, 0.58) &&
      localCut.rows.length === 2 && localCut.rows.every(row => /Aperçu FX actif/.test(row)),
    'S12-23 : en GTS, une écriture locale de cut sur A n’efface que cet overlay ; res reste en aperçu sur A, B et GTS');
  const local = flow.afterDualLocal;
  ok(local.descriptorARes === 0.42 && local.engineARes === 0.42 &&
      local.previewACut === undefined && local.previewARes === undefined &&
      near(local.previewBCut, 0.64) && near(local.previewBRes, 0.58) &&
      near(local.gtsPreviewCut, 0.64) && near(local.gtsPreviewRes, 0.58) &&
      local.gtsStored[0] === 0.27 && local.gtsStored[1] === 0.27 && local.gtsStored[2] === 0.44 &&
      near(local.fx.cut, 0.66) && near(local.fx.vol, 0.35) && near(local.fx.bus, 0.35) &&
      local.rows.length === 2 && /Valeurs persistantes effectives/.test(local.rows[0]) &&
      /Aperçu FX actif/.test(local.rows[1]),
    'S12-24 : après écriture locale de cut et res sur A, A affiche ses valeurs persistantes ; B et GTS restent en aperçu, persistants GTS et fx V2 inchangés');

  // 7) Création d'un moteur GTS après un geste FX V2, sans moteur préalable.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#i5panel');
  await page.waitForSelector('#v3dualacid');
  const lateEngine = await page.evaluate(() => {
    const lsObj = () => JSON.parse(localStorage.getItem(I5_SND_KEY) || '{}');
    const setSlider = (id, v) => { const el = $(id); el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    const setMode = mode => { const sel = $('i5snd'); sel.value = mode; sel.dispatchEvent(new Event('change', { bubbles: true })); };
    const pv = e => ['acid.cut', 'acid.res', 'lead.dly'].map(id => { const v = e.getPreviewParam(id); return v === undefined ? null : v; });
    const previewFx = () => ({ cut: I5.previewFx.cut, res: I5.previewFx.res, dly: I5.previewFx.dly, vol: I5.previewFx.vol });
    if (!ac) initAudio();
    const hadEngine = !!I5.eng;
    setMode('v2');
    setSlider('cut', 66); setSlider('res', 40); setSlider('dly', 62); setSlider('vol', 35);
    const beforeGts = { hadEngine, hasEngine: !!I5.eng, snd: I5.snd, fx: { cut: fx.cut, res: fx.res, dly: fx.dly, vol: fx.vol, bus: bus.gain.value, dlySend: dlySend.gain.value }, previewFx: previewFx(), i5params: Object.keys(I5.params).length };
    setMode('gts');
    const afterModeGts = { snd: I5.snd, hasEngine: !!I5.eng, previewFx: previewFx(), storedSnd: lsObj().snd || null };
    const engine = i5Engine();
    return {
      beforeGts, afterModeGts,
      afterEngine: {
        prev: pv(engine), p: [engine.getParam('acid.cut'), engine.getParam('acid.res'), engine.getParam('lead.dly')],
        previewFx: previewFx(), sliders: [$('cut').value, $('res').value, $('dly').value, $('vol').value],
        fx: { cut: fx.cut, res: fx.res, dly: fx.dly, vol: fx.vol, bus: bus.gain.value, dlySend: dlySend.gain.value }
      }
    };
  });
  ok(!lateEngine.beforeGts.hadEngine && !lateEngine.beforeGts.hasEngine && lateEngine.beforeGts.snd === 'v2' &&
      near(lateEngine.beforeGts.fx.cut, 0.66) && near(lateEngine.beforeGts.fx.vol, 0.35) &&
      near(lateEngine.beforeGts.fx.bus, 0.35) && near(lateEngine.beforeGts.fx.dlySend, 0.62) &&
      neutralFx(lateEngine.beforeGts.previewFx),
    'S12-18 : geste FX en V2 sans moteur GTS : fx et bus V2 changent, I5.previewFx reste au neutre');
  ok(lateEngine.afterModeGts.snd === 'gts' && lateEngine.afterModeGts.storedSnd === 'gts' &&
      !lateEngine.afterModeGts.hasEngine && neutralFx(lateEngine.afterModeGts.previewFx),
    'S12-19 : passage en GTS avant création du moteur : aucun overlay V2 n’est récupéré');
  ok(lateEngine.afterEngine.prev.every(v => v === null) &&
      lateEngine.afterEngine.p[0] === 0.38 && lateEngine.afterEngine.p[1] === 0.6 && lateEngine.afterEngine.p[2] === 0.4 &&
      neutralFx(lateEngine.afterEngine.previewFx) && lateEngine.afterEngine.sliders.join(',') === '50,55,25,80' &&
      near(lateEngine.afterEngine.fx.cut, 0.66) && near(lateEngine.afterEngine.fx.vol, 0.35) &&
      near(lateEngine.afterEngine.fx.bus, 0.35) && near(lateEngine.afterEngine.fx.dlySend, 0.62),
    'S12-20 : moteur GTS créé après un geste FX V2 : aucun preview parasite, P aux défauts, sliders GTS au neutre');

  // 8) Création puis hydratation d'une paire Dual Acid pendant que V2 est actif,
  //    sans paire préexistante créée en GTS.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#i5panel');
  await page.waitForSelector('#v3dualacid');
  const lateDual = await page.evaluate(() => {
    const lsObj = () => JSON.parse(localStorage.getItem(I5_SND_KEY) || '{}');
    const setSlider = (id, v) => { const el = $(id); el.value = String(v); el.dispatchEvent(new Event('input', { bubbles: true })); };
    const setMode = mode => { const sel = $('i5snd'); sel.value = mode; sel.dispatchEvent(new Event('change', { bubbles: true })); };
    const pv = e => ['acid.cut', 'acid.res', 'lead.dly'].map(id => { const v = e.getPreviewParam(id); return v === undefined ? null : v; });
    const previewFx = () => ({ cut: I5.previewFx.cut, res: I5.previewFx.res, dly: I5.previewFx.dly, vol: I5.previewFx.vol });
    const fxState = () => ({ cut: fx.cut, res: fx.res, dly: fx.dly, vol: fx.vol, bus: bus.gain.value, dlySend: dlySend.gain.value });
    const sliders = () => [$('cut').value, $('res').value, $('dly').value, $('vol').value];
    if (!ac) initAudio();
    const preexistingDual = (S.v3instances || []).length;
    // Préparer un aperçu GTS actif puis passer en V2 avant toute création Dual.
    setMode('gts');
    const gts = i5Engine();
    gts.setParam('acid.cut', 0.71); gts.setParam('acid.res', 0.27); gts.setParam('lead.dly', 0.44);
    setSlider('cut', 73); setSlider('res', 57); setSlider('dly', 61); setSlider('vol', 35);
    const beforeV2 = {
      dual: (S.v3instances || []).length, previewFx: previewFx(), previewGain: I5.previewMaster.gain.value,
      gts: [gts.getParam('acid.cut'), gts.getParam('acid.res'), gts.getParam('lead.dly')], gtsPrev: pv(gts)
    };
    setMode('v2');
    const v2State = {
      snd: I5.snd, storedSnd: lsObj().snd || null, previewFx: previewFx(), previewGain: I5.previewMaster.gain.value,
      gtsPrev: pv(gts), gts: [gts.getParam('acid.cut'), gts.getParam('acid.res'), gts.getParam('lead.dly')]
    };
    // Geste FX V2 (fx uniquement) avant la création de la paire.
    setSlider('cut', 66); setSlider('res', 40); setSlider('dly', 62); setSlider('vol', 35);
    const fxBeforeCreate = fxState();
    // Création par le bouton réel (v3DualCreatePair), puis hydratation par startPlay() (chemin de production).
    const btn = [...V3DUAL.panel.querySelectorAll('button')].find(b => /Créer deux Acid indépendants/.test(b.textContent));
    if (!btn) throw new Error('bouton de création Dual introuvable');
    btn.click();
    const afterCreate = {
      snd: I5.snd, storedSnd: lsObj().snd || null, dualCount: (S.v3instances || []).length, trackCount: (S.v3tracks || []).length,
      instanceIds: (S.v3instances || []).map(x => x.instanceId),
      descriptorCuts: (S.v3instances || []).map(x => x.params['acid.cut']),
      readyBeforeHydrate: V3DUAL.ready, enginesBeforeHydrate: V3DUAL.manager ? V3DUAL.manager.list().length : 0,
      previewFx: previewFx(), fx: fxState(), sliders: sliders(), previewGain: I5.previewMaster ? I5.previewMaster.gain.value : null
    };
    startPlay();
    const hosts = V3DUAL.manager ? V3DUAL.manager.list() : [];
    const engines = hosts.map(h => V3DUAL.manager.get(h.instanceId).engine);
    const afterHydrate = {
      snd: I5.snd, storedSnd: lsObj().snd || null, playing: playing,
      ready: V3DUAL.ready, hostCount: hosts.length, descriptorCount: (S.v3instances || []).length,
      instanceIds: (S.v3instances || []).map(x => x.instanceId), hostIds: hosts.map(h => h.instanceId),
      distinctIds: hosts.length === 2 && new Set(hosts.map(h => h.instanceId)).size === 2,
      distinctEngines: engines.length === 2 && engines[0] !== engines[1] && engines[0].out !== engines[1].out,
      engineCuts: engines.map(e => e.getParam('acid.cut')), engineRes: engines.map(e => e.getParam('acid.res')),
      descriptorCuts: (S.v3instances || []).map(x => x.params['acid.cut']), descriptorRes: (S.v3instances || []).map(x => x.params['acid.res']),
      previews: engines.map(e => pv(e)), gtsPreviews: pv(gts),
      previewFx: previewFx(), previewGain: I5.previewMaster.gain.value, winners: Array.from(V3DUAL.previewWinners),
      fx: fxState(), sliders: sliders(), gts: [gts.getParam('acid.cut'), gts.getParam('acid.res'), gts.getParam('lead.dly')],
      gtsI5: [I5.params['acid.cut'], I5.params['acid.res'], I5.params['lead.dly']]
    };
    stopPlay();
    const afterStop = { playing: playing, snd: I5.snd, storedSnd: lsObj().snd || null };
    // Retour GTS réel : aucun overlay résiduel, puis un geste GTS s'applique aux deux nouveaux moteurs.
    const idsAfter = (S.v3instances || []).map(x => x.instanceId);
    setMode('gts');
    const returnGts = {
      snd: I5.snd, storedSnd: lsObj().snd || null, ready: V3DUAL.ready,
      previews: idsAfter.map(id => pv(V3DUAL.manager.get(id).engine)), gtsPreviews: pv(gts),
      previewFx: previewFx(), previewGain: I5.previewMaster.gain.value, sliders: sliders(), winners: Array.from(V3DUAL.previewWinners),
      fx: fxState(), engineCuts: idsAfter.map(id => V3DUAL.manager.get(id).engine.getParam('acid.cut')),
      engineRes: idsAfter.map(id => V3DUAL.manager.get(id).engine.getParam('acid.res')),
      rows: Array.from(V3DUAL.panel.querySelectorAll('.row')).filter(row => row.querySelector('[data-preview-status]')).map(row => row.textContent)
    };
    setSlider('cut', 77); setSlider('res', 59);
    const afterReturnGesture = {
      previews: idsAfter.map(id => pv(V3DUAL.manager.get(id).engine)), gtsPreviews: pv(gts),
      previewFx: previewFx(), winners: Array.from(V3DUAL.previewWinners),
      descCuts: (S.v3instances || []).map(x => x.params['acid.cut']), engineCuts: idsAfter.map(id => V3DUAL.manager.get(id).engine.getParam('acid.cut')),
      rows: Array.from(V3DUAL.panel.querySelectorAll('.row')).filter(row => row.querySelector('[data-preview-status]')).map(row => row.textContent)
    };
    setSlider('cut', 50); setSlider('res', 55);
    return { preexistingDual, beforeV2, v2State, fxBeforeCreate, afterCreate, afterHydrate, afterStop, returnGts, afterReturnGesture };
  });

  ok(lateDual.preexistingDual === 0 && lateDual.beforeV2.dual === 0 &&
      near(lateDual.beforeV2.previewFx.cut, 0.73) && near(lateDual.beforeV2.previewGain, 0.35) &&
      near(lateDual.beforeV2.gtsPrev[0], 0.73) && lateDual.v2State.snd === 'v2' && lateDual.v2State.storedSnd === 'v2' &&
      neutralFx(lateDual.v2State.previewFx) && near(lateDual.v2State.previewGain, 0.8) && lateDual.v2State.gtsPrev.every(v => v === null),
    'S12-25 : préconditions création Dual tardive — aucune paire avant V2, aperçu GTS actif puis neutralisé par la bascule V2 réelle');
  ok(lateDual.afterCreate.snd === 'v2' && lateDual.afterCreate.storedSnd === 'v2' &&
      lateDual.afterCreate.dualCount === 2 && lateDual.afterCreate.trackCount === 2 &&
      lateDual.afterCreate.instanceIds.length === 2 && new Set(lateDual.afterCreate.instanceIds).size === 2 &&
      near(lateDual.afterCreate.descriptorCuts[0], 0.68) && near(lateDual.afterCreate.descriptorCuts[1], 0.32) &&
      lateDual.afterCreate.readyBeforeHydrate === false && lateDual.afterCreate.enginesBeforeHydrate === 0 &&
      neutralFx(lateDual.afterCreate.previewFx) && sameFx(lateDual.afterCreate.fx, lateDual.fxBeforeCreate) &&
      lateDual.afterCreate.sliders.join(',') === '66,40,62,35' && near(lateDual.afterCreate.previewGain, 0.8),
    'S12-26 : paire Dual créée par le bouton réel pendant V2 — deux identifiants distincts, aucun moteur avant hydratation, previewFx neutre');
  ok(lateDual.afterHydrate.snd === 'v2' && lateDual.afterHydrate.storedSnd === 'v2' && lateDual.afterHydrate.playing === true &&
      lateDual.afterHydrate.ready === true && lateDual.afterHydrate.hostCount === 2 && lateDual.afterHydrate.descriptorCount === 2 &&
      lateDual.afterHydrate.distinctIds && lateDual.afterHydrate.distinctEngines &&
      lateDual.afterHydrate.instanceIds.join('|') === lateDual.afterHydrate.hostIds.join('|'),
    'S12-27 : hydratation réelle pendant V2 via startPlay() — deux moteurs distincts, deux identifiants distincts, mode V2 conservé');
  ok(lateDual.afterHydrate.previews.every(p => p.every(v => v === null)) &&
      lateDual.afterHydrate.gtsPreviews.every(v => v === null) &&
      neutralFx(lateDual.afterHydrate.previewFx) && near(lateDual.afterHydrate.previewGain, 0.8) &&
      lateDual.afterHydrate.winners.length === 0,
    'S12-28 : aucun overlay GTS appliqué aux deux moteurs Dual créés en V2 ; I5.previewFx, volume et exceptions restent neutres');
  ok(lateDual.afterHydrate.descriptorCuts.join(',') === '0.68,0.32' && lateDual.afterHydrate.engineCuts.join(',') === '0.68,0.32' &&
      lateDual.afterHydrate.descriptorRes.every(v => v === undefined) && lateDual.afterHydrate.engineRes.every(v => near(v, 0.6)) &&
      lateDual.afterHydrate.gts.join(',') === '0.71,0.27,0.44' && lateDual.afterHydrate.gtsI5.join(',') === '0.71,0.27,0.44' &&
      sameFx(lateDual.afterHydrate.fx, lateDual.fxBeforeCreate) && lateDual.afterHydrate.sliders.join(',') === '66,40,62,35' &&
      lateDual.afterStop.playing === false && lateDual.afterStop.snd === 'v2' && lateDual.afterStop.storedSnd === 'v2',
    'S12-29 : les paramètres persistants (descripteurs, moteurs Dual, GTS) et l’état FX V2 ne sont pas modifiés par l’hydratation en V2');
  ok(lateDual.returnGts.snd === 'gts' && lateDual.returnGts.storedSnd === 'gts' && lateDual.returnGts.ready === true &&
      lateDual.returnGts.previews.every(p => p.every(v => v === null)) && lateDual.returnGts.gtsPreviews.every(v => v === null) &&
      neutralFx(lateDual.returnGts.previewFx) && near(lateDual.returnGts.previewGain, 0.8) &&
      lateDual.returnGts.sliders.join(',') === '50,55,25,80' && lateDual.returnGts.winners.length === 0 &&
      sameFx(lateDual.returnGts.fx, lateDual.fxBeforeCreate) &&
      lateDual.returnGts.engineCuts.join(',') === '0.68,0.32' && lateDual.returnGts.engineRes.every(v => near(v, 0.6)) &&
      lateDual.returnGts.rows.length === 2 && lateDual.returnGts.rows.every(r => r.includes('Valeurs persistantes effectives')),
    'S12-30 : retour GTS réel après hydratation tardive — aucun overlay résiduel, sliders au neutre, persistants et fx V2 conservés');
  ok(lateDual.afterReturnGesture.previews.every(p => near(p[0], 0.77) && near(p[1], 0.59) && p[2] === null) &&
      near(lateDual.afterReturnGesture.gtsPreviews[0], 0.77) && near(lateDual.afterReturnGesture.gtsPreviews[1], 0.59) &&
      lateDual.afterReturnGesture.winners.length === 0 && lateDual.afterReturnGesture.descCuts.join(',') === '0.68,0.32' &&
      lateDual.afterReturnGesture.engineCuts.join(',') === '0.68,0.32' && near(lateDual.afterReturnGesture.previewFx.cut, 0.77) &&
      lateDual.afterReturnGesture.rows.length === 2 && lateDual.afterReturnGesture.rows.every(r => r.includes('Aperçu FX actif')),
    'S12-31 : après retour GTS, un geste global réel s’applique aux deux nouveaux moteurs sans modifier leurs paramètres persistants');

  // 9) Aucune erreur JavaScript pendant les scénarios.
  ok(errors.length === 0, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fail ? fail + ' échec(s) sur ' + (pass + fail) : 'tout est vert (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERREUR navigateur isolation V2/GTS : ' + (e.stack || e)); process.exit(2); });
