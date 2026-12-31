#!/usr/bin/env node
'use strict';
/* P1-D3 : un échec d'hydratation Acid canonique doit rester silencieux, jamais retomber
   sur la voix Acid du synthé legacy partagé. Chromium/WebAudio simulé. */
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
  await page.locator('#v3dualacid button').filter({ hasText: 'Créer / lier les deux Acid indépendants' }).click();

  const setup = await page.evaluate(() => {
    initAudio();
    const legacy = i5Engine();
    window.__legacyAcidDispatches = 0;
    const original = legacy.trigger.bind(legacy);
    legacy.trigger = function (event, when, duration) {
      if (event && event.id === 'acid') window.__legacyAcidDispatches++;
      return original(event, when, duration);
    };
    S.v3tracks.filter(track => ['acid_1', 'acid_2'].includes(track.roleId)).forEach(track => {
      track.enabled = true;
      track.mixer.mute = false; track.mixer.solo = false;
      track.pattern.steps.forEach((step, index) => {
        step.on = index % 4 === 0;
        step.note = track.roleId === 'acid_1' ? 45 : 52;
        step.velocity = 110; step.probability = 100; step.ratchet = 1;
      });
    });
    /* L'échec est injecté uniquement dans la factory Dual Acid (appel à un argument).
       La création du moteur legacy (deux arguments) reste disponible pour détecter le fallback. */
    const create = GTS3.synth.create;
    window.__originalSynthCreate = create;
    GTS3.synth.create = function (...args) {
      if (args.length === 1) throw new Error('injected-acid-hydration-failure');
      return create.apply(this, args);
    };
    V3DUAL.dirty = true; V3DUAL.ready = false;
    return { tracks: S.v3tracks.filter(track => ['acid_1','acid_2'].includes(track.roleId)).length };
  });
  ok(setup.tracks === 2, 'deux pistes canoniques présentes avant injection de panne');

  await page.click('#i5midi13-start');
  await page.waitForFunction(() => V3DUAL.error && V3DUAL.error.includes('injected-acid-hydration-failure'), null, { timeout: 8000 });
  await page.waitForTimeout(500);
  const result = await page.evaluate(() => ({
    ready: V3DUAL.ready,
    legacyAcidDispatches: window.__legacyAcidDispatches,
    rejectedReason: (() => {
      const entry = I5.registry && I5.registry.list().find(item => item.roles.includes('acid_1'));
      return entry ? entry.enabled : null;
    })()
  }));
  ok(!result.ready, 'runtime Dual Acid reste explicitement non prêt après échec d’hydratation');
  ok(result.legacyAcidDispatches === 0,
    'aucun événement ACID 1/2 ne retombe sur la voix Acid legacy partagée après échec');
  ok(errors.length === 0, 'aucune exception JavaScript non gérée' + (errors.length ? ' : ' + errors.join(' | ') : ''));

  await page.evaluate(() => { stopPlay(); GTS3.synth.create = window.__originalSynthCreate; });
  await browser.close();
  console.log('Résumé P1-D3 fail-closed : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
  if (fail) process.exit(1);
})().catch(error => { console.error(error.stack || error); process.exit(2); });
