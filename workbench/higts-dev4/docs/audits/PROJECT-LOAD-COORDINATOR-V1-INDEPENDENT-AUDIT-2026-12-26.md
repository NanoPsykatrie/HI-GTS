# Independent Audit — Project Load Coordinator V1 (Grok)

**Date:** 2026-12-26  
**Status:** source-level independent audit; documentation only; no runtime changes  
**Audited code base:** `cd9c918cc0242b89e652a8f559aa89c26ba91d49` (PR #55 head)  
**Input document package:** Grok Project Load Coordinator V1 ZIP, SHA-256 `a6eabdf15e0207dc342e7546c7f20ce664345efab23478b5ea91d6e804dab1f2`  
**Branch:** `audit/chatgpt-project-load-coordinator-v1-review-2026-12-26`

## 1. Executive conclusion

Grok V1 identifies the correct system-level defect: the current project replacement path changes the document before the Acid runtime has successfully hydrated. It also correctly separates family adapters and proposes a conservative transport policy.

However, **V1 is not yet a safe implementation contract**. There are four P0 blockers:

1. The proposed Acid adapter cannot wrap the existing `createAcidRuntimeManager.hydrate()` as a non-publishing `prepare()`: hydrate itself publishes the new manager runtime and disposes the old runtime before returning.
2. Publishing runtime registries, mixer graph and `S` in separate steps is not a single atomic commit. The order “publish runtimes, then S” merely changes which hybrid state can be observed.
3. Existing cleanup APIs swallow many disposal errors, so V1 cannot reliably report `CLEANUP_PENDING` or resume cleanup.
4. V1's transport discussion does not fully account for already scheduled Web Audio events, queued Web MIDI events, asynchronous UI callbacks, and stale parameter batches.

The recommended direction is a **single active-session reference** plus staged resources that do not mutate the active session. PLC-1 may remain Acid-only, but it still needs a genuine staging API and an explicit stopped/quiescent commit boundary.

No runtime tests were run for this audit. Findings below are source-flow observations and design analysis, not runtime reproduction.

---

## 2. Source baseline and evidence

The following files were fetched from the exact audited commit:

- `workbench/higts-dev4/src/v3/instrument-factory.js`
- `workbench/higts-dev4/src/v3/instrument-registry.js`
- `workbench/higts-dev4/src/v3/drum-kit-factory.js`
- `workbench/higts-dev4/src/v3/serialize.js`
- `workbench/higts-dev4/src/ui1.js`
- `workbench/higts-dev4/src/ui2.js`
- `workbench/higts-dev4/src/ui7-dual-acid.js`
- `workbench/higts-dev4/src/audio.js`
- `workbench/higts-dev4/src/v3/core3.js`

### 2.1 Existing Acid staging is local, not externally stageable

**DÉMONTRÉ —** `createAcidRuntimeManager.hydrate(instances, tracks, opts)` sanitizes the models, creates a temporary factory, creates all hosts, verifies the temporary factory, compiles tracks, attaches its output when a destination exists, then immediately assigns `current = temp`, updates bindings/generation, and disposes the old runtime.

Consequences:

- Calling `hydrate()` during PLC Phase B is already a live publication.
- The old runtime is retired inside `hydrate()`; the coordinator cannot defer retirement until after its own global commit.
- If the target has no Acid bindings, the `emptySwap()` path sets `current = null` and disposes the old runtime immediately.
- Therefore the V1 table claiming `prepare(doc) → hydrate temp` and a later independent `publish()` is **not compatible with the current API**.

**Required correction:** add a genuine prepare/commit/abort/retire seam to the Acid manager, or introduce a staging factory owned by the coordinator. Do not call the existing `hydrate()` in the staging phase.

### 2.2 Acid cleanup cannot currently support a reliable cleanup ledger

**DÉMONTRÉ —** disposal paths catch and suppress errors in multiple places:

- `createInstrumentFactory.dispose()` catches errors while disposing instances, registry, runtime, detach and output.
- `disposeInstance()` relies on registry unregister; registry unregister catches target-dispose errors and reports through `onError`, but does not propagate them as a failed disposal result.
- `createAcidRuntimeManager.emptySwap()` and successful `hydrate()` catch errors from old detach/dispose and continue.
- `createAcidRuntimeManager.dispose()` also catches old runtime cleanup errors.

This is acceptable for best-effort shutdown, but it means the coordinator cannot know whether old resources were fully retired. It cannot truthfully emit `CLEANUP_COMPLETE` based only on these return paths.

**Required correction:** introduce explicit, idempotent disposal results, e.g. `{ disposed, pending, errors[] }`, with resource identities and retry-safe ownership. Logging alone is insufficient if the resource cannot be enumerated and retried.

### 2.3 Current import path can autosave the new document before Acid hydration succeeds

**DÉMONTRÉ —** `ui2.js` import handler validates the project, stops playback if needed, then calls `adoptState(res.state)`.

`adoptState()` assigns `S = migrate(next)`, rebuilds UI, calls `syncFx()`, and calls `changed()`. In `ui1.js`, `changed()` schedules a delayed write of `GTS3.canonicalProjectJSON(S)` to localStorage.

A wrapper in `ui7-dual-acid.js` calls the previous `adoptState()` first, then marks Acid dirty and invokes `v3DualHydrate()`. Thus the document is adopted and autosave is scheduled before Acid hydration outcome is known.

**Risk:** if Acid hydration fails, the old Acid runtime may survive while `S` is B; the import path may already have scheduled B for autosave. The exact race depends on timing, but the ordering defect is demonstrated.

**Required correction:** staging must not call `changed()`, write localStorage, or mutate the active `S`. Autosave and UI notifications happen only after the session commit succeeds.

### 2.4 Undo/Redo are not transaction-aware

**DÉMONTRÉ —** `restoreState(str)` directly replaces `S`, rebuilds the UI and calls `changed()`; the Acid wrapper hydrates only afterward. `undo()` and `redo()` move entries between stacks before the restore has any runtime-level success result. `restoreState()` does not return a coordinator result.

**Required correction:** undo/redo must peek at a target snapshot, run the same project transaction as import, and move stack pointers only after successful commit. A failed load must leave both stacks unchanged.

### 2.5 Failed Acid hydration can be retried on every scheduler tick

**DÉMONTRÉ —** `ui7-dual-acid.js` calls `v3DualHydrate()` from `scheduleTick()` whenever `V3DUAL.dirty || !V3DUAL.ready`. A failed hydration leaves dirty true and ready false.

**Risk:** repeated construction/disposal attempts on each tick until another state change. Cost is not measured; do not claim a CPU impact without a benchmark.

**Required correction:** a failed generation is terminal for that load attempt. Retry only after an explicit new request or a controlled backoff, never implicitly on every tick.

### 2.6 Asynchronous parameter callbacks can outlive the document that created them

**DÉMONTRÉ —** `v3DualQueueParam()` batches UI input using `requestAnimationFrame` or `setTimeout`; `v3DualFlushPending()` later looks up the current manager and applies the batch by `instanceId`.

The queued item has no project/session generation. If a replacement reuses an `instanceId`, a delayed batch created by A could be applied to B.

**Required correction:** tag every deferred action with `sessionGeneration`; drop it unless that generation is still active. Also cancel pending animation frames/timers and clear pending batches on transition.

### 2.7 Current scheduler and audio path are not session-scoped

**DÉMONTRÉ —** `audio.js` reads global `S` in scheduling and computes events through the global playback state `PS`. `scheduleTick()` schedules Web Audio voices and MIDI events. `ui7-dual-acid.js` wraps that scheduler and separately accesses global `S` and `V3DUAL.manager`.

A future `LiveSession` pointer will not by itself solve this unless consumers capture and use a coherent session snapshot. Every scheduler callback, event dispatch, deferred callback and runtime control must either:
- use the same captured session object for the entire operation; or
- validate a generation token immediately before side effects.

### 2.8 Transport Stop is necessary but does not cancel every scheduled sound

**DÉMONTRÉ —** `stopPlay()` clears the JavaScript interval and the local `pq` queue, resets `PS`, and calls `midiStopAll()`. MIDI stop clears the software queue and uses Web MIDI `clear()` when available, then sends note-offs/CC123 for ledgered notes.

But:

- Web Audio oscillator/buffer source nodes already started with future `start()`/ `stop()` times are not tracked in a global cancellable event registry.
- Clearing `pq` does not cancel those already-created AudioNodes.
- Web MIDI messages already handed to the browser/device may not be retractable portably; `clear()` is optional and may clear more than the current project.
- Audio tails and effect buffers may continue after scheduling stops.
- V3 Acid panic is invoked by a wrapper after the base stop; it is not a global cancellation of all scheduled Web Audio sources.

Therefore `requireStop: true` prevents new scheduler ticks during replacement, but it is **not** a proof of silence, zero tail, or click-free switching.

**Recommended PLC-1 policy:** reject a load while playing, unless the caller explicitly requests auto-stop. Auto-stop must run a documented panic sequence, cancel software queues, invalidate generations, and report that already scheduled audio/MIDI may finish. No seamless or zero-click guarantee.

### 2.9 Mixer and registry limitations matter to PLC scope

- The Acid factory supports per-instance gain and mute, but not a general track-keyed pan, solo, sends, group routing or bus graph.
- `compileTracks()` copies selected tracks with mixer mute forced false; mute is handled separately at runtime. The coordinator must not confuse persisted mixer state with effective runtime state.
- Acid manager is constructed with `destination: ac.destination` in the UI adapter, so its output currently bypasses the legacy V2 master bus/effects path. A future unified mixer cannot assume all audio already enters one master graph.
- `createInstrumentFactory.verify()` requires registry entry count to equal Acid host count. Sharing one registry with DrumKit bindings would violate this invariant unless verification is redesigned or registries remain separate.
- PR #55 DrumKit has per-track voice/channel gain/pan/mute/solo inside a kit, but this is not the complete PR #53 mixer contract (groups, sends, buses, inserts, etc.).
- DrumKit `dispose()` and several release paths also swallow errors; cleanup accounting needs an explicit result contract there too.

### 2.10 Serialization is a separate prerequisite for DrumKit loading

**DÉMONTRÉ —** `serialize.js` currently sanitizes, preserves, restores and strips hard-coded V3 keys: `dna`, `v3midi`, `v3ghi`, `v3tracks`, `v3instances`, plus the V3 marker. `v3drumkits` is not present.

Adding the key requires updates across:
- `toProject()` validation and canonical serialization;
- V2-dormant extraction/deletion/restoration;
- V3 extraction/deletion/restoration;
- `exportV2()` stripping;
- compatibility rules for V2 projects carrying dormant V3 data;
- unknown definition preservation policy.

DrumKit hydration must not be added to PLC-1. It is gated by a separately accepted persistence schema and lifecycle contract.

---

## 3. Corrected architecture recommendation

### 3.1 One published session reference

Use a single authoritative reference:

```js
activeSession = {
  generation,
  document,
  runtimes: {
    acid,
    drumKits,
    // future families
  },
  mixer,
  transportState
};
```

The object is immutable after publication except for explicitly mutable runtime controls owned by its components. The document and runtime table must never be published through separate live pointers.

A transaction builds `nextSession` privately. Commit is one reference replacement:

```js
const previous = activeSession;
activeSession = nextSession; // the only logical publication point
```

This is a logical atomic pointer swap in one JavaScript agent. It is **not** a crash-atomic filesystem transaction and does not guarantee sample-accurate audio switching.

### 3.2 Important qualification: a pointer is not enough unless all readers use it

Before claiming the invariant, migrate these readers/writers:

- scheduler tick and event generation;
- Acid dispatch and DrumKit dispatch;
- track parameter/mixer controls;
- UI callbacks and delayed input batches;
- autosave and export;
- undo/redo;
- transport callbacks and any asynchronous restore/import path.

Each operation captures `const session = getActiveSession()` once and uses that object throughout. Any deferred continuation carries `session.generation` and verifies it before mutation or dispatch.

No code may read document A from global `S` while dispatching through runtime B. A temporary compatibility getter for `S` may exist, but it must resolve from the same active session and must not be separately assigned.

### 3.3 Adapter contract must separate staging, publication and retirement

Recommended conceptual API:

```text
adapter.prepare(document, context)
  -> PreparedResource

PreparedResource.verify()
PreparedResource.attachToStagingGraph()
PreparedResource.abort()
PreparedResource.retire()
```

The coordinator then builds a complete `nextSession` from prepared resources. `prepare()` must not:
- replace any active manager pointer;
- unregister active resources;
- dispose the previous runtime;
- mutate global `S`;
- write localStorage;
- notify UI observers.

For Acid, this requires a new staging seam. Existing `hydrate()` can remain as a compatibility convenience implemented on top of prepare + publish + retire, but PLC must not use it as its prepare operation.

### 3.4 Commit protocol

For PLC-1 (Acid-only, transport stopped):

1. Acquire a project-transition mutex; reject concurrent loads.
2. Validate and sanitize B without mutating A.
3. Build the staged Acid runtime and compile its tracks.
4. Verify every staged host and registry entry.
5. Enter a synchronous commit barrier; disable new project mutations and invalidate deferred callbacks from A.
6. Build `nextSession` completely, with generation A+1.
7. Publish only by assigning `activeSession = nextSession`.
8. Reconcile UI and schedule autosave as post-publication projections.
9. Retire A asynchronously/idempotently; report cleanup separately.

The commit critical section must contain no `await`, no user callback, no DOM rendering, no localStorage write, and no fallible resource construction. If an operation that can fail remains in the critical section, it must be moved into staging or made a separately reported post-commit operation.

The JavaScript run-to-completion model prevents another task from interleaving in the middle of a synchronous call stack, but it does not prevent synchronous callbacks invoked by code inside that stack. Therefore commit must not call arbitrary subscribers before the pointer swap is complete.

### 3.5 UI and autosave are projections, not commit participants

The active session is the source of truth. UI rendering can fail after commit without making the session half-committed. On UI failure:
- keep B active;
- mark UI reconciliation pending;
- retry a full render from B;
- do not restore A just because a DOM update failed.

Autosave occurs only after B is published. If storage write fails, report “project active, autosave failed”; do not roll back audio/session state.

### 3.6 Cleanup lifecycle

Separate transaction outcome from cleanup outcome:

- `ABORTED`: B never published; A remains active.
- `COMMITTED_CLEANUP_PENDING`: B is active; some A resources remain.
- `COMMITTED_CLEANUP_COMPLETE`: B is active; all retirements confirmed.
- `POST_COMMIT_ERROR`: B remains active; UI/autosave/cleanup side effect failed and is separately recorded.

Each retired resource needs a stable resource ID, owner, dependencies, disposal state, attempt count, last error, and idempotent disposer. Shared resources require explicit leases/refcounts. A resource must never be disposed by both a kit and a registry; one component is the owner, others hold non-owning references.

A later import must not erase the cleanup ledger. Cleanup can be retried in the background or at safe transition points. Do not roll back to A after B has been published: A may already be partially retired and may no longer be recoverable.

---

## 4. Proposed PLC-1 acceptance boundary

PLC-1 should be explicitly limited to:

- V3 Acid document descriptors already supported by current schema;
- transport stopped;
- one coordinator-managed active session;
- Acid staging only;
- existing legacy V2 audio path unchanged;
- no DrumKit persistence or runtime adapter;
- no full mixer adapter;
- no promise of zero-click or seamless audio.

PLC-1 is not ready to code until these prerequisites are agreed:

1. A staging API that does not publish or dispose old Acid runtime.
2. A single authoritative session pointer, or a formally constrained synchronous barrier with every relevant reader migrated.
3. Generation checks for deferred callbacks and scheduled dispatch.
4. Autosave/UI side effects moved after commit.
5. Disposal results that distinguish complete from pending/failed cleanup.
6. Transaction-aware undo/redo stack semantics.
7. A transport gate that rejects load during Play by default.

---

## 5. Failure and verification matrix (proposed, not executed)

| ID | Scenario | Expected invariant | Test level |
|---|---|---|---|
| PLC-T01 | JSON parse fails | A unchanged; no staging allocation | Unit |
| PLC-T02 | Sanitization/ID validation fails | A unchanged | Unit |
| PLC-T03 | First Acid engine construction throws | A unchanged; staging disposed | Unit |
| PLC-T04 | Later Acid engine construction throws | A unchanged; all staged resources accounted | Integration |
| PLC-T05 | Param application/verification fails | A unchanged | Unit |
| PLC-T06 | Track compilation fails | A unchanged | Integration |
| PLC-T07 | Staging attach fails | A unchanged; no audible B | Browser |
| PLC-T08 | Commit barrier rejects due to Play | A unchanged | Integration |
| PLC-T09 | Commit succeeds | one active session B; generation increments once | Integration |
| PLC-T10 | Synchronous observer attempts re-entry during commit | cannot observe mixed session; re-entry rejected | Unit |
| PLC-T11 | Callback from A runs after B commit | callback dropped by generation guard | Unit/Browser |
| PLC-T12 | Old scheduler callback runs after B commit | no dispatch into B using A tick data | Browser |
| PLC-T13 | Same instanceId reused in A and B; old knob RAF flushes | stale batch dropped | Browser |
| PLC-T14 | UI render fails after commit | B remains active; UI marked pending | Browser |
| PLC-T15 | Autosave fails after commit | B remains active; explicit storage warning | Browser |
| PLC-T16 | Old runtime disposal throws | B remains active; cleanup pending recorded | Integration |
| PLC-T17 | Cleanup retry succeeds | ledger entry becomes complete exactly once | Integration |
| PLC-T18 | Two sessions reference shared immutable buffer | refcount/lease prevents premature disposal | Unit |
| PLC-T19 | Second import while cleanup pending | B2 can commit; A cleanup remains tracked | Integration |
| PLC-T20 | Undo load fails | undo/redo stacks unchanged | Integration |
| PLC-T21 | Undo load succeeds | document and runtime move together; stacks update once | Integration |
| PLC-T22 | Stop with scheduled Web Audio events | report measured residual/tail; no false silence claim | Browser/audio |
| PLC-T23 | Stop with queued/sent MIDI notes | software queue cleared; sent-note panic behavior recorded | Browser/MIDI hardware |
| PLC-T24 | 50 A↔B cycles | host/node/resource counts return to baseline | Browser |
| PLC-T25 | V3→V2 export→V3 import | documented loss/preservation policy verified | Integration |
| PLC-T26 | Unknown engine/kit definition | behavior follows Nano-approved policy; opaque data not silently lost | Unit/Integration |

All 26 tests are **PROPOSED**. None were executed in this audit.

---

## 6. Grok V1 document corrections

| V1 statement/proposal | Audit result | Required V1.1 correction |
|---|---|---|
| Wrap current Acid `hydrate()` as `prepare()` | **REFUTED** by implementation order | Add non-publishing staging API |
| Publish registries, then set `S` | **INSUFFICIENT** for atomic visibility | Publish one complete session reference |
| Commit failure before `S` can rollback | **PARTIAL**; runtime may already have been published and old runtime retired | No fallible publication steps before pointer swap |
| Dispose old runtime best-effort | **PARTIAL**; errors are swallowed | Explicit cleanup ledger and disposal results |
| `requireStop: true` | **REASONABLE but incomplete** | Reject while Play; define optional auto-stop and residual limitations |
| `allNotesOff` at commit | **INSUFFICIENT** for already scheduled Web Audio sources | Generation invalidation + tracked/cancelable sources where possible + measured tail |
| UI refresh as part of commit | **UNSAFE boundary** | UI is post-commit projection |
| `undo(stack.pop())` | **CONTRADICTS** failure-safe stack requirement | Peek, load, then mutate stacks after commit |
| DrumKit blocked until persistence schema | **CONFIRMED** | Keep out of PLC-1 |
| Separate Acid/DrumKit registries | **JUSTIFIED for current verify() contract** | Add a dispatcher/multiplexer or update registry ownership contract later |

---

## 7. Decisions required from Nano

1. **Play policy:** PLC-1 rejects project load while playing, or offers an explicit auto-stop option? Recommendation: reject by default; optional auto-stop can be added after the panic behavior is verified.
2. **Unknown definitions:** reject entire project, or preserve unknown descriptors as dormant/unavailable and prevent their tracks from dispatching? Recommendation: preserve opaque descriptors if lossless round-trip is demonstrable; otherwise reject with a clear warning rather than silently dropping data.
3. **Undo/Redo semantics:** should failed undo/redo leave both stacks exactly unchanged? Technical recommendation: yes.
4. **Post-commit cleanup failure:** should the UI show a non-blocking warning while B remains active? Technical recommendation: yes, with a diagnostics view/ledger.

These are product/UX decisions; this audit does not make them on Nano's behalf.

---

## 8. Verdict

**Grok V1 is a useful architecture draft, but it is not yet a safe implementation contract for PLC-1.**

The next design revision must fix the Acid adapter mismatch and define a true single-publication boundary. A single `LiveSession` pointer is the clearest extensible design, but only after scheduler, runtime dispatch, UI callbacks, autosave and undo/redo are migrated to session-scoped access.

Once those changes are reflected in V1.1 and the acceptance contract is precise, a PLC-1 implementation limited to Acid and stopped transport can begin. This verdict is based on source inspection; it is not a claim that the proposed coordinator has been implemented or tested.
