# HI-GTS — Project status

Last organization update: 2026-12-23.

This file is a navigation and confidence summary, not a substitute for executable test reports.

| Component | Current evidence in repository | Confidence / status |
|---|---|---|
| CORE | GTS V2.2 candidate, V3 snapshots, test and compatibility reports; additive V3 event pipeline in the workbench (unit-tested on an isolated branch) | V2.2 is a candidate baseline; reproduce before declaring canonical. The event pipeline is implemented and unit-tested but not merged nor used by live/export consumers. |
| HI-GTS | GHI sandbox, dev.0/dev.1 snapshots, modular passport prototype; independent filter factory `createGhiFilter` + compatibility adapter on branch `core/ghi-filter-2026-12-23` (not merged) | Prototype/integration work; canonical source and API need selection. The factory is unit/integration tested in Node VM without DOM; live/export still use the legacy `tickEvents` gateway. |
| SYNTH | dev.2-synth-exp and modular DSP prototype | Experimental; requires code audit, performance and listening validation |
| PLUGIN | Architecture proposals and dev.4 specification | Design/specification stage; native plugin build not established |
| ARCHIVES | Historical ZIPs, reports, presets, projects and exports | Preserve; no bulk deletion |

## Immediate priorities
1. **Open, not touched by the GHI filter branch:** diagnose the six live-audio amplitude failures in dev.4 browser CI; all non-audio integration suites in run 51231729847 passed, but the workflow remained failed. PR #7 is left untouched.
2. **Implemented and unit-tested on isolated branch `core/event-pipeline-foundation-2026-12-23` (PR #4, not merged):** additive CORE event pipeline (`src/v3/event-pipeline.js`) preserving the legacy `tickEvents` path as compatibility oracle. Live/export consumers are not migrated yet; snapshot/deep-freeze and rollback remain unimplemented.
3. **Implemented and unit/integration tested in Node VM without DOM on isolated branch `core/ghi-filter-2026-12-23` (not merged):** GHI per-instance filter factory `GTS3.createGhiFilter` (`src/v3/ghi-filter.js`) with own configuration, progression cache, fault state and lifecycle. The legacy adapter still installs a single compatibility gateway on `tickEvents` for the UI, serialization, live/export and historical tests; it is not removed from the product yet.
4. **Implemented for the new filter:** multi-instance, filter-isolation, cache-lifecycle, determinism, error-containment and strict-whitelist tests in `tests/v3/test-ghi-contract.js`, wired into `tests/run-all.sh`. Routing a real live or export consumer through `GTS3.events` remains planned, not implemented.
5. Keep SYNTH and PLUGIN work at architecture/prototype level until CORE/GHI contracts and audio validation are stable. Listening, Ableton Live 12, real Chrome desktop and hardware MIDI validation remain **not performed**; automated tests are not hardware validation.

## Decision log
Record significant decisions in [DECISIONS.md](DECISIONS.md). Do not silently change the designated baseline.
