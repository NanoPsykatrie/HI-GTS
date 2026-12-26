#!/usr/bin/env node
'use strict';
/* PLC-1A: contrat de staging Acid. Faux Web Audio : vérifie les références et le cycle de vie JS,
   sans prétendre mesurer le signal audio, la latence ou l'atomicité sample-accurate. */
const { load } = require('./load.js');
const { GTS3 } = load();
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };
const param = value => ({ value, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, cancelScheduledValues() {} });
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
const step = note => ({ on: true, note, velocity: 100, duration: 1, accent: false, slide: false, probability: 100, offset: 0, ratchet: 1, n: 0 });
const track = (id, instrumentId, note) => ({
  trackId: id, instrumentId, roleId: 'acid', name: id, enabled: true,
  generator: { type: 'manual', id: 'test', params: {} },
  pattern: { patternId: id + ':p', length: 1, steps: [step(note)] },
  instrument: { family: 'synth', engineId: 'gts-synth', presetId: null, params: {} },
  mixer: { gain: 1, pan: 0, mute: false, solo: false, groupId: null, sends: {} },
  midi: { enabled: false, port: '', channel: 1 }
});
const project = (suffix, note) => ({
  instances: [{ instanceId: 'acid-' + suffix, engineId: 'gts-synth', params: { 'acid.cut': 0.7 } }],
  tracks: [track('track-' + suffix, 'acid-' + suffix, note)]
});

// Establish A as the live runtime.
const a = project('A', 45);
const loadedA = manager.hydrate(a.instances, a.tracks);
const runtimeA = manager.current;
const generationA = manager.generation;
ok(loadedA.ok && runtimeA && manager.get('acid-A'), 'baseline A hydrate');
ok(generationA === 1, 'baseline generation starts at one');

// Preparing B allocates a separate graph but must not publish or dispose A.
const b = project('B', 52);
const preparedB = manager.prepare(b.instances, b.tracks);
ok(preparedB.ok && preparedB.staged.state === 'prepared', 'prepare returns a prepared handle');
ok(manager.current === runtimeA && manager.get('acid-A') && !manager.get('acid-B'), 'prepare leaves active manager and bindings on A');
ok(preparedB.hosts.length === 1 && preparedB.hosts[0].instanceId === 'acid-B', 'staging B has an isolated private runtime');
ok(!engines[0].disposed, 'prepare does not dispose A engine');

// Abort must dispose only staged B and preserve A.
const abortB = preparedB.staged.abort();
ok(abortB.ok && preparedB.staged.state === 'aborted', 'abort consumes staged handle');
ok(manager.current === runtimeA && !engines[0].disposed, 'abort preserves A');
ok(engines[1].disposed, 'abort disposes staged B engine');
ok(!preparedB.staged.abort().error, 'abort is idempotent');

// Prepare and publish C. Publication changes manager pointers but keeps A alive for caller retirement.
const c = project('C', 60);
const preparedC = manager.prepare(c.instances, c.tracks);
const publishedC = preparedC.staged.publish();
ok(publishedC.ok && manager.current === publishedC.runtime, 'publish makes staged C active');
ok(publishedC.previousRuntime === runtimeA && !engines[0].disposed, 'publish returns previous A without disposing it');
ok(manager.get('acid-C') && !manager.get('acid-A'), 'manager bindings switch to C together');
ok(manager.generation === generationA + 1, 'publish increments generation exactly once');
ok(preparedC.staged.abort().ok === false, 'published handle cannot be aborted');

// The caller owns retirement of the previous runtime after publication.
publishedC.previousRuntime.dispose();
ok(engines[0].disposed, 'caller can retire previous A after publication');

// An empty target is a valid prepared state; it must not clear current before publication.
const runtimeC = manager.current;
const empty = manager.prepare([], []);
ok(empty.ok && empty.hosts.length === 0 && manager.current === runtimeC, 'empty target prepares without clearing C');
const emptyPublished = empty.staged.publish();
ok(manager.current === null && emptyPublished.previousRuntime === runtimeC, 'empty target publishes null while retaining previous runtime');
ok(!engines[2].disposed, 'empty publish does not dispose previous C');
emptyPublished.previousRuntime.dispose();
ok(engines[2].disposed, 'empty target previous runtime can be retired');

// A stale staged handle must not overwrite a newer active generation.
const d = project('D', 64);
const preparedD = manager.prepare(d.instances, d.tracks);
const e = project('E', 67);
const loadedE = manager.hydrate(e.instances, e.tracks);
let conflict = false;
try { preparedD.staged.publish(); } catch (err) { conflict = /conflit de generation/.test(err.message); }
ok(loadedE.ok && conflict, 'stale staged handle is rejected after another publish');
ok(manager.get('acid-E') && !manager.get('acid-D'), 'stale publish cannot replace current E');
ok(preparedD.staged.abort().ok, 'stale staged handle can still be aborted');

// Manager disposal must not strand an uncommitted staging factory.
const fProject = project('F', 69);
const preparedF = manager.prepare(fProject.instances, fProject.tracks);
const stagedFEngine = engines[5];
manager.dispose();
ok(preparedF.ok && preparedF.staged.state === 'aborted' && stagedFEngine.disposed,
  'manager dispose aborts outstanding staged runtimes');
ok(manager.disposed && engines[4].disposed, 'manager dispose also releases active E');

console.log('Résumé Acid Staging : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
