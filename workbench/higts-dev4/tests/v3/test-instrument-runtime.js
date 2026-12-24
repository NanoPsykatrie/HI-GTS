#!/usr/bin/env node
'use strict';
/* Contrat runtime explicite : événements → pipeline → identité → registre → audio/MIDI. */
const { load } = require('./load.js');
const { GTS3, E } = load();
let pass = 0, fail = 0;
const ok = (condition, label) => { if (condition) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };
const throws = (fn, re) => { try { fn(); return false; } catch (e) { return !re || re.test(String(e && e.message)); } };

const reg = GTS3.createInstrumentRegistry();
const aCalls = [], bCalls = [];
reg.register({ instrumentId: 'acid-A', trackId: 'track-A', roles: 'acid', audio: { trigger: (...x) => aCalls.push(x) } });
reg.register({ instrumentId: 'acid-B', trackId: 'track-B', roles: 'acid', audio: { trigger: (...x) => bCalls.push(x) } });
const pipeline = GTS3.createEventPipeline();
pipeline.add('pitch-shift', (S, events) => events.map(e => e.id === 'acid' ? Object.assign({}, e, { note: e.note + 1 }) : e));
const unrouted = [];
const runtime = GTS3.createInstrumentRuntime({
  registry: reg, pipeline,
  identityResolver: e => ({ trackId: 'track-' + e.sourceSlot, instrumentId: 'acid-' + e.sourceSlot }),
  onUnrouted: x => unrouted.push(x)
});
ok(typeof GTS3.createInstrumentRuntime === 'function' && !runtime.disposed,
  'factory createInstrumentRuntime disponible');

const source = [
  { id: 'acid', roleId: 'acid', sourceSlot: 'A', note: 60, vel: 100, dur: 4 },
  { id: 'acid', roleId: 'acid', sourceSlot: 'B', note: 65, vel: 90, dur: 3 }
];
const before = JSON.stringify(source);
const out = runtime.processEvents({ seed: 1 }, source, 8, 1.25, .125);
ok(out.events.length === 2 && out.events[0].note === 61 && out.events[1].note === 66 &&
  GTS3.eventIdentity.assert(out.events),
  'le pipeline traite les événements puis conserve leur contrat d’identité');
ok(out.dispatches.length === 2 && out.dispatches.every(x => x.result.audio.routed) &&
  aCalls.length === 1 && bCalls.length === 1 &&
  aCalls[0][0].instrumentId === 'acid-A' && bCalls[0][0].instrumentId === 'acid-B',
  'le runtime route deux instances du même rôle sans cross-talk');
ok(JSON.stringify(source) === before,
  'normalisation et pipeline ne mutent pas les événements source');

const missing = runtime.processEvents({}, [
  { id: 'acid', roleId: 'acid', sourceSlot: 'C', note: 48, vel: 80, dur: 2 }
], 9, 2, .125);
ok(missing.dispatches.length === 1 && !missing.dispatches[0].result.audio.routed &&
  missing.dispatches[0].result.audio.reason === 'unknown-instrument' && unrouted.length === 1,
  'une instance absente est signalée sans fallback vers une autre instance');

const legacyReg = GTS3.createInstrumentRegistry();
const legacyCalls = [];
['kick', 'clap', 'hat', 'perc', 'acid', 'lead'].forEach(role => {
  legacyReg.register({
    instrumentId: 'legacy-instrument:' + role,
    trackId: 'legacy-track:' + role,
    roles: role,
    audio: { trigger: e => legacyCalls.push(e.id) }
  });
});
const legacyRuntime = GTS3.createInstrumentRuntime({ registry: legacyReg });
const S = E.newState(); S.seed = 303; E.applyStyle(S, 'acid'); E.generateAll(S);
const tickOut = legacyRuntime.processTick(S, null, null, 0, 3, .125);
ok(GTS3.eventIdentity.assert(tickOut.events) && tickOut.dispatches.length === tickOut.events.length &&
  tickOut.dispatches.every(x => x.result.audio.routed) &&
  legacyCalls.length === tickOut.events.length,
  'processTick lit la source V2 brute, applique les identités legacy et route tous les événements');

const trackReg = GTS3.createInstrumentRegistry();
const trackCallsA = [], trackCallsB = [];
trackReg.register({ instrumentId: 'v3-acid-A', trackId: 'v3-track-A', roles: 'acid',
  audio: { trigger: (e, when, sd) => trackCallsA.push({ e, when, sd }) } });
trackReg.register({ instrumentId: 'v3-acid-B', trackId: 'v3-track-B', roles: 'acid',
  audio: { trigger: (e, when, sd) => trackCallsB.push({ e, when, sd }) } });
const trackRuntime = GTS3.createInstrumentRuntime({ registry: trackReg });
const trackA = GTS3.TrackModel.create({
  trackId: 'v3-track-A', instrumentId: 'v3-acid-A', roleId: 'acid',
  pattern: { length: 4, steps: [{ on: true, note: 45, velocity: 100, probability: 100, offset: -.25 }] }
});
const trackB = GTS3.TrackModel.create({
  trackId: 'v3-track-B', instrumentId: 'v3-acid-B', roleId: 'acid',
  pattern: { length: 4, steps: [{ on: true, note: 52, velocity: 90, probability: 100, offset: .5 }] }
});
const trackSequence = GTS3.TrackModel.compile([trackA, trackB]);
const trackTick = trackRuntime.processTrackTick(null, trackSequence, 0, 5, .125, 303);
ok(trackTick.events.length === 2 && trackTick.dispatches.every(x => x.result.audio.routed) &&
  trackCallsA[0].e.note === 45 && trackCallsB[0].e.note === 52,
  'processTrackTick génère et route deux patterns Acid indépendants au même tick');
ok(Math.abs(trackCallsA[0].when - (5 - .25 * .125)) < 1e-9 &&
  Math.abs(trackCallsB[0].when - (5 + .5 * .125)) < 1e-9,
  'le runtime applique le microtiming propre à chaque piste');
trackSequence.dispose();
trackRuntime.dispose();
ok(trackReg.size === 2 && trackRuntime.disposed,
  'dispose du runtime de patterns laisse le registre externe à son propriétaire');

runtime.dispose();
ok(runtime.disposed && reg.size === 2 && !pipeline.disposed,
  'dispose ne détruit pas les dépendances externes par défaut');
const defaultOwned = GTS3.createInstrumentRuntime({ registry: reg });
const defaultPipe = defaultOwned.pipeline;
defaultOwned.dispose();
ok(defaultPipe.disposed && reg.size === 2,
  'le pipeline créé en interne appartient au runtime et est détruit par défaut');
legacyRuntime.dispose();
ok(legacyReg.size === 6,
  'le registre externe reste la propriété de son hôte après dispose du runtime');

const ownedRegistry = GTS3.createInstrumentRegistry();
ownedRegistry.register({ instrumentId: 'owned', trackId: 'owned-track', roles: 'lead', audio: { trigger() {} } });
const ownedPipeline = GTS3.createEventPipeline();
const ownedRuntime = GTS3.createInstrumentRuntime({
  registry: ownedRegistry, pipeline: ownedPipeline, ownRegistry: true, ownPipeline: true
});
ownedRuntime.dispose(); ownedRuntime.dispose();
ok(ownedRuntime.disposed && ownedRegistry.disposed && ownedPipeline.disposed &&
  throws(() => ownedRuntime.processEvents({}, [], 0, 0, .1), /runtime disposed/),
  'ownership explicite : dispose détruit les dépendances choisies et ferme le runtime');

console.log('Résumé InstrumentRuntime : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
