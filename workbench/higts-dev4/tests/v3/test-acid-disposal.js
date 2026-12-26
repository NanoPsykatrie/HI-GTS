#!/usr/bin/env node
'use strict';
/* PLC cleanup contract: Acid factory disposal remains tracked and retryable when an engine throws. */
const { load } = require('./load.js');
const { GTS3 } = load();
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok   ', label); } else { fail++; console.error('FAIL ', label); } };
const param = value => ({ value, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, cancelScheduledValues() {} });
const node = () => ({ gain: param(1), connections: [], connect(x) { this.connections.push(x); return x; }, disconnect() { this.connections.length = 0; } });
const ac = { currentTime: 0, createGain: node };
const schema = { 'acid.cut': { min: 0, max: 1 } };
function makeEngine(failFirstDispose) {
  let calls = 0;
  const out = node();
  return {
    out, trigger() {}, setParam() { return true; }, allNotesOff() {},
    dispose() { calls++; if (failFirstDispose && calls === 1) throw new Error('injected engine disposal failure'); out.disconnect(); },
    get disposeCalls() { return calls; }
  };
}
const flaky = makeEngine(true);
const factory = GTS3.createInstrumentFactory({ ac, createEngine: () => flaky, paramSchema: schema });
factory.create({ instanceId: 'acid-flaky', engineId: 'gts-synth', params: {} }, { trackId: 'track-flaky', roleId: 'acid' });
const first = factory.disposeInstanceDetailed('acid-flaky');
ok(!first.ok && first.pending && factory.hostCount === 1, 'instance disposal failure keeps Acid host tracked');
ok(factory.registry.list()[0].enabled === false, 'pending Acid host is disabled in registry');
const second = factory.disposeInstanceDetailed('acid-flaky');
ok(second.ok && factory.hostCount === 0 && flaky.disposeCalls === 2, 'instance disposal retry removes host after engine succeeds');
const final = factory.disposeDetailed();
ok(final.ok && factory.disposed, 'empty factory completes detailed disposal');

// Factory-wide dispose must remain retryable and not mark the factory disposed prematurely.
const flaky2 = makeEngine(true);
const factory2 = GTS3.createInstrumentFactory({ ac, createEngine: () => flaky2, paramSchema: schema });
factory2.create({ instanceId: 'acid-flaky-2', engineId: 'gts-synth', params: {} }, { trackId: 'track-flaky-2', roleId: 'acid' });
const whole1 = factory2.disposeDetailed();
ok(!whole1.ok && !factory2.disposed && factory2.hostCount === 1, 'factory-wide disposal reports pending and stays retryable');
const whole2 = factory2.disposeDetailed();
ok(whole2.ok && factory2.disposed && factory2.hostCount === 0 && flaky2.disposeCalls === 2,
  'factory-wide disposal retry reaches complete state');


/* Manager keeps the previous runtime reachable when post-publication retirement fails. */
const created = [];
function createManagerEngine() {
  let calls = 0;
  const index = created.length;
  const out = node();
  const engine = {
    out, trigger() {}, setParam() { return true; }, allNotesOff() {},
    dispose() { calls++; if (index === 0 && calls === 1) throw new Error('retire A once'); out.disconnect(); this.disposed = true; },
    get disposeCalls() { return calls; }
  };
  created.push(engine);
  return engine;
}
const manager = GTS3.createAcidRuntimeManager({ ac, createEngine: createManagerEngine, paramSchema: schema });
const makeTrack = (id, instrumentId) => ({
  trackId: id, instrumentId, roleId: 'acid', name: id, enabled: true,
  generator: { type: 'manual', id: 'test', params: {} },
  pattern: { patternId: id + ':p', length: 1, steps: [{ on: true, note: 45, velocity: 100, duration: 1, probability: 100 }] },
  instrument: { family: 'synth', engineId: 'gts-synth', params: {} },
  mixer: { gain: 1, pan: 0, mute: false, solo: false, groupId: null, sends: {} },
  midi: { enabled: false, port: '', channel: 1 }
});
const loadA = manager.hydrate([{ instanceId: 'mgr-A', engineId: 'gts-synth', params: {} }], [makeTrack('mgr-track-A', 'mgr-A')]);
const loadB = manager.hydrate([{ instanceId: 'mgr-B', engineId: 'gts-synth', params: {} }], [makeTrack('mgr-track-B', 'mgr-B')]);
ok(loadA.ok && loadB.ok && loadB.cleanup.status === 'pending', 'new project commits while old runtime retirement is pending');
ok(manager.get('mgr-B') && manager.retiredCount === 1 && !created[0].disposed,
  'manager retains failed previous runtime without disturbing active B');
const retry = manager.retryCleanup();
ok(retry.ok && manager.retiredCount === 0 && created[0].disposeCalls === 2 && created[0].disposed,
  'manager cleanup retry disposes retained previous runtime');
const managerDispose = manager.disposeDetailed();
ok(managerDispose.ok && manager.disposed, 'manager detailed disposal completes after retirement retry');


/* An abort that fails to dispose staging stays tracked and can be retried by manager disposal. */
let stagedDisposeCalls = 0;
const abortManager = GTS3.createAcidRuntimeManager({
  ac,
  paramSchema: schema,
  createEngine() {
    const out = node();
    return {
      out, trigger() {}, setParam() { return true; }, allNotesOff() {},
      dispose() { stagedDisposeCalls++; if (stagedDisposeCalls === 1) throw new Error('staged abort once'); out.disconnect(); }
    };
  }
});
const stagedForAbort = abortManager.prepare(
  [{ instanceId: 'abort-staged', engineId: 'gts-synth', params: {} }],
  [makeTrack('abort-track', 'abort-staged')]
);
const abortFirst = stagedForAbort.staged.abort();
ok(!abortFirst.ok && stagedForAbort.staged.state === 'cleanup-pending',
  'failed staging abort remains pending and tracked');
const abortRetry = abortManager.disposeDetailed();
ok(abortRetry.ok && abortManager.disposed && stagedForAbort.staged.state === 'aborted' && stagedDisposeCalls === 2,
  'manager disposal retries pending staged abort and completes');


/* A partially constructed engine that fails cleanup remains in the manager retry ledger. */
let failedCreateDisposeCalls = 0;
const failedCreateManager = GTS3.createAcidRuntimeManager({
  ac,
  paramSchema: schema,
  createEngine() {
    return {
      out: node(),
      // Missing trigger forces create() to fail after the engine has been allocated.
      dispose() {
        failedCreateDisposeCalls++;
        if (failedCreateDisposeCalls <= 2) throw new Error('partial create cleanup retry');
      }
    };
  }
});
const failedCreate = failedCreateManager.prepare(
  [{ instanceId: 'failed-create', engineId: 'gts-synth', params: {} }],
  [makeTrack('failed-create-track', 'failed-create')]
);
ok(!failedCreate.ok && failedCreate.cleanup && !failedCreate.cleanup.ok && failedCreateManager.retiredCount === 1,
  'failed engine construction retains its failed cleanup resource');
const failedCreateRetry = failedCreateManager.retryCleanup();
ok(failedCreateRetry.ok && failedCreateManager.retiredCount === 0 && failedCreateDisposeCalls === 3,
  'failed construction cleanup is retried and eventually released');
ok(failedCreateManager.disposeDetailed().ok, 'manager disposes after failed-construction cleanup completes');


/* Manager disposal itself stays pending/retryable while the currently active engine refuses cleanup. */
let activeDisposeCalls = 0;
const activeDisposeManager = GTS3.createAcidRuntimeManager({
  ac,
  paramSchema: schema,
  createEngine() {
    const out = node();
    return {
      out, trigger() {}, setParam() { return true; }, allNotesOff() {},
      dispose() { activeDisposeCalls++; if (activeDisposeCalls === 1) throw new Error('active engine dispose once'); out.disconnect(); }
    };
  }
});
const activeLoad = activeDisposeManager.hydrate(
  [{ instanceId: 'active-dispose', engineId: 'gts-synth', params: {} }],
  [makeTrack('active-dispose-track', 'active-dispose')]
);
const activeDispose1 = activeDisposeManager.disposeDetailed();
ok(activeLoad.ok && !activeDispose1.ok && !activeDisposeManager.disposed && activeDisposeManager.disposing,
  'manager disposal reports active runtime cleanup pending');
ok(!activeDisposeManager.prepare([], []).ok, 'manager rejects new staging while disposal is pending');
const activeDispose2 = activeDisposeManager.disposeDetailed();
ok(activeDispose2.ok && activeDisposeManager.disposed && activeDisposeCalls === 2,
  'manager retries active runtime disposal and reaches terminal disposed state');

console.log('Résumé Acid Disposal : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
if (fail) process.exit(1);
