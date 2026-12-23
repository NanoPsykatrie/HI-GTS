# CORE — GTS sequencing engine

## Source inventory
See [INVENTORY.md](INVENTORY.md) for the mapped candidate source files and promotion rules.

## Mission
The CORE is the deterministic sequencing and musical-generation foundation: tracks, patterns, styles, timing, project compatibility, transport and MIDI behavior.

## Reference material currently in the repository
- GTS V2.2 technical reports and compatibility documents are preserved inside the historical GTS package under `GTS psykatrie groove lab/`.
- V3 dev.2-synth-exp and dev.3 snapshots are also preserved there.
- The V2.2 candidate and its reported replay/test results are documented in the project history. Treat the reports as evidence to reproduce, not as a substitute for running the tests.

## Status
**Candidate baseline: GTS V2.2. Not yet designated as the sole active source tree.**

Do not copy an arbitrary `engine.js` from a later snapshot into this folder. Before extracting a canonical CORE, compare source hashes, dependencies, tests, serialization and MIDI behavior across the candidate snapshots.

## Acceptance checklist
- [ ] Reproduce the V2.2 test suite from a clean checkout.
- [ ] Verify project load/save compatibility.
- [ ] Verify timing, transport and MIDI ordering in a real browser.
- [ ] Record real hardware MIDI validation separately.
- [ ] Establish a single canonical source directory and build command.
