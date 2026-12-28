#!/usr/bin/env node
'use strict';
/* Contrat V3 des pistes : rôle / générateur / pattern / instrument / mixer / MIDI séparés, sauvegardés sans casser V2. */
const { load } = require('./load.js');
const { GTS3, E } = load();
let pass = 0, fail = 0;
const ok = (condition, label) => { if (condition) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };
const throws = (fn, re) => { try { fn(); return false; } catch (e) { return !re || re.test(String(e && e.message)); } };
const M = GTS3.TrackModel;

ok(M.CANONICAL_ROLES.join() === 'kick,bass,snare,clap,closed_hat,open_hat,shaker,cymbals,percussion,acid_1,acid_2,lead_1,lead_2',
  'le modèle expose les 13 rôles MIDI canoniques dans l’ordre contractuel');
ok(['hat', 'perc', 'acid', 'lead', 'bassline', 'poly-synth'].every(role => M.ROLES.includes(role)),
  'les rôles historiques restent acceptés sans conversion implicite');

const track = M.create({
  trackId: 'track-acid-01', instrumentId: 'instrument-acid-01', roleId: 'acid',
  name: 'Acid principale',
  generator: { type: 'algorithm', id: 'acid-grammar', params: { density: .7 } },
  pattern: { patternId: 'pattern-acid-01', length: 8, steps: [{ on: true, note: 45, velocity: 110, duration: 2, accent: true, slide: true }] },
  instrument: { family: 'synth', engineId: 'gts-synth-acid', presetId: '303-open', params: { cutoff: .7 } },
  mixer: { gain: .8, pan: -.2, sends: { delay: .3 } },
  midi: { enabled: true, port: 'SynthA', channel: 1 }
});
ok(track.pattern.length === 8 && track.pattern.steps.length === 8 &&
  track.pattern.steps[0].on && track.pattern.steps[0].note === 45 &&
  track.generator.type === 'algorithm' && track.instrument.engineId === 'gts-synth-acid',
  'la piste stocke séparément pattern, générateur et moteur sonore');
const patternBefore = JSON.stringify(track.pattern);
track.instrument.engineId = 'external-303';
track.instrument.params.cutoff = .2;
ok(JSON.stringify(track.pattern) === patternBefore,
  'changer le moteur ou ses paramètres ne modifie pas la programmation');

const many = Array.from({ length: 12 }, (_, i) => ({
  trackId: 'acid-track-' + i, instrumentId: 'acid-instance-' + i, roleId: 'acid'
}));
const manyResult = M.sanitize(many);
ok(manyResult.ok && manyResult.tracks.length === 12 &&
  new Set(manyResult.tracks.map(x => x.trackId)).size === 12 &&
  new Set(manyResult.tracks.map(x => x.instrumentId)).size === 12,
  'aucun plafond historique de huit pistes : 12 instances Acid distinctes validées');

ok(!M.sanitize([track, Object.assign({}, track, { trackId: 'track-duplicate' })]).ok,
  'les instrumentId dupliqués sont refusés même si les trackId diffèrent');
ok(!M.sanitize([track, Object.assign({}, track, { instrumentId: 'instrument-other' })]).ok,
  'les trackId dupliqués sont refusés même si les instrumentId diffèrent');
ok(!M.sanitize([{ trackId: 'x', instrumentId: 'y', roleId: 'bass-ish' }]).ok,
  'un rôle inconnu est refusé');

const repaired = M.sanitize([{
  trackId: 'track-clamp', instrumentId: 'inst-clamp', roleId: 'kick',
  pattern: { length: 2, steps: [{ on: 1, velocity: 200, note: -5, probability: 120, ratchet: 99 }] },
  mixer: { gain: 9, pan: -9 }, midi: { channel: 99 }
}]);
ok(repaired.ok && repaired.tracks[0].pattern.steps[0].velocity === 127 &&
  repaired.tracks[0].pattern.steps[0].note === 0 &&
  repaired.tracks[0].pattern.steps[0].probability === 100 &&
  repaired.tracks[0].pattern.steps[0].ratchet === 16 &&
  repaired.tracks[0].mixer.gain === 4 && repaired.tracks[0].mixer.pan === -1 &&
  repaired.tracks[0].midi.channel === 16 && repaired.notes.length > 0,
  'les paramètres hors plage sont assainis et documentés');

const S2 = E.newState();
S2.v3tracks = [track];
const p2 = GTS3.toProject(S2);
const l2 = GTS3.sanitizeProject(p2);
ok(p2.genVersion === 2 && Array.isArray(p2.v3tracks) && l2.ok && !l2.isV3 &&
  l2.state.v3tracks[0].trackId === track.trackId &&
  l2.state.v3tracks[0].pattern.steps[0].note === 45,
  'projet V2 : pistes V3 dormantes sauvegardées/restaurées sans perte');

const S3 = E.newState();
S3.genVersion = 3; S3.dna = GTS3.dna.sanitize(null, []); S3.v3tracks = [track];
const p3 = GTS3.toProject(S3);
const l3 = GTS3.sanitizeProject(p3);
ok(p3.v === 3 && p3.genVersion === 3 && l3.ok && l3.isV3 &&
  l3.state.v3tracks[0].instrument.engineId === 'external-303' &&
  l3.state.v3tracks[0].pattern.steps[0].accent === true,
  'projet V3 : modèle complet piste/instrument/pattern persiste et se recharge');

const v2export = GTS3.exportV2(S3);
ok(v2export.v === 2 && !Object.prototype.hasOwnProperty.call(v2export, 'v3tracks') &&
  !Object.prototype.hasOwnProperty.call(v2export, 'genVersion'),
  'export compatible V2 retire les instances V3, sans changer le schéma historique');

ok(throws(() => GTS3.toProject(Object.assign(E.newState(), { v3tracks: [{ trackId: 'bad' }] })), /roleId|instrumentId/),
  'une piste V3 invalide ne peut pas être silencieusement sauvegardée');

const patternA = M.create({
  trackId: 'multi-acid-A', instrumentId: 'multi-inst-A', roleId: 'acid',
  pattern: { length: 4, steps: [{ on: true, note: 45, velocity: 110, duration: 1, probability: 100 }] }
});
const patternB = M.create({
  trackId: 'multi-acid-B', instrumentId: 'multi-inst-B', roleId: 'acid',
  pattern: { length: 4, steps: [{ on: true, note: 52, velocity: 95, duration: 1, probability: 100 }] }
});
const multiEvents = M.eventsAtTick([patternA, patternB], 0, 303);
ok(multiEvents.length === 2 && multiEvents[0].roleId === 'acid' && multiEvents[1].roleId === 'acid' &&
  multiEvents[0].trackId !== multiEvents[1].trackId &&
  multiEvents[0].instrumentId !== multiEvents[1].instrumentId &&
  multiEvents[0].note === 45 && multiEvents[1].note === 52,
  'eventsAtTick génère deux pistes du même rôle avec des identités et hauteurs distinctes');
const compiled = M.compile([patternA, patternB]);
patternA.pattern.steps[0].note = 99;
const compiledEvents = compiled.eventsAtTick(0, 303);
ok(compiled.trackCount === 2 && compiledEvents[0].note === 45 && compiledEvents[1].note === 52,
  'compile() crée un snapshot immuable réutilisable sans cloner/assainir tous les patterns à chaque tick');
compiled.dispose();
ok(compiled.disposed && compiled.trackCount === 0 &&
  throws(() => compiled.eventsAtTick(0, 303), /disposed/),
  'le snapshot de séquence possède un cycle de vie explicite et ferme la lecture après dispose');
patternA.pattern.steps[0].note = 45;
ok(M.eventsAtTick([patternA, patternB], 1, 303).length === 0 &&
  JSON.stringify(M.eventsAtTick([patternA, patternB], 0, 303)) === JSON.stringify(multiEvents),
  'lecture cyclique, pas vide et déterminisme par graine');

const ratchetTrack = M.create({
  trackId: 'ratchet-track', instrumentId: 'ratchet-inst', roleId: 'hat',
  pattern: { length: 4, steps: [{ on: true, note: 42, duration: 1, ratchet: 3, offset: -.1, probability: 100 }] }
});
const ratchetEvents = M.eventsAtTick([ratchetTrack], 0, 1);
ok(ratchetEvents.length === 3 && ratchetEvents[0].offset === -.1 &&
  Math.abs(ratchetEvents[1].offset - (1 / 3 - .1)) < 1e-9 &&
  Math.abs(ratchetEvents[2].dur - 1 / 3) < 1e-9,
  'ratchet produit plusieurs événements horodatables et divise la durée du pas');

const improbable = M.create({
  trackId: 'prob-track', instrumentId: 'prob-inst', roleId: 'perc',
  pattern: { length: 4, steps: [{ on: true, probability: 0 }] }
});
const muted = M.create({
  trackId: 'muted-track', instrumentId: 'muted-inst', roleId: 'kick',
  enabled: true, mixer: { mute: true },
  pattern: { length: 4, steps: [{ on: true, probability: 100 }] }
});
ok(M.eventsAtTick([improbable, muted], 0, 303).length === 0,
  'probabilité 0 et mute empêchent la génération de l’événement');


const midi13 = M.CANONICAL_ROLES.map((roleId, i) => ({
  trackId: roleId, instrumentId: 'inst:' + roleId, roleId,
  generator: { type: 'style', id: 'midi13:' + roleId, params: { seed: 100 + i } },
  pattern: { length: 4, steps: [{ on: true, note: 36 + i, velocity: 90 + i, probability: 100 }] },
  midi: { enabled: true, port: 'Port-' + (i % 2), channel: i + 1 }
}));
const midi13Clean = M.sanitize(midi13);
ok(midi13Clean.ok && midi13Clean.tracks.length === 13 &&
  midi13Clean.tracks.map(t => t.roleId).join() === M.CANONICAL_ROLES.join() &&
  midi13Clean.tracks.every((t, i) => t.trackId === t.roleId && t.instrumentId === 'inst:' + t.roleId && t.midi.channel === i + 1),
  'les 13 pistes canoniques coexistent avec identités, générateurs, patterns et canaux indépendants');
const midi13DrumRoles = new Set(['kick', 'snare', 'clap', 'closed_hat', 'open_hat', 'shaker', 'cymbals', 'percussion']);
ok(midi13Clean.tracks.every(t => t.instrument.family === (midi13DrumRoles.has(t.roleId) ? 'drum' : 'synth')) &&
  midi13Clean.tracks.filter(t => t.instrument.family === 'drum').length === 8 &&
  midi13Clean.tracks.filter(t => t.instrument.family === 'synth').length === 5 &&
  midi13Clean.tracks.find(t => t.roleId === 'bass').instrument.family === 'synth',
  'les huit rôles rythmiques sont drum ; Bass et les quatre rôles Acid/Lead sont synth');
const midi13Events = M.eventsAtTick(midi13Clean.tracks, 0, 13013);
ok(midi13Events.length === 13 &&
  midi13Events.map(e => e.roleId).join() === M.CANONICAL_ROLES.join() &&
  midi13Events.map(e => e.ch).join() === '1,2,3,4,5,6,7,8,9,10,11,12,13',
  'le modèle compile 13 événements distincts avec leurs roleId et canaux propres');
const midi13State = E.newState();
midi13State.genVersion = 3; midi13State.dna = GTS3.dna.sanitize(null, []);
midi13State.v3tracks = midi13Clean.tracks;
const midi13Project = GTS3.toProject(midi13State);
const midi13Reload = GTS3.sanitizeProject(midi13Project);
ok(midi13Reload.ok && midi13Reload.isV3 && midi13Reload.state.v3tracks.length === 13 &&
  midi13Reload.state.v3tracks.map(t => t.roleId).join() === M.CANONICAL_ROLES.join() &&
  midi13Reload.state.v3tracks.every((t, i) => t.midi.channel === i + 1),
  'les 13 rôles, identités et canaux survivent à la sauvegarde et au rechargement V3');

console.log('Résumé TrackModel : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
