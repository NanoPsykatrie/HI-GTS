# HI-GTS — Collaboration work queue

**Last updated:** 2026-12-24  
**Purpose:** one shared hand-off point for Claude, OpenCode, Grok and project coordination.  
**Status rule:** this page tracks assignments and evidence; it does not certify code. Merge decisions remain with the project owner.

## Document references

- [Architecture contracts V1 — proposal](ARCHITECTURE-CONTRACTS-V1.md)
- [QA findings and Grok's next audit mission](../90-ARCHIVES/audits/QA-AND-GROK-MISSION-2026-12-23.md)
- [Quality and release evidence](../05-QUALITY/README.md)

## 1. Roles

| Collaborator | Responsibility | Boundary |
|---|---|---|
| Project owner | Musical direction, priorities and final acceptance | Owns release and merge decisions |
| ChatGPT | Architecture, repository organization, cross-review and QA coordination | Does not overwrite concurrent agent work; no merge without owner approval |
| Claude | Primary implementation and integration | Must report exact branch, commit SHA, diff and reproducible test commands |
| OpenCode | Build-mode implementation and test execution for assigned tasks | Work on a dedicated branch; preserve Claude's unpushed/local work; no merge |
| Grok | Independent adversarial audit | Read-only; audit exact SHAs and attempt to falsify claims |

## 2. Active work

### CORE/GHI hardening — highest priority

| Agent | Assignment | Current status | Required hand-off |
|---|---|---|---|
| Claude | Preserve and publish the existing `createGhiFilter()` / `ghi-filter.js` prototype on a dedicated branch; document its contract and test evidence | **Awaiting publication; Claude reported local prototype and 23/23 contract tests, not yet independently verified** | Branch + full SHA, files, diff, exact 23 test names/commands, CI results, limitations; no merge |
| OpenCode | Execute the CORE/GHI hardening mission in Build mode, beginning with a read-only inspection; make minimal fixes on a dedicated branch | **Assigned; implementation evidence not yet received** | Same evidence package, plus draft PR; do not merge |
| Grok | Audit the published GHI factory prototype when Claude publishes it; independently verify per-instance isolation, import purity, OFF identity and integration safety | **Previous audits complete; factory audit waiting for exact branch/SHA** | Read-only report with file/symbol/test evidence, exact commands and verdict; do not modify or merge |

### Mandatory CORE/GHI acceptance gates

- `createGhiFilter(config)` creates independent instances; configuration, caches and disposal are instance-scoped.
- Importing GHI has no hidden global initialization, `tickEvents` patch or global fault-handler overwrite.
- Build and browser loader include the modules in an explicit, verified order.
- GHI OFF / amount 0 preserves the raw legacy result exactly, including evolution and clone-related data.
- GHI ON changes only permitted pitch fields on eligible Acid/Lead events; timing, event order/count, duration, velocity, accents, slides and drums remain unchanged.
- No double GHI pass across live playback, MIDI or export.
- Filter failure cannot contaminate the raw batch or another instance.
- Tests are replayed against the exact audited SHA; CI status is correlated to that SHA.
- The final built HTML is inspected/tested, not only isolated Node modules.

No CORE/GHI result is accepted solely from a test-count summary or an agent's verbal claim.

## 3. Pull request map

Status snapshot: 2026-12-24, after PR #7 merged into the integration branch. PR #10 remains an open documentation draft; re-check live GitHub status before acting.

| PR | Topic | Review / next action |
|---|---|---|
| [#1](https://github.com/NanoPsykatrie/HI-GTS/pull/1) | Component inventory and historical CI baseline | Documentation reference; preserve as evidence, review for accuracy |
| [#2](https://github.com/NanoPsykatrie/HI-GTS/pull/2) | DEV.3 CORE + dev.1 GHI workbench integration | Do not treat as release; requires full integrated review and CI |
| [#3](https://github.com/NanoPsykatrie/HI-GTS/pull/3) | CORE/GHI architecture audit | Documentation-only; reconcile findings with later implementation |
| [#4](https://github.com/NanoPsykatrie/HI-GTS/pull/4) | Event Pipeline foundation | Prototype only; not yet the production path for live/MIDI/export |
| [#5](https://github.com/NanoPsykatrie/HI-GTS/pull/5) | Live Chromium audio CI diagnostics | Diagnostic-only; inspect logs before drawing audio conclusions |
| [#6](https://github.com/NanoPsykatrie/HI-GTS/pull/6) | Latest document organization and QUALITY area | **Merged into `main`**; documentation/archive changes only, no application source change |
| [#7](https://github.com/NanoPsykatrie/HI-GTS/pull/7) | Browser audio measurement-point correction | **Merged into `integration/higts-dev3-ghi`** (merge commit `3221f2a6`); test-only; green CI proves signal presence at selected nodes, not listening quality |
| [#8](https://github.com/NanoPsykatrie/HI-GTS/pull/8) | Architecture contracts and QA findings | **Merged into `main`** after reconciliation with PR #6; architecture contracts remain proposals, not implemented APIs |

### Safe PR sequencing

1. PR #6 was merged first as the document-organization foundation.
2. PR #8 was reconciled on top of that exact `main` state and then merged separately. Its architecture contract, QA report, status and decision-log contributions are retained alongside the PR #6 navigation, work queue and QUALITY material.
3. The architecture contract and decision entry remain proposals; merging their documentation did not approve or implement those APIs.
4. PR #7 is merged into the integration branch only; review remaining technical PRs #2, #4 and #5 on their own evidence.
5. Keep all technical changes separate from documentation cleanup where practical.

PRs #6 and #8 were merged sequentially, not concurrently. PR #7 was separately merged into its base integration branch after independent audit. None of these merges promotes DEV.4 to `main` or approves another technical PR.

## 4. Test-build evidence and user validation

- TEST BUILD 2 ZIP SHA-256: `15de35b39b3786929797bf3bf91fbfb5bd7f28d2d8564865f1f6305f2dc3569d`.
- Grok independently checked the ZIP identity and 19/19 manifest entries; its verdict was **PASS WITH CONDITIONS** for controlled testing, not production certification.
- The project owner tested TEST BUILD 2 on Windows 11: double-click launch, PowerShell fallback (Node.js unavailable), browser opening and application loading all worked.
- This confirms that specific launcher path on that machine. Node.js launch, physical window-close cleanup, real MIDI hardware, DAW sync and audio-quality/listening validation remain separate checks.
- The earlier MPC X noise/grit report was corrected by the owner: it was a local MIDI setting and is resolved. It is not an established product defect.

## 5. Component roadmap after CORE/GHI

1. Stabilize and validate CORE/GHI contracts and integration.
2. Select and harden the pure-DSP SYNTH architecture; keep specialized engines where musically appropriate.
3. Restore and validate per-track sound controls, modulation, mixer and effects.
4. Define the shared real-time/offline DSP boundary.
5. Progress VST3 and standalone only after CORE and DSP interfaces are stable.
6. Revisit UI skins and broader UX once the engine contracts are dependable.

## 6. Repository safety rules

- Never rewrite `main` history or delete historical packages to make the tree look cleaner.
- Do not move source folders until their relative paths, build scripts and test harness dependencies are mapped.
- Every implementation hand-off identifies branch, full commit SHA, changed files, commands, results and limitations.
- Separate unit tests, integration tests, browser tests, listening tests, DAW tests and hardware validation.
- A CI pass is valid only for the exact commit/build it ran against.
- Preserve parallel agent work. Avoid concurrent edits to the same files.
- Keep PRs focused and draft until review is complete.
- The project owner retains final acceptance and merge authority.
