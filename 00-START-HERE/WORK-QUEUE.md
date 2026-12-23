# HI-GTS — Collaboration work queue

**Last updated:** 2026-12-23  
**Main reviewed:** `69ef215d1bc72fcda668857e08f9f26c2cfe8047`  
**Purpose:** shared hand-off point for project owner, ChatGPT, Claude, OpenCode and Grok.  
**Status rule:** assignments and evidence are tracked here; this page does not certify code. Merge and baseline decisions remain with the project owner.

## Document references

- [Source-of-truth map](SOURCE-OF-TRUTH-MAP.md) — preserved CORE/GHI origins, current workbench and promotion gates.
- [Architecture contracts V1 — proposal](ARCHITECTURE-CONTRACTS-V1.md)
- [QA findings and Grok's audit mission](../90-ARCHIVES/audits/QA-AND-GROK-MISSION-2026-12-23.md)
- [Quality and release evidence](../05-QUALITY/README.md)

## 1. Roles

| Collaborator | Responsibility | Boundary |
|---|---|---|
| Project owner | Musical direction, priorities and final acceptance | Owns release and merge decisions |
| ChatGPT | Architecture, repository organization, cross-review and QA coordination | No overwrite of concurrent agent work; no merge without owner approval |
| Claude | Primary implementation and integration | Small scoped tasks; exact branch, SHA, diff, tests and limitations required |
| OpenCode | Build-mode implementation and test execution | Dedicated branch; preserve other agents' work; no merge |
| Grok | Independent adversarial audit | Read-only; audit exact SHAs and attempt to falsify claims |

## 2. Current CORE/GHI situation

### Findings confirmed by source inspection

- The current published DEV.4 integration candidate is `workbench/higts-dev4/` on `integration/higts-dev3-ghi`, head `811ebbae8e0d914851bfef4a313d20c0928bd0d5`.
- Its source provenance is documented in `workbench/higts-dev4/SOURCE-PROVENANCE.md`.
- `createGhiFilter()` and `ghi-filter.js` do **not** exist in the inspected published branches. They are proposed target names, not an available unfinished implementation.
- The current DEV.4 adapter is a singleton, installs a global `tickEvents` wrapper at load time, overwrites `GTS3.onFault`, and uses a module-level GHI cache. This is a demonstrated architectural limitation for multi-instance/plugin use.
- The combined integration CI run `51238067216` on `811ebba` failed. DEV.4 is experimental and not promoted.

### Active assignments

| Agent | Assignment | Current status | Required hand-off |
|---|---|---|---|
| Claude | **No pending instruction to finish `createGhiFilter()`.** When available, ask for a short read-only review of the source map and a proposed small implementation plan for a side-effect-free, per-instance GHI filter factory. Do not code until the plan and exact API are agreed. | Waiting; previous task was blocked because the named code was not published in the available environment. | Findings against exact branch/SHA; identify reusable code, new files, migration risk and tests. |
| OpenCode | Continue the assigned CORE/GHI hardening only on a dedicated branch after checking the latest integration head. First reproduce the current CI failure; then implement the smallest independently testable step toward an explicit event-filter pipeline and per-instance GHI. | Assigned; no accepted implementation evidence recorded here. | Branch + SHA, changed files, commands/logs, CI run IDs, limitations; draft PR only. |
| Grok | Independently audit the exact OpenCode SHA after implementation is available. | Waiting for implementation SHA and CI evidence. | Finding-by-finding verdict with file/symbol/test evidence; PASS / PASS WITH CONDITIONS / FAIL. |
| ChatGPT | Maintain source map, inspect integration architecture, coordinate QA and keep documentation consistent. | Source map and branch review in progress. | Exact evidence and non-destructive documentation updates. |

## 3. Mandatory CORE/GHI acceptance gates

- A factory such as `createGhiFilter(config)` creates independent instances; config, caches, faults and disposal are instance-scoped.
- Importing GHI has no hidden global initialization, `tickEvents` patch or global fault-handler overwrite.
- CORE exposes a stable raw event source; optional filters are applied through an explicit, ordered, versioned pipeline.
- GHI OFF / amount 0 preserves raw legacy output exactly, including evolution and clone-related data.
- GHI ON changes only permitted pitch fields on eligible Acid/Lead events; timing, event order/count, duration, velocity, accents, slides and drums remain unchanged.
- No double GHI pass across live playback, MIDI or export.
- Filter failure cannot contaminate the raw batch or another instance.
- Tests run against the exact audited SHA; CI status is correlated to that SHA.
- The final built HTML is inspected/tested, not only isolated Node modules.

No result is accepted solely from a test-count summary or an agent's verbal claim.

## 4. Pull request map

Live status must be rechecked before action.

| PR | Topic | Current handling |
|---|---|---|
| #1 | Component inventory / historical CI baseline | Open draft; documentation evidence |
| #2 | DEV.3 CORE + dev.1 GHI workbench | Open draft; experimental candidate; latest known integrated CI failed |
| #3 | CORE/GHI architecture audit | Open draft; docs/workflow only, based on integration branch |
| #4 | Event Pipeline foundation | Open draft; lab prototype only |
| #5 | Live Chromium audio CI diagnostics | Open draft; diagnostic-only |
| #6 | Document organization / QUALITY | Merged |
| #7 | Browser audio measurement-point correction | Open draft; test-only; green signal check is not audio-quality validation |
| #8 | Architecture contracts / QA findings | Merged |
| #9 | Documentation closeout after #6/#8 | Merged |

Merging documentation PRs #6/#8/#9 did not approve any runtime API or technical PR.

## 5. Safe sequence

1. Reproduce and diagnose the current DEV.4 integration CI failure on its exact SHA.
2. Agree the raw-event and filter contracts before implementing a new GHI factory.
3. Build the factory in isolation with multi-instance, cache, fault, import-side-effect and disposal tests.
4. Integrate it behind an explicit pipeline while retaining the legacy raw path as oracle.
5. Re-run historical, integration, browser and deterministic-build suites.
6. Perform listening, Ableton Live 12 and real MIDI hardware checks separately.
7. Only then decide whether to promote DEV.4 or establish a new canonical source tree.
8. After CORE/GHI stabilizes, resume SYNTH, mixer/modulation/FX and plugin work.

## 6. Repository safety rules

- Never rewrite `main` history or delete historical packages to make the tree look cleaner.
- Do not move source folders until relative paths, build scripts, examples and test dependencies are mapped.
- Do not copy a workbench patch back into a historical parent snapshot.
- Every implementation hand-off identifies branch, full SHA, changed files, commands, results and limitations.
- Separate unit, integration, browser, listening, DAW and hardware validation.
- A CI pass is valid only for the exact commit/build it ran against.
- Preserve parallel agent work; avoid concurrent edits to the same files.
- Keep PRs focused and draft until review is complete.
- The project owner retains final acceptance and merge authority.
