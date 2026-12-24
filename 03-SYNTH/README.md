# SYNTH — Audio engine and DSP

## Mission
Own sound generation, voices, oscillators, filters, envelopes, modulation, effects, and audio performance.

## Reference material
- V3 dev.2-synth-exp package and reports are preserved under `GTS psykatrie groove lab/`.
- The OpenCode passport contains an earlier modular synth-engine prototype.
- The standalone DSP experiment and its Node test file are preserved under `03-SYNTH/prototypes/` as `synth-engine-v2.js` and `tests/test-synth-engine-v2.js`.
- The improved-synth and plugin/standalone architecture documents are retained in the versioned documentation.

## Specifications (proposals)
- [Bass engines, kick/bass relations and style engines — spec V0.1.1](specs/BASS-ENGINES-AND-STYLE-ENGINES-SPEC-V0.1.1.md) — current documentation proposal; awaiting owner review; no code or runtime change.
- [Spec V0.1](specs/BASS-ENGINES-AND-STYLE-ENGINES-SPEC-V0.1.md) — preserved unchanged.
- [Spec V0](specs/BASS-ENGINES-AND-STYLE-ENGINES-SPEC-V0.md) — first version, preserved unchanged.

## Status
**Experimental DSP work exists. No single synth engine is designated production-ready by this map.**

The synth-engine-v2 prototype is reported by its author to pass 34/34 Node tests. This is not yet an independent reproduction, browser/AudioWorklet validation, listening test, or integration with the sequencer.

Keep the synth independent from GHI. Share DSP foundations where useful, but use specialized sound engines where appropriate (drums, Acid/bass, polyphonic Lead). Do not assume browser Web Audio nodes can be reused directly as a native plugin DSP implementation.

## Acceptance checklist
- [ ] Identify and select the best pure-DSP reference implementation.
- [ ] Reproduce the 34 Node tests from a clean checkout.
- [ ] Validate AudioWorklet integration and block-size invariance in a browser.
- [ ] Fix and test voice lifecycle, waveform ranges, anti-aliasing and parameter smoothing.
- [ ] Measure CPU, latency, glitches and polyphony in target browsers.
- [ ] Run listening tests and document the audio chain.
- [ ] Define a stable parameter contract for UI, MIDI and automation.
