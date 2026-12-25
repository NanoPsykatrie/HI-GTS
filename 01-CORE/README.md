# CORE — GTS sequencing engine

## Mission
The CORE is the deterministic sequencing and musical-generation foundation: tracks, patterns, styles, timing, project compatibility, transport and MIDI behavior.

## Reference material currently in the repository
- GTS V2.2 technical reports and compatibility documents are preserved inside the historical GTS package under `GTS psykatrie groove lab/`.
- V3 dev.2-synth-exp and dev.3 snapshots are also preserved there.
- The V2.2 candidate and its reported replay/test results are documented in the project history. Treat the reports as evidence to reproduce, not as a substitute for running the tests.

## Status
**Candidate baseline: GTS V2.2. Not yet designated as the sole active source tree.**

Do not copy an arbitrary `engine.js` from a later snapshot into this folder. Before extracting a canonical CORE, compare source hashes, dependencies, tests, serialization and MIDI behavior across the candidate snapshots.

## Current isolated work (2026-12-23, not merged, not canonical)
- On branch `core/event-pipeline-foundation-2026-12-23` (PR #4, draft), the workbench contains an additive V3 event pipeline:
  `workbench/higts-dev4/src/v3/event-pipeline.js`, described in `workbench/higts-dev4/01-CORE/EVENT-PIPELINE-STEP1-2026-12-23.md`.
  It is implemented and unit-tested in Node VM; live/export consumers are still on the legacy `tickEvents` path.
- On branch `core/ghi-filter-2026-12-23` (stacked on the above, draft), GHI uses independent filter instances that can be
  plugged into that pipeline while the historical `tickEvents` gateway remains for compatibility. See
  `workbench/higts-dev4/02-HI-GTS/GHI-FILTER-CONTRACT-2026-12-23.md`. This does not select a canonical CORE tree.

## Acceptance checklist
- [ ] Reproduce the V2.2 test suite from a clean checkout.
- [ ] Verify project load/save compatibility.
- [ ] Verify timing, transport and MIDI ordering in a real browser.
- [ ] Record real hardware MIDI validation separately.
- [ ] Establish a single canonical source directory and build command.
