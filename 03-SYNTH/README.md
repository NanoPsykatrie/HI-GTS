# SYNTH — Audio engine and DSP

## Source inventory
See [INVENTORY.md](INVENTORY.md) for the DSP candidate paths and audio validation boundary.

## Mission
Own sound generation, voices, oscillators, filters, envelopes, modulation, effects, and audio performance.

## Reference material
- V3 dev.2-synth-exp package and reports are preserved under `GTS psykatrie groove lab/`.
- The OpenCode passport contains a modular synth-engine prototype.
- The improved-synth and plugin/standalone architecture documents are retained in the versioned documentation.

## Status
**Experimental DSP work exists. No single synth engine is designated production-ready by this map.**

Keep the synth independent from GHI. Share DSP foundations where useful, but use specialized sound engines where appropriate (drums, Acid/bass, polyphonic Lead). Do not assume browser Web Audio nodes can be reused directly as a native plugin DSP implementation.

## Acceptance checklist
- [ ] Identify and select the best pure-DSP reference implementation.
- [ ] Fix and test voice lifecycle, waveform ranges, anti-aliasing and parameter smoothing.
- [ ] Measure CPU, latency, glitches and polyphony in target browsers.
- [ ] Run listening tests and document the audio chain.
- [ ] Define a stable parameter contract for UI, MIDI and automation.
