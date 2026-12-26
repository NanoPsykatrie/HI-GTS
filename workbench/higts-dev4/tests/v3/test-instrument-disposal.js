#!/usr/bin/env node
'use strict';
/* PLC cleanup contract: detailed registry disposal is retryable; legacy unregister remains compatible. */
const { load } = require('./load.js');
const { GTS3 } = load();
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };

let disposeCalls = 0, panicCalls = 0;
const flakyAudio = {
  trigger() {},
  allNotesOff() { panicCalls++; },
  dispose() { disposeCalls++; if (disposeCalls === 1) throw new Error('injected dispose failure'); }
};
const registry = GTS3.createInstrumentRegistry();
registry.register({ instrumentId: 'flaky', trackId: 'track-flaky', roles: 'acid', audio: flakyAudio, owned: true });
const first = registry.unregisterDetailed('flaky');
ok(!first.ok && first.pending && registry.size === 1, 'failed owned dispose remains tracked');
ok(registry.dispatchAudio({ instrumentId: 'flaky', trackId: 'track-flaky', roleId: 'acid' }, 0, 1).reason === 'disabled',
  'resource pending cleanup is disabled and cannot receive events');
const second = registry.unregisterDetailed('flaky');
ok(second.ok && second.removed && registry.size === 0 && disposeCalls === 2, 'retry completes disposal and unregisters resource');
ok(registry.unregisterDetailed('flaky').alreadyRemoved, 'detailed unregister is idempotent after removal');
ok(panicCalls === 2, 'panic is retried while disposal remains pending');

// Registry-wide disposal must remain retryable after a failure.
let wholeCalls = 0;
const registry2 = GTS3.createInstrumentRegistry();
registry2.register({
  instrumentId: 'whole', trackId: 'track-whole', roles: 'acid', owned: true,
  audio: { trigger() {}, dispose() { wholeCalls++; if (wholeCalls === 1) throw new Error('first pass'); } }
});
const whole1 = registry2.disposeDetailed();
ok(!whole1.ok && !registry2.disposed && registry2.size === 1, 'registry-wide dispose reports pending without marking disposed');
const whole2 = registry2.disposeDetailed();
ok(whole2.ok && registry2.disposed && registry2.size === 0, 'registry-wide dispose retry reaches complete state');
ok(registry2.disposeDetailed().alreadyDisposed, 'registry-wide disposal is idempotent');

// Preserve the old unregister contract for existing callers.
const registry3 = GTS3.createInstrumentRegistry();
registry3.register({
  instrumentId: 'legacy', trackId: 'track-legacy', roles: 'acid', owned: true,
  audio: { trigger() {}, dispose() { throw new Error('legacy swallowed'); } }
});
ok(registry3.unregister('legacy') === true && registry3.size === 0,
  'legacy unregister keeps its best-effort compatibility behavior');


/* Audio and MIDI ownership are retried independently; a successful target is not disposed twice. */
let audioDisposeCalls = 0, midiDisposeCalls = 0;
const registry4 = GTS3.createInstrumentRegistry();
registry4.register({
  instrumentId: 'split-owned', trackId: 'track-split', roles: 'acid', owned: true,
  audio: { trigger() {}, dispose() { audioDisposeCalls++; } },
  midi: { send() {}, dispose() { midiDisposeCalls++; if (midiDisposeCalls === 1) throw new Error('MIDI dispose once'); } }
});
const split1 = registry4.unregisterDetailed('split-owned');
ok(!split1.ok && audioDisposeCalls === 1 && midiDisposeCalls === 1,
  'detailed unregister tracks audio and MIDI disposal independently');
const split2 = registry4.unregisterDetailed('split-owned');
ok(split2.ok && audioDisposeCalls === 1 && midiDisposeCalls === 2,
  'retry disposes only the failed MIDI target');

console.log('Résumé Instrument Disposal : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
