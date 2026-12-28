#!/usr/bin/env node
'use strict';
/* S12 : isolation des macros preview GTS et des FX runtime V2 lors des transitions de mode. */
const { chromium } = require('playwright');
const path = require('path');
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL);
  await page.waitForSelector('#i5panel');
  const r = await page.evaluate(async () => {
    I5.snd = 'gts';
    I5.previewFx.cut = 0.73; I5.previewFx.res = 0.76;
    I5.previewFx.dly = 0.25; I5.previewFx.vol = 0.41;
    if (!ac) initAudio();
    syncFx();
    const gts = i5Engine();
    S.v3instances = []; S.v3tracks = [];
    v3DualCreatePair();
    const hydrated = v3DualHydrate();
    const ids = S.v3instances.map(x => x.instanceId);
    const aId = ids[0], bId = ids[1];
    const a = V3DUAL.manager.get(aId).engine;
    const b = V3DUAL.manager.get(bId).engine;
    const gtsBefore = gts.getPreviewParam('acid.cut');
    const dualBefore = [a.getPreviewParam('acid.cut'), b.getPreviewParam('acid.cut')];

    // Priorité locale S11 sur A : elle doit survivre au détour par V2.
    V3DUAL.previewOverrides.add(aId + '|acid.cut');
    a.clearPreviewParam('acid.cut');
    a.setParam('acid.cut', 0.91);
    S.v3instances.find(x => x.instanceId === aId).params['acid.cut'] = 0.91;
    const lastBefore = V3DUAL.previewFxLast['acid.cut'];
    const overridesBefore = Array.from(V3DUAL.previewOverrides);

    $('i5snd').value = 'v2';
    $('i5snd').dispatchEvent(new Event('change', { bubbles: true }));
    const afterSwitch = {
      mode: I5.snd,
      gtsCut: gts.getPreviewParam('acid.cut'),
      gtsRes: gts.getPreviewParam('acid.res'),
      dual: V3DUAL.manager.list().map(h => {
        const e = V3DUAL.manager.get(h.instanceId).engine;
        return [e.getPreviewParam('acid.cut'), e.getPreviewParam('acid.res')];
      }),
      previewFx: { ...I5.previewFx },
      last: V3DUAL.previewFxLast['acid.cut'],
      overrides: Array.from(V3DUAL.previewOverrides),
      previewVolume: I5.previewMaster.gain.value
    };

    // Création paresseuse d'un nouveau moteur GTS pendant V2 : aucune preview latente.
    if (I5.eng) I5.eng.dispose();
    I5.eng = null; I5.registry = null; I5.runtime = null;
    const gtsCreatedInV2 = i5Engine();
    const gtsCreatedInV2Preview = gtsCreatedInV2.getPreviewParam('acid.cut');

    // Re-hydratation et création d'une paire neuve alors que V2 est actif.
    v3DualHydrate();
    await new Promise(resolve => setTimeout(resolve, 5));
    v3DualCreatePair();
    const hydratedInV2 = v3DualHydrate();
    const v2DualPreviews = V3DUAL.manager.list().map(h => {
      const e = V3DUAL.manager.get(h.instanceId).engine;
      return [e.getPreviewParam('acid.cut'), e.getPreviewParam('acid.res')];
    });

    $('cut').value = '61';
    $('cut').dispatchEvent(new Event('input', { bubbles: true }));
    const v2Slider = {
      legacy: fx.cut,
      preview: I5.previewFx.cut,
      master: I5.previewMaster.gain.value,
      gtsCut: gtsCreatedInV2.getPreviewParam('acid.cut')
    };

    // Une écriture Dual en V2 reste persistée/appliquée au moteur, sans muter S11/GTS.
    const v2EditEngines = [V3DUAL.manager.get(aId).engine, V3DUAL.manager.get(bId).engine];
    const v2ClearCalls = [0, 0];
    const v2OriginalClear = v2EditEngines.map((engine, index) => {
      const original = engine.clearPreviewParam.bind(engine);
      engine.clearPreviewParam = (...args) => { v2ClearCalls[index]++; return original(...args); };
      return original;
    });
    const overridesBeforeV2Edit = Array.from(V3DUAL.previewOverrides).sort();
    const lastBeforeV2Edit = JSON.stringify(V3DUAL.previewFxLast);
    v3DualCommit(bId, 'acid.cut', 0.84);
    const v2DualEdit = {
      stored: S.v3instances.find(x => x.instanceId === bId).params['acid.cut'],
      runtime: v2EditEngines[1].getParam('acid.cut'),
      clearCalls: v2ClearCalls.slice(),
      overridesUnchanged: JSON.stringify(overridesBeforeV2Edit) === JSON.stringify(Array.from(V3DUAL.previewOverrides).sort()),
      previewFxLastUnchanged: lastBeforeV2Edit === JSON.stringify(V3DUAL.previewFxLast)
    };

    $('i5snd').value = 'gts';
    $('i5snd').dispatchEvent(new Event('change', { bubbles: true }));
    const returned = {
      mode: I5.snd,
      slider: Number($('cut').value),
      gtsCut: I5.eng.getPreviewParam('acid.cut'),
      originalA: V3DUAL.manager.get(aId).engine.getPreviewParam('acid.cut'),
      originalB: V3DUAL.manager.get(bId).engine.getPreviewParam('acid.cut'),
      dual: V3DUAL.manager.list().map(h => {
        const e = V3DUAL.manager.get(h.instanceId).engine;
        return [e.getPreviewParam('acid.cut'), e.getPreviewParam('acid.res')];
      }),
      last: V3DUAL.previewFxLast['acid.cut'],
      overrides: Array.from(V3DUAL.previewOverrides)
    };

    // Véritable callback RAF capturé : mise en file en GTS, transition V2, puis exécution du callback enregistré.
    const delayedEngineA = V3DUAL.manager.get(aId).engine;
    const delayedEngineB = V3DUAL.manager.get(bId).engine;
    const delayedClearCalls = [0, 0];
    [delayedEngineA, delayedEngineB].forEach((engine, index) => {
      const original = engine.clearPreviewParam.bind(engine);
      engine.clearPreviewParam = (...args) => { delayedClearCalls[index]++; return original(...args); };
    });
    // v3DualCommit() a vidé pending mais laisse le RAF déjà programmé en place.
    // On annule ce frame résiduel pour que le test contrôle exclusivement le callback ci-dessous.
    const staleFrame = V3DUAL.frame;
    if (staleFrame) cancelAnimationFrame(staleFrame);
    V3DUAL.frame = 0;
    const pendingBeforeControlledRaf = V3DUAL.pending.size;
    const rafOriginal = window.requestAnimationFrame;
    const rafCallbacks = [];
    window.requestAnimationFrame = callback => { rafCallbacks.push(callback); return rafCallbacks.length; };
    const lastBeforeDelayedFlush = JSON.stringify(V3DUAL.previewFxLast);
    const overridesBeforeDelayedFlush = JSON.stringify(Array.from(V3DUAL.previewOverrides).sort());
    v3DualUpdate(bId, 'acid.res', 0.66);
    const rafWasScheduled = rafCallbacks.length === 1 && V3DUAL.frame !== 0 && pendingBeforeControlledRaf === 0;

    // La transition GTS → V2 nettoie légitimement les overlays des deux moteurs.
    // On capture les compteurs après cette transition pour isoler le delta du callback RAF.
    $('i5snd').value = 'v2';
    $('i5snd').dispatchEvent(new Event('change', { bubbles: true }));
    const clearsAfterTransition = delayedClearCalls.slice();

    const pendingRafCallback = rafCallbacks.shift();
    if (pendingRafCallback) pendingRafCallback(performance.now());
    window.requestAnimationFrame = rafOriginal;

    const rafClearDelta = [
      delayedClearCalls[0] - clearsAfterTransition[0],
      delayedClearCalls[1] - clearsAfterTransition[1]
    ];
    const delayedV2 = {
      stored: S.v3instances.find(x => x.instanceId === bId).params['acid.res'],
      runtime: delayedEngineB.getParam('acid.res'),
      hasOverride: V3DUAL.previewOverrides.has(bId + '|acid.res'),
      clearCalls: rafClearDelta,
      clearCallsAfterTransition: clearsAfterTransition,
      rafWasScheduled,
      callbackExecuted: !!pendingRafCallback,
      previewFxLastUnchanged: lastBeforeDelayedFlush === JSON.stringify(V3DUAL.previewFxLast),
      overridesUnchanged: overridesBeforeDelayedFlush === JSON.stringify(Array.from(V3DUAL.previewOverrides).sort())
    };
    $('i5snd').value = 'gts';
    $('i5snd').dispatchEvent(new Event('change', { bubbles: true }));
    const delayedBack = { preview: delayedEngineB.getPreviewParam('acid.res') };

    // Trois cycles complets GTS → V2 → GTS : les écritures restent persistantes et S11 reste isolé.
    const cycleResults = [];
    for (let cycle = 0; cycle < 3; cycle++) {
      const beforeOverrides = JSON.stringify(Array.from(V3DUAL.previewOverrides).sort());
      const beforeLast = JSON.stringify(V3DUAL.previewFxLast);
      $('i5snd').value = 'v2';
      $('i5snd').dispatchEvent(new Event('change', { bubbles: true }));
      const value = 0.70 + cycle * 0.05;
      v3DualCommit(aId, 'acid.res', value);
      const duringV2 = {
        stored: S.v3instances.find(x => x.instanceId === aId).params['acid.res'],
        runtime: V3DUAL.manager.get(aId).engine.getParam('acid.res'),
        overridesUnchanged: beforeOverrides === JSON.stringify(Array.from(V3DUAL.previewOverrides).sort()),
        previewFxLastUnchanged: beforeLast === JSON.stringify(V3DUAL.previewFxLast)
      };
      $('i5snd').value = 'gts';
      $('i5snd').dispatchEvent(new Event('change', { bubbles: true }));
      const bEngine = V3DUAL.manager.get(bId).engine;
      const bEffectiveRes = bEngine.getPreviewParam('acid.res');
      cycleResults.push({
        duringV2,
        returnedMode: I5.snd,
        localPreview: V3DUAL.manager.get(aId).engine.getPreviewParam('acid.res'),
        bReceivesGlobalRes: Math.abs(bEffectiveRes - I5.previewFx.res) < 1e-8,
        bEffectiveRes
      });
    }

    return {
      hydrated, ids, gtsBefore, dualBefore, lastBefore, overridesBefore,
      afterSwitch, gtsCreatedInV2Preview, hydratedInV2, v2DualPreviews, v2Slider, v2DualEdit, returned,
      delayedV2, delayedBack, cycleResults,
      fxProjectField: Object.prototype.hasOwnProperty.call(GTS3.toProject(S), 'fx')
    };
  });

  ok(r.hydrated && r.ids.length === 2, 'Deux instances Dual Acid hydratées en mode GTS');
  ok(r.gtsBefore === 0.73 && r.dualBefore.every(v => v === 0.73), 'Les overlays GTS sont actifs avant le changement de mode');
  ok(r.afterSwitch.mode === 'v2' && r.afterSwitch.gtsCut === undefined && r.afterSwitch.gtsRes === undefined &&
     r.afterSwitch.dual.every(pair => pair.every(v => v === undefined)),
     'GTS → V2 retire les overlays effectifs du moteur GTS et des deux Acid Dual');
  ok(r.afterSwitch.previewFx.cut === 0.73 && r.afterSwitch.previewFx.res === 0.76 &&
     r.afterSwitch.last === r.lastBefore && r.afterSwitch.overrides.includes(r.ids[0] + '|acid.cut'),
     'La transition conserve previewFx latent, previewFxLast et override local S11');
  ok(r.gtsCreatedInV2Preview === undefined, 'La création paresseuse du moteur GTS pendant V2 n’applique aucun overlay latent');
  ok(r.hydratedInV2 && r.v2DualPreviews.length === 4 &&
     r.v2DualPreviews.every(pair => pair.every(v => v === undefined)),
     'Création et hydratation Dual Acid pendant V2 ne réappliquent aucun overlay latent');
  ok(Math.abs(r.v2Slider.legacy - 0.61) < 1e-8 && r.v2Slider.preview === 0.73 &&
     r.v2Slider.gtsCut === undefined && Math.abs(r.v2Slider.master - 0.41) < 1e-8,
     'Le slider en V2 écrit fx.cut seulement, sans toucher previewFx ni le master preview');
  ok(r.v2DualEdit.stored === 0.84 && r.v2DualEdit.runtime === 0.84 &&
     r.v2DualEdit.clearCalls.every(n => n === 0) && r.v2DualEdit.overridesUnchanged &&
     r.v2DualEdit.previewFxLastUnchanged,
     'Une écriture persistante Dual en V2 met à jour S et le moteur A/B sans clear ni mutation S11/previewFxLast');
  ok(r.delayedV2.stored === 0.66 && r.delayedV2.runtime === 0.66 &&
     !r.delayedV2.hasOverride && r.delayedV2.clearCalls.every(n => n === 0) &&
     r.delayedV2.rafWasScheduled && r.delayedV2.callbackExecuted &&
     r.delayedV2.previewFxLastUnchanged && r.delayedV2.overridesUnchanged &&
     r.delayedBack.preview === 0.76,
     'Le véritable callback RAF exécuté après GTS → V2 applique la valeur persistante sans clear A/B ni mutation S11');
  ok(r.returned.mode === 'gts' && r.returned.slider === 73 && r.returned.gtsCut === 0.73 &&
     r.returned.originalA === undefined && r.returned.originalB === 0.73,
     'V2 → GTS réapplique la macro globale même après une écriture Dual en V2, tout en conservant la priorité locale de A');
  ok(r.returned.last === r.lastBefore && r.returned.overrides.includes(r.ids[0] + '|acid.cut'),
     'Le retour GTS ne réinitialise ni previewFxLast ni les overrides S11');
  ok(r.cycleResults.length === 3 && r.cycleResults.every((x, i) =>
     x.duringV2.stored === 0.70 + i * 0.05 &&
     x.duringV2.runtime === 0.70 + i * 0.05 &&
     x.duringV2.overridesUnchanged && x.duringV2.previewFxLastUnchanged &&
     x.returnedMode === 'gts' && x.bReceivesGlobalRes),
     'Trois cycles GTS → V2 → GTS préservent les écritures persistantes, les états S11 latents et réappliquent la macro globale sur B');
  ok(r.fxProjectField === false, 'Le FX legacy V2 reste un état runtime non sérialisé par le contrat projet actuel');

  ok(errors.length === 0, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  try { if (V3DUAL.manager) V3DUAL.manager.dispose(); } catch (e) {}
  await browser.close();
  console.log(fail ? fail + ' échec(s) sur ' + (pass + fail) : 'tout est vert (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERREUR navigateur S12 : ' + (e.stack || e)); process.exit(2); });
