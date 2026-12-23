# HI-GTS — GHI harmonic intelligence

## Mission
HI-GTS adds the GHI harmonic-intelligence layer to the GTS engine. GHI must remain separable and optional. With GHI disabled, the legacy GTS event stream must remain identical.

## Source inventory
See [INVENTORY.md](INVENTORY.md) for the GHI core, adapter, evidence and integration contract. The source-to-source comparison is documented in [SOURCE-COMPARISON-2026-12-23](../90-ARCHIVES/SOURCE-COMPARISON-2026-12-23.md).

## Current technical reading
HIGTS dev.1 is the stronger GHI reference than dev.0: the Git tree shows 14 changed files, including the GHI core/adapter, the tick-filter integration seam, project serialization, GHI UI, DSP and tests. The V2 engine is unchanged.

However, dev.1 is based on the dev.2 V3 transport/MIDI branch, not dev.3. Its GHI modules therefore need a deliberate integration pass on top of the selected CORE, rather than a whole-package copy.

**Status: dev.1 is the GHI behavior reference; integrated canonical source is not yet selected.**

## Integration contract
- GHI changes Acid/Lead pitch only in the documented implementation.
- Rhythm, duration, velocity, accents, slides, drums, transport and MIDI timing remain unchanged.
- OFF mode must return the original event stream unchanged.
- Invalid GHI state must fail safely: original events continue and GHI disables itself.
- Project settings must round-trip without contaminating V2-compatible exports.

## Acceptance checklist
- [ ] Reproduce standalone GHI tests.
- [ ] Adapt the GHI integration seam to the selected CORE without replacing its V3 identity or transport.
- [ ] Verify OFF-mode identity in V2 and V3.
- [ ] Verify pitch behavior on Acid and Lead; document any later track expansion.
- [ ] Verify project round-trip, malformed-input fallback and behavior changes during playback.
- [ ] Add reproducible musical examples and listening notes.
