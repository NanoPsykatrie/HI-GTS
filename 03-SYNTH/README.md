# SYNTH — Audio engine and DSP

## Mission
Own sound generation and DSP: voices, oscillators, filters, envelopes, modulation, effects and audio performance. SYNTH consumes musical events/MIDI; it does not own the musical composition rules.

## Source inventory
See [INVENTORY.md](INVENTORY.md) and [SOURCE-COMPARISON-2026-12-23](../90-ARCHIVES/SOURCE-COMPARISON-2026-12-23.md) for the source candidates and their differences.

## Current technical reading
Two different experimental sound paths must stay distinct:

- HIGTS dev.1 `src/v3/synth5-core.js`: pure JavaScript DSP without DOM or Web Audio dependencies; the leading portable-DSP candidate for native-port research. It remains experimental and requires listening and independent performance validation.
- GTS dev.3 `src/synth3.js`: Web Audio synth graph used by the browser app, with later live-parameter/level/CPU adjustments documented. It is useful as a browser sound reference, but it is not the same portable DSP core and its behavior has not been validated on the user's actual machine.

Do not merge these two engines into one vague "synth" label or assume AudioNodes can be reused as native plugin DSP.

**Status: two separate candidates mapped; neither is certified production-ready.**

## Acceptance checklist
- [ ] Audit the dev.1 pure-DSP source and license notices.
- [ ] Compare sound/feature coverage against dev.3's Web Audio implementation.
- [ ] Fix and test voice lifecycle, waveform ranges, anti-aliasing and parameter smoothing where needed.
- [ ] Measure CPU, latency, glitches and polyphony in target browsers.
- [ ] Run listening tests and document the audio chain.
- [ ] Define a stable parameter contract for UI, MIDI and automation.
