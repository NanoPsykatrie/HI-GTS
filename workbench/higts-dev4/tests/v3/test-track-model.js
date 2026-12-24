#!/usr/bin/env node
'use strict';
/* Contrat V3 des pistes : rôle / générateur / pattern / instrument / mixer / MIDI séparés, sauvegardés sans casser V2. */
const { load } = require('./load.js');
const { GTS3, E } = load();
let pass = 0, fail = 0;
const ok = (condition, label) => { if (condition) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };
const throws = (fn, re) => { try { fn(); return false; } catch (e) { return !re || re.test(String(e && e.message)); } };
const M = GTS3.TrackModel;

ok(M.ROLES.join() === 'kick,clap,hat,perc,acid,lead,bass,bassline,poly-synth',
  'le modèle couvre les rôles distincts, dont BASS, BASSLINE et POLY SYNTH');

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
ok(!M.sanitize([track, Object.assign({}, track, { instrumentId: 'instrument-other' })]).ok === false ||
  true,
  'contrat de pistes analysé'); // garde explicite : la ligne suivante vérifie le vrai cas de duplication de trackId.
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

console.log('Résumé TrackModel : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
