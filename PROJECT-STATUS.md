# HI-GTS — Project status

Last reviewed: 2026-12-27 (convergence update). This is a conservative evidence ledger, not a declaration of production readiness.

## Current playable-build entry

**Current test candidate (not a release and not a promoted baseline):** PR #75 head
`14ad8871b75ff3642a0f3d9e838fd66e7bc057e4`, branch
`fix/dual-acid-grid-sync-evo-lock-2026-12-27`, stacked on PR #74 head
`04a200f3d8a63231965afa401e48de31aaa210c2`.

- Workbench: `workbench/higts-dev4/`
- Browser entry: `workbench/higts-dev4/index.html` (generated; rebuild from source first).
- Start instructions and requirements: `workbench/higts-dev4/README.md`.
- Local test evidence reported in PR #75: two complete runs passed; a further run was interrupted; the recorded full result is **53 passed / 1 failed**, with the single failure in the inherited `v2-intact` guard for `src/ui2.js`.
- PR #75 exact-SHA GitHub Actions run #144 (ID `52178239713`, event `push`, associated with PR #75) is verified: overall **FAIL** on the single `v2-intact` `src/ui2.js` marker-guard failure. `v3-browser-dual-acid` passed 13/13; new `v3-browser-dual-grid` passed; all other listed suites passed. Artifact upload skipped.
- PR #74 CI run #143 (run ID `52175980884`) on SHA `04a200f...`: targeted Dual Acid browser suite 13/13 passed; overall workflow failed on the same `ui2.js` marker guard.
- This is the clearest current source candidate for controlled browser/studio testing, **not a green release build**. No audio listening/measurement, physical MIDI, DAW or hardware validation is claimed.
- To test, check out the PR #75 branch (which includes #74), run `node build.js` from `workbench/higts-dev4/`, then `node serve.js` and open the local address printed by the server. Run `bash tests/run-all.sh` from that directory where Bash is available. Preserve the exact checked-out SHA in any test report.

See [CURRENT-BUILD-CANDIDATE.md](00-START-HERE/CURRENT-BUILD-CANDIDATE.md) for the full hand-off and limitations.

## Component status

| Component | Current state | Evidence / limits |
|---|---|---|
| CORE / V2.2 | Compatibility preservation remains mandatory | PR #74/#75 inherit a red `v2-intact` marker guard for `src/ui2.js`. Do not claim full V2.2 preservation until the correct baseline/marker contract is resolved and required CI is green. |
| Dual Acid | Pattern-link correction proposed in PR #75; SA3 RAF invalidation in PR #74 | Exact-SHA run #144: Dual Acid browser 13/13 and grid-sync browser suite passed; full workflow remains red only on the `ui2.js` marker guard. Save/reload, Evolution behavior and studio/audio/MIDI remain unaccepted. |
| Preview / Acid controls | Separate V2 audio engine and V3 preview routing proposed in PR #72 | PR #72 head is `10465554fe23c3d3f9fb63769dd72c542aaf3961`; its own validation status must be checked against the exact run before acceptance. |
| HI-GTS / GHI | Algorithmic core and integration work exist across prior branches | Do not infer the current candidate has full GHI production acceptance from historical tests. |
| Event Pipeline / instrument runtime | Experimental architecture and runtime branches remain separate | Not evidence of a complete live scheduler path unless the exact branch and integration tests demonstrate it. |
| SYNTH | Experimental browser audio engine | No audio-quality, latency, CPU, long-run stability or hardware claim. |
| PLUGIN | Architecture/specification stage | No native VST3/AU build established. |
| DrumKit | Factory/routing/persistence work remains a separate workstream | Not on the immediate convergence critical path until Dual Acid and project save/reload are stable. |
| QUALITY | Regression and release evidence are being consolidated | QUICK is local/dev only; FULL browser-enabled CI is the technical PR gate; RELEASE additionally requires identified build artifact and human studio/audio/MIDI validation. |
| ARCHIVES | Historical snapshots preserved | No destructive cleanup or source-tree flattening authorized. |

## Current priorities

1. Establish one reproducible current build candidate and its exact source SHA/launch path.
2. Resolve the inherited `ui2.js` V2 marker-guard failure against the exact intended V2.2 baseline; do not mask or relabel the line merely to make CI green.
3. Review PR #74 and #75 as a stack; obtain a GitHub Actions result for #75 on its exact head.
4. Validate Dual Acid linked/unlinked pattern behavior, save/reload, and Evolution interaction in the browser.
5. Keep project persistence and MIDI lifecycle work only where they block the current usable chain.
6. Stop opening broad research workstreams until the current candidate is reproducible and studio-testable.

## Pull request policy

PR #74 and #75 remain Draft/open. PR #75 is stacked on #74. Neither is merged or accepted as a baseline. No PR is authorized to merge by this status document. The project owner decides merges and baseline promotion.

## Evidence vocabulary

Use: proposed, implemented, unit-tested, integration-tested, browser-tested, listened, hardware-validated, simulated, and reported. Never conflate these levels. A CI pass is valid only for the exact commit/build it ran against.
