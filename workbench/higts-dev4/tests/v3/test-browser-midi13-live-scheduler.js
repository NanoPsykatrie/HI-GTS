#!/usr/bin/env node
'use strict';
/* P0.1/P0.2 — vraie UI opt-in + transport startPlay/sched/scheduleTick/ui5 wrapper.
   Chromium + WebAudio simulé/headless : valide le chemin logiciel live, pas l'écoute ni le hardware. */
const { chromium } = require('playwright');
const path = require('path');
const BASE = 'file://' + path.resolve(__dirname, '../..', 'index.html');
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));

  await page.goto(BASE);
  await page.waitForSelector('#i5midi13-init');
  const initialMode = await page.evaluate(() => S.midi13 && S.midi13.mode);
  ok(initialMode === 'v2', 'V2 par défaut sans paramètre URL');
  ok(await page.locator('#i5m13-mode-v2').count() === 1 && await page.locator('#i5m13-mode-midi13').count() === 1, 'sélecteur V2/MIDI13 visible sans opt-in');
  ok(await page.locator('#i5m13-tracks').isHidden(), 'les contrôles des 13 pistes sont masqués en V2');
  await page.click('#i5m13-mode-midi13');
  await page.waitForTimeout(20);
  ok(await page.locator('#i5midi13-start').count() === 1, 'mode MIDI13 explicite expose Initialiser/Lecture/Stop');

  const beforeV2 = await page.evaluate(() => {
    I5.snd = 'gts';
    S.seed = 303; S.bpm = 147;
    return JSON.stringify(S.tracks);
  });

  await page.click('#i5midi13-init');
  const prepared = await page.evaluate(() => {
    const roles = GTS3.TrackModel.CANONICAL_ROLES;
    const tracks = S.v3tracks.filter(t => t && roles.includes(t.roleId));
    // Fixture déterministe : une note sur le premier pas de chaque rôle pour éprouver
    // le passage simultané des 13 identités par le scheduler live.
    tracks.forEach(track => {
      track.enabled = true;
      track.mixer.mute = false;
      track.mixer.solo = false;
      track.pattern.steps.forEach(step => { step.on = false; });
      const step = track.pattern.steps[0];
      step.on = true; step.probability = 100; step.ratchet = 1;
    });
    initAudio();
    const engine = i5Engine();
    const observed = [];
    window.__midi13Observed = observed;
    const runtime = I5.runtime;
    const originalProcess = runtime.processEvents.bind(runtime);
    runtime.processEvents = function (state, events, tick, when, stepDuration) {
      observed.push({ tick, events: events.map(e => ({
        roleId: e.roleId, trackId: e.trackId, instrumentId: e.instrumentId, tick: e.tick
      })) });
      return originalProcess(state, events, tick, when, stepDuration);
    };
    const originalDispatch = I5.registry.dispatch.bind(I5.registry);
    window.__midi13Dispatches = [];
    I5.registry.dispatch = function (event, when, stepDuration) {
      window.__midi13Dispatches.push({
        roleId: event.roleId, trackId: event.trackId, instrumentId: event.instrumentId
      });
      return originalDispatch(event, when, stepDuration);
    };
    const originalTickEvents = tickEvents;
    window.__midi13V2TickCalls = 0;
    window.__midi13OriginalTickEvents = originalTickEvents;
    window.tickEvents = function (...args) {
      window.__midi13V2TickCalls++;
      return originalTickEvents.apply(null, args);
    };
    const originalCanonicalEvents = GTS3.TrackModel.eventsAtTick.bind(GTS3.TrackModel);
    window.__midi13CanonicalCalls = 0;
    GTS3.TrackModel.eventsAtTick = function (...args) {
      window.__midi13CanonicalCalls++;
      return originalCanonicalEvents(...args);
    };
    let stopCalls = 0;
    const originalAllNotesOff = engine.allNotesOff.bind(engine);
    engine.allNotesOff = function () { stopCalls++; window.__midi13StopCalls = stopCalls; return originalAllNotesOff(); };
    window.__midi13StopCalls = 0;
    return { roleCount: tracks.length };
  });

  ok(prepared.roleCount === 13, 'action UI initialise les 13 rôles canoniques dans S.v3tracks');
  await page.click('#i5midi13-start');
  await page.waitForTimeout(360);
  const playingBeforeStop = await page.evaluate(() => playing);
  await page.click('#i5midi13-stop');
  await page.waitForTimeout(40);
  const after = await page.evaluate(before => ({
    playing: playing,
    v2Unchanged: JSON.stringify(S.tracks) === before,
    v3Count: S.v3tracks.filter(t => GTS3.TrackModel.CANONICAL_ROLES.includes(t.roleId)).length
  }), beforeV2);
  const live = await page.evaluate(() => ({ observed: window.__midi13Observed || [], stopCalls: window.__midi13StopCalls || 0 }));
  const observed = live.observed;
  const events = observed.flatMap(x => x.events);

  ok(playingBeforeStop, 'le bouton Lecture démarre le transport réel');
  ok(observed.length > 0, 'sched() appelle le wrapper scheduleTick() puis runtime.processEvents()');
  ok(events.length > 0, 'le chemin live transmet des événements au runtime');
  ok(new Set(events.map(e => e.trackId)).size === 13, 'les 13 identités trackId atteignent le chemin live');
  ok(new Set(events.map(e => e.instrumentId)).size === 13, 'les 13 identités instrumentId atteignent le chemin live');
  ok(new Set(events.map(e => e.roleId)).size === 13, 'les 13 rôles canoniques atteignent le chemin live');
  ok(events.every(e => e.trackId && e.instrumentId && e.roleId && Number.isInteger(e.tick)), 'les événements conservent identités et tick');
  ok(live.stopCalls > 0, 'le bouton Stop déclenche allNotesOff() du moteur');
  ok(!after.playing, 'le bouton Stop arrête le transport');
  ok(after.v2Unchanged, 'les pistes V2 restent inchangées');
  ok(after.v3Count === 13, 'les 13 pistes restent présentes après Stop');

  const v2TickCalls = await page.evaluate(() => window.__midi13V2TickCalls);
  ok(v2TickCalls === 0, 'le transport canonique n’appelle pas tickEvents() V2');

  await page.click('#i5midi13-start');
  await page.waitForTimeout(260);
  await page.click('#i5midi13-stop');
  await page.waitForTimeout(40);
  const resumed = await page.evaluate(() => ({
    observedCount: window.__midi13Observed.length,
    dispatchCount: window.__midi13Dispatches.length,
    playing: playing
  }));
  ok(resumed.observedCount > observed.length, 'plusieurs ticks sont observés après reprise');
  ok(resumed.dispatchCount > 0 && !resumed.playing, 'les événements MIDI13 sont dispatchés puis Stop clôture la reprise');

  await page.evaluate(() => {
    S.v3tracks.forEach(t => { t.mixer.mute = t.roleId === 'kick'; t.mixer.solo = false; });
  });
  const muteStartCount = await page.evaluate(() => window.__midi13Observed.length);
  await page.click('#i5midi13-start');
  await page.waitForTimeout(180);
  await page.click('#i5midi13-stop');
  await page.waitForTimeout(40);
  const muteEvents = await page.evaluate(start => window.__midi13Observed.slice(start).flatMap(x => x.events), muteStartCount);
  ok(!muteEvents.some(e => e.roleId === 'kick'), 'Mute bloque uniquement Kick dans le transport réel');

  await page.evaluate(() => {
    S.v3tracks.forEach(t => { t.mixer.mute = false; t.mixer.solo = t.roleId === 'acid_1'; });
  });
  const soloStartCount = await page.evaluate(() => window.__midi13Observed.length);
  await page.click('#i5midi13-start');
  await page.waitForTimeout(180);
  await page.click('#i5midi13-stop');
  await page.waitForTimeout(40);
  const soloEvents = await page.evaluate(start => window.__midi13Observed.slice(start).flatMap(x => x.events), soloStartCount);
  ok(soloEvents.every(e => e.roleId === 'acid_1'), 'Solo filtre les événements dans le transport réel');

  // Retour V2 : les pistes MIDI13 restent dormantes, mais le runtime GTS historique
  // continue d'utiliser tickEvents sans appeler le générateur canonique MIDI13.
  await page.click('#i5m13-mode-v2');
  const beforeV2Runtime = await page.evaluate(() => ({
    ticks: window.__midi13V2TickCalls,
    canonical: window.__midi13CanonicalCalls
  }));
  await page.evaluate(() => { I5.snd = 'gts'; startPlay(); });
  await page.waitForTimeout(260);
  await page.evaluate(() => stopPlay());
  const afterV2Runtime = await page.evaluate(() => ({
    mode: S.midi13.mode,
    ticks: window.__midi13V2TickCalls,
    canonical: window.__midi13CanonicalCalls
  }));
  ok(afterV2Runtime.mode === 'v2', 'le mode explicite reste V2 pendant la lecture historique');
  ok(afterV2Runtime.ticks > beforeV2Runtime.ticks, 'le scheduler V2 historique continue via tickEvents');
  ok(afterV2Runtime.canonical === beforeV2Runtime.canonical, 'aucun événement MIDI13 canonique n’est planifié en V2');
  ok(errors.length === 0, 'aucune exception JavaScript navigateur' + (errors.length ? ' : ' + errors.join(' | ') : ''));

  await browser.close();
  console.log('Résumé MIDI13 live scheduler : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
  if (fail) process.exit(1);
})().catch(error => { console.error(error); process.exit(1); });
