# CORE — source inventory and current baseline

## Purpose
The CORE is the deterministic musical engine: generation, musical rules, event composition, transport/MIDI logic and project serialization. It must remain independent from GHI, audio rendering and UI.

## Candidate reference package
`GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.2-synth-exp/` contains the V2/V3 source tree, build scripts and tests. Its V2.2/V3 status is documented in that package; treat it as a **candidate reference**, not a newly certified release. The related HIGTS dev.1 package explicitly says it is derived from dev.2 and is experimental.

Important source paths inside the candidate package:
- `src/engine.js`, `src/styles.js`: V2 core and style engines.
- `src/v3/core3.js`, `dna.js`, `relations.js`, `grammars.js`, `grammar-hardtek.js`, `compose.js`: V3 composition.
- `src/v3/cc.js`, `midi3.js`, `transport.js`, `serialize.js`, `ports.js`: MIDI, transport, ports and persistence.
- `build.js`: documented source assembly order.
- `tests/`: Node, browser, MIDI, golden and V3 tests.

## Rules
1. Do not copy GHI into CORE.
2. Do not put Web Audio nodes or UI code in the portable engine bundle.
3. Preserve the existing V2 compatibility and golden tests as regression gates.
4. Any proposed canonical CORE must be selected by comparing exact source hashes and rerunning the documented test suite. A README claim is not a test result.

## Current status
**Mapped; not yet extracted or promoted.** No historical source files were moved or changed by this inventory.
