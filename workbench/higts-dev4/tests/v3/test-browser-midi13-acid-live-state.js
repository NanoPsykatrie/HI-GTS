#!/usr/bin/env node
'use strict';
/* P1-D2 : états canoniques live doivent piloter les instances audio, pas seulement le MIDI.
   Chromium/WebAudio simulé ; assertions sur les trigger réellement reçus par chaque moteur. */
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
let pass = 0, fail = 0;
const ok = (value, label) => { if (value) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };
const acid = ['acid_1', 'acid_2'];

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
  await page.evaluate(() => {
    initAudio();
    S.v3tracks.forEach(track => {
      track.enabled = true;
      track.mixer.mute = false; track.mixer.solo = false;
      if (['acid_1','acid_2'].includes(track.roleId) || track.roleId === 'kick') {
        track.pattern.steps.forEach((step, index) => {
          step.on = true; step.note = track.roleId === 'acid_1' ? 45 : 52;
          step.velocity = 110; step.probability = 100; step.ratchet = 1;
        });
      }
    });
    V3DUAL.dirty = true;
  });
  await page.click('#i5midi13-start');
  await page.waitForFunction(() => V3DUAL.ready && V3DUAL.manager && V3DUAL.manager.list().length === 2, null, {timeout:8000});
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    window.__d2Counts = {};
    V3DUAL.manager.list().forEach(summary => {
      const host = V3DUAL.manager.get(summary.instanceId);
      const original = host.engine.trigger.bind(host.engine);
      window.__d2Counts[summary.roleId] = 0;
      host.engine.trigger = function (...args) { window.__d2Counts[summary.roleId]++; return original(...args); };
    });
  });
  const reset = () => page.evaluate(() => { Object.keys(window.__d2Counts).forEach(key => window.__d2Counts[key] = 0); });
  const counts = () => page.evaluate(() => Object.assign({}, window.__d2Counts));

  // State mute: no trigger on A; B continues.
  await page.evaluate(() => { S.v3tracks.find(t => t.roleId === 'acid_1').mixer.mute = true; });
  await page.waitForTimeout(650);
  let c = await counts();
  ok(c.acid_1 === 0 && c.acid_2 > 0, 'mute d’état coupe les triggers audio Acid 1 et préserve Acid 2 (' + JSON.stringify(c) + ')');

  await page.evaluate(() => { S.v3tracks.find(t => t.roleId === 'acid_1').mixer.mute = false; });
  await page.waitForTimeout(350); await reset();

  // Solo Acid 1: the non-solo Acid 2 must be disabled live.
  await page.evaluate(() => { S.v3tracks.find(t => t.roleId === 'acid_1').mixer.solo = true; });
  await page.waitForTimeout(650);
  c = await counts();
  ok(c.acid_1 > 0 && c.acid_2 === 0, 'solo Acid 1 coupe réellement Acid 2 en cours de lecture (' + JSON.stringify(c) + ')');

  // Solo Kick: solo is computed over all canonical tracks, not only Acid instances.
  const soloKickDiagnostic = await page.evaluate(() => {
    const acid1 = S.v3tracks.find(t => t.roleId === 'acid_1');
    const acid2 = S.v3tracks.find(t => t.roleId === 'acid_2');
    const kick = S.v3tracks.find(t => t.roleId === 'kick');
    acid1.mixer.solo = false;
    kick.mixer.solo = true;
    const before = { kickSolo: kick.mixer.solo, acid1Solo: acid1.mixer.solo,
      anySolo: S.v3tracks.some(t => t && t.mixer && t.mixer.solo),
      acidBindings: V3DUAL.manager.list().map(h => ({ roleId: h.roleId, trackId: h.trackId, instanceId: h.instanceId })) };
    v3DualSyncTrackState();
    const after = V3DUAL.manager.list().map(h => ({ roleId: h.roleId, muted: V3DUAL.manager.get(h.instanceId).mute,
      applied: V3DUAL.appliedMute.get(h.instanceId) }));
    return { before, after };
  });
  console.log('DIAGNOSTIC solo Kick ' + JSON.stringify(soloKickDiagnostic));
  await page.waitForTimeout(650);
  c = await counts();
  ok(c.acid_1 === 0 && c.acid_2 === 0, 'solo Kick (hors runtime Acid) coupe les deux instances Acid (' + JSON.stringify(c) + ')');

  await page.evaluate(() => { S.v3tracks.find(t => t.roleId === 'kick').mixer.solo = false; });
  await page.waitForTimeout(350); await reset();

  // enabled=false: stop audio triggers for that instance, keep its sibling.
  await page.evaluate(() => { S.v3tracks.find(t => t.roleId === 'acid_1').enabled = false; });
  await page.waitForTimeout(650);
  c = await counts();
  ok(c.acid_1 === 0 && c.acid_2 > 0, 'disable d’état coupe les triggers audio Acid 1 et préserve Acid 2 (' + JSON.stringify(c) + ')');

  await page.evaluate(() => stopPlay());
  ok(errors.length === 0, 'aucune exception JavaScript navigateur' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close();
  console.log('Résumé P1-D2 live mute/solo/disable : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
  if (fail) process.exit(1);
})().catch(error => { console.error(error.stack || error); process.exit(2); });
