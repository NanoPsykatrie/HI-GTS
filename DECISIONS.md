# Decision log

Record decisions that affect architecture, compatibility, scope or the canonical source of truth.

## Template

### YYYY-MM-DD — Short decision title
- **Status:** proposed / accepted / superseded
- **Decision owner:**
- **Context:**
- **Decision:**
- **Alternatives considered:**
- **Consequences:**
- **Evidence / tests:**
- **Related files / PRs:**


### 2026-12-23 — CORE event pipeline before multi-instance GHI
- **Status:** proposed for implementation on an isolated architecture branch
- **Decision owner:** project owner, pending review
- **Context:** Independent Grok architecture audit and ChatGPT source review found that the current GHI adapter patches the global V2 `tickEvents` function at module load and holds a singleton configuration/fault path. The current GHI OFF output identity is tested, but the integration is not a clean multi-instance architecture.
- **Decision:** Prioritize an explicit raw-event → optional ordered filters → consumers pipeline (A), then introduce per-runtime state and GHI instances. Preserve the current global `tickEvents` behavior as a compatibility shim/oracle until all equivalence tests pass. Do not begin native plugin framework work yet.
- **Alternatives considered:** Prove a new DSP backend first (B); rejected as the immediate next step because it would bind the audio host to a CORE whose event/filter boundary is still global.
- **Consequences:** No change to historical snapshots. Implement in a feature branch with strict identity and pitch-only tests; only then migrate live scheduling/export consumers.
- **Evidence / tests:** `01-CORE/CORE-ARCHITECTURE-AUDIT-2026-12-23.md`; `02-HI-GTS/GHI-ARCHITECTURE-AUDIT-2026-12-23.md`; CI run 51231729847 currently fails six live-audio amplitude assertions in the browser test while the other listed suites pass.
- **Related files / PRs:** `workbench/higts-dev4/src/v3/core3.js`, `workbench/higts-dev4/src/v3/ghi-adapter.js`, `workbench/higts-dev4/src/engine.js`, `workbench/higts-dev4/src/audio.js`, PR #2.

### 2026-12-23 — GHI independent filter factory on an isolated branch
- **Status:** implemented and tested on isolated branch `core/ghi-filter-2026-12-23`; **pending review and merge, not adopted for `main`**
- **Decision owner:** project owner (mission instruction); review pending
- **Context:** The first entry and the architecture audits identified the module-load global `tickEvents` wrapper and singleton GHI configuration/cache/fault state as blockers for multi-instance use and plugin embedding. The additive Event Pipeline (`core/event-pipeline-foundation-2026-12-23`) already existed, without a GHI filter usable per instance.
- **Decision:** Add `GTS3.createGhiFilter(config, options)` in `src/v3/ghi-filter.js` as an independent, deterministic, DOM-free filter with per-instance configuration, progression cache (`Map`), fault state and disposal. Load it before `ghi-adapter.js` in `build.js` and `tests/v3/load.js`. Make the progression cache injectable in `ghi-core.js` while keeping the historical default cache and harmonic math unchanged. Refactor `ghi-adapter.js` to delegate to one filter instance while retaining the legacy `GTS3.ghi` API and a single compatibility gateway on `tickEvents` for un-migrated consumers. Integrate the filter with `GTS3.events` by contract test, without migrating live/export consumers in this step.
- **Alternatives considered:** (a) keep the global symmetric singleton and only add tests — rejected, does not provide instance isolation; (b) rewrite the GHI harmonic algorithm — rejected, unnecessary risk to musical behavior; (c) migrate audio/MIDI/export consumers to `GTS3.events` in the same step — deferred to keep this change reviewable and preserve the legacy compatibility oracle.
- **Consequences:** GHI can be instantiated multiple times without shared config/cache/fault. `ghi-filter.js` has no import side effect and no global patch. The historical `tickEvents` patch remains installed by the compatibility adapter, so audit finding P2 is only partially closed; GHI is still bundled in the portable build (P5 open). Whitelist changes are limited to `note`/`prev` on Acid/Lead; GHI OFF returns the original array by identity. No historical branch or snapshot is modified; no merge is performed.
- **Evidence / tests:** `workbench/higts-dev4/tests/v3/test-ghi-contract.js` (49 assertions, Node VM without DOM); `workbench/higts-dev4/tests/ghi/test-ghi.js` (67 historical assertions, now cwd-independent); `workbench/higts-dev4/tests/v3/test-event-pipeline.js`; full `tests/run-all.sh` and branch CI run reported in the PR. Not established: live/export routing, browser validation dedicated to the factory, listening, Live 12, hardware MIDI.
- **Related files / PRs:** `workbench/higts-dev4/src/v3/ghi-core.js`, `workbench/higts-dev4/src/v3/ghi-filter.js`, `workbench/higts-dev4/src/v3/ghi-adapter.js`, `workbench/higts-dev4/build.js`, `workbench/higts-dev4/tests/v3/load.js`, `workbench/higts-dev4/tests/v3/test-ghi-contract.js`, `workbench/higts-dev4/tests/ghi/test-ghi.js`, `workbench/higts-dev4/tests/run-all.sh`, `.github/workflows/higts-dev4.yml`; draft PR from `core/ghi-filter-2026-12-23` to `core/event-pipeline-foundation-2026-12-23`.
