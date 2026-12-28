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
    // Lecture IMMÉDIATE (avant toute écriture ultérieure du test, p. ex. linkedCutKnob._set) : la réconciliation
    // I5.params / stockage local se juge au moment du CC, pas en fin de scénario.
    const i5ParamAfterCC = I5.params['acid.cut'];
    const lsCutAfterCC = (JSON.parse(localStorage.getItem(I5_SND_KEY) || '{}').params || {})['acid.cut'];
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
    S.v3instances = []; S.v3tracks = []; I5.snd = 'gts';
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
      clearCut, clearEnv, storedCutAfterCC, previewAfterClear, i5ParamAfterCC, lsCutAfterCC,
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
  ok(result.previewAfterClear === undefined && result.storedCutAfterCC > 0.7 && result.i5ParamAfterCC === result.storedCutAfterCC && result.lsCutAfterCC === result.storedCutAfterCC,
    'Le CC met à jour P, I5.params et le stockage local, et efface l’overlay selon A-efface (P=' + result.storedCutAfterCC + ', I5=' + result.i5ParamAfterCC + ', LS=' + result.lsCutAfterCC + ', preview=' + result.previewAfterClear + ')');
  ok(result.projectParamsUnchanged, 'Les overlays de preview ne modifient pas les paramètres sérialisables du moteur');
  ok(result.disposedSources.every(n => n > 0) && result.disposedNodesGone,
    'dispose arrête et déconnecte les deux sources Acid');
  ok(result.dualHydrated && result.dualCount === 2 && result.dualIndependent,
    'Dual Acid crée deux moteurs avec des sources cutoff/enveloppe indépendantes');
  ok(result.dualChanged.every(x => x.count > 0 && x.env === 0) && result.dualPreview.every(x => x[0] === 0.73 && x[1] === 0.56),
    'Le changement de macros applique cutoff/Q aux deux moteurs Dual sans toucher à leurs enveloppes');
  ok(result.dualIdempotent.every(n => n === 0) && result.dualStored[0] === 0.68 && result.dualStored[1] === 0.32,
    '10 syncs Dual sans changement sont idempotents et préservent les paramètres A/B');
  /* ---- Scénarios CC / neutralité / reset / Dual (page rechargée, état propre) ---- */
  await page.evaluate(() => localStorage.clear());
  await page.reload(); await page.waitForSelector('#i5panel');
  const sc = await page.evaluate(() => {
    I5.snd = 'gts'; if (!ac) initAudio(); I5.tab = 'acid'; i5Panel();
    const e = i5Engine(), o = {};
    const ls = () => (JSON.parse(localStorage.getItem(I5_SND_KEY) || '{}').params || {});
    // C1 : CC, valeur différente, overlay actif sur cut ET res : seul le paramètre ciblé est effacé
    e.setPreviewParam('acid.cut', 0.2); e.setPreviewParam('acid.res', 0.9); I5.previewFx.cut = 0.2; I5.previewFx.res = 0.9; syncFx();
    e.cc('acid', 74, 100);
    o.c1 = { cutPrev: e.getPreviewParam('acid.cut'), resPrev: e.getPreviewParam('acid.res'), fxCut: I5.previewFx.cut, fxRes: I5.previewFx.res,
      i5: I5.params['acid.cut'], eng: e.getParam('acid.cut'), ls: ls()['acid.cut'] };
    // C2 : CC de MÊME valeur persistante, overlay actif : l'overlay est quand même effacé, rien de persistant ne change
    const v = e.getParam('acid.cut'); e.setPreviewParam('acid.cut', 0.15); I5.previewFx.cut = 0.15; syncFx();
    e.cc('acid', 74, 100);
    o.c2 = { prev: e.getPreviewParam('acid.cut'), fx: I5.previewFx.cut, same: e.getParam('acid.cut') === v, i5: I5.params['acid.cut'] === v, ls: ls()['acid.cut'] === v, resKept: e.getPreviewParam('acid.res') === undefined };
    // C3 : CC résonance (71) n'efface que res
    e.setPreviewParam('acid.cut', 0.3); e.setPreviewParam('acid.res', 0.8); I5.previewFx.cut = 0.3; I5.previewFx.res = 0.8; syncFx();
    e.cc('acid', 71, 40);
    o.c3 = { cutKept: e.getPreviewParam('acid.cut') === 0.3, resCleared: e.getPreviewParam('acid.res') === undefined, fxCutKept: I5.previewFx.cut === 0.3, fxResNeutral: I5.previewFx.res === 0.55 };
    // C4 : NEUTRALITÉ — déplacer un slider FX puis le remettre à la valeur neutre n'écrit AUCUN paramètre persistant
    I5.previewFx.cut = 0.5; e.clearPreviewParam('acid.cut'); e.clearPreviewParam('acid.res'); I5.previewFx.res = 0.55; syncFx();
    const before = JSON.stringify(e.getParams()), i5Before = JSON.stringify(I5.params), lsBefore = localStorage.getItem(I5_SND_KEY);
    $('cut').value = '73'; $('cut').dispatchEvent(new Event('input', { bubbles: true }));
    $('cut').value = '50'; $('cut').dispatchEvent(new Event('input', { bubbles: true }));
    $('res').value = '80'; $('res').dispatchEvent(new Event('input', { bubbles: true }));
    $('res').value = '55'; $('res').dispatchEvent(new Event('input', { bubbles: true }));
    o.c4 = { params: JSON.stringify(e.getParams()) === before, i5: JSON.stringify(I5.params) === i5Before, ls: localStorage.getItem(I5_SND_KEY) === lsBefore,
      prevCut: e.getPreviewParam('acid.cut'), prevRes: e.getPreviewParam('acid.res') };
    // C5 : « Réinitialiser ce groupe » avec overlay actif : overlay effacé, valeurs par défaut persistantes
    e.setPreviewParam('acid.cut', 0.9); I5.previewFx.cut = 0.9; syncFx();
    [...document.querySelectorAll('#i5panel button')].find(b => /Réinitialiser ce groupe/.test(b.textContent)).click();
    o.c5 = { prev: e.getPreviewParam('acid.cut'), fx: I5.previewFx.cut, cut: e.getParam('acid.cut') === GTS3.synth.BYID['acid.cut'].def, i5: I5.params['acid.cut'] === GTS3.synth.BYID['acid.cut'].def };
    // C6 : import de preset avec moteur instancié et overlay actif
    e.setPreviewParam('acid.res', 0.95); I5.previewFx.res = 0.95; syncFx();
    const n = i5Import(JSON.stringify({ params: { 'acid.res': 0.4 } }));
    o.c6 = { n, prev: e.getPreviewParam('acid.res'), fx: I5.previewFx.res, res: e.getParam('acid.res'), i5: I5.params['acid.res'] };
    // C7 : un CC sur le moteur GTS ne touche ni les paramètres des deux Acid Dual ni leurs overlays
    S.v3instances = []; S.v3tracks = []; v3DualCreatePair(); v3DualHydrate();
    const eng = S.v3instances.map(i => V3DUAL.manager.get(i.instanceId).engine);
    eng[0].setParam('acid.cut', 0.21); eng[1].setParam('acid.cut', 0.84);
    const dualBefore = eng.map(x => x.getParam('acid.cut'));
    I5.snd = 'gts'; i5Engine().cc('acid', 74, 10);
    o.c7 = { dualBefore, dualAfter: eng.map(x => x.getParam('acid.cut')), gts: i5Engine().getParam('acid.cut') };

    // S11 — écriture persistante locale sur A pendant qu'un overlay global
    // masque GTS, A et B : seul l'overlay de A doit être effacé.
    S.v3instances[0].params['acid.cut'] = 0.68;
    S.v3instances[1].params['acid.cut'] = 0.32;
    eng[0].setParam('acid.cut', 0.68);
    eng[1].setParam('acid.cut', 0.32);
    I5.previewFx.cut = 0.73;
    syncFx();
    const gtsEngine = i5Engine();
    const s11OverlayBefore = [gtsEngine.getPreviewParam('acid.cut'), ...eng.map(x => x.getPreviewParam('acid.cut'))];
    const gtsStoredBeforeS11 = gtsEngine.getParam('acid.cut');
    const dualAId = S.v3instances[0].instanceId, dualBId = S.v3instances[1].instanceId;
    v3DualCommit(dualAId, 'acid.cut', 0.91);
    v3DualRender();
    const s11Rows = Array.from(V3DUAL.panel.querySelectorAll('.row'))
      .filter(row => ['Acid A', 'Acid B'].includes(row.querySelector('strong')?.textContent.trim()))
      .map(row => row.textContent);
    o.s11 = {
      overlayBefore: s11OverlayBefore,
      descriptorA: S.v3instances.find(x => x.instanceId === dualAId).params['acid.cut'],
      descriptorB: S.v3instances.find(x => x.instanceId === dualBId).params['acid.cut'],
      engineA: V3DUAL.manager.get(dualAId).engine.getParam('acid.cut'),
      engineB: V3DUAL.manager.get(dualBId).engine.getParam('acid.cut'),
      previewGts: gtsEngine.getPreviewParam('acid.cut'),
      previewA: V3DUAL.manager.get(dualAId).engine.getPreviewParam('acid.cut'),
      previewB: V3DUAL.manager.get(dualBId).engine.getPreviewParam('acid.cut'),
      gtsStoredBefore: gtsStoredBeforeS11,
      gtsStoredAfter: gtsEngine.getParam('acid.cut'),
      globalPreview: I5.previewFx.cut,
      rows: s11Rows
    };
    // Un nouveau geste global doit lever l'override local volatil et réappliquer
    // la macro aux trois moteurs, sans toucher aux paramètres persistants.
    I5.previewFx.cut = 0.74;
    syncFx();
    o.s11Reapply = [gtsEngine.getPreviewParam('acid.cut'), ...eng.map(x => x.getPreviewParam('acid.cut'))];
    // S11c — même priorité locale pour la résonance, puis réhydratation :
    // l'override local doit survivre au remplacement des moteurs tant que la
    // macro globale ne change pas.
    I5.previewFx.res = 0.76;
    syncFx();
    v3DualCommit(dualAId, 'acid.res', 0.88);
    const s11ResBeforeHydrate = {
      descriptorA: S.v3instances.find(x => x.instanceId === dualAId).params['acid.res'],
      engineA: V3DUAL.manager.get(dualAId).engine.getParam('acid.res'),
      previewGts: gtsEngine.getPreviewParam('acid.res'),
      previewA: V3DUAL.manager.get(dualAId).engine.getPreviewParam('acid.res'),
      previewB: V3DUAL.manager.get(dualBId).engine.getPreviewParam('acid.res')
    };
    const rehydrated = v3DualHydrate();
    const rehydratedGts = i5Engine();
    const rehydratedA = V3DUAL.manager.get(dualAId).engine;
    const rehydratedB = V3DUAL.manager.get(dualBId).engine;
    const s11ResAfterHydrate = {
      ok: rehydrated && V3DUAL.ready,
      descriptorA: S.v3instances.find(x => x.instanceId === dualAId).params['acid.res'],
      engineA: rehydratedA.getParam('acid.res'),
      previewGts: rehydratedGts.getPreviewParam('acid.res'),
      previewA: rehydratedA.getPreviewParam('acid.res'),
      previewB: rehydratedB.getPreviewParam('acid.res')
    };
    // Un nouveau geste global sur res réactive ensuite la macro sur les trois.
    I5.previewFx.res = 0.77;
    syncFx();
    o.s11Res = { before: s11ResBeforeHydrate, after: s11ResAfterHydrate,
      reapply: [rehydratedGts.getPreviewParam('acid.res'), rehydratedA.getPreviewParam('acid.res'), rehydratedB.getPreviewParam('acid.res')] };
    return o;
  });
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  ok(sc.c1.cutPrev === undefined && sc.c1.resPrev === 0.9 && sc.c1.fxCut === 0.5 && sc.c1.fxRes === 0.9 && sc.c1.i5 === sc.c1.eng && sc.c1.ls === sc.c1.eng,
    'S-CC1 : un CC efface uniquement l’overlay de son paramètre (cut), conserve celui de res, et persiste (I5 + stockage)');
  ok(sc.c2.prev === undefined && sc.c2.fx === 0.5 && sc.c2.same && sc.c2.i5 && sc.c2.ls,
    'S-CC2 : un CC de même valeur persistante efface quand même l’overlay sans réécrire de valeur persistante différente');
  ok(sc.c3.cutKept && sc.c3.resCleared && sc.c3.fxCutKept && sc.c3.fxResNeutral,
    'S-CC3 : un CC de résonance n’efface que l’overlay de résonance');
  ok(sc.c4.params && sc.c4.i5 && sc.c4.ls,
    'S-NEUTRE : aller-retour d’un slider FX jusqu’à sa valeur neutre ne produit aucune écriture persistante (moteur, I5, stockage)');
  ok(sc.c4.prevCut === undefined && sc.c4.prevRes === undefined, 'S-NEUTRE : à la valeur neutre aucun overlay ne reste actif');
  ok(sc.c5.prev === undefined && sc.c5.fx === 0.5 && sc.c5.cut && sc.c5.i5, 'S-RESET : « Réinitialiser ce groupe » efface l’overlay et restaure la valeur par défaut persistante');
  ok(sc.c6.n === 1 && sc.c6.prev === undefined && sc.c6.fx === 0.55 && near(sc.c6.res, 0.4) && near(sc.c6.i5, 0.4), 'S-IMPORT : import de preset avec moteur instancié efface l’overlay ciblé');
  ok(near(sc.c7.dualBefore[0], 0.21) && near(sc.c7.dualBefore[1], 0.84) && near(sc.c7.dualAfter[0], 0.21) && near(sc.c7.dualAfter[1], 0.84) && sc.c7.gts < 0.2,
    'S-DUAL : un CC sur le moteur GTS ne modifie pas les deux Acid Dual (A/B indépendants)');
  const s11Checks = {
    overlayBefore: sc.s11.overlayBefore.every(v => near(v, 0.73)),
    descriptorA: near(sc.s11.descriptorA, 0.91),
    engineA: near(sc.s11.engineA, 0.91),
    descriptorB: near(sc.s11.descriptorB, 0.32),
    engineB: near(sc.s11.engineB, 0.32),
    previewGts: near(sc.s11.previewGts, 0.73),
    previewAcleared: sc.s11.previewA === undefined,
    previewB: near(sc.s11.previewB, 0.73),
    gtsStoredUnchanged: sc.s11.gtsStoredAfter === sc.s11.gtsStoredBefore,
    globalPreview: near(sc.s11.globalPreview, 0.73),
    twoRows: sc.s11.rows.length === 2,
    badgeA: sc.s11.rows.some(row => row.includes('Valeurs persistantes effectives')),
    badgeB: sc.s11.rows.some(row => row.includes('Aperçu FX actif'))
  };
  ok(Object.values(s11Checks).every(Boolean),
    'S11 : écriture persistante A efface seulement son overlay ; B et GTS restent sous aperçu, descripteurs et badges cohérents — ' + JSON.stringify({checks:s11Checks,state:sc.s11}));
  ok(sc.s11Reapply.every(v => near(v, 0.74)),
    'S11b : un nouveau geste global réactive la macro sur GTS, A et B après l’override local volatil');
  ok(sc.s11Res.before.previewGts === 0.76 && sc.s11Res.before.previewA === undefined &&
      sc.s11Res.before.previewB === 0.76 && near(sc.s11Res.before.descriptorA, 0.88) &&
      near(sc.s11Res.before.engineA, 0.88),
    'S11c : une écriture persistante locale sur la résonance efface uniquement le preview A');
  ok(sc.s11Res.after.ok && near(sc.s11Res.after.descriptorA, 0.88) &&
      near(sc.s11Res.after.engineA, 0.88) && sc.s11Res.after.previewGts === 0.76 &&
      sc.s11Res.after.previewA === undefined && sc.s11Res.after.previewB === 0.76,
    'S11d : la priorité locale de résonance survit à la réhydratation Dual Acid');
  ok(sc.s11Res.reapply.every(v => near(v, 0.77)),
    'S11e : un nouveau geste global réactive la macro de résonance sur GTS, A et B');
  ok(errors.length === 0, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fail ? fail + ' échec(s) sur ' + (pass + fail) : 'tout est vert (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERREUR navigateur Acid preview : ' + (e.stack || e)); process.exit(2); });
