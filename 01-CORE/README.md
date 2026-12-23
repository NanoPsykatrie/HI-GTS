# CORE — GTS sequencing engine

## Mission
The CORE is the deterministic sequencing and musical-generation foundation: tracks, patterns, styles, timing, project compatibility, transport and MIDI behavior.

## Source inventory
See [INVENTORY.md](INVENTORY.md) for the mapped source paths. The detailed hash comparison is in [SOURCE-COMPARISON-2026-12-23](../90-ARCHIVES/SOURCE-COMPARISON-2026-12-23.md).

## Current technical reading
The V2 foundation files `src/engine.js`, `src/styles.js` and `src/audio.js` are byte-identical across dev.2-synth-exp, dev.3 and HIGTS dev.0/dev.1. This gives us a strong compatibility anchor.

For V3 transport/MIDI, dev.3 is the leading candidate because it contains later SPP, Continue and clock-recovery changes. It is not yet a certified canonical release: the test report must be reproduced from a clean checkout, then browser and hardware behavior must be validated separately.

**Status: candidate source map complete; canonical source tree not yet extracted or promoted.**

## Rules
- Keep the V2 source blobs unchanged unless a separately reviewed compatibility fix is approved.
- Do not copy GHI into CORE.
- Do not put Web Audio nodes or UI code in the portable engine bundle.
- Preserve V2 compatibility and golden tests as regression gates.
- Record simulated, browser, listening and hardware evidence separately.

## Acceptance checklist
- [ ] Reproduce dev.3 CORE tests from a clean checkout.
- [ ] Verify project load/save compatibility and V2 export.
- [ ] Verify timing, transport and MIDI ordering in a real browser.
- [ ] Record real hardware MIDI validation separately.
- [ ] Establish a single canonical source directory and build command.
