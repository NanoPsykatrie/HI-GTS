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
    const v2EditEngine = V3DUAL.manager.get(bId).engine;
    let v2ClearCalls = 0;
    const v2EditAEngine = V3DUAL.manager.get(aId).engine;
    const v2OriginalClears = [v2EditAEngine, v2EditEngine].map(engine => engine.clearPreviewParam.bind(engine));
    [v2EditAEngine, v2EditEngine].forEach((engine, index) => {
      engine.clearPreviewParam = (...args) => { v2ClearCalls++; return v2OriginalClears[index](...args); };
    });
    const overridesBeforeV2Edit = Array.from(V3DUAL.previewOverrides).sort();
    const lastBeforeV2Edit = { ...V3DUAL.previewFxLast };
    v3DualCommit(bId, 'acid.cut', 0.84);
    const v2DualEdit = {
      stored: S.v3instances.find(x => x.instanceId === bId).params['acid.cut'],
      runtime: v2EditEngine.getParam('acid.cut'),
      overrides: Array.from(V3DUAL.previewOverrides).sort(),
      hasBOverride: V3DUAL.previewOverrides.has(bId + '|acid.cut'),
      clearCalls: v2ClearCalls,
      overridesUnchanged: JSON.stringify(overridesBeforeV2Edit) === JSON.stringify(Array.from(V3DUAL.previewOverrides).sort()),
      previewFxLastUnchanged: JSON.stringify(lastBeforeV2Edit) === JSON.stringify(V3DUAL.previewFxLast)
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

    // Cas différé : mise en file en GTS, puis passage V2 avant le flush RAF.
    const delayedEngine = V3DUAL.manager.get(bId).engine;
    let delayedClearCalls = 0;
    const delayedAEngine = V3DUAL.manager.get(aId).engine;
    const delayedOriginalClears = [delayedAEngine, delayedEngine].map(engine => engine.clearPreviewParam.bind(engine));
    [delayedAEngine, delayedEngine].forEach((engine, index) => {
      engine.clearPreviewParam = (...args) => { delayedClearCalls++; return delayedOriginalClears[index](...args); };
    });
    const delayedOverridesBefore = Array.from(V3DUAL.previewOverrides).sort();
    const delayedLastBefore = { ...V3DUAL.previewFxLast };
    v3DualUpdate(bId, 'acid.res', 0.66);
    $('i5snd').value = 'v2';
    $('i5snd').dispatchEvent(new Event('change', { bubbles: true }));
    const delayedClearCallsBeforeFlush = delayedClearCalls; // exclut les clears légitimes de transition GTS → V2
    v3DualFlushPending();
    const delayedV2 = {
      stored: S.v3instances.find(x => x.instanceId === bId).params['acid.res'],
      runtime: delayedEngine.getParam('acid.res'),
      hasOverride: V3DUAL.previewOverrides.has(bId + '|acid.res'),
      clearCalls: delayedClearCalls - delayedClearCallsBeforeFlush,
      overridesUnchanged: JSON.stringify(delayedOverridesBefore) === JSON.stringify(Array.from(V3DUAL.previewOverrides).sort()),
      previewFxLastUnchanged: JSON.stringify(delayedLastBefore) === JSON.stringify(V3DUAL.previewFxLast)
    };
    $('i5snd').value = 'gts';
    $('i5snd').dispatchEvent(new Event('change', { bubbles: true }));
    const delayedBack = { preview: delayedEngine.getPreviewParam('acid.res') };

    // Trois cycles successifs GTS → V2 → GTS : les états GTS latents restent stables.
    const cycles = [];
    for (let cycle = 0; cycle < 3; cycle++) {
      const cycleLast = JSON.stringify(V3DUAL.previewFxLast);
      const cycleOverrides = JSON.stringify(Array.from(V3DUAL.previewOverrides).sort());
      $('i5snd').value = 'v2';
      $('i5snd').dispatchEvent(new Event('change', { bubbles: true }));
      cycles.push({
        v2: I5.snd === 'v2',
        lastStable: cycleLast === JSON.stringify(V3DUAL.previewFxLast),
        overridesStable: cycleOverrides === JSON.stringify(Array.from(V3DUAL.previewOverrides).sort())
      });
      $('i5snd').value = 'gts';
      $('i5snd').dispatchEvent(new Event('change', { bubbles: true }));
      cycles[cycles.length - 1].backToGts = I5.snd === 'gts';
      cycles[cycles.length - 1].localPriorityA = V3DUAL.manager.get(aId).engine.getPreviewParam('acid.cut') === undefined;
      cycles[cycles.length - 1].globalMacroB = V3DUAL.manager.get(bId).engine.getPreviewParam('acid.cut') === 0.73;
    }

    // Contrôle du véritable callback RAF : callback capturé en GTS, exécuté après passage V2.
    await new Promise(resolve => setTimeout(resolve, 30));
    const nativeRaf = window.requestAnimationFrame;
    const rafCallbacks = [];
    window.requestAnimationFrame = callback => { rafCallbacks.push(callback); return rafCallbacks.length; };
    let rafClearCalls = 0;
    const rafAEngine = V3DUAL.manager.get(aId).engine;
    const rafBEngine = V3DUAL.manager.get(bId).engine;
    const rafOriginalClears = [rafAEngine, rafBEngine].map(engine => engine.clearPreviewParam.bind(engine));
    [rafAEngine, rafBEngine].forEach((engine, index) => {
      engine.clearPreviewParam = (...args) => { rafClearCalls++; return rafOriginalClears[index](...args); };
    });
    const rafLastBefore = { ...V3DUAL.previewFxLast };
    const rafOverridesBefore = Array.from(V3DUAL.previewOverrides).sort();
    v3DualUpdate(bId, 'acid.res', 0.69);
    const rafScheduled = rafCallbacks.length > 0;
    $('i5snd').value = 'v2';
    $('i5snd').dispatchEvent(new Event('change', { bubbles: true }));
    const rafClearCallsBeforeCallback = rafClearCalls; // exclut les clears légitimes de transition GTS → V2
    rafCallbacks.splice(0).forEach(callback => callback(performance.now()));
    window.requestAnimationFrame = nativeRaf;
    const rafV2 = {
      scheduled: rafScheduled,
      stored: S.v3instances.find(x => x.instanceId === bId).params['acid.res'],
      runtime: rafBEngine.getParam('acid.res'),
      clearCalls: rafClearCalls - rafClearCallsBeforeCallback,
      overridesUnchanged: JSON.stringify(rafOverridesBefore) === JSON.stringify(Array.from(V3DUAL.previewOverrides).sort()),
      previewFxLastUnchanged: JSON.stringify(rafLastBefore) === JSON.stringify(V3DUAL.previewFxLast)
    };
    $('i5snd').value = 'gts';
    $('i5snd').dispatchEvent(new Event('change', { bubbles: true }));

    return {
      hydrated, ids, gtsBefore, dualBefore, lastBefore, overridesBefore,
      afterSwitch, gtsCreatedInV2Preview, hydratedInV2, v2DualPreviews, v2Slider, v2DualEdit, returned,
      delayedV2, delayedBack, cycles, rafV2,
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
     r.v2DualEdit.clearCalls === 0 && !r.v2DualEdit.hasBOverride && r.v2DualEdit.overridesUnchanged && r.v2DualEdit.previewFxLastUnchanged,
     'Une écriture persistante Dual en V2 met à jour S et le moteur sans effacer de preview ni muter S11');
  ok(r.delayedV2.stored === 0.66 && r.delayedV2.runtime === 0.66 &&
     !r.delayedV2.hasOverride && r.delayedV2.clearCalls === 0 && r.delayedV2.overridesUnchanged && r.delayedV2.previewFxLastUnchanged && r.delayedBack.preview === 0.76,
     'Un flush différé après GTS → V2 applique la valeur persistante sans toucher S11, puis la macro latente revient en GTS');
  ok(r.returned.mode === 'gts' && r.returned.slider === 73 && r.returned.gtsCut === 0.73 &&
     r.returned.originalA === undefined && r.returned.originalB === 0.73,
     'V2 → GTS réapplique la macro globale même après une écriture Dual en V2, tout en conservant la priorité locale de A');
  ok(r.returned.last === r.lastBefore && r.returned.overrides.includes(r.ids[0] + '|acid.cut'),
     'Le retour GTS ne réinitialise ni previewFxLast ni les overrides S11');
  ok(r.cycles.length === 3 && r.cycles.every(c => c.v2 && c.lastStable && c.overridesStable && c.backToGts && c.localPriorityA && c.globalMacroB),
     'Trois cycles GTS → V2 → GTS conservent les états latents et la priorité locale Acid A');
  ok(r.rafV2.scheduled && r.rafV2.stored === 0.69 && r.rafV2.runtime === 0.69 &&
     r.rafV2.clearCalls === 0 && r.rafV2.overridesUnchanged && r.rafV2.previewFxLastUnchanged,
     'Le callback requestAnimationFrame réellement capturé en GTS puis exécuté en V2 applique la valeur sans muter S11');
  ok(r.fxProjectField === false, 'Le FX legacy V2 reste un état runtime non sérialisé par le contrat projet actuel');

  ok(errors.length === 0, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  try { if (V3DUAL.manager) V3DUAL.manager.dispose(); } catch (e) {}
  await browser.close();
  console.log(fail ? fail + ' échec(s) sur ' + (pass + fail) : 'tout est vert (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERREUR navigateur S12 : ' + (e.stack || e)); process.exit(2); });
