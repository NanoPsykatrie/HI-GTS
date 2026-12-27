#!/usr/bin/env node
'use strict';
/* P0/P1 navigateur : deux Acid Web Audio réellement indépendants, scheduler, persistance,
   mesure RMS sur les sorties individuelles avant la somme commune. Aucune écoute humaine. */
const { chromium } = require('playwright');
const path = require('path');
let fail = 0, pass = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(URL);
  await page.waitForSelector('#v3dualacid');
  await page.evaluate(() => {
    const acid = S.tracks.find(t => t.id === 'acid');
    if (!acid || !Array.isArray(acid.steps)) throw new Error('Piste Acid V2 introuvable pour le test MIDI');
    acid.steps.forEach((s, i) => { s.on = i % 2 === 0; s.v = 105; s.l = 1; s.p = 100; });
    changed();
  });
  await page.locator('#v3dualacid button').filter({ hasText: 'Créer deux Acid indépendants' }).click();
  await page.evaluate(() => {
    /* Ce test vérifie l'INDÉPENDANCE des patterns A/B : on coupe explicitement le lien grille Acid (linkGrid=false). */
    S.v3tracks.forEach(t => { t.generator.params = Object.assign({}, t.generator.params, { linkGrid: false }); });
    S.v3tracks.forEach((t, i) => {
      t.pattern.steps.forEach((s, n) => {
        s.on = true; s.note = 45 + (i ? 7 : 0) + (n % 4 === 2 ? 3 : 0);
        s.velocity = 100; s.duration = 1; s.probability = 100; s.offset = 0; s.ratchet = 1;
      });
    });
    V3DUAL.dirty = true; changed();
  });
  const persisted = await page.evaluate(() => {
    const json = GTS3.canonicalProjectJSON(S);
    const back = GTS3.sanitizeProject(JSON.parse(json));
    return { json, ok: back.ok, instances: back.state.v3instances.length, tracks: back.state.v3tracks.length };
  });
  ok(persisted.ok && persisted.instances === 2 && persisted.tracks === 2,
    'canon projet : 2 instances et 2 patterns traversent toProject → JSON → sanitizeProject');
  await page.waitForTimeout(600);
  await page.reload();
  await page.waitForSelector('#v3dualacid');
  ok(await page.evaluate(() => S.v3instances && S.v3instances.length === 2 && S.v3tracks && S.v3tracks.length === 2),
    'autosave/reload : les deux instances et leurs patterns sont restaurés');

  await page.locator('#play').click();
  await page.waitForFunction(() => V3DUAL.ready && V3DUAL.manager && V3DUAL.manager.list().length === 2, null, { timeout: 8000 });
  await page.waitForFunction(() => I5 && I5.eng && I5.runtime && typeof I5.runtime.processEvents === 'function', null, { timeout: 8000 });
  /* Regression SA3 : une écriture RAF de l'ancien état ne doit pas atteindre
     le runtime reconstruit par Undo/restoreState, même si l'instanceId est réutilisé. */
  const staleWrite = await page.evaluate(() => {
    const id = S.v3instances[0].instanceId;
    const restored = JSON.parse(JSON.stringify(S));
    restored.v3instances.find(x => x.instanceId === id).params['acid.cut'] = 0.40;
    v3DualUpdate(id, 'acid.cut', 0.91);
    const queued = V3DUAL.pending.size === 1 && !!V3DUAL.frame;
    restoreState(JSON.stringify(restored));
    return { queued, ready: V3DUAL.ready, pending: V3DUAL.pending.size, frame: V3DUAL.frame };
  });
  await page.waitForTimeout(60);
  const staleResult = await page.evaluate(() => {
    const id = S.v3instances[0].instanceId;
    const host = V3DUAL.manager.get(id);
    return { model: S.v3instances[0].params['acid.cut'], engine: host && host.engine.getParam('acid.cut'),
      pending: V3DUAL.pending.size, frame: V3DUAL.frame };
  });
  ok(staleWrite.queued && staleWrite.ready && staleWrite.pending === 0 && staleWrite.frame === 0 &&
      Math.abs(staleResult.model - 0.40) < 1e-8 && Math.abs(staleResult.engine - 0.40) < 1e-8 &&
      staleResult.pending === 0 && staleResult.frame === 0,
    'restoreState avec instanceId réutilisé : ancienne écriture RAF invalidée, modèle et moteur restent à .40');
  await page.locator('#play').click();
  await page.waitForFunction(() => V3DUAL.ready && V3DUAL.manager && V3DUAL.manager.list().length === 2, null, { timeout: 8000 });
  await page.evaluate(() => {
    window.__dualMidiProbe = { generated: 0, midiSendCalls: 0, legacyAcidAudio: 0 };
    const originalTickEvents = tickEvents;
    tickEvents = function () {
      const events = originalTickEvents.apply(this, arguments);
      window.__dualMidiProbe.generated += events.filter(e => e.id === 'acid').length;
      return events;
    };
    const originalMidiSend = midiSend;
    midiSend = function (event) {
      if (event.id === 'acid') window.__dualMidiProbe.midiSendCalls++;
      return originalMidiSend.apply(this, arguments);
    };
    const originalTrigger = I5.eng.trigger;
    I5.eng.trigger = function (event) {
      if (event.id === 'acid') window.__dualMidiProbe.legacyAcidAudio++;
      return originalTrigger.apply(this, arguments);
    };
  });
  const setup = await page.evaluate(() => {
    const m = V3DUAL.manager.current, list = m.list();
    const ids = list.map(x => x.instanceId);
    const a = m.get(ids[0]), b = m.get(ids[1]);
    const attach = h => { const an = ac.createAnalyser(); an.fftSize = 2048; const silent = ac.createGain(); silent.gain.value = 0; h.gainNode.connect(an); an.connect(silent); silent.connect(ac.destination); return an; };
    window.__dualAnalyzers = [attach(a), attach(b)];
    return { ids, enginesDistinct: a.engine !== b.engine, gainsDistinct: a.gainNode !== b.gainNode,
      bindings: V3DUAL.manager.bindings.length, dispatches: m.registry.list().map(x => x.dispatches) };
  });
  ok(setup.enginesDistinct && setup.gainsDistinct && setup.bindings === 2,
    'runtime : deux moteurs, deux GainNode et deux liaisons distincts');
  /* Vérifie la progression du scheduler réel sur plusieurs cycles, pas seulement
     le premier tick. Chaque piste est volontairement active à chaque step. */
  await page.waitForTimeout(1600);
  const sustained = await page.evaluate(ids => {
    const rows = V3DUAL.manager.current.registry.list();
    return ids.map(id => {
      const row = rows.find(x => x.instrumentId === id);
      return row ? row.dispatches : -1;
    });
  }, setup.ids);
  ok(sustained.length === 2 && sustained.every((count, i) => count >= setup.dispatches[i] + 4),
    'lecture continue : les deux instances reçoivent au moins 4 nouveaux dispatchs chacune en 1600 ms (A=' +
      (sustained[0] - setup.dispatches[0]) + ', B=' + (sustained[1] - setup.dispatches[1]) + ')');
  const midiRouting = await page.evaluate(() => Object.assign({}, window.__dualMidiProbe));
  ok(midiRouting.generated > 0 && midiRouting.midiSendCalls === midiRouting.generated && midiRouting.legacyAcidAudio === 0,
    'routage Acid V2 : ' + midiRouting.generated + ' événement(s) généré(s), ' + midiRouting.midiSendCalls +
      ' appel(s) à midiSend exactement une fois par événement (pas une preuve de sortie matérielle), ' + midiRouting.legacyAcidAudio + ' déclenchement(s) audio legacy');
  await page.waitForTimeout(350);
  const measure = await page.evaluate(() => {
    const rms = an => { const a = new Float32Array(an.fftSize); an.getFloatTimeDomainData(a); return Math.sqrt(a.reduce((s, x) => s + x*x, 0) / a.length); };
    return window.__dualAnalyzers.map(rms);
  });
  ok(measure.every(x => Number.isFinite(x) && x > 1e-5),
    'sorties audio individuelles mesurées avant somme commune : RMS A=' + measure[0].toExponential(2) + ', B=' + measure[1].toExponential(2));
  const coalesced = await page.evaluate(id => {
    const engine = V3DUAL.manager.get(id).engine;
    let calls = 0;
    const original = engine.setParam.bind(engine);
    engine.setParam = (...args) => { calls++; return original(...args); };
    v3DualUpdate(id, 'acid.cut', .70);
    v3DualUpdate(id, 'acid.cut', .80);
    v3DualUpdate(id, 'acid.cut', .91);
    const pending = V3DUAL.pending.size;
    v3DualFlushPending();
    return { pending, calls, value: engine.getParam('acid.cut') };
  }, setup.ids[0]);
  ok(coalesced.pending === 1 && coalesced.calls === 1 && Math.abs(coalesced.value - .91) < 1e-8,
    'curseur : 3 événements input coalescés en une seule écriture moteur (valeur finale .91)');
  const params = await page.evaluate(ids => [V3DUAL.manager.get(ids[0]).engine.getParam('acid.cut'), V3DUAL.manager.get(ids[1]).engine.getParam('acid.cut')], setup.ids);
  ok(Math.abs(params[0] - .91) < 1e-8 && Math.abs(params[1] - .32) < 1e-8,
    'modifier cutoff A ne modifie pas les paramètres de B');
  await page.evaluate(id => v3DualUpdateMix(id, 'mute', true), setup.ids[0]);
  await page.waitForTimeout(300);
  const muted = await page.evaluate(() => {
    const rms = an => { const a = new Float32Array(an.fftSize); an.getFloatTimeDomainData(a); return Math.sqrt(a.reduce((s, x) => s+x*x, 0) / a.length); };
    return { a: rms(window.__dualAnalyzers[0]), b: rms(window.__dualAnalyzers[1]),
      dispatch: V3DUAL.manager.current.registry.list().map(x => x.dispatches) };
  });
  ok(muted.a < 1e-5 && muted.b > 1e-5 && muted.dispatch[1] > setup.dispatches[1],
    'mute A : sortie A silencieuse, B continue et ses dispatchs augmentent');
  await page.evaluate(id => {
    V3DUAL.manager.disposeInstance(id);
    S.v3instances = S.v3instances.filter(x => x.instanceId !== id);
    S.v3tracks = S.v3tracks.filter(x => x.instrumentId !== id);
    changed();
  }, setup.ids[0]);
  await page.waitForTimeout(250);
  const afterDispose = await page.evaluate(() => {
    const a = new Float32Array(window.__dualAnalyzers[1].fftSize);
    window.__dualAnalyzers[1].getFloatTimeDomainData(a);
    const rms = Math.sqrt(a.reduce((s, x) => s+x*x, 0) / a.length);
    return { hosts: V3DUAL.manager.list().map(x => x.instanceId), rms, disposedA: V3DUAL.manager.current.disposedCount };
  });
  ok(afterDispose.hosts.length === 1 && afterDispose.hosts[0] === setup.ids[1] && afterDispose.rms > 1e-5,
    'dispose A : B reste vivant et sa sortie audio continue');
  const panicCount = await page.evaluate(id => {
    const engine = V3DUAL.manager.get(id).engine;
    const original = engine.allNotesOff.bind(engine);
    let count = 0;
    engine.allNotesOff = (...args) => { count++; return original(...args); };
    stopPlay();
    return count;
  }, setup.ids[1]);
  ok(panicCount === 1, 'Stop transport envoie allNotesOff à l’instance V3 encore active');
  ok(errors.length === 0, 'aucune erreur JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(fail ? fail + ' échec(s) sur ' + (pass + fail) : 'tout est vert (' + pass + ')');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERREUR navigateur Dual Acid : ' + (e.stack || e)); process.exit(2); });
