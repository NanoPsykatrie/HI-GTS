#!/usr/bin/env node
'use strict';
/* Pont scheduler P0 : parcours TrackModel -> runtime, sans audio ni matériel. */
const { load } = require('./load.js');
const { E, GTS3 } = load();
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };

const S = E.newState();
const report = GTS3.Midi13Project.apply(S, { styleId:'acid', bpm:147, seed:303, length:32 });
ok(report.roleCount === 13 && S.v3tracks.length === 13, '13 pistes MIDI13 initialisées');

const canonical = GTS3.TrackModel.CANONICAL_ROLES;
const tick0 = GTS3.TrackModel.eventsAtTick(S.v3tracks, 0, S.seed);
ok(tick0.length >= 1 && tick0.every(e => canonical.includes(e.roleId)),
  'scheduler parcourt les 13 pistes canoniques');
ok(tick0.every(e => typeof e.trackId === 'string' && typeof e.instrumentId === 'string' && e.tick === 0),
  'chaque événement conserve piste, instrument et tick');

const all = [];
for (let tick = 0; tick < 32; tick++) all.push(...GTS3.TrackModel.eventsAtTick(S.v3tracks, tick, S.seed));
ok(new Set(all.map(e => e.trackId)).size <= 13,
  'les identités de piste restent distinctes sur plusieurs ticks');

const acid1Before = JSON.stringify(S.v3tracks.find(t => t.roleId === 'acid_1').pattern);
const acid2Before = JSON.stringify(S.v3tracks.find(t => t.roleId === 'acid_2').pattern);
GTS3.Midi13Project.regenerateTrack(S, 'acid_1', { styleId:'core', bpm:155, seed:304, length:32 });
ok(JSON.stringify(S.v3tracks.find(t => t.roleId === 'acid_1').pattern) !== acid1Before,
  'régénération Acid 1 modifie Acid 1');
ok(JSON.stringify(S.v3tracks.find(t => t.roleId === 'acid_2').pattern) === acid2Before,
  'régénération Acid 1 ne modifie pas Acid 2');

const lead1Before = JSON.stringify(S.v3tracks.find(t => t.roleId === 'lead_1').pattern);
const lead2Before = JSON.stringify(S.v3tracks.find(t => t.roleId === 'lead_2').pattern);
GTS3.Midi13Project.regenerateTrack(S, 'lead_1', { styleId:'tribe', bpm:163, seed:305, length:16 });
ok(JSON.stringify(S.v3tracks.find(t => t.roleId === 'lead_1').pattern) !== lead1Before,
  'régénération Lead 1 modifie Lead 1');
ok(JSON.stringify(S.v3tracks.find(t => t.roleId === 'lead_2').pattern) === lead2Before,
  'régénération Lead 1 ne modifie pas Lead 2');

const muteTracks = JSON.parse(JSON.stringify(S.v3tracks));
muteTracks.find(t => t.roleId === 'kick').mixer.mute = true;
const muted = GTS3.TrackModel.eventsAtTick(muteTracks, 0, S.seed);
ok(!muted.some(e => e.roleId === 'kick') && muted.length > 0,
  'mute bloque uniquement la piste concernée');

const soloTracks = JSON.parse(JSON.stringify(S.v3tracks));
soloTracks.forEach(t => { t.mixer.solo = t.roleId === 'acid_1'; });
const solo = GTS3.TrackModel.eventsAtTick(soloTracks, 0, S.seed);
ok(solo.every(e => e.roleId === 'acid_1'),
  'solo conserve uniquement les pistes sollicitées');

const inactiveTracks = JSON.parse(JSON.stringify(S.v3tracks));
inactiveTracks.forEach(t => { t.enabled = false; });
ok(GTS3.TrackModel.eventsAtTick(inactiveTracks, 0, S.seed).length === 0,
  'piste inactive ne produit aucun événement');

const lengths = JSON.parse(JSON.stringify(S.v3tracks));
lengths.find(t => t.roleId === 'kick').pattern.length = 3;
lengths.find(t => t.roleId === 'kick').pattern.steps = lengths.find(t => t.roleId === 'kick').pattern.steps.slice(0, 3);
lengths.find(t => t.roleId === 'acid_1').pattern.length = 5;
lengths.find(t => t.roleId === 'acid_1').pattern.steps = lengths.find(t => t.roleId === 'acid_1').pattern.steps.slice(0, 5);
const kickAt0 = GTS3.TrackModel.eventsAtTick(lengths, 0, S.seed).filter(e => e.roleId === 'kick');
const kickAt3 = GTS3.TrackModel.eventsAtTick(lengths, 3, S.seed).filter(e => e.roleId === 'kick');
ok(kickAt0.length === kickAt3.length,
  'longueur indépendante du Kick revient cycliquement au pas 0');
const acidAt0 = GTS3.TrackModel.eventsAtTick(lengths, 0, S.seed).filter(e => e.roleId === 'acid_1');
const acidAt5 = GTS3.TrackModel.eventsAtTick(lengths, 5, S.seed).filter(e => e.roleId === 'acid_1');
ok(acidAt0.length === acidAt5.length,
  'longueur indépendante d’Acid 1 revient cycliquement au pas 0');

const registry = GTS3.createInstrumentRegistry();
const runtime = GTS3.createInstrumentRuntime({ registry });
const compiled = GTS3.TrackModel.compile(S.v3tracks);
const schedulerResult = runtime.processTrackTick(S, compiled, 0, 1.25, .125, S.seed);
ok(schedulerResult.tick === 0 && schedulerResult.events.every(e => canonical.includes(e.roleId)),
  'chemin scheduler -> TrackModel -> runtime testé');
ok(schedulerResult.events.every(e => typeof e.trackId === 'string' && typeof e.instrumentId === 'string'),
  'runtime conserve les identités de piste');
compiled.dispose();
ok(compiled.disposed, 'stop/dispose clôture la séquence TrackModel');

const project = GTS3.toProject(S);
const reloaded = GTS3.sanitizeProject(project);
ok(reloaded.ok && reloaded.isV3, 'projet MIDI13 sauvegardé puis rechargé');
ok(JSON.stringify(reloaded.state.v3tracks) === JSON.stringify(S.v3tracks),
  'rechargement ne modifie pas les patterns MIDI13');

const v2Before = JSON.stringify(S.tracks);
const ps = E.playState(S);
const v2Events = E.tickEvents(S, ps.P, ps.B, 0);
ok(Array.isArray(v2Events), 'événements V2 restent disponibles');
ok(JSON.stringify(S.tracks) === v2Before, 'passerelle MIDI13 ne modifie pas les pistes V2');

const duplicateCheck = GTS3.TrackModel.eventsAtTick(S.v3tracks, 0, S.seed);
const v2Ids = new Set(v2Events.map(e => e.eventId || e.id));
ok(duplicateCheck.every(e => !v2Ids.has(e.eventId)),
  'aucun eventId MIDI13 n’est dupliqué avec les événements V2');

const seedA = GTS3.Midi13Project.build(S, { styleId:'acid', bpm:147, seed:606, length:32 });
const seedB = GTS3.Midi13Project.build(S, { styleId:'acid', bpm:147, seed:606, length:32 });
ok(JSON.stringify(seedA.tracks) === JSON.stringify(seedB.tracks),
  'seed identique produit des patterns identiques');

console.log('Résumé MIDI13 scheduler P0 : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
