# PLC-1A — Observable and Retryable Acid Disposal

**Status:** implementation prototype on a dedicated, unmerged branch  
**Branch:** `feat/plc1-acid-disposal-report-2026-12-26`  
**Base:** PLC-1A staging branch head `6f96f4b1abbac9b587cbd4da38fd45b361a01c49`  
**Scope:** detailed cleanup for Acid-owned registry entries, Acid factories and Acid manager staging/retirement.

## 1. Problem

The legacy cleanup chain swallowed engine disposal exceptions and removed registry entries regardless. A coordinator could no longer identify or retry an engine that had failed to dispose.

This change adds parallel detailed APIs while preserving the legacy best-effort `unregister()` behavior for existing callers.

## 2. Registry contract

File: `src/v3/instrument-registry.js`

New methods:

- `unregisterDetailed(instrumentId, at)`
- `disposeDetailed(at)`

Behavior:
- The entry is disabled before retirement so it cannot receive new dispatches.
- Panic errors are reported as warnings.
- Owned audio/MIDI target disposal is tracked separately.
- A target is marked complete only after its disposer returns successfully.
- If an owned target throws, the entry remains registered but disabled; the result includes `pending:true` and structured errors.
- A later call retries only targets not yet marked complete.
- The registry is marked disposed only when all entries have been removed.
- Repeated calls after success return an explicit already-disposed/already-removed result.

Legacy `unregister()` and `dispose()` retain their former best-effort behavior for compatibility. New transaction/lifecycle code must use the detailed methods.

## 3. Factory contract

File: `src/v3/instrument-factory.js`

New methods:
- `disposeInstanceDetailed(instanceId, when)`
- `disposeDetailed(when)`
- `detachDetailed()`

Each host tracks registry removal and gain-node disconnection independently. The factory also tracks resources allocated during a failed `create()` before a host could be registered. A failed engine disposer does not cause the host record to be discarded. Failed cleanup during partial engine construction is also retained as an orphaned-resource record and retried by the factory/manager cleanup path. The registry entry remains disabled, the gain node is disconnected when possible, and another call can retry the failed engine disposal.

Factory-wide disposal:
- enters a disposing state that blocks new active operations;
- retries instance cleanup;
- waits for registry cleanup;
- disposes the runtime pipeline;
- detaches output;
- disposes the compiled track snapshot;
- disconnects an owned output;
- marks the factory disposed only when all required steps report completion.

A pending result leaves the factory in a retryable disposing state. Existing `dispose()` remains best-effort for compatibility; coordinator code should use `disposeDetailed()`.

## 4. Manager contract

The Acid manager now:
- tracks outstanding staged handles;
- aborts them during manager disposal;
- retains previous runtimes in an in-memory `retiredRuntimes` set after publication;
- provides `retireRuntime()` and `retryCleanup()`;
- provides `disposeDetailed()` and keeps its disposing state until active, staged and retired resources are resolved;
- reports `hydrate().cleanup.status` as `complete` or `pending` after a successful publication.

A cleanup failure after publication does not reverse the project publication. The new runtime remains active; the previous runtime stays owned and reachable for retry.

The cleanup ledger is currently an in-memory Set of runtime objects plus their factory/host disposal state. It is not persisted across browser reloads and is not yet a general cross-family resource ledger.

## 5. Tests added

- `tests/v3/test-instrument-disposal.js` — registry-level failed disposal, disabled pending entries, retry, registry-wide retry and legacy behavior.
- `tests/v3/test-acid-disposal.js` — factory instance retry, factory-wide retry, manager commit with old-runtime cleanup pending, retained old runtime, retry, final manager disposal, and failed staged-abort retry, and cleanup retry after partially constructed engine failure.
- Both tests are registered in `tests/run-all.sh`.

## 6. Executed validation

The exact branch source files were loaded into an isolated JavaScript V8 harness. Test bodies were executed against that source bundle after replacing only the Node `load.js` bootstrap. This is not a Node CLI invocation or browser test.

| Test | Result | Meaning |
|---|---:|---|
| `test-instrument-disposal.js` | 11/11 | Detailed registry disposal contract |
| `test-acid-disposal.js` | 18/18 | Factory and manager cleanup retry |
| `test-acid-staging.js` | 25/25 | Staging/commit/abort behavior |
| `test-dual-acid-runtime.js` | 13/13 | Existing Acid runtime regression |
| `test-instrument-registry.js` | 22/22 | Existing registry contract |
| `test-instrument-runtime.js` | 13/13 | Existing event routing contract |
| Modified source/test syntax | PASS | V8 parser |

**Not executed:** `bash tests/run-all.sh`, Node CLI, GitHub Actions, Playwright/Chromium, real AudioContext, hardware MIDI, human listening, browser memory/GC stress or repeated long-duration leak tests.

## 7. Remaining risks

1. Legacy factory/registry disposal methods remain best-effort; detailed methods are required for transaction code.
2. A disposer that partially destroys a resource and then throws must itself tolerate retry. The manager cannot make a non-idempotent external disposer safe.
3. The manager's retired-runtime ledger is in memory only. Browser termination can lose the ledger even though the OS/browser will reclaim process resources; crash recovery is not guaranteed.
4. This does not yet provide a general coordinator-wide cleanup ledger across Acid, DrumKit, mixer buses, MIDI endpoints or future plugins.
5. The AudioContext render thread and external MIDI devices remain outside JavaScript transaction atomicity.
6. No UI import/Undo/Redo/localStorage integration is included.

## 8. Verdict

The previous false-success path is materially improved: detailed Acid cleanup no longer silently discards a failed owned engine, and the manager retains failed previous runtimes for retry after a successful publication.

This closes an important PLC-1A lifecycle prerequisite, but it does not make the entire project loader transactional. The next step is a separate coordinator integration with stopped-transport gating, generation checks, post-commit UI/autosave and transaction-aware Undo/Redo.
