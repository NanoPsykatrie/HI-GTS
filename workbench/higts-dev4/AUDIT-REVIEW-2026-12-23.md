# HI-GTS dev.4 — independent audit review

Date: 2026-12-23  
Reviewed report: independent read-only audit of `integration/higts-dev3-ghi`  
Review scope: verify claims against GitHub source and CI evidence; distinguish confirmed findings from recommendations.

## Executive result

The audit is useful and correctly identifies the two main architectural concerns: the global `tickEvents` wrapper and the fact that GHI is always bundled into the portable engine. The report also found two concrete maintenance issues: a stale persistence comment and a GHI test that still assumes the separate synth5 DSP file exists in this workbench.

One provenance criticism is not supported by a valid hash comparison: Git blob IDs in `SOURCE-PROVENANCE.md` are SHA-1 object IDs, not SHA-256 file digests. The unchanged copied files were compared directly using GitHub blob IDs against their source snapshots; they matched exactly.

## Finding-by-finding review

| Audit item | Independent assessment | Action |
|---|---|---|
| P1 — GHI test reads missing `synth5-core.js` | **Confirmed.** The dev.4 runtime intentionally retains dev.3 Web Audio synth and keeps dev.1 pure-DSP synth5 separate. F6 tested the wrong runtime assumption. | Test changed to assert the intended runtime boundary instead of requiring a file that is not part of this workbench. |
| P2 — global `tickEvents` monkey-patch | **Confirmed.** `core3.js` replaces a V2 global once and captures the raw function. It currently works for this single-instance browser candidate, but it is a poor contract for embedding, multiple instances and hot reload. | Not changed in this patch. Keep as an explicit pre-plugin architecture task. |
| P3 — stale GHI persistence comment | **Confirmed.** `serialize.js` stores `S.v3ghi`; project import sanitizes it; V2 export deliberately removes it. | Header comment corrected. |
| P4 — provenance mismatch | **Not demonstrated.** Comparing SHA-256 file hashes with Git blob IDs is comparing different hash constructions. Direct Git blob SHA comparison against the parent snapshots confirms the listed unchanged copies. | Provenance document now explains the hash type and records current workbench blobs for patched files. |
| P5 — GHI always included in portable bundle | **Confirmed.** The build's V3 source list always includes GHI core and adapter. The adapter installs its event filter during load, even when GHI is OFF. | No runtime change yet. Separate core-only and core+GHI build targets remain a build-system task. |
| P6 — 24-entry memo clear | **Plausible performance risk, not a demonstrated defect.** No long-run benchmark was supplied. | Keep as a profiling item; do not optimize speculatively. |
| P7 — browser / hardware tests not reproduced | **Partly superseded by CI evidence.** The audit environment did not have Playwright. GitHub Actions did install Chromium and execute the browser suite. The first combined run exposed six failures in the HIGTS browser test, in addition to the F6 failure. No Live 12 or physical MIDI hardware validation has been performed. | Re-run the complete suite after the minimal fixes; keep DAW/hardware validation as a separate gate. |
| P8 — plugin readiness of event seam | **Confirmed architectural debt; same root cause as P2.** Portability tests alone do not make a mutable global wrapper suitable for a native plugin host. | Design an explicit event-filter pipeline before plugin embedding. |

## Additional issue found during review: GHI autosave

The GHI panel copied its live settings into `S.v3ghi` during its periodic UI sync, but that path did not call the app's `changed()` persistence function. As a result, manual JSON export could include GHI settings while automatic `localStorage` project save could lag or omit the latest GHI change.

A minimal correction now calls `changed()` when the GHI settings are copied into or removed from the project state. A Chromium browser assertion has been added to check the persisted `pgl1` project, not just the in-memory state.

## CI evidence

- Initial combined run: `51228841589` — failed. Core/V2/V3, MIDI, transport and most browser suites passed; GHI integration failed on the obsolete synth5 file expectation; HIGTS browser test reported 6 failures out of 20.
- A patch set was applied on the integration branch for P1, P3 and the autosave issue. The test runner was also adjusted to print detailed output when a test fails.
- The follow-up combined run is the authority for whether these corrections work. Until it completes successfully, dev.4 remains experimental and must not be promoted.

## Architecture recommendation

Keep the component split:
- CORE: V2/V3 generation, transport and MIDI.
- HI-GTS: pure GHI core plus an adapter that knows project state and musical events.
- SYNTH: browser Web Audio and portable pure-DSP research remain distinct implementations until deliberately unified.
- PLUGIN: native host integration requires a host-independent event pipeline and a defined DSP interface.
- ARCHIVES: preserve all historical snapshots.

Before native plugin work, replace the monkey-patch with an explicit pipeline, conceptually:

`raw tick events → ordered optional event filters (GHI) → final events`

The live sequencer, MIDI export and any plugin host should call the same explicit pipeline. The V2 baseline should remain callable unchanged so that GHI OFF can continue to be tested for exact identity.

## Promotion rule

No merge or release promotion until the follow-up CI is green, code review is complete, and separate listening / Live 12 / real MIDI hardware checks have been recorded. A green automated suite is not proof of musical quality or hardware behavior.

## Follow-up — GHI filter branch (2026-12-23, `core/ghi-filter-2026-12-23`)

This section records what changed after the review above; the original findings above are left as historical record.

- **P2 — partially addressed.** `GTS3.createGhiFilter` (`src/v3/ghi-filter.js`) provides per-instance configuration, progression
  cache, fault state and lifecycle, with no DOM access, no import-time side effect and no `tickEvents` patching in the filter.
  `ghi-adapter.js` delegates to such an instance and keeps a single compatibility gateway on `tickEvents` for the UI,
  serialization, live/export consumers and historical tests. Because those consumers are not migrated yet, the global wrapper
  is still installed by the adapter; P2 is **not closed**.
- **P5 — still open.** GHI remains bundled in `dist/gts3-engine.js`. Separate core-only / core+GHI build targets are still to do.
- **P6 — cache is now instance-owned, threshold unchanged.** Each filter instance has its own `Map`; the historical default
  cache remains for direct `GTS3.GHI.context()` calls. The 24-entry eviction threshold is unchanged and no benchmark was run;
  keep as a profiling item.
- **New evidence (Node VM, no DOM):** `tests/v3/test-ghi-contract.js` and `tests/ghi/test-ghi.js`; see
  `02-HI-GTS/GHI-FILTER-CONTRACT-2026-12-23.md` for the contract and the explicit non-goals.
- **Still not validated:** live/offline consumers still call `tickEvents` / `renderEvents`; the pipeline is not yet on the
  product path; browser/live-audio/listening/Live 12/hardware validation remains separate.
