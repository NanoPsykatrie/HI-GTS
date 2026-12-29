#!/usr/bin/env node
'use strict';
/* Contrat du registre d'instruments : routage par instrumentId + trackId + roleId, sans AudioContext réel. */
const { load } = require('./load.js');
const { GTS3 } = load();
let pass = 0, fail = 0;
const ok = (condition, label) => { if (condition) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };
const throws = (fn, re) => { try { fn(); return false; } catch (e) { return !re || re.test(String(e && e.message)); } };
const callsA = [], callsB = [], panicA = [], panicB = [];
const engineA = { trigger: (...a) => callsA.push(a), allNotesOff: t => panicA.push(t) };
const engineB = { trigger: (...a) => callsB.push(a), allNotesOff: t => panicB.push(t) };
const R = GTS3.createInstrumentRegistry();
ok(typeof GTS3.createInstrumentRegistry === 'function' && R.size === 0 && !R.disposed,
  'factory createInstrumentRegistry disponible et registre initialement vide');

const canonical = { trigger() {} };
ok(R.register({ instrumentId: ' temp ', trackId: ' track-temp ', roles: 'acid', audio: canonical }) === 'temp' &&
  R.dispatchAudio({ id: 'acid', roleId: 'acid', trackId: 'track-temp', instrumentId: 'temp' }, 0, .1).routed,
  'les IDs d’inscription sont canonicalisés avant le routage');
ok(throws(() => R.register({ instrumentId: 'temp', trackId: 'track-other', roles: 'acid', audio: canonical }), /already registered/),
  'les IDs équivalents après trim ne permettent pas de doublon');
R.unregister('temp');

ok(R.register({ instrumentId: 'synth-A', trackId: 'track-A', roles: ['acid'], audio: engineA }) === 'synth-A',
  'enregistrement d’une instance audio Acid');
R.register({ instrumentId: 'synth-B', trackId: 'track-B', roles: ['acid'], audio: engineB });
ok(R.size === 2 && R.list().length === 2,
  'deux instances du même rôle peuvent coexister avec des IDs distincts');

const eventA = { id: 'acid', roleId: 'acid', trackId: 'track-A', instrumentId: 'synth-A', note: 60 };
const eventB = { id: 'acid', roleId: 'acid', trackId: 'track-B', instrumentId: 'synth-B', note: 65 };
const beforeA = JSON.stringify(eventA);
const ra = R.dispatchAudio(eventA, 1.25, .125);
const rb = R.dispatchAudio(eventB, 1.5, .125);
ok(ra.routed && rb.routed && callsA.length === 1 && callsB.length === 1 &&
  callsA[0][0] === eventA && callsB[0][0] === eventB,
  'dispatchAudio route chaque événement à la bonne instance, sans cross-talk');
ok(JSON.stringify(eventA) === beforeA,
  'le registre ne mute pas les événements dispatchés');

ok(!R.dispatchAudio(Object.assign({}, eventA, { trackId: 'track-B' }), 2, .125).routed &&
  !R.dispatchAudio(Object.assign({}, eventA, { roleId: 'lead', id: 'lead' }), 2, .125).routed &&
  !R.dispatchAudio(Object.assign({}, eventA, { instrumentId: 'missing' }), 2, .125).routed,
  'un trackId, roleId ou instrumentId incorrect ne peut pas détourner un événement');
ok(!R.dispatchAudio({ id: 'acid', note: 60 }, 2, .125).routed,
  'un événement sans identité complète ne tombe jamais sur un instrument par défaut');

ok(R.setEnabled('synth-A', false) && !R.dispatchAudio(eventA, 2, .125).routed &&
  panicA.length === 1,
  'désactiver une instance coupe son dispatch et déclenche allNotesOff');
R.setEnabled('synth-A', true);
ok(R.dispatchAudio(eventA, 2.25, .125).routed && callsA.length === 2,
  'une instance réactivée reprend son dispatch');

const midiCalls = [], midiPanic = [];
const midiRoute = { send: (...a) => midiCalls.push(a), allNotesOff: t => midiPanic.push(t) };
R.register({ instrumentId: 'external-acid', trackId: 'track-ext', roles: 'acid', midi: midiRoute });
const ext = { id: 'acid', roleId: 'acid', trackId: 'track-ext', instrumentId: 'external-acid', note: 48 };
const both = R.dispatch(ext, 3, .125);
ok(!both.audio.routed && both.midi.routed && midiCalls.length === 1 &&
  both.midi.instrumentId === 'external-acid',
  'une instance MIDI externe peut être enregistrée sans moteur audio');

ok(throws(() => R.register({ instrumentId: 'synth-A', trackId: 'track-X', roles: 'acid', audio: engineA }), /already registered/),
  'les instrumentId dupliqués sont refusés');
ok(throws(() => R.register({ instrumentId: 'bad', trackId: 'track', roles: ['acid', 'acid'], audio: engineA }), /unique/),
  'les rôles dupliqués sont refusés');
ok(throws(() => R.register({ instrumentId: 'bad', trackId: 'track', roles: 'acid' }), /requires an audio engine or MIDI route/),
  'une inscription sans cible audio ni MIDI est refusée');
ok(throws(() => R.register({ instrumentId: 'bad', trackId: 'track', roles: 'acid', audio: {} }), /trigger/),
  'un moteur audio invalide est refusé');

ok(R.allNotesOff('synth-B', 4) && panicB[0] === 4,
  'allNotesOff ciblé ne touche que l’instance demandée');
ok(R.allNotesOff(undefined, 5) && panicA[panicA.length - 1] === 5 &&
  midiPanic[midiPanic.length - 1] === 5,
  'allNotesOff global ferme les instances audio et MIDI');

const disposedOwned = [];
const ownedAudio = { trigger() {}, allNotesOff() {}, dispose() { disposedOwned.push('audio'); } };
const ownedMidi = { send() {}, allNotesOff() {}, dispose() { disposedOwned.push('midi'); } };
R.register({ instrumentId: 'owned', trackId: 'track-owned', roles: 'lead', audio: ownedAudio, midi: ownedMidi, owned: true });
ok(R.unregister('owned', 6) && disposedOwned.join('|') === 'audio|midi' && !R.list().some(x => x.instrumentId === 'owned'),
  'unregister panique puis détruit les adaptateurs uniquement avec owned:true');
ok(!R.unregister('missing'),
  'unregister signale un identifiant absent sans effet');

const externalOwnedByCaller = { trigger() {}, allNotesOff() {}, dispose() { disposedOwned.push('external'); } };
R.register({ instrumentId: 'caller-owned', trackId: 'track-caller', roles: 'lead', audio: externalOwnedByCaller });
R.clear(7);
ok(R.size === 0 && !disposedOwned.includes('external'),
  'clear retire les références et panique, sans détruire les moteurs possédés par l’appelant');

R.register({ instrumentId: 'final', trackId: 'track-final', roles: 'lead', audio: engineA });
R.dispose(8); R.dispose(8);
ok(R.disposed && R.size === 0 && throws(() => R.register({}), /disposed/) &&
  throws(() => R.dispatchAudio(eventA, 9, .125), /disposed/),
  'dispose est idempotent, vide le registre et interdit les opérations ultérieures');

/* C — dispatch EFFECTIF : un moteur qui refuse l'événement ne doit pas être compté comme routé. */
{
  const RR = GTS3.createInstrumentRegistry();
  RR.register({ instrumentId: 'ok-i', trackId: 'ok-t', roles: ['acid'], audio: { trigger: () => ({ engineId: 'acid' }) } });
  RR.register({ instrumentId: 'rej-i', trackId: 'rej-t', roles: ['acid'], audio: { trigger: () => ({ rejected: true }) } });
  RR.register({ instrumentId: 'mute-i', trackId: 'mute-t', roles: ['acid'], audio: { trigger: () => false } });
  RR.register({ instrumentId: 'void-i', trackId: 'void-t', roles: ['acid'], audio: { trigger: () => undefined } });
  const ev = (i, t) => ({ id: 'acid', roleId: 'acid', trackId: t, instrumentId: i, note: 60 });
  const a = RR.dispatchAudio(ev('ok-i', 'ok-t'), 0, .1);
  ok(a.routed && a.detail && a.detail.engineId === 'acid', 'C-reg1 : le résultat du trigger est exposé dans detail');
  const b = RR.dispatchAudio(ev('rej-i', 'rej-t'), 0, .1);
  ok(!b.routed && b.reason === 'audio-rejected', 'C-reg2 : trigger() => { rejected:true } => routed:false, reason audio-rejected');
  ok(RR.list().find(x => x.instrumentId === 'rej-i').dispatches === 0, 'C-reg3 : un rejet n’incrémente pas dispatches');
  ok(RR.dispatchAudio(ev('mute-i', 'mute-t'), 0, .1).routed === true, 'C-reg4b : trigger() === false (piste muette) reste routé : contrat DrumKit inchangé');
  ok(RR.dispatchAudio(ev('void-i', 'void-t'), 0, .1).routed, 'C-reg4 : trigger() sans valeur reste routé (compatibilité)');
  const d = RR.dispatch(ev('rej-i', 'rej-t'), 0, .1);
  ok(!d.audio.routed && d.instrumentId === null, 'C-reg5 : dispatch() global reflète le rejet');
}

console.log('Résumé InstrumentRegistry : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
