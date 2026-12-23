# HI-GTS — QA findings and next Grok mission

**Date:** 2026-12-23  
**Purpose:** record independent audit findings and define the next read-only review.  
**No source-code changes are authorized by this document.**

## 1. Confirmed repository/PR status at time of writing

At the time of this audit snapshot, all PRs listed below were open drafts; this report did not authorize a merge. Subsequent repository update: PR #6 was merged into `main` on 2026-12-23 as a documentation/archive-only change. PR #8 was then reconciled against that new `main` on its existing branch and merged separately; its architecture and QA additions remain proposals, not implemented product behavior.

| PR | Subject | Current interpretation |
|---|---|---|
| #1 | Component inventory/docs | Historical inventory and organization contribution |
| #2 | dev.3 CORE + dev.1 GHI workbench integration | Draft integration candidate; original browser test had six RMS assertions on the wrong bus |
| #3 | CORE/GHI architecture audit | Documentation proposal, not accepted architecture |
| #4 | Event Pipeline prototype | Lab API only; not production-ready |
| #5 | Audio CI diagnostic probe | Diagnostic instrumentation; no application audio changes |
| #6 | Organize latest uploaded documents | Merged into `main` on 2026-12-23; documentation/archive organization. The separately filed dev.1 HTML was a duplicate snapshot, not evidence of a distinct OneDrive modification. |
| #7 | Correct browser audio measurement | Test-only fix; CI run 51338176093 green, 25 browser tests |
| #8 | Architecture contracts and QA findings | Merged into `main` after reconciliation with PR #6; architecture contracts remain proposals, not implemented APIs |

The CI baseline for historical dev.3 and HIGTS dev.1 is separate evidence; it does not prove combined dev.4 integration.

## 2. Grok's independent PR #7 audit

**Verdict: positive, narrowly scoped.**

Grok confirmed:
- The PR7 diff changes only `workbench/higts-dev4/tests/ghi/test-browser-higts.js`.
- GTS Synth output is routed directly to `ac.destination`; the previous test measured the V2 bus, which is not the GTS Synth output.
- `I5.eng.analyser` is the appropriate GTS Synth tap; the V2 test measures its own bus after explicitly selecting V2 mode.
- CI run `51338176093` passed on the reviewed commit.
- The test demonstrates signal presence in the tested Chromium/CI setup, not sound quality, latency, glitch-free performance, long-run stability or physical hardware validation.
- A maximum-RMS window could theoretically pass on a transient/queued tail; a continuity metric would be stronger, but this is not a reason to reject the correction itself.

No change to the audio engine is justified by this audit.

## 3. Grok's independent PR #4 Event Pipeline audit

**Verdict: acceptable only as an isolated laboratory prototype; not acceptable for CORE/live/export integration yet.**

Findings:
- Filters run in stable priority/registration order and instances have separate filter lists.
- Input events are not protected against in-place mutation.
- `failOpen` returns the original `raw` reference after any filter error, but this is not safe if an earlier filter mutated that reference or a nested event.
- A transform-A / throw-B case loses A's valid transformation and returns raw; current tests do not cover this mid-chain case.
- No deep-equality oracle against historical `tickEvents` under cloned evolution state.
- The pipeline context is opaque and not a versioned snapshot.
- Future double-application risk exists if a consumer is connected while the historical GHI adapter still wraps `tickEvents`.
- No adequate contract yet for idempotence, unknown fields, full ordering/cardinality invariants or mutation.

Required before integration: isolated raw snapshot, explicit mutation policy, tested error semantics, versioned FilterContext, compatibility oracle, single GHI path and property/fuzz tests.

## 4. Grok's GHI algorithm audit

**Verdict: algorithmically disciplined and worth preserving; integration architecture needs work.**

Reproduced:
- Standalone GHI tests: 67/67; geometry self-tests: 14.
- GHI OFF / amount 0 no-op behavior.
- Pitch-only transformation on Acid/Lead; drum/timing/velocity/duration/accent invariants in tested cases.
- Deterministic behavior under fixed inputs.
- STABLE, TENSION, TRANSFORM and EXPLORE have distinct measured behavior.

Limits:
- It is local harmonic re-quantization/transformation, not a free melodic generator.
- Aesthetic quality is not proven by metrics.
- Singleton config/fault/cache and import-time installation prevent clean multi-instance use.
- `prev` and `note` are resolved independently; slide continuity needs dedicated tests.
- Lock, unknown-field fuzzing, tonal coverage and cache stress require more evidence.

Preserve the 67 tests as regression assets; do not rewrite the harmonic mathematics without a demonstrated defect and before/after evidence.

## 5. Claude's CORE/GHI implementation findings to preserve

Claude's read-only audit reported:
- `tickEvents()` is impure because `evoBar()` mutates playback evolution state `P` at measure boundaries; repeated same-tick calls can diverge.
- Pattern state `S` stayed unchanged in the reported test scenarios; do not generalize this beyond those scenarios.
- GHI OFF deep equality was reported over 32,768 ticks with evolution on/off when each path received independent state clones.
- GHI ON whitelist comparison reported zero violations across 82,616 events in the tested matrix.
- The adapter reads harmonic context from mutable `S` and uses singleton state; importing/installing twice can leave a second instance inert.
- The event pipeline prototype does not yet solve mutation, rollback, context or oracle requirements.

## 6. New mission for Grok — adversarial audit of CORE/GHI factory and contract

**Role:** independent auditor only. Read-only. Do not edit files, push commits, open/close PRs, change labels, merge or modify branches.

**Target source:** inspect the latest published state of branch `fix/dev4-ghi-audit-findings` (last observed SHA `b609dcc87b563062c2eec9e2c473116754d9f181`) and compare it with the current integration branch `integration/higts-dev3-ghi`. If Claude publishes a newer SHA or PR during the review, report the exact SHA actually audited and do not assume the newer code is included.

### Audit A — GHI factory and instance isolation
1. Does the proposed `createGhiFilter(config)` truly remove singleton config, global fault state, global cache and import-time patching?
2. Can two independent GHI instances run concurrently with different seed/root/scale/behavior/amount and produce independent outputs?
3. Is there a clean dispose/unregister path? Does importing the module have side effects?
4. Are cache ownership, bounds and eviction local and deterministic?
5. Does a failed filter disable only its own instance, without mutating raw events or affecting another instance?

### Audit B — explicit context
1. Does the filter receive a versioned, stable per-batch context?
2. Does it still read mutable globals `S`, `P`, UI state or hidden singleton settings?
3. Are seed, root, scale/structure, locks, style, behavior, amount, tick/bar/step and evolution state captured consistently?
4. What happens when context is missing, malformed or changes during a batch?

### Audit C — CORE compatibility and evolution
1. Verify the exact legacy `tickEvents()` mutation behavior and where `evoBar()` changes `P`.
2. Verify that compatibility comparisons clone `S`, `P` and `B` independently.
3. Test GHI OFF deep equality at measure boundaries, across styles/seeds, with evolution on and off.
4. Check repeated tick, seek, loop, stop/continue and non-monotonic tick semantics; distinguish legacy behavior from newly introduced behavior.

### Audit D — Event contract / pipeline
1. Does the new implementation protect the raw event batch from mutation?
2. Test transform-A followed by throw-B; does live fail-open return a truly intact original batch?
3. Are event count, order, timestamps/ticks, duration, velocity, accents, slides and unknown fields preserved?
4. Is there exactly one GHI application path, with no double wrapping or double transformation?
5. Is FilterContext explicit/versioned and actually passed by all consumers?
6. Is the API compatible with live audio, live MIDI, MIDI export and offline render without regenerating different musical events?

### Audit E — musical behavior
1. Confirm the Acid/Lead pitch-only whitelist and drum invariance.
2. Exercise locks, forced notes if present, all four behaviors, tonal structures and amount boundaries.
3. Test `prev`/note slide pairs and report interval distributions; do not assume a universal maximum interval.
4. Preserve algorithmic behavior unless a reproducible defect is found. Separate mathematical correctness from listening quality.

### Required deliverable
Return a structured report with:
- exact branch, SHA, base SHA and files inspected;
- commands, runtime and test results actually executed;
- **PASS / PASS WITH CONDITIONS / FAIL** for each audit section;
- findings ranked P0/P1/P2;
- reproducible minimal failing cases;
- missing tests and recommended acceptance gates;
- explicit list of claims that remain unproven.

Do not infer success from Claude's report. Reproduce independently where possible. If a test cannot be run, label it NOT RUN and explain why.

**Decision rule:** no CORE/GHI factory or Event Pipeline integration is accepted until P0 findings are closed and the compatibility/immutability/context tests pass. No merge is authorized by this mission.
