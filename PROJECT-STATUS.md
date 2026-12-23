# HI-GTS — Project status

**Last reviewed:** 2026-12-23  
**Main reviewed:** `69ef215d1bc72fcda668857e08f9f26c2cfe8047`  
This is a conservative evidence ledger, not a declaration of production readiness.

## Component status

| Component | Current state | Evidence / limits |
|---|---|---|
| CORE V2.2 | Compatibility candidate; not newly promoted as sole canonical source | `tools/inventory/V2.2-reference-manifest.json` records a source archive SHA-256 and per-file hashes, but the exact candidate archive is not separately tracked as a file in current main. Reproduction from the exact source package remains a gate. |
| CORE V3 | Preserved dev.3 snapshot; workbench copy used in DEV.4 | Source provenance is documented. The DEV.4 workbench modifies the V3 core seam and build; it is not an untouched dev.3 package. |
| HI-GTS / GHI | dev.1 mathematical core preserved; DEV.4 adapter is experimental | Standalone algorithm tests are useful evidence. The DEV.4 adapter remains singleton/global: load-time filter install, global fault callback, module-level memo cache. Per-instance isolation is not implemented. |
| DEV.4 integration | Experimental combined candidate | `workbench/higts-dev4/` on `integration/higts-dev3-ghi`, head `811ebbae8e0d914851bfef4a313d20c0928bd0d5`. Latest known combined run `51238067216` failed. Not promoted. |
| Event Pipeline | PR #4 is a lab prototype only | Mutation/rollback, mid-chain failure, context, oracle and double-application gaps remain; not accepted for live/export integration. |
| SYNTH | Experimental DSP and browser synth work | PR #7 fixes an audio-test measurement-point error; it does not validate sound quality, latency, CPU, long-run stability or hardware. |
| PLUGIN | Architecture/specification stage | No native VST3/AU build or standalone product is established. |
| ARCHIVES | Historical snapshots preserved | No destructive cleanup or source-tree flattening authorized. |

## Source map

See [Source-of-truth map](00-START-HERE/SOURCE-OF-TRUTH-MAP.md) for preserved origins, workbench provenance, exact branch state and promotion gates.

Important distinctions:
- V2.2 is a compatibility candidate; its manifest is not a substitute for the exact source package.
- dev.3 is the preserved V3 provenance source.
- dev.1 is the preserved GHI provenance source.
- DEV.4 is the experimental combination of dev.3 CORE/MIDI/transport/browser synth and dev.1 GHI core/adapter/UI. It is not a release.

## Confirmed DEV.4 architecture findings

- `build.js` includes GHI core and adapter in the portable bundle; there is no separate CORE-only build target.
- `ghi-adapter.js` creates a singleton `GTS3.ghi`, stores module-level configuration, overwrites `GTS3.onFault` and installs the global tick filter at load time.
- `core3.js` captures the original global `tickEvents` and replaces it with a wrapper.
- `ghi-core.js` holds a module-level memo cache.
- `createGhiFilter()` and `ghi-filter.js` are absent from the inspected published branches. Do not assign a collaborator to finish them as though they already exist.
- Existing OFF identity and ON pitch-only tests do not prove side-effect-free import, multiple independent runtimes or instance-scoped cache/fault/disposal.

## CI evidence

- DEV.4 integration commit `811ebbae8e0d914851bfef4a313d20c0928bd0d5`: run [51238067216](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51238067216) failed in the combined regression-suite step.
- Architecture/audit branch commit `4d370eeda06e0be82d4862273956fcb37e2af6d6`: run [51238064589](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51238064589) failed.
- PR #7's separate test-only success remains limited to signal measurement at the selected analyser node; it does not change the DEV.4 integration verdict.

## Other validated findings

### GHI algorithm audit
- Standalone suite: 67/67 reproduced by Grok.
- Geometry self-tests: 14.
- Four behavior modes are metrically distinct in the tested matrix.
- GHI is a local harmonic re-quantization/transformation layer, not a free melody generator.
- Musical quality still requires listening; slide continuity and edge cases need dedicated tests.

### CORE / pipeline audit
- `tickEvents()` is stateful because evolution mutates `P`; compatibility comparisons must use independent cloned state.
- PR #4 Event Pipeline remains isolated and non-production.

## Current priorities

1. Reproduce and diagnose the DEV.4 integration CI failure on exact SHA.
2. Define the raw-event and filter contracts.
3. Implement a new side-effect-free, per-instance GHI filter factory with isolation/disposal tests; do not assume the unpublished `createGhiFilter` exists.
4. Integrate through an explicit pipeline while preserving the raw CORE oracle.
5. Re-run historical, integration, browser and deterministic-build suites.
6. Keep listening, Live 12 and hardware validation as separate gates.
7. Stabilize SYNTH interfaces only after CORE/GHI contracts are accepted.

## Pull request policy

All open PRs remain proposals until reviewed. A green CI job is necessary but not sufficient. No PR is authorized to merge by this status document. The project owner decides merges and baseline promotion.

## Evidence vocabulary

Use: proposed, implemented, unit-tested, integration-tested, browser-tested, listened, hardware-validated, simulated. Never conflate these levels.
