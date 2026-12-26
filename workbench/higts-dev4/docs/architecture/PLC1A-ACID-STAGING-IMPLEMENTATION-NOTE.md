# PLC-1A — Acid Runtime Staging API

**Status:** implementation prototype on a dedicated, unmerged branch  
**Branch:** `feat/project-load-coordinator-plc1-acid-staging-2026-12-26`  
**Base:** PR #55 head `cd9c918cc0242b89e652a8f559aa89c26ba91d49`  
**Scope:** add a non-publishing Acid staging primitive to `createAcidRuntimeManager`; no project loader, UI, undo/redo or transport integration.

## 1. Change

File: `src/v3/instrument-factory.js`

The manager now exposes:

```js
const result = manager.prepare(instances, tracks, {
  when,
  stagingDestination // optional; never inferred from live destination
});

if (!result.ok) {
  // active runtime and bindings remain unchanged
}

const staged = result.staged;
staged.verify();

const publication = staged.publish();
// publication.previousRuntime is retained and is NOT disposed here.
// The caller retires it only after its wider transaction has committed.

staged.abort(); // allowed only before publish; idempotent
```

The staging handle deliberately does not expose its internal factory/runtime before publication. The prepare result exposes host summaries, bindings, notes and unbound IDs only.

### State rules

- `prepared`: staged factory constructed and verified; manager's current runtime, bindings, notes and generation are unchanged.
- `published`: the manager now points to the staged runtime; publication returns the previous runtime to the caller without disposing it.
- `aborted`: the staged runtime was disposed best-effort; active runtime remains unchanged.
- A stale handle cannot publish if the manager was disposed or its active runtime/generation changed since preparation.
- An empty Acid target is represented by a valid staged handle with zero hosts; publishing it sets the manager's current runtime to `null` while returning the previous runtime for later retirement.

The legacy `hydrate()` API is retained and implemented through prepare → publish → best-effort retirement of the previous runtime. Its successful result shape remains compatible with existing callers.

## 2. Important limits

This is **PLC-1A only**, not a project transaction coordinator.

Not implemented:
- no global `ActiveSession` or commit barrier;
- no import/Undo/Redo/localStorage migration;
- no transport gate or generation propagation to UI/scheduler callbacks;
- no cleanup ledger or structured disposal result;
- no rollback across Acid + DrumKit + mixer;
- no audio-thread atomicity or click-free guarantee.

The factory and registry still contain best-effort disposal paths that can swallow errors. Therefore this prototype cannot yet truthfully report `CLEANUP_COMPLETE` or provide retryable cleanup. The returned `previousRuntime` must not be discarded until a later lifecycle/cleanup contract exists.

A staged runtime is not attached to any output unless the caller explicitly supplies `stagingDestination`. The legacy `hydrate()` passes its configured destination to preserve its previous behavior. PLC must decide how its staging destination is gated before this API is used by the UI.

## 3. Tests added

New file: `tests/v3/test-acid-staging.js`  
Registered in `tests/run-all.sh`.

Assertions cover:
1. baseline hydrate;
2. prepare does not publish or dispose A;
3. staged runtime is isolated and private;
4. abort disposes staging only and is idempotent;
5. publish changes the manager references but retains old A;
6. published handle cannot be aborted;
7. previous runtime can be retired by the caller;
8. empty target prepare/publish;
9. stale staged handle rejected after a newer publication;\n10. manager disposal aborts outstanding staged handles and disposes the active runtime.

### Executed validation

The exact source files from this branch were loaded into an isolated JavaScript V8 harness. The test bodies were executed against that source bundle after replacing only the Node `load.js` bootstrap with the same source list and removing the Node process-exit line.

| Test | Result | Environment / meaning |
|---|---:|---|
| Existing `test-dual-acid-runtime.js` | 13/13 | Isolated V8 harness; contract assertions, not Node CLI or browser |
| New `test-acid-staging.js` | 25/25 | Isolated V8 harness; contract assertions, not Node CLI or browser |
| Existing `test-instrument-registry.js` | 22/22 | Isolated V8 harness; registry contract |
| Existing `test-instrument-runtime.js` | 13/13 | Isolated V8 harness; event routing contract |
| Syntax parse of modified factory | PASS | V8 parser |
| Syntax parse of new test | PASS | V8 parser |

**Not yet executed:** `bash tests/run-all.sh`, Node CLI, Playwright/Chromium, real AudioContext, listening tests, resource stress/leak cycles.

The GitHub workflow currently filters PR base branches and does not run for a PR targeting the PR #55 branch. No CI result is claimed for this branch. Do not claim CI passed until a real run is observed.

## 4. Review questions before PLC-1B

- Should the staging API require an explicit destination argument rather than an optional staging destination?
- Should publication require an explicit verified token/state?
- How should the coordinator own and track `previousRuntime` until disposal is observable and retryable?
- Should the manager expose a separate `retire(handle)` method once the registry/factory disposal contract has been upgraded?

## 5. Verdict

The previous defect is corrected at the Acid-manager API boundary: **preparation no longer publishes or disposes the active runtime**.

The wider project transaction remains absent. This prototype is not yet ready to connect to import/Undo/Redo until disposal observability, a safe staging output policy, project-generation guards and a synchronous project commit boundary are implemented and tested.
