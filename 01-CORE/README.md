# CORE — GTS sequencing engine

## Mission

CORE is the deterministic sequencing and musical-generation foundation: tracks, patterns, styles, timing, project compatibility, transport and MIDI behavior.

## Source authority today

There is no promoted canonical source directory in `01-CORE/` yet.

- **V2.2 compatibility candidate:** source identity and per-file SHA-256 values are recorded in [the V2.2 reference manifest](../tools/inventory/V2.2-reference-manifest.json). The exact archive named by that manifest is not separately tracked as a file in current `main`; reproduce it from the exact package before promoting it.
- **V3 provenance source:** `GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.3/psykatrie-groove-lab-v3.0.0-dev.3/`.
- **Current combined workbench copy:** `workbench/higts-dev4/` on `integration/higts-dev3-ghi`. Its V3 core seam, build and test runner have integration-specific changes; consult `SOURCE-PROVENANCE.md` before copying anything.

See [Source-of-truth map](../00-START-HERE/SOURCE-OF-TRUTH-MAP.md) for branch heads, hashes, provenance and promotion gates.

## Status

**V2.2 remains a compatibility candidate. V3/dev.4 remains an experimental integration candidate. Neither has been newly promoted as the sole active CORE source tree.**

Do not copy an arbitrary later `engine.js` into this folder. Before extracting a canonical CORE, compare exact source hashes, dependencies, tests, serialization, MIDI behavior and generated outputs across candidate snapshots.

## Acceptance checklist

- [ ] Obtain and reproduce the exact V2.2 source package identified by the manifest.
- [ ] Reproduce the V2.2 test suite from a clean checkout.
- [ ] Verify project load/save compatibility.
- [ ] Verify timing, transport and MIDI ordering in a real browser.
- [ ] Record real hardware MIDI validation separately.
- [ ] Review the DEV.4 global `tickEvents` seam and explicit event-pipeline migration.
- [ ] Establish a single canonical source directory and build command only after owner approval.
