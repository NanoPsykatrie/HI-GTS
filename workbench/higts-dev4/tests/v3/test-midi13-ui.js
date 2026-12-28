#!/usr/bin/env node
'use strict';
const { load, FILES } = require('./load.js');
const { GTS3 } = load({ files: FILES.concat(['src/synth3.js', 'src/ui8-midi13.js']) });
const U = GTS3.Midi13UI;
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };
const P = U.create({ namespace: 'm1b-test' });
ok(GTS3.ProjectModel.isCanonicalProject(P) && P.v3tracks.length === 13, 'création du projet éditable à 13 parties');
const originalV2 = JSON.stringify(P.tracks);
ok(U.toggleStep(P, 'acid_1', 3) === true && P.v3tracks[9].pattern.steps[3].on, 'édition d’un pas Acid 1');
ok(P.v3tracks[10].pattern.steps[3].on === false, 'édition Acid 1 sans altérer Acid 2');
U.toggleStep(P, 'lead_2', 7);
ok(P.v3tracks[11].pattern.steps[7].on === false && P.v3tracks[12].pattern.steps[7].on === true, 'édition Lead 2 sans altérer Lead 1');
U.setStep(P, 'lead_2', 7, { note: 72, velocity: 111, duration: 2, notes: [60,64,67] });
ok(P.v3tracks[12].pattern.steps[7].note === 72 && P.v3tracks[12].pattern.steps[7].velocity === 111, 'édition note et vélocité d’un pas');
ok(U.setBpm(P, 167) === 167 && U.setBpm(P, 999) === 220, 'tempo réglable et borné à 100–220 BPM');
const json = U.serialize(P), loaded = U.hydrate(json);
ok(GTS3.ProjectModel.isCanonicalProject(loaded) && loaded.v3tracks.length === 13, 'sauvegarde JSON puis rechargement strict du projet 13 pistes');
ok(loaded.v3tracks[9].pattern.steps[3].on && loaded.v3tracks[12].pattern.steps[7].note === 72 && loaded.v3tracks[12].pattern.steps[7].notes.join(',') === '60,64,67', 'édition conservée après round-trip, y compris accord Lead');
ok(JSON.stringify(loaded.tracks) === originalV2, 'l’enveloppe V2 reste inchangée par l’éditeur MIDI 13');
const legacyProject = GTS3.ProjectModel.createProjectV3({ namespace: 'legacy-tom-load' });
legacyProject.v3tracks[7].roleId = 'tom';
legacyProject.v3tracks[7].name = 'TOM';
legacyProject.v3tracks[7].instrument.family = 'drum';
legacyProject.v3tracks[7].pattern.steps[4].on = true;
legacyProject.v3tracks[7].pattern.steps[4].note = 48;
const legacyLoaded = U.hydrate(JSON.stringify(GTS3.toProject(legacyProject)));
ok(GTS3.ProjectModel.isCanonicalProject(legacyLoaded) &&
  legacyLoaded.v3tracks[7].roleId === 'cymbals' && legacyLoaded.v3tracks[8].roleId === 'percussion',
  'chargement UI : ancien rôle TOM converti vers le schéma canonique Cymbals/Percussion');
ok(legacyLoaded.v3tracks[8].generator.params.legacyTomTrack.pattern.steps[4].on &&
  legacyLoaded.v3tracks[8].generator.params.legacyTomTrack.pattern.steps[4].note === 48,
  'chargement UI : ancien pattern TOM préservé dans les données legacy de Percussion');
let refused = false; try { U.hydrate(JSON.stringify({ v: 3, genVersion: 3 })); } catch (e) { refused = true; }
ok(refused, 'un projet V3 sans les 13 parties est refusé');
console.log('Résumé MIDI13 UI : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
