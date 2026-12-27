#!/usr/bin/env node
'use strict';
/* V3 MIDI hot-port lifecycle.
   Deterministic fake-port tests only: no browser, Web MIDI device or hardware validation. */
const assert = require('node:assert/strict');
const { load } = require('./load.js');
const { GTS3 } = load();
const caps = { clock: true, transport: true, cc: true, note: true };
const port = (id, calls, fail = false) => ({
  id, name: id, caps,
  send(bytes, ts) {
    if (fail) throw new Error('simulated disconnected port');
    calls.push({ bytes: bytes.slice(), ts });
  }
});
const type = (m) => m.bytes[0] & 0xF0;

console.log('== V3 MIDI hot-port removal');

{
  let now = 1000;
  const calls = [];
  const q = new GTS3.midi.SendQueue({ now: () => now, horizonMs: 60 });
  q.setPort('A', port('a', calls));
  q.push('A', [0x90, 60, 100], now);
  q.push('A', [0x90, 64, 100], now);
  q.push('A', [0x80, 60, 0], now + 200); // queued Note-Off must be discarded on removal
  q.pump();
  assert.equal(q.ledger.filter(x => !x.off && x.port === 'A').length, 2);

  const result = q.removePort('A');
  assert.equal(result.removed, true);
  assert.equal(result.activeNotes, 2);
  assert.equal(result.queuedRemoved, 1);
  assert.equal(result.noteOffAttempts, 2);
  assert.equal(result.panicAttempts, 16);
  assert.equal(result.errors.length, 0);
  assert.equal(q.pending(), 0);
  assert.equal(q.ledger.some(x => x.port === 'A'), false);
  assert.equal(calls.filter(x => type(x) === 0x80).length, 2); // 2 cleanup Note-Offs; queued future Note-Off was discarded
  assert.equal(calls.filter(x => type(x) === 0xB0 && x.bytes[1] === 123).length, 16);
  console.log('PASS active notes receive best-effort Note-Off + CC123 before port removal');
}

{
  const calls = [];
  const q = new GTS3.midi.SendQueue({ now: () => 2000, horizonMs: 60 });
  q.setPort('A', {
    id: 'a', name: 'A', caps,
    send(bytes, ts) {
      if ((bytes[0] & 0xF0) === 0x90) { calls.push({ bytes: bytes.slice(), ts }); return; }
      throw new Error('simulated disconnected port');
    }
  });
  q.push('A', [0x90, 67, 100], 2000);
  q.pump();
  const result = q.removePort('A');
  assert.equal(result.removed, true);
  assert.equal(result.activeNotes, 1);
  assert.equal(result.noteOffAttempts, 1);
  assert.equal(result.panicAttempts, 16);
  assert.equal(result.errors.length, 17); // one Note-Off + 16 CC123 send failures
  assert.equal(q.ledger.some(x => x.port === 'A'), false);
  assert.equal(q.ports.has('A'), false);
  console.log('PASS send failures are reported; stale ledger is still purged');
}

{
  const oldCalls = [], newCalls = [];
  const q = new GTS3.midi.SendQueue({ now: () => 3000, horizonMs: 60 });
  q.setPort('A', port('old', oldCalls));
  q.push('A', [0x90, 72, 100], 3000);
  q.pump();
  q.removePort('A');
  q.setPort('A', port('reconnected', newCalls));
  q.stopAll();
  assert.equal(newCalls.length, 0);
  assert.equal(q.ledger.length, 0);
  console.log('PASS reconnecting under the same port name does not replay stale Note-Off/CC123');
}

{
  const aCalls = [], bCalls = [];
  const q = new GTS3.midi.SendQueue({ now: () => 4000, horizonMs: 60 });
  q.setPort('A', port('a', aCalls));
  q.setPort('B', port('b', bCalls));
  q.push('A', [0x90, 40, 100], 4000);
  q.push('B', [0x90, 50, 100], 4000);
  q.pump();
  q.removePort('A');
  assert.equal(q.ports.has('B'), true);
  assert.equal(q.ledger.some(x => x.port === 'B' && !x.off), true);
  q.stopAll();
  assert.equal(bCalls.some(x => type(x) === 0x80 && x.bytes[1] === 50), true);
  console.log('PASS removing one port preserves the lifecycle of other ports');
}

console.log('4/4 hot-port lifecycle scenarios passed (fake ports only).');
