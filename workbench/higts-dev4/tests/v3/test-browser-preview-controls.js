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
    fx.cut = 0.83; fx.res = 0.71; fx.dly = 0.62; fx.vol = 0.43;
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
      legacyV2Volume: bus.gain.value,
      outputUsesPreviewBus: window.__previewBusConnections.includes(engine.out)
    };
  });
  ok(Math.abs(gts.cut - 0.83) < 1e-8 && Math.abs(gts.res - 0.71) < 1e-8,
    'Cutoff/Résonance appliqués comme surcouche au moteur GTS Synth');
  ok(Math.abs(gts.leadDelaySend - 0.62) < 1e-8,
    'Delay lead appliqué comme surcouche à l’envoi delay du lead GTS Synth');
  ok(Math.abs(gts.storedCut - 0.38) < 1e-8 && Math.abs(gts.storedRes - 0.6) < 1e-8 && Math.abs(gts.storedLeadDelay - 0.4) < 1e-8,
    'Les macros ne remplacent pas les paramètres de preset GTS Synth');
  ok(Math.abs(gts.previewVolume - 0.43) < 1e-8 && gts.outputUsesPreviewBus && Math.abs(gts.legacyV2Volume - 0.43) < 1e-8,
    'V2 et V3 ont des bus master séparés, chacun piloté par le volume d’écoute');

  const dual = await page.evaluate(() => {
    I5.snd = 'v2';
    S.v3instances = []; S.v3tracks = [];
    v3DualCreatePair();
    const hydrated = v3DualHydrate();
    fx.cut = 0.27; fx.res = 0.93; fx.dly = 0.47; fx.vol = 0.29;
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
  ok(Math.abs(dual.previewVolume - 0.29) < 1e-8 && dual.runtimeOutputUsesPreviewBus && Math.abs(bus.gain.value - 0.29) < 1e-8,
    'Volume global appliqué au master commun des instances Dual Acid');

  ok(errors.length === 0, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  try { if (V3DUAL.manager) V3DUAL.manager.dispose(); } catch (e) {}
  await browser.close();
  console.log(fail ? fail + ' échec(s) sur ' + (pass + fail) : 'tout est vert (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERREUR navigateur Preview FX : ' + (e.stack || e)); process.exit(2); });
