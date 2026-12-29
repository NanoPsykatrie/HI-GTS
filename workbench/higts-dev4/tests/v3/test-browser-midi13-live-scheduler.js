#!/usr/bin/env node
'use strict';
/* P0.1/P0.2 — véritable transport startPlay/sched/scheduleTick/ui5 wrapper.
   Chromium + WebAudio simulé/headless : valide l'appel du chemin live, pas l'écoute ni le hardware. */
const { chromium } = require('playwright');
const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../..', 'index.html');
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(URL);
  await page.waitForSelector('#i5panel');

  const result = await page.evaluate(async () => {
    I5.snd = 'gts';
    S.seed = 303; S.bpm = 147;
    const beforeV2 = JSON.stringify(S.tracks);
    S.v3tracks = [];
    const created = GTS3.Midi13Project.apply(S, { styleId: 'acid', bpm: 147, seed: 303, length: 32 });
    S.v3tracks.forEach(track => {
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
    const runtime = I5.runtime;
    const originalProcess = runtime.processEvents.bind(runtime);
    runtime.processEvents = function (state, events, tick, when, stepDuration) {
      observed.push({ tick, events: events.map(e => ({
        roleId: e.roleId, trackId: e.trackId, instrumentId: e.instrumentId, tick: e.tick
      })) });
      return originalProcess(state, events, tick, when, stepDuration);
    };

    let stopCalls = 0;
    const originalAllNotesOff = engine.allNotesOff.bind(engine);
    engine.allNotesOff = function () { stopCalls++; return originalAllNotesOff(); };

    startPlay();
    await new Promise(resolve => setTimeout(resolve, 320));
    const playingBeforeStop = playing;
    stopPlay();
    await new Promise(resolve => setTimeout(resolve, 30));

    return {
      roleCount: created.roleCount,
      trackCount: S.v3tracks.length,
      observed,
      playingBeforeStop,
      playingAfterStop: playing,
      stopCalls,
      v2Unchanged: JSON.stringify(S.tracks) === beforeV2
    };
  });

  ok(result.roleCount === 13 && result.trackCount === 13, 'précondition : 13 pistes canoniques créées');
  ok(result.playingBeforeStop, 'le transport réel startPlay() a démarré');
  ok(result.observed.length > 0, 'le transport réel sched() a appelé le wrapper scheduleTick() et runtime.processEvents()');
  const events = result.observed.flatMap(x => x.events);
  ok(events.length > 0, 'le wrapper a transmis des événements au runtime');
  ok(events.every(e => e.trackId && e.instrumentId && e.roleId && Number.isInteger(e.tick)),
    'les événements du chemin live conservent roleId, trackId, instrumentId et tick');
  ok(new Set(events.map(e => e.trackId)).size === 13,
    'les 13 identités de piste ont atteint le chemin live');
  ok(new Set(events.map(e => e.roleId)).size === 13,
    'les 13 rôles canoniques ont atteint le chemin live');
  ok(result.stopCalls > 0, 'Stop appelle allNotesOff() du moteur GTS');
  ok(!result.playingAfterStop, 'Stop arrête effectivement le transport');
  ok(result.v2Unchanged, 'le chemin live MIDI13 ne modifie pas S.tracks V2');
  ok(errors.length === 0, 'aucune exception JavaScript navigateur' + (errors.length ? ' : ' + errors.join(' | ') : ''));

  await browser.close();
  console.log('Résumé MIDI13 live scheduler : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
  if (fail) process.exit(1);
})().catch(error => { console.error(error); process.exit(1); });
