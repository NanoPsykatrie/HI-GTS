#!/usr/bin/env node
'use strict';
/* P0/P1 : Factory + Runtime Dual Acid. Faux Web Audio pour vérifier les contrats JS,
   sans prétendre mesurer un signal sonore réel. */
const { load } = require('./load.js');
const { GTS3 } = load();
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };
const param = (value) => ({ value, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, cancelScheduledValues() {} });
const node = () => ({ gain: param(1), connections: [], connect(x) { this.connections.push(x); return x; }, disconnect() { this.connections.length = 0; } });
const ac = { currentTime: 0, createGain: node };
const schema = { 'acid.cut': { min: 0, max: 1 }, 'acid.res': { min: 0, max: 1 } };
const engines = [];
function createEngine() {
  const state = { 'acid.cut': 0.5, 'acid.res': 0.2 };
  const out = node();
  const e = {
    out, calls: [], panic: 0, disposed: false,
    trigger(event, when, stepDuration) { this.calls.push({ event, when, stepDuration }); },
    setParam(key, value) { if (!Object.prototype.hasOwnProperty.call(state, key)) return false; state[key] = value; return true; },
    getParams() { return Object.assign({}, state); },
    allNotesOff() { this.panic++; },
    dispose() { this.disposed = true; out.disconnect(); }
  };
  engines.push(e); return e;
}
const manager = GTS3.createAcidRuntimeManager({ ac, createEngine, paramSchema: schema });
const step = (note) => ({ on: true, note, velocity: 100, duration: 1, accent: false, slide: false, probability: 100, offset: 0, ratchet: 1, n: 0 });
const track = (id, instrumentId, note) => ({
  trackId: id, instrumentId, roleId: 'acid', name: id, enabled: true,
  generator: { type: 'manual', id: 'test', params: {} },
  pattern: { patternId: id + ':p', length: 1, steps: [step(note)] },
  instrument: { family: 'synth', engineId: 'gts-synth', presetId: null, params: {} },
  mixer: { gain: 1, pan: 0, mute: false, solo: false, groupId: null, sends: {} },
  midi: { enabled: false, port: '', channel: 1 }
});
const instances = [
  { instanceId: 'acid-A', engineId: 'gts-synth', params: { 'acid.cut': 0.7 } },
  { instanceId: 'acid-B', engineId: 'gts-synth', params: { 'acid.cut': 0.3 } }
];
const tracks = [track('track-A', 'acid-A', 45), track('track-B', 'acid-B', 52)];
const hydrated = manager.hydrate(instances, tracks);
ok(hydrated.ok && manager.list().length === 2, 'hydratation atomique de deux instances');
ok(engines.length === 2 && engines[0] !== engines[1] && manager.get('acid-A').engine !== manager.get('acid-B').engine,
  'deux appels Factory produisent deux moteurs distincts');
ok(manager.get('acid-A').gainNode !== manager.get('acid-B').gainNode,
  'chaque instance possède son GainNode indépendant');
ok(manager.get('acid-A').engine.getParams()['acid.cut'] === 0.7 &&
   manager.get('acid-B').engine.getParams()['acid.cut'] === 0.3,
  'les paramètres initiaux sont appliqués séparément');
ok(manager.setParam('acid-A', 'acid.cut', 0.9) &&
   manager.get('acid-A').engine.getParams()['acid.cut'] === 0.9 &&
   manager.get('acid-B').engine.getParams()['acid.cut'] === 0.3,
  'setParam modifie A sans modifier B');

const state = { seed: 123 };
manager.current.processTick(state, 0, 1, 0.1, 123);
ok(engines[0].calls.length === 1 && engines[1].calls.length === 1,
  'un tick V3 déclenche les deux moteurs');
ok(engines[0].calls[0].event.note === 45 && engines[1].calls[0].event.note === 52,
  'les événements restent associés à la bonne piste/instance');

manager.setMute('acid-A', true);
manager.current.processTick(state, 1, 2, 0.1, 123);
ok(engines[0].calls.length === 1 && engines[1].calls.length === 2,
  'mute A bloque ses nouveaux dispatchs sans couper B');
manager.setMute('acid-A', false);
manager.current.processTick(state, 2, 3, 0.1, 123);
ok(engines[0].calls.length === 2 && engines[1].calls.length === 3,
  'unmute A rétablit uniquement son dispatch');

manager.disposeInstance('acid-A');
ok(engines[0].disposed && !engines[1].disposed && manager.get('acid-A') === null && !!manager.get('acid-B'),
  'dispose A détruit A et conserve B');
manager.current.processTick(state, 3, 4, 0.1, 123);
ok(engines[1].calls.length === 4,
  'B continue de recevoir les événements après dispose de A');

const before = manager.list().map(x => x.instanceId).join(',');
const failed = manager.hydrate([
  { instanceId: 'acid-C', engineId: 'gts-synth', params: { 'acid.unknown': 1 } }
], [track('track-C', 'acid-C', 60)]);
ok(!failed.ok && manager.list().map(x => x.instanceId).join(',') === before,
  'un projet invalide échoue sans remplacer le runtime actif');

const canonicalTracks = [
  Object.assign(track('track-acid-1', 'acid-1', 47), { roleId: 'acid_1' }),
  Object.assign(track('track-acid-2', 'acid-2', 54), { roleId: 'acid_2' })
];
const canonicalInstances = [
  { instanceId: 'acid-1', engineId: 'gts-synth', params: { 'acid.cut': 0.68 } },
  { instanceId: 'acid-2', engineId: 'gts-synth', params: { 'acid.cut': 0.32 } }
];
const canonicalHydrated = manager.hydrate(canonicalInstances, canonicalTracks);
ok(canonicalHydrated.ok && manager.list().length === 2 &&
  manager.get('acid-1').roleId === 'acid_1' && manager.get('acid-2').roleId === 'acid_2',
  'hydratation des deux rôles canoniques ACID 1/2');
ok(manager.get('acid-1').engine !== manager.get('acid-2').engine &&
  manager.get('acid-1').gainNode !== manager.get('acid-2').gainNode,
  'ACID 1 et ACID 2 possèdent des moteurs et sorties distincts');
manager.current.processTick(state, 0, 5, 0.1, 123);
ok(manager.get('acid-1').engine.calls.length === 1 && manager.get('acid-2').engine.calls.length === 1 &&
  manager.get('acid-1').engine.calls[0].event.roleId === 'acid_1' &&
  manager.get('acid-2').engine.calls[0].event.roleId === 'acid_2' &&
  manager.get('acid-1').engine.calls[0].event.id === 'acid' &&
  manager.get('acid-2').engine.calls[0].event.id === 'acid',
  'les événements du scheduler sont dispatchés vers le propriétaire canonique exact');
ok(manager.setParam('acid-1', 'acid.cut', 0.91) &&
  manager.get('acid-1').engine.getParams()['acid.cut'] === 0.91 &&
  manager.get('acid-2').engine.getParams()['acid.cut'] === 0.32,
  'cutoff ACID 1 indépendant du cutoff ACID 2');

manager.dispose();
ok(manager.disposed && engines.slice(-2).every(engine => engine.disposed),
  'dispose final libère les deux instances canoniques restantes');

console.log('Résumé Dual Acid Runtime : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
