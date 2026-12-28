#!/usr/bin/env node
'use strict';
const { load, FILES } = require('./load.js');
const { GTS3 } = load({ files: FILES.concat(['src/synth3.js']) });
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };
const M = GTS3.ProjectModel;
const P = M.createProjectV3({ namespace: 'acceptance-13' });
const check = M.assertCanonical13(P.v3tracks);
ok(P.v === 3 && P.genVersion === 3 && M.isCanonicalProject(P), 'constructeur produit un vrai état de projet V3 canonique');
ok(check.ok && P.v3tracks.length === 13 && P.v3tracks.map(t => t.roleId).join() === M.ROLES.join(), 'les 13 rôles existent dans l’ordre contractuel');
ok(new Set(P.v3tracks.map(t => t.trackId)).size === 13 &&
  new Set(P.v3tracks.map(t => t.instrumentId)).size === 13 &&
  new Set(P.v3tracks.map(t => t.pattern.patternId)).size === 13, 'trackId, instrumentId et patternId uniques');
ok(P.v3tracks.every((t, i) => t.midi.enabled && t.midi.channel === i + 1), '13 routes MIDI activées sur 13 canaux distincts');
ok(P.v3tracks[4].instrument.family === 'sample' && P.v3tracks[5].instrument.family === 'sample' &&
  P.v3tracks[6].instrument.family === 'sample' && P.v3tracks[7].instrument.family === 'sample' && P.v3tracks[8].instrument.family === 'sample', 'closed/open hats, shaker et percussion configurés sample-first');
ok(P.v3tracks[1].instrument.family === 'synth' && P.v3tracks[9].instrument.family === 'synth' &&
  P.v3tracks[10].instrument.family === 'synth' && P.v3tracks[11].instrument.family === 'synth' &&
  P.v3tracks[12].instrument.family === 'synth', 'Bass, Acid 1/2 et Lead 1/2 sont des familles synth distinctes');
ok(P.v3tracks[9].pattern !== P.v3tracks[10].pattern &&
  P.v3tracks[9].pattern.steps !== P.v3tracks[10].pattern.steps &&
  P.v3tracks[11].pattern !== P.v3tracks[12].pattern &&
  P.v3tracks[11].pattern.steps !== P.v3tracks[12].pattern.steps, 'Acid 1/2 et Lead 1/2 ont des patterns indépendants');
const p = GTS3.toProject(P);
const json = JSON.stringify(p);
const back = GTS3.sanitizeProject(JSON.parse(json));
ok(back.ok && back.isV3 && back.state.v3tracks.length === 13, 'round-trip JSON via toProject/sanitizeProject conserve le projet V3 à 13 pistes');
ok(M.assertCanonical13(back.state.v3tracks).ok, 'les 13 identités, canaux et routes survivent au rechargement');
ok(back.state.v3tracks[9].pattern.patternId !== back.state.v3tracks[10].pattern.patternId &&
  back.state.v3tracks[11].pattern.patternId !== back.state.v3tracks[12].pattern.patternId, 'patterns Acid et Lead restent séparés après rechargement');
const bad = P.v3tracks.map(t => GTS3.util.deep(t));
bad[1].midi.channel = 1;
ok(!M.assertCanonical13(bad).ok, 'un canal partagé est refusé par le contrat canonique');
const wrong = P.v3tracks.slice(1);
ok(!M.assertCanonical13(wrong).ok, 'un projet incomplet de 12 pistes est refusé');
// Migration déterministe d'un ancien projet MIDI13 où TOM occupait le canal 8.
const legacy = GTS3.util.deep(P.v3tracks);
legacy[7].roleId = 'tom';
legacy[7].name = 'TOM';
legacy[7].instrument.family = 'drum';
legacy[7].pattern.steps[2] = Object.assign({}, legacy[7].pattern.steps[2], { on: true, note: 47, velocity: 111 });
const oldTomTrackId = legacy[7].trackId;
const migrated = M.migrateLegacy13(legacy);
ok(migrated.ok && migrated.migrated && migrated.tracks.map(t => t.roleId).join() === M.ROLES.join(),
  'ancien projet MIDI13 TOM migré vers les 13 rôles canoniques avec Cymbals au canal 8');
ok(migrated.tracks[7].roleId === 'cymbals' && migrated.tracks[7].midi.channel === 8 &&
  migrated.tracks[7].pattern.steps.every(s => !s.on) && migrated.tracks[7].instrument.family === 'sample',
  'la nouvelle piste Cymbals est distincte et ne rejoue pas silencieusement les anciens toms');
const archivedTom = migrated.tracks[8].generator.params.legacyTomTrack;
ok(archivedTom && archivedTom.trackId === oldTomTrackId && archivedTom.pattern.steps[2].on &&
  archivedTom.pattern.steps[2].note === 47 && archivedTom.pattern.steps[2].velocity === 111 &&
  migrated.tracks[8].midi.channel === 9,
  'pattern TOM historique intégralement archivé dans Percussion ; canal 9 conservé');
const migratedAgain = M.migrateLegacy13(migrated.tracks);
ok(migratedAgain.ok && !migratedAgain.migrated &&
  migratedAgain.tracks[8].generator.params.legacyTomTrack.pattern.steps[2].note === 47,
  'migration idempotente : un projet déjà canonique n’est pas remigré');
const other = M.createProjectV3({ namespace: 'another-project' });
ok(other.v3tracks[0].trackId !== P.v3tracks[0].trackId, 'namespace différencie les identifiants de projets');
console.log('Résumé ProjectModel : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
