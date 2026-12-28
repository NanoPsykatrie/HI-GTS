#!/usr/bin/env node
'use strict';
/* Vérifie que les macros « Son de l'écoute » pilotent les moteurs réellement actifs. */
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
  await page.waitForSelector('#v3dualacid');

  const gts = await page.evaluate(() => {
    I5.snd = 'gts';
    internal = true;
    initAudio();
    const originalConnect = AudioNode.prototype.connect;
    window.__previewBusConnections = [];
    AudioNode.prototype.connect = function (destination, ...args) {
      if (destination === I5.previewMaster) window.__previewBusConnections.push(this);
      return originalConnect.call(this, destination, ...args);
    };
    I5.previewFx.cut = 0.83; I5.previewFx.res = 0.71; I5.previewFx.dly = 0.62; I5.previewFx.vol = 0.43;
    syncFx();
    const engine = i5Engine();
    return {
      cut: engine.getPreviewParam('acid.cut'),
      res: engine.getPreviewParam('acid.res'),
      leadDelaySend: engine.getPreviewParam('lead.dly'),
      storedCut: engine.getParam('acid.cut'),
      storedRes: engine.getParam('acid.res'),
      storedLeadDelay: engine.getParam('lead.dly'),
      previewVolume: I5.previewMaster.gain.value,
      outputUsesPreviewBus: window.__previewBusConnections.includes(engine.out),
      legacyFx: { cut: fx.cut, res: fx.res, dly: fx.dly, vol: fx.vol }
    };
  });
  ok(Math.abs(gts.cut - 0.83) < 1e-8 && Math.abs(gts.res - 0.71) < 1e-8,
    'Cutoff/Résonance appliqués comme surcouche au moteur GTS Synth');
  ok(Math.abs(gts.leadDelaySend - 0.62) < 1e-8,
    'Delay lead appliqué comme surcouche à l’envoi delay du lead GTS Synth');
  ok(Math.abs(gts.storedCut - 0.38) < 1e-8 && Math.abs(gts.storedRes - 0.6) < 1e-8 && Math.abs(gts.storedLeadDelay - 0.4) < 1e-8,
    'Les macros ne remplacent pas les paramètres de preset GTS Synth');
  ok(Math.abs(gts.previewVolume - 0.43) < 1e-8 && gts.outputUsesPreviewBus,
    'Le volume global pilote le master V3 sans modifier le moteur V2 (protégé par le garde-fou V2)');
  ok(gts.legacyFx.cut === 0.5 && gts.legacyFx.res === 0.55 && gts.legacyFx.dly === 0.25 && gts.legacyFx.vol === 0.8,
    'Les macros « Son de l’écoute » restent isolées de l’état FX historique V2');

  const dual = await page.evaluate(() => {
    I5.snd = 'gts';   // H2 : les overlays Dual n'existent qu'en mode GTS (l'ancien bloc validait à tort des overlays en mode V2)
    S.v3instances = []; S.v3tracks = [];
    v3DualCreatePair();
    const hydrated = v3DualHydrate();
    I5.previewFx.cut = 0.27; I5.previewFx.res = 0.93; I5.previewFx.dly = 0.47; I5.previewFx.vol = 0.29;
    syncFx();
    const values = V3DUAL.manager.list().map(host => {
      const engine = V3DUAL.manager.get(host.instanceId).engine;
      return { cut: engine.getParam('acid.cut'), res: engine.getParam('acid.res'), previewCut: engine.getPreviewParam('acid.cut'), previewRes: engine.getPreviewParam('acid.res') };
    });
    return {
      ready: hydrated && V3DUAL.ready,
      count: values.length,
      values,
      previewVolume: I5.previewMaster.gain.value,
      runtimeOutputUsesPreviewBus: window.__previewBusConnections.length >= 2
    };
  });
  ok(dual.ready && dual.count === 2, 'Dual Acid hydraté avec deux instances actives');
  ok(dual.values[0].cut === 0.68 && dual.values[1].cut === 0.32 && dual.values.every(v => Math.abs(v.res - 0.6) < 1e-8),
    'Les paramètres persistés des deux instances Dual Acid restent distincts et inchangés');
  ok(dual.values.every(v => Math.abs(v.previewCut - 0.27) < 1e-8 && Math.abs(v.previewRes - 0.93) < 1e-8),
    'Cutoff/Résonance globaux appliqués en surcouche aux deux instances Dual Acid');
  ok(Math.abs(dual.previewVolume - 0.29) < 1e-8 && dual.runtimeOutputUsesPreviewBus,
    'Volume global appliqué au master commun des instances Dual Acid');

  // H2 : en mode V2 aucun overlay GTS/Dual n'est appliqué, les macros du modèle restent intactes.
  const v2 = await page.evaluate(() => {
    I5.snd = 'v2'; syncFx();
    const engines = V3DUAL.manager.list().map(h => V3DUAL.manager.get(h.instanceId).engine);
    I5.previewFx.cut = 0.61; syncFx();
    return { prev: engines.map(e => [e.getPreviewParam('acid.cut'), e.getPreviewParam('acid.res')]), gts: ['acid.cut', 'acid.res', 'lead.dly'].map(i => i5Engine().getPreviewParam(i)),
      model: I5.previewFx.cut, applied: v3DualApplyPreviewFx() };
  });
  ok(v2.prev.every(p => p[0] === undefined && p[1] === undefined) && v2.gts.every(x => x === undefined) && v2.applied === false && v2.model === 0.61,
    'Mode V2 : aucun overlay GTS ni Dual appliqué, même si le modèle de macros change (contrat H2)');

  ok(errors.length === 0, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  try { if (V3DUAL.manager) V3DUAL.manager.dispose(); } catch (e) {}
  await browser.close();
  console.log(fail ? fail + ' échec(s) sur ' + (pass + fail) : 'tout est vert (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERREUR navigateur Preview FX : ' + (e.stack || e)); process.exit(2); });
