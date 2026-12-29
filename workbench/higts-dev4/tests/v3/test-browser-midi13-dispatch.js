#!/usr/bin/env node
'use strict';
/* C — dispatch audio EFFECTIF des 13 pistes canoniques MIDI13 par le vrai scheduler.
   Distingue l'appel de fonction du routage réussi : résultat de registry.dispatch(), audio.routed,
   destination réellement sélectionnée (id moteur + n) et appel observé de I5.eng.trigger().
   Chromium headless : ne prouve ni son audible, ni écoute, ni matériel. */
const { chromium } = require('playwright');
const path = require('path');
const BASE = 'file://' + path.resolve(__dirname, '../..', 'index.html');
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };
const EXPECT = {
  kick: ['kick', 0], bass: ['acid', 0], snare: ['perc', 0], clap: ['clap', 0], closed_hat: ['hat', 0], open_hat: ['hat', 1],
  shaker: ['perc', 0], cymbals: ['perc', 0], percussion: ['perc', 0], acid_1: ['acid', 0], acid_2: ['acid', 0], lead_1: ['lead', 0], lead_2: ['lead', 0]
};
(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(BASE + '?midi13Preview=1');
  await page.waitForSelector('#i5midi13-init');
  const R = await page.evaluate(() => {
    I5.snd = 'gts'; S.seed = 303; S.bpm = 140;
    initAudio(); const eng = i5Engine();
    GTS3.Midi13Project.apply(S, { styleId: 'acid', bpm: 140, seed: 303, length: 32 });
    S.v3tracks.forEach(t => { t.pattern.steps.forEach(s => { s.on = false; }); const s0 = t.pattern.steps[0]; s0.on = true; s0.probability = 100; s0.ratchet = 1; s0.offset = 0; });
    i5SyncMidi13Registry();
    const dispatched = [], engineCalls = [];
    const origDispatch = I5.registry.dispatch.bind(I5.registry);
    I5.registry.dispatch = (event, when, sd) => { const result = origDispatch(event, when, sd); dispatched.push({ event: { roleId: event.roleId, trackId: event.trackId, instrumentId: event.instrumentId }, result: JSON.parse(JSON.stringify(result)) }); return result; };
    const origTrigger = eng.trigger.bind(eng);
    eng.trigger = (e, w, sd) => { engineCalls.push({ id: e.id, n: e.n, roleId: e.roleId, trackId: e.trackId }); return origTrigger(e, w, sd); };
    PS = playState(S);
    scheduleTick(0, ac.currentTime + 0.001);
    const out = { dispatched: dispatched.slice(), engineCalls: engineCalls.slice(), ids: S.v3tracks.map(t => [t.roleId, t.trackId, t.instrumentId]), dest: GTS3.TrackModel.CANONICAL_ROLES.map(r => [r, i5Midi13Destination(r)]), unknownDest: i5Midi13Destination('nope') };
    // Cas négatifs : même fonction de dispatch, sans destination valide.
    const ev = S.v3tracks[0];
    const base = { id: ev.roleId, roleId: ev.roleId, trackId: ev.trackId, instrumentId: ev.instrumentId, note: 36, vel: 100, dur: 1, n: 0 };
    const before = engineCalls.length;
    out.negMismatch = JSON.parse(JSON.stringify(I5.registry.dispatch(Object.assign({}, base, { trackId: 'autre-piste' }), 0, .1)));
    out.negUnknown = JSON.parse(JSON.stringify(I5.registry.dispatch(Object.assign({}, base, { instrumentId: 'midi13-instrument-inconnu' }), 0, .1)));
    out.negCalls = engineCalls.length - before;
    const savedEng = I5.eng; I5.eng = null;
    out.negNoEngine = JSON.parse(JSON.stringify(I5.registry.dispatch(base, 0, .1)));
    I5.eng = savedEng;
    return out;
  });
  const roles = Object.keys(EXPECT);
  ok(R.ids.length === 13 && new Set(R.ids.map(x => x[1])).size === 13 && new Set(R.ids.map(x => x[2])).size === 13, 'C1 : 13 trackId et 13 instrumentId distincts');
  ok(R.dispatched.length === 13 && new Set(R.dispatched.map(d => d.event.roleId)).size === 13, 'C2 : le vrai scheduler dispatche un événement par rôle canonique (13)');
  roles.forEach(role => {
    const d = R.dispatched.find(x => x.event.roleId === role), id = R.ids.find(x => x[0] === role);
    const [engId, n] = EXPECT[role];
    const call = R.engineCalls.find(c => c.roleId === role);
    ok(d && d.result.audio.routed === true && d.result.audio.target === 'audio' && d.result.audio.instrumentId === id[2] && d.event.trackId === id[1] && d.event.instrumentId === id[2],
      'C3 ' + role + ' : audio.routed === true vers sa propre instance (' + id[2] + ')');
    ok(d && d.result.audio.detail && d.result.audio.detail.engineId === engId && d.result.audio.detail.n === n && call && call.id === engId && call.n === n,
      'C4 ' + role + ' : destination moteur réellement sélectionnée = ' + engId + (engId === 'hat' ? ' n=' + n : '') + ' et appel moteur observé');
  });
  ok(R.engineCalls.length === 13, 'C5 : 13 appels moteur exactement, un par événement (pas de doublon)');
  ok(R.dest.every(([r, d]) => d && d.id === EXPECT[r][0] && d.n === EXPECT[r][1]) && R.unknownDest === null, 'C6 : table de destination complète pour les 13 rôles, null pour un rôle inconnu');
  ok(R.negMismatch.audio.routed === false && R.negMismatch.audio.reason === 'track-mismatch', 'C7 : trackId incohérent => non routé (track-mismatch)');
  ok(R.negUnknown.audio.routed === false && R.negUnknown.audio.reason === 'unknown-instrument' && R.negCalls === 0, 'C8 : instance inconnue => non routée et aucun appel moteur');
  ok(R.negNoEngine.audio.routed === false && R.negNoEngine.audio.reason === 'audio-rejected', 'C9 : moteur absent => routed:false (un appel de fonction n’est pas un routage réussi)');
  ok(errors.length === 0, 'aucune exception JavaScript' + (errors.length ? ' : ' + errors.join(' | ') : ''));
  await browser.close();
  console.log('Résumé MIDI13 dispatch : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
  if (fail) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
