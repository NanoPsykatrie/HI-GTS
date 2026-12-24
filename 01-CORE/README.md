# CORE — GTS sequencing engine

## Mission

CORE owns musical generation and event timing: tracks, patterns, styles, project compatibility, playback evolution, transport and MIDI behavior.

## Source locations

- Historical GTS V2.2/V3 packages and their reports are preserved under GTS psykatrie groove lab/.
- The V3 dev.3 package is the preserved origin for the later V3 MIDI/transport modules used in the current dev.4 workbench.
- The integrated candidate copy is workbench/higts-dev4/src/ on branch integration/higts-dev3-ghi, head 3221f2a6f39712ae3b6ab8d013f8777765ec0b20.

See the [source-of-truth map](../00-START-HERE/SOURCE-OF-TRUTH-MAP.md) and the workbench's SOURCE-PROVENANCE.md before copying or changing code.

## Status

**V2.2 remains a compatibility candidate; no single production CORE source tree has been promoted.** The current integrated workbench is experimental and lives off main.

V3 playback evolution is stateful: do not treat tickEvents() as a pure function. Preserve and test playback state, seek behavior and event ordering.

## Acceptance checklist

- [ ] Reproduce the pinned workbench build and tests.
- [ ] Preserve the V2 compatibility oracle and project load/save behavior.
- [ ] Verify timing, transport and MIDI ordering in a real browser.
- [ ] Record physical MIDI hardware validation separately.
- [ ] Complete source-convergence review before promoting a canonical source tree.
