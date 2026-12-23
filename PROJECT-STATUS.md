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
1. Reproduce the CORE candidate tests from a clean checkout.
2. Compare HI-GTS dev.1 with the modular passport and choose the source of truth for GHI.
3. Audit the pure-DSP synth prototype and measure real-time performance.
4. Keep plugin work at the architecture/prototype level until CORE and DSP interfaces are stable.
5. Establish CI and a small set of reproducible smoke tests.

## Decision log
Record significant decisions in [DECISIONS.md](DECISIONS.md). Do not silently change the designated baseline.
