#!/usr/bin/env node
'use strict';
/* Régression D72-01 : les overlays live ne doivent jamais détruire l'enveloppe Acid. */
const { chromium } = require('playwright');
const path = require('path');
let pass = 0, fail = 0;
const ok = (value, label) => { if (value) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL);
  await page.waitForSelector('#i5panel');
  const result = await page.evaluate(() => {
    I5.snd = 'gts';
    if (!ac) initAudio();
    // A-efface avant création moteur : import et potard persistants doivent
    // neutraliser toute macro FX en attente, y compris sans moteur instancié.
    I5.previewFx.cut = 0.83; syncFx();
    const preEngineImportCount = i5Import(JSON.stringify({ params: { 'acid.cut': 0.66 } }));
    const preEngineImportClearsFx = preEngineImportCount === 1 && I5.previewFx.cut === 0.5 && $('cut').value === '50' && I5.params['acid.cut'] === 0.66;
    I5.previewFx.cut = 0.83; syncFx();
    I5.tab = 'acid'; i5Panel();
    const preEngineKnob = document.querySelector('#i5panel [data-id="acid.cut"]');
    preEngineKnob._set(0.71);
    const preEnginePersistentClearsFx = I5.previewFx.cut === 0.5 && $('cut').value === '50' && I5.params['acid.cut'] === 0.71;
    const engine = i5Engine();
    const preEngineOverlayAbsent = engine.getPreviewParam('acid.cut') === undefined;
    const now = ac.currentTime;
    engine.noteOn('acid', 60, 112, now + 0.12);
    const nodes = engine._acidNodes();
    if (!nodes || !nodes.cutSrc || !nodes.envSrc) throw new Error('Acid split sources unavailable');
    const events = [];
    const methods = ['cancelScheduledValues', 'setValueAtTime', 'setTargetAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime'];
    const watch = (param, name) => methods.forEach(method => {
      const original = param[method].bind(param);
      param[method] = (...args) => { events.push({ name, method, args }); return original(...args); };
    });
    watch(nodes.cutSrc.offset, 'cut');
    watch(nodes.envSrc.offset, 'env');
    watch(nodes.f1.Q, 'q1');
    watch(nodes.f2.Q, 'q2');

    engine.setPreviewParams({ 'acid.cut': 0.82, 'acid.res': 0.72, 'lead.dly': 0.61 }, now + 0.18);
    const first = events.slice();
    const firstCut = first.filter(e => e.name === 'cut');
    const firstEnv = first.filter(e => e.name === 'env');
    const firstQ = first.filter(e => e.name === 'q1' || e.name === 'q2');
    events.length = 0;

    for (let i = 0; i < 10; i++) {
      engine.setPreviewParams({ 'acid.cut': 0.82, 'acid.res': 0.72, 'lead.dly': 0.61 }, now + 0.2 + i * 0.001);
    }
    const idempotentCount = events.length;
    events.length = 0;

    engine.setPreviewParam('acid.cut', 0.31, now + 0.25);
    const cutoffOnly = events.slice();
    events.length = 0;
    engine.setPreviewParam('acid.res', 0.44, now + 0.26);
    const resonanceOnly = events.slice();
    events.length = 0;

    // Aligner les macros UI sur les overlays actuellement actifs avant de mesurer
    // l'isolation du Volume/BPM : syncFx ne doit alors constater aucun delta Acid.
    I5.previewFx.cut = 0.31; I5.previewFx.res = 0.44; I5.previewFx.dly = 0.61;
    syncFx();
    events.length = 0;
    // Volume et BPM appellent syncFx dans l'UI historique : aucun de ces gestes
    // ne doit écrire sur les paramètres Acid d'un moteur déjà actif.
    I5.previewFx.vol = Math.max(0.01, Number(I5.previewFx.vol) - 0.07);
    syncFx();
    S.bpm = Math.min(220, S.bpm + 1);
    syncFx();
    const volumeBpmCount = events.length;
    events.length = 0;

    // Le changement de cutoff après programmation d'une note lookahead ne doit
    // ni annuler ni réécrire l'enveloppe déjà planifiée sur envSrc.
    const future = ac.currentTime + 0.6;
    engine.trigger({ id: 'acid', note: 64, vel: 105, dur: 0.5, acc: true, slideIn: false }, future, 0.125);
    events.length = 0;
    engine.setPreviewParam('acid.cut', 0.67, future - 0.08);
    const lookaheadEnvEvents = events.filter(e => e.name === 'env').length;
    const lookaheadCutEvents = events.filter(e => e.name === 'cut').length;
    events.length = 0;

    // A-efface : un CC est une écriture persistante ; il efface l'overlay ciblé
    // et révèle immédiatement la nouvelle valeur persistante.
    engine.cc('acid', 74, 91);
    const ccWithOverlay = events.length;
    events.length = 0;
    engine.clearPreviewParam('acid.cut');
    const clearCut = events.filter(e => e.name === 'cut').length;
    const clearEnv = events.filter(e => e.name === 'env').length;

    const storedCutAfterCC = engine.getParam('acid.cut');
    const i5ParamAfterCC = I5.params['acid.cut']; // Capturé immédiatement : les gestes suivants modifient volontairement P/I5.
    const previewAfterClear = engine.getPreviewParam('acid.cut');
    const saved = JSON.stringify(engine.getParams());
    engine.setPreviewParam('acid.cut', 0.22);
    const savedAfterPreview = JSON.stringify(engine.getParams());
    // Même une écriture persistante de la valeur déjà stockée doit effacer l'overlay.
    engine.setParam('acid.cut', engine.getParam('acid.cut'));
    const sameValuePersistentClearsFx = engine.getPreviewParam('acid.cut') === undefined && I5.previewFx.cut === 0.5 && $('cut').value === '50';

    // Les potards du panneau Synthé GTS et les macros « Son de l'écoute »
    // doivent piloter une valeur Acid commune, dans les deux sens.
    I5.tab = 'acid'; i5Panel();
    const linkedCutKnob = document.querySelector('#i5panel [data-id="acid.cut"]');
    linkedCutKnob._set(0.71);
    const synthToFx = I5.previewFx.cut === 0.5 && $('cut').value === '50' &&
      engine.getParam('acid.cut') === 0.71 && engine.getPreviewParam('acid.cut') === undefined;
    $('cut').value = '42';
    $('cut').dispatchEvent(new Event('input', { bubbles: true }));
    const fxToSynth = I5.previewFx.cut === 0.42 && engine.getParam('acid.cut') === 0.71 &&
      engine.getPreviewParam('acid.cut') === 0.42 &&
      Number(linkedCutKnob.getAttribute('aria-valuenow')) === 0.71;
    linkedCutKnob._set(0.66);
    const gtsWritePreservesV2Fx = fx.cut === 0.5 && I5.previewFx.cut === 0.5 && engine.getPreviewParam('acid.cut') === undefined;
    const a = nodes.cutSrc, b = nodes.envSrc;
    let aStop = 0, aDisconnect = 0, bStop = 0, bDisconnect = 0;
    const stopA = a.stop.bind(a), discA = a.disconnect.bind(a);
    const stopB = b.stop.bind(b), discB = b.disconnect.bind(b);
    a.stop = (...args) => { aStop++; return stopA(...args); };
    a.disconnect = (...args) => { aDisconnect++; return discA(...args); };
    b.stop = (...args) => { bStop++; return stopB(...args); };
    b.disconnect = (...args) => { bDisconnect++; return discB(...args); };
    engine.dispose();

    // Même contrat sur les deux moteurs réels du runtime Dual Acid.
    S.v3instances = []; S.v3tracks = []; I5.snd = 'v2';
    v3DualCreatePair();
    const dualHydrated = v3DualHydrate();
    const dualEngines = V3DUAL.manager.list().map(host => V3DUAL.manager.get(host.instanceId).engine);
    const dualLogs = [[], []], dualNodes = dualEngines.map((e, i) => {
      e.noteOn('acid', 55 + i * 5, 108, ac.currentTime + 0.1);
      const n = e._acidNodes();
      const watchDual = (param, name) => methods.forEach(method => {
        const original = param[method].bind(param);
        param[method] = (...args) => { dualLogs[i].push({ name, method, args }); return original(...args); };
      });
      watchDual(n.cutSrc.offset, 'cut'); watchDual(n.envSrc.offset, 'env');
      watchDual(n.f1.Q, 'q1'); watchDual(n.f2.Q, 'q2');
      return n;
    });
    I5.previewFx.cut = 0.73; I5.previewFx.res = 0.56;
    v3DualApplyPreviewFx();
    const dualChanged = dualLogs.map(log => ({ count: log.length, env: log.filter(e => e.name === 'env').length }));
    dualLogs.forEach(log => { log.length = 0; });
    for (let i = 0; i < 10; i++) v3DualApplyPreviewFx();
    const dualIdempotent = dualLogs.map(log => log.length);
    const dualStored = dualEngines.map(e => e.getParam('acid.cut'));
    const dualPreview = dualEngines.map(e => [e.getPreviewParam('acid.cut'), e.getPreviewParam('acid.res')]);
    const dualIndependent = dualNodes.length === 2 && dualNodes[0].cutSrc !== dualNodes[1].cutSrc &&
      dualNodes[0].envSrc !== dualNodes[1].envSrc;
    V3DUAL.manager.dispose();
    return {
      firstCut: firstCut.length, firstEnv: firstEnv.length, firstQ: firstQ.length,
      idempotentCount,
      cutoffOnlyNames: [...new Set(cutoffOnly.map(e => e.name))],
      resonanceOnlyNames: [...new Set(resonanceOnly.map(e => e.name))],
      volumeBpmCount, lookaheadEnvEvents, lookaheadCutEvents, ccWithOverlay,
      clearCut, clearEnv, storedCutAfterCC, previewAfterClear, i5ParamAfterCC,
      projectParamsUnchanged: saved === savedAfterPreview,
      disposedSources: [aStop, aDisconnect, bStop, bDisconnect],
      disposedNodesGone: engine._acidNodes() === null,
      dualHydrated, dualCount: dualEngines.length, dualChanged, dualIdempotent,
      dualStored, dualPreview, dualIndependent, synthToFx, fxToSynth,
      preEnginePersistentClearsFx, preEngineOverlayAbsent, preEngineImportClearsFx, sameValuePersistentClearsFx,
      legacyFxUnchanged: fx.cut === 0.5 && fx.res === 0.55 && fx.dly === 0.25 && fx.vol === 0.8,
      gtsWritePreservesV2Fx
    };
  });
  ok(result.preEngineImportClearsFx, 'Un import de preset avant création du moteur efface une macro FX en attente');
  ok(result.preEnginePersistentClearsFx && result.preEngineOverlayAbsent,
    'Un potard persistant avant création du moteur efface aussi une macro FX en attente');
  ok(result.sameValuePersistentClearsFx, 'Une écriture persistante de même valeur efface aussi un overlay actif');
  ok(result.legacyFxUnchanged, 'Les macros preview ne modifient jamais l’état FX historique de V2');
  ok(result.gtsWritePreservesV2Fx, 'Un potard persistant GTS efface son overlay sans modifier l’état FX V2');
  ok(result.synthToFx && result.fxToSynth, 'Les contrôles Cutoff/Résonance sont liés dans les deux sens entre Synthé GTS et Son de l’écoute');
  ok(result.firstCut > 0 && result.firstEnv === 0 && result.firstQ > 0,
    'Cutoff/Résonance modifient leurs propres paramètres sans toucher à envSrc');
  ok(result.idempotentCount === 0, '10 réapplications identiques ne génèrent aucun événement AudioParam Acid');
  ok(result.cutoffOnlyNames.includes('cut') && !result.cutoffOnlyNames.includes('env') && !result.cutoffOnlyNames.includes('q1') && !result.cutoffOnlyNames.includes('q2'),
    'Un changement réel de Cutoff ne touche que cutSrc');
  ok(result.resonanceOnlyNames.includes('q1') && result.resonanceOnlyNames.includes('q2') && !result.resonanceOnlyNames.includes('cut') && !result.resonanceOnlyNames.includes('env'),
    'Un changement réel de Résonance ne touche que les deux Q');
  ok(result.volumeBpmCount === 0, 'Volume et BPM n’écrivent aucun AudioParam Acid');
  ok(result.lookaheadEnvEvents === 0 && result.lookaheadCutEvents > 0, 'Un changement live préserve l’enveloppe d’une note déjà planifiée');
  ok(result.ccWithOverlay > 0 && result.clearCut === 0 && result.clearEnv === 0,
    'CC persistant efface l’overlay ciblé et révèle le cutoff sans détruire l’enveloppe');
  ok(result.previewAfterClear === undefined && result.storedCutAfterCC > 0.7 && result.i5ParamAfterCC === result.storedCutAfterCC,
    'Le CC met à jour P/I5 et efface l’overlay selon A-efface (P=' + result.storedCutAfterCC + ', I5=' + result.i5ParamAfterCC + ', preview=' + result.previewAfterClear + ')');
  ok(result.projectParamsUnchanged, 'Les overlays de preview ne modifient pas les paramètres sérialisables du moteur');
  ok(result.disposedSources.every(n => n > 0) && result.disposedNodesGone,
    'dispose arrête et déconnecte les deux sources Acid');
  ok(result.dualHydrated && result.dualCount === 2 && result.dualIndependent,
    'Dual Acid crée deux moteurs avec des sources cutoff/enveloppe indépendantes');
  ok(result.dualChanged.every(x => x.count > 0 && x.env === 0) && result.dualPreview.every(x => x[0] === 0.73 && x[1] === 0.56),
    'Le changement de macros applique cutoff/Q aux deux moteurs Dual sans toucher à leurs enveloppes');
  ok(result.dualIdempotent.every(n => n === 0) && result.dualStored[0] === 0.68 && result.dualStored[1] === 0.32,
    '10 syncs Dual sans changement sont idempotents et préservent les paramètres A/B');
  ok(errors.length === 0, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fail ? fail + ' échec(s) sur ' + (pass + fail) : 'tout est vert (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERREUR navigateur Acid preview : ' + (e.stack || e)); process.exit(2); });
