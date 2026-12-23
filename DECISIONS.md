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
