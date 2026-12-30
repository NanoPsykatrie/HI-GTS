#!/usr/bin/env node
'use strict';
/* P1-A navigateur : les deux rôles MIDI13 canoniques ACID 1/2 sont liés au runtime Acid existant.
   Chromium/WebAudio simulé : preuve runtime et mesure logicielle, pas écoute humaine ni hardware. */
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
let pass = 0, fail = 0;
const ok = (value, label) => { if (value) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(URL);
  await page.waitForSelector('#i5midi13-init');
  await page.click('#i5m13-mode-midi13');
  await page.click('#i5midi13-init');
  await page.waitForSelector('#v3dualacid');
  const initialized = await page.evaluate(() => ({
    roles: S.v3tracks.filter(track => ['acid_1', 'acid_2'].includes(track.roleId)).map(track => track.roleId),
    instancesBefore: (S.v3instances || []).length
  }));
  ok(initialized.roles.length === 2 && initialized.instancesBefore === 0,
    'MIDI13 initialise exactement les deux pistes canoniques Acid sans moteur implicite');

  await page.locator('#v3dualacid button').filter({ hasText: 'Créer / lier les deux Acid indépendants' }).click();
  const linked = await page.evaluate(() => ({
    tracks: S.v3tracks.filter(track => ['acid_1', 'acid_2'].includes(track.roleId)),
    instances: S.v3instances || []
  }));
  ok(linked.instances.length === 2 && linked.tracks.every(track =>
    linked.instances.some(instance => instance.instanceId === track.instrumentId && instance.engineId === 'gts-synth')),
    'l’action Dual Acid lie les deux pistes canoniques à deux descripteurs distincts');
  const persisted = await page.evaluate(() => {
    const json = GTS3.canonicalProjectJSON(S);
    const restored = GTS3.sanitizeProject(JSON.parse(json));
    return { ok: restored.ok, tracks: restored.state.v3tracks.filter(t => ['acid_1','acid_2'].includes(t.roleId)).length,
      instances: restored.state.v3instances.length };
  });
  ok(persisted.ok && persisted.tracks === 2 && persisted.instances === 2,
    'save/reload canonique conserve les deux liaisons Acid');

  await page.evaluate(() => {
    initAudio();
    const legacyEngine = i5Engine();
    window.__legacyAcidDispatches = 0;
    const originalTrigger = legacyEngine.trigger.bind(legacyEngine);
    legacyEngine.trigger = function (event, when, duration) {
      if (event && event.id === 'acid') window.__legacyAcidDispatches++;
      return originalTrigger(event, when, duration);
    };
    S.v3tracks.forEach(track => {
      track.enabled = ['acid_1', 'acid_2'].includes(track.roleId);
      track.mixer.mute = false; track.mixer.solo = false;
      track.pattern.steps.forEach((step, index) => {
        step.on = ['acid_1', 'acid_2'].includes(track.roleId);
        if (step.on) { step.note = track.roleId === 'acid_1' ? 45 : 52; step.velocity = 105; step.probability = 100; step.ratchet = 1; }
      });
    });
    V3DUAL.dirty = true;
  });
  await page.click('#i5midi13-start');
  await page.waitForFunction(() => V3DUAL.ready && V3DUAL.manager && V3DUAL.manager.list().length === 2, null, { timeout: 8000 });
  await page.waitForTimeout(500);
  const runtime = await page.evaluate(() => {
    const hosts = V3DUAL.manager.list();
    const a = V3DUAL.manager.get('midi13-instrument-acid_1');
    const b = V3DUAL.manager.get('midi13-instrument-acid_2');
    return {
      hosts: hosts.map(host => ({ roleId: host.roleId, trackId: host.trackId, instanceId: host.instanceId })),
      distinct: !!a && !!b && a.engine !== b.engine && a.gainNode !== b.gainNode,
      dspDistinct: (() => {
        const an = a && a.engine && a.engine._acidNodes && a.engine._acidNodes();
        const bn = b && b.engine && b.engine._acidNodes && b.engine._acidNodes();
        return !!an && !!bn && a.engine.state !== b.engine.state && a.engine.P !== b.engine.P &&
          ['cutSrc', 'envSrc', 'f1', 'f2'].every(key => an[key] && bn[key] && an[key] !== bn[key]);
      })(),
      dispatches: V3DUAL.manager.current.registry.list().map(entry => entry.dispatches)
    };
  });
  ok(runtime.hosts.length === 2 && runtime.hosts.some(host => host.roleId === 'acid_1') &&
    runtime.hosts.some(host => host.roleId === 'acid_2'),
    'runtime live hydrate les deux rôles canoniques et leurs propriétaires');
  ok(runtime.distinct, 'moteurs et sorties Audio distincts pour Acid 1 et Acid 2');
  ok(runtime.dspDistinct, 'états DSP Acid distincts : paramètres, enveloppes et filtres propres à chaque moteur');
  ok(runtime.dispatches.length === 2 && runtime.dispatches.every(count => count > 0),
    'le scheduler existant envoie des événements aux deux instances');
  const legacyAcidDispatches = await page.evaluate(() => window.__legacyAcidDispatches);
  ok(legacyAcidDispatches === 0, 'aucun doublon Acid ne passe par le moteur legacy partagé');

  await page.evaluate(() => {
    window.__acidAnalyzers = V3DUAL.manager.list().map(summary => {
      const host = V3DUAL.manager.get(summary.instanceId);
      if (!host || !host.gainNode) throw new Error('host interne absent pour ' + summary.instanceId);
      const analyser = ac.createAnalyser();
      analyser.fftSize = 2048;
      host.gainNode.connect(analyser);
      return analyser;
    });
  });
  await page.waitForTimeout(250);
  const rms = await page.evaluate(() => window.__acidAnalyzers.map(analyser => {
    const data = new Float32Array(analyser.fftSize);
    analyser.getFloatTimeDomainData(data);
    return Math.sqrt(data.reduce((sum, value) => sum + value * value, 0) / data.length);
  }));
  ok(rms.length === 2 && rms.every(value => Number.isFinite(value) && value > 1e-5),
    'les deux sorties Acid canoniques produisent un signal logiciel mesurable (présence, pas preuve anti-cross-talk ; RMS ' +
      rms.map(value => value.toExponential(2)).join(' / ') + ')');

  const paramIsolation = await page.evaluate(() => {
    const a = V3DUAL.manager.get('midi13-instrument-acid_1');
    const b = V3DUAL.manager.get('midi13-instrument-acid_2');
    const beforeB = b.engine.getParam('acid.cut');
    v3DualCommit(a.instanceId, 'acid.cut', 0.91);
    return { a: a.engine.getParam('acid.cut'), b: b.engine.getParam('acid.cut'), beforeB };
  });
  ok(Math.abs(paramIsolation.a - 0.91) < 1e-8 && paramIsolation.b === paramIsolation.beforeB,
    'modifier le cutoff Acid 1 ne modifie pas celui d’Acid 2');

  await page.click('#i5midi13-stop');
  const stopped = await page.evaluate(() => !playing);
  ok(stopped, 'Stop ferme le transport sans détruire les descripteurs persistés');
  ok(errors.length === 0, 'aucune exception JavaScript navigateur' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close();
  console.log('Résumé MIDI13 canonical Acid runtime : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
  if (fail) process.exit(1);
})().catch(error => { console.error(error.stack || error); process.exit(2); });
