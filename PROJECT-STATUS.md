# HI-GTS — Project status

Last organization update: 2026-12-23.

This file is a navigation and confidence summary, not a substitute for executable test reports.

| Component | Current evidence in repository | Confidence / status |
|---|---|---|
| CORE | GTS V2.2 candidate, V3 snapshots, test and compatibility reports | V2.2 is a candidate baseline; reproduce before declaring canonical |
| HI-GTS | GHI sandbox, dev.0/dev.1 snapshots, modular passport prototype | Prototype/integration work; canonical source and API need selection |
| SYNTH | dev.2-synth-exp and modular DSP prototype | Experimental; requires code audit, performance and listening validation |
| PLUGIN | Architecture proposals and dev.4 specification | Design/specification stage; native plugin build not established |
| ARCHIVES | Historical ZIPs, reports, presets, projects and exports | Preserve; no bulk deletion |

## Immediate priorities
1. Diagnose the six live-audio amplitude failures in dev.4 browser CI; all non-audio integration suites in run 51231729847 passed, but the workflow remains failed.
2. Introduce an explicit CORE event pipeline while preserving the legacy tickEvents path as a compatibility oracle.
3. Refactor GHI from a module-load global filter and singleton configuration into an optional per-runtime filter instance.
4. Add multi-instance, filter-isolation and cache-lifecycle tests before integrating the new runtime path.
5. Keep SYNTH and PLUGIN work at architecture/prototype level until CORE/GHI contracts and audio validation are stable.

## Decision log
Record significant decisions in [DECISIONS.md](DECISIONS.md). Do not silently change the designated baseline.
