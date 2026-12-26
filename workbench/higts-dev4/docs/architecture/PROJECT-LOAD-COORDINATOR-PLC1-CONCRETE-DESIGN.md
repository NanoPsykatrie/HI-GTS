# PLC-1 Concrete Design — Acid-only Transactional Project Replacement

**Status:** proposed design / not implemented  
**Baseline:** HI-GTS PR #55 head `cd9c918cc0242b89e652a8f559aa89c26ba91d49`  
**Related audit:** PR #58  
**Scope:** import and state restoration with V3 Acid runtime only; DrumKit, unified mixer and seamless playback excluded.

## 1. Decision summary

Use a **two-layer design**:

1. **Long-term architecture:** one authoritative `ActiveSession` reference containing the canonical document, family runtimes, mixer graph and generation.
2. **PLC-1 migration strategy:** because the current application is built around global `S`, global playback state and a manager-owned `current`, introduce a synchronous `ProjectCommitBarrier` and an Acid staging handle first. Do not pretend that all readers have already migrated to `ActiveSession`.

For PLC-1, transport is stopped before staging and remains stopped through commit. The commit section is synchronous, contains no `await`, no DOM rendering, no storage writes and no user callbacks. The barrier rejects new state mutations and invalidates deferred work from the previous generation. Under JavaScript run-to-completion, no other task/callback can interleave inside this section. This is a **single-agent logical transaction**, not a process-crash-atomic transaction or sample-accurate audio transition.

The eventual `ActiveSession` migration remains the correct scalable target for multiple engine families and a full mixer.

## 2. Why not implement the full session-pointer migration in PLC-1?

Current consumers read globals directly:

- `audio.js` scheduling reads `S`, `PS`, `playing`;
- `ui7-dual-acid.js` scheduling and parameter paths read `S` and `V3DUAL.manager`;
- UI controls mutate `S` and schedule deferred work;
- `changed()` serializes global `S` to localStorage;
- undo/redo snapshots global `S`.

Changing only the project loader to write `activeSession` would create a second source of truth and make the application less safe. A complete pointer-based design requires migrating every reader/writer to one session snapshot.

PLC-1 should therefore first establish a transaction boundary around the existing globals, while defining an adapter interface that can later be hosted inside `ActiveSession`.

## 3. Required interfaces (conceptual API)

### 3.1 ProjectLoadCoordinator

```js
const result = await projectLoadCoordinator.load(candidate, {
  source: 'import' | 'undo' | 'redo' | 'localStorage',
  transportPolicy: 'reject-playing' // PLC-1 default
});
```

Return shape:

```js
{
  ok: true,
  transactionId,
  generation,
  committed: true,
  cleanup: { status: 'complete' | 'pending', resources: [] },
  warnings: []
}

// or, before commit:
{
  ok: false,
  transactionId,
  committed: false,
  phase: 'validate' | 'prepare' | 'verify' | 'commit',
  error,
  rollback: { status: 'complete' | 'pending', resources: [] }
}
```

Do not collapse post-commit cleanup failure into `ok:false`. Once publication succeeds, the new project is active. Return `ok:true` with `cleanup.status:'pending'` and surface a warning.

### 3.2 AcidRuntimeAdapter

The current `hydrate()` cannot be used for staging. Add a distinct handle:

```js
const staged = acidAdapter.prepare(document, {
  generation: targetGeneration,
  destination: stagingDestination
});

staged.verify();
staged.publish(); // synchronous pointer/reference update only
const cleanup = staged.retirePrevious(); // post-commit, retryable
staged.abort(); // only before publish; idempotent
```

More precise ownership rule:

- `prepare()` owns only the new staged factory and staged output graph.
- Active manager `current`, active bindings and active generation are untouched.
- `publish()` may only exchange the manager's active runtime reference and binding metadata. It must not dispose the previous runtime.
- The handle retains the previous runtime after publication.
- `retirePrevious()` performs detach/dispose and returns a structured cleanup report.
- `abort()` disposes only the staged runtime and is invalid after publication.
- Calling any operation twice must be safe and return the already-known state.

The old public `hydrate()` can remain for compatibility, implemented as prepare → verify → publish → retirePrevious. PLC must use the explicit staged API.

### 3.3 Staging output graph

Do not attach staged Acid output to the live destination during preparation if that can expose or sum two runtimes. Preferred order:

1. Build staged runtime disconnected.
2. Verify it.
3. Attach it to a staging gain node held at zero.
4. During synchronous commit, connect/activate the staging gain and exchange active references.
5. Disconnect/retire old output after commit.

However, Web Audio graph connect/gain operations are not a transactional graph primitive. This policy reduces accidental overlap but cannot guarantee a click-free switch. With transport stopped, no new notes should be generated; old tails may still be audible. PLC-1 makes no zero-tail promise.

If attaching a destination is necessary for verification, use a private staging destination, not the live master.

## 4. PLC-1 state machine

```text
IDLE
  -> VALIDATING
  -> PREPARING
  -> VERIFYING
  -> READY_TO_COMMIT
  -> COMMITTING
  -> COMMITTED
  -> CLEANUP_PENDING or COMPLETE

Any failure before COMMITTED:
  -> ABORTING
  -> ABORTED (A remains active)

Any failure after COMMITTED:
  -> COMMITTED_CLEANUP_PENDING
  -> retry cleanup later
```

No transition from a committed state back to A is permitted.

### Invariants

- Before commit: `S === A`; active Acid runtime is A; staged B is not dispatchable.
- At commit entry: `playing === false`; transition mutex held; no pending document mutation accepted.
- During commit: synchronous only; no await, timer, DOM render, storage write, or arbitrary observer callback.
- At commit exit: `S === B`; Acid manager active pointer is B; active generation is B; barrier released.
- After commit: every delayed action from A is dropped by generation check.
- Cleanup failure: B remains active and a durable in-memory cleanup ledger retains A's resource ownership record.

## 5. Commit sequence for current global architecture

The sequence must be implemented in one synchronous call stack after all staging has completed:

1. Verify transition token and that transport is still stopped.
2. Set barrier state to `COMMITTING`; block project mutations and re-entrant loads.
3. Increment/activate the target session generation.
4. Publish the staged Acid handle (pointer exchange only; do not dispose A).
5. Replace canonical document `S` with the already-sanitized B object.
6. Publish the same generation to the UI/parameter callback guard.
7. Mark transaction `COMMITTED`.
8. Release the barrier.
9. Outside commit: render UI, notify observers, schedule autosave, retire old Acid runtime.

The exact order of steps 4–6 is not independently observable by another JavaScript task because the section is synchronous. It is still important that no step invokes arbitrary callbacks. If the code path can synchronously re-enter through an event hook, subscriber or custom engine callback, move that hook after step 7.

**Important:** this guarantee applies only to consumers on the same JavaScript agent. Audio rendering is a separate real-time thread; graph connection/gain changes are not sample-atomic. MIDI devices are external. The design guarantees logical document/runtime coherence for application code, not an inaudible hardware transition.

## 6. Generation and stale-work rules

Maintain a monotonically increasing integer `projectGeneration`.

Every deferred operation captures it at creation:

```js
const generationAtSchedule = projectGeneration;
requestAnimationFrame(() => {
  if (generationAtSchedule !== projectGeneration) return;
  // apply update only to the project generation that created it
});
```

Apply this to:
- RAF parameter batching in `ui7-dual-acid.js`;
- delayed autosave callbacks;
- scheduler timer callbacks;
- deferred UI refresh;
- async file import continuations;
- MIDI queue records where a project-specific event can still be filtered before sending.

On commit:
- cancel known RAF/timers;
- clear pending parameter batches;
- invalidate old scheduler generation;
- clear software event queues;
- reject stale callbacks even if cancellation raced or was unavailable.

Generation checks must happen immediately before side effects, not only when the callback is scheduled.

Do not reuse generation numbers after undo/redo or repeated A↔B loads.

## 7. Import, Undo/Redo, localStorage

All entry points call the same coordinator.

### Import
- Parse and sanitize into an isolated candidate.
- Do not call `adoptState()`, `changed()`, UI builders or autosave before commit.
- On pre-commit failure, preserve A and display error.
- On commit success, update UI and autosave B.

### Undo/Redo
- Peek at the target stack snapshot; do not pop it yet.
- Serialize current A snapshot.
- Ask coordinator to load target snapshot.
- Only after commit succeeds: move current snapshot to opposite stack and remove target from source stack.
- On failure: both stacks remain byte-for-byte unchanged.
- Limit stack mutation and UI updates to post-commit.

### localStorage restore
- Parse stored candidate and use the same coordinator before enabling project controls.
- If invalid, keep a known-safe initial project and report restore failure.
- Do not overwrite the stored value with fallback state automatically until the user chooses or a recovery policy explicitly permits it.

## 8. Transport policy

PLC-1 default: `reject-playing`.

- If `playing === true`, reject load with a clear message; do not silently stop.
- Optional future UI action “Stop and load” may call the existing stop/panic path, but must report that scheduled Web Audio events/tails may continue and already-sent MIDI cannot always be recalled.
- No load while the engine is in an uncertain transition state.
- No promise of zero click, silence, or seamless switch.
- Before a later auto-stop feature is accepted, add tests for scheduler queue cancellation, Web Audio source tracking, MIDI queue and ledger behavior, and hardware note-off.

The current `stopPlay()` stops the JS timer and clears `pq`; `midiStopAll()` clears its software queue, uses optional `MIDIOutput.clear()`, sends note-offs for ledgered notes and CC123. This is not a universal cancellation of already scheduled Web Audio sources or an external device's internal envelope/tail.

## 9. Cleanup ledger

Represent each retired resource with:

```js
{
  resourceId,
  transactionId,
  ownerId,
  kind,
  state: 'pending' | 'disposing' | 'disposed' | 'failed',
  attempts,
  lastError,
  retryable,
  dependencies: []
}
```

Requirements:
- disposer is idempotent;
- ownership is singular;
- shared resources use explicit leases/refcounts;
- cleanup runner never disposes a resource with a live lease;
- errors are returned, not swallowed;
- cleanup pending survives subsequent imports;
- retry cannot block publication of another valid project;
- diagnostics show resource identity and last error.

The present registry/factory dispose methods swallow errors in paths that PLC needs to observe. Add result-bearing disposal APIs before claiming cleanup completion.

## 10. Error taxonomy

- `LOAD_REJECTED_PLAYING`: no staging; A unchanged.
- `VALIDATION_FAILED`: A unchanged.
- `STAGING_FAILED`: A unchanged; staged cleanup attempted.
- `VERIFY_FAILED`: A unchanged; staged cleanup attempted.
- `COMMIT_REJECTED`: A unchanged.
- `COMMIT_INTERNAL_FAILURE`: only permitted if publication has not happened; A remains active.
- `COMMITTED_CLEANUP_PENDING`: B active; old resources remain tracked.
- `COMMITTED_UI_REFRESH_PENDING`: B active; UI projection needs retry.
- `COMMITTED_AUTOSAVE_FAILED`: B active; persistence warning.
- `ROLLBACK_CLEANUP_PENDING`: A active; staging resources remain tracked for retry.

Never use one generic `load failed` message for all post-commit errors.

## 11. PLC-1 implementation phases

### PLC-1A — Extract Acid staging seam
- Refactor existing manager so `prepare` builds/verifies without touching active `current`.
- `publish` swaps active references without disposal.
- `retirePrevious` disposes old runtime with structured result.
- Keep existing `hydrate()` behavior compatible through the new primitives.
- Tests: success, empty Acid target, build failure, verify failure, publish, abort, idempotency, old runtime remains until retire.

### PLC-1B — Coordinator + stopped transport gate
- Add transaction mutex and state machine.
- Candidate validation before any global mutation.
- Synchronous commit barrier.
- No import/undo/localStorage integration yet.
- Tests: reject playing, concurrent load rejection, failure leaves active state/runtime unchanged, generation increments exactly once.

### PLC-1C — Route import through coordinator
- Replace adopt-before-hydrate flow.
- UI rebuild and autosave post-commit only.
- Tests: failed import does not change S, runtime, localStorage, or active UI document.

### PLC-1D — Route Undo/Redo and restore through coordinator
- Stack changes after successful commit only.
- localStorage startup restore uses same coordinator.
- Tests: failed undo/redo leaves both stacks unchanged; successful operation updates once.

### PLC-1E — Generation guards and cleanup ledger
- Guard RAF parameter batches and deferred callbacks.
- Explicit result-bearing disposal and retryable ledger.
- Stress repeated load cycles.
- No DrumKit or mixer work in this milestone.

## 12. Acceptance criteria

PLC-1 is ready for implementation only when the design review accepts:

- [ ] Existing `hydrate()` not used as prepare.
- [ ] Acid staged runtime remains disconnected/non-dispatchable until commit.
- [ ] Previous Acid runtime is not disposed during publication.
- [ ] Commit is synchronous and contains no arbitrary callback.
- [ ] Transport is stopped and loads reject while playing.
- [ ] Every deferred project mutation carries a generation.
- [ ] Failed import/undo/redo leaves active document and runtime unchanged.
- [ ] Autosave occurs only after commit.
- [ ] Cleanup errors are observable and retryable.
- [ ] UI refresh/autosave errors after commit do not roll back B.
- [ ] Tests distinguish pre-commit failure from post-commit cleanup failure.
- [ ] No zero-click, CPU, memory, or audio-quality claims without measurement.

## 13. Explicit exclusions

- DrumKit persistence/hydration;
- 707/808/909 kit browser;
- general mixer buses/groups/sends;
- sample-accurate or click-free transition;
- loading while playing;
- cross-family global atomicity;
- crash recovery of in-memory transaction state;
- performance claims.

This document is a proposed design. It does not claim that any of these APIs or guarantees are implemented.
