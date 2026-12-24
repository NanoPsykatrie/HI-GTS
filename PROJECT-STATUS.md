# HI-GTS — Project status

Last reviewed: 2026-12-24 (after PR #7 was merged into `integration/higts-dev3-ghi`). This is a conservative evidence ledger, not a declaration of production readiness.

## Component status

| Component | Current state | Evidence / limits |
|---|---|---|
| CORE | GTS V2.2 remains candidate compatibility baseline; V3/dev.3 and dev.4 workbench are under review | Historical dev.3 CI baseline is green; this does not prove combined dev.4 integration. `tickEvents()` mutates playback evolution state `P` at measure boundaries through `evoBar()`; do not call it pure. |
| HI-GTS / GHI | Mathematical core is worth preserving; adapter/factory integration is being hardened | Grok reproduced 67/67 standalone tests and 14 geometry self-tests. Claude reported OFF deep equality over 32,768 ticks and zero whitelist violations over 82,616 tested events. Singleton/import side effects and explicit context remain architecture priorities. |
| Event Pipeline | PR #4 is a lab prototype only | Grok found mutation/rollback, mid-chain failure, context, oracle and double-application gaps. Not accepted for CORE/live/export integration. |
| SYNTH | Experimental DSP and browser synth work | PR #7 (test-only browser measurement correction) is merged into `integration/higts-dev3-ghi`; it does not validate sound quality, latency, CPU, long-run stability or hardware. |
| PLUGIN | Architecture/specification stage | No native VST3/AU build or standalone product is established by this status. |
| QUALITY / documentation | Repository navigation, work queue and QA records are grouped in `00-START-HERE/`, `05-QUALITY/` and `90-ARCHIVES/audits/` | PRs #6, #8 and #9 are documentation-only merges. PR #10 is an open draft documenting source provenance and CORE/GHI status. |
| ARCHIVES | Historical snapshots preserved | No destructive cleanup or source-tree flattening authorized. |

## Recent validated findings

### PR #7 — browser audio measurement correction (merged into integration branch)
- PR #7 was merged into `integration/higts-dev3-ghi`, not `main`.
- Merge commit: `3221f2a6f39712ae3b6ab8d013f8777765ec0b20`; reviewed head: `f07fcfb2d9ee9f888e4e9cda4615fe642a4f3698`.
- The change is limited to `workbench/higts-dev4/tests/ghi/test-browser-higts.js` (+8 / -2); no engine source changed.
- Grok independently confirmed the original V2-bus measurement bias, the GTS Synth analyser tap, the separate V2 bus test, unchanged `0.02` RMS threshold and unchanged measurement windows.
- CI run `51338176093` succeeded on the PR head (25/25 browser tests reported). This is browser signal-presence evidence only, not product audio certification.

### Earlier PR #7 evidence (before merge)
- Test-only change: GTS Synth is measured at its actual synth analyser; V2 is measured on its own bus.
- CI run `51338176093` reported green, including 25 browser tests.
- Grok independently confirmed the measurement points and scope.
- Valid claim: signal presence was detected in the tested Chromium CI environment.
- Not proven: audio quality, continuity under load, latency, glitch-free performance, CPU, long-run stability, Safari/Firefox, Ableton or physical hardware.

### GHI algorithm audit
- Standalone suite: 67/67 reproduced by Grok.
- Geometry self-tests: 14.
- Four behavior modes are metrically distinct in the tested matrix.
- GHI is a local harmonic re-quantization/transformation layer, not a free melody generator.
- Musical quality still requires listening; slide continuity and several edge cases need dedicated tests.

### CORE / pipeline audit
- `tickEvents()` is stateful because evolution mutates `P`; compatibility comparisons must use independent cloned `S`, `P`, and `B`.
- PR #4 Event Pipeline remains isolated and non-production.
- The new architecture proposal is documented in [Architecture contracts V1](00-START-HERE/ARCHITECTURE-CONTRACTS-V1.md).

## Current priorities
1. Claude: finish the GHI factory/context/contract implementation on a dedicated branch and report exact SHA, tests and remaining gaps.
2. Grok: independently audit the latest published factory/CORE/GHI branch read-only using [the audit mission](90-ARCHIVES/audits/QA-AND-GROK-MISSION-2026-12-23.md).
3. PR #7 is merged only into the integration branch; keep its evidence scope narrow and do not infer product audio readiness from it.
4. Keep PR #4 isolated until immutability, rollback, context, compatibility oracle and single-GHI-path gates pass.
5. Establish common finalized event batches for live audio, MIDI, MIDI export and offline rendering.
6. Only then stabilize SYNTH interfaces and begin native plugin implementation.

## Pull request policy
All open PRs remain proposals until reviewed. PR #7 is merged into its base integration branch only; it is not in `main`. A green CI job is necessary but not sufficient. No PR is authorized to merge by this status document. The project owner decides merges and baseline promotion.

## Evidence vocabulary
Use: proposed, implemented, unit-tested, integration-tested, browser-tested, listened, hardware-validated, simulated. Never conflate these levels.
