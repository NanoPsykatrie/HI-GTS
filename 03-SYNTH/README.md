# SYNTH — Audio engine and DSP

## Mission

SYNTH owns sound generation, voices, oscillators, filters, envelopes, modulation, effects, mixing interfaces and audio performance. It consumes musical events from CORE/GHI and can also accept externally supplied MIDI without depending on GHI.

## Reference material

- V3 dev.2-synth-exp and dev.3 packages are preserved under GTS psykatrie groove lab/.
- The standalone pure-DSP experiment synth-engine-v2.js and its tests are preserved under 03-SYNTH/prototypes/.
- New architecture proposals for instrument roles, drumkits, tonal engines, modulation, mixer/routing/master and public DSP references are in [PR #16](https://github.com/NanoPsykatrie/HI-GTS/pull/16).
- Bass engines and kick/bass relationship proposals are in [PR #15](https://github.com/NanoPsykatrie/HI-GTS/pull/15); implementation is tracked in [issue #17](https://github.com/NanoPsykatrie/HI-GTS/issues/17).

## Status

**Experimental DSP work exists. No single synth engine is designated production-ready.**

The current integrated dev.4 workbench uses the dev.3 browser Web Audio synth. The dev.1 pure-DSP synth5 path is separate and has not been silently merged into that runtime. Neither a passing browser signal test nor a Node unit-test report establishes musical quality.

The synth-engine-v2 prototype is reported by its author to pass 34/34 Node tests; that report is not, by itself, an independent reproduction, browser/AudioWorklet validation, listening test or sequencer integration.

## Product architecture principles

- Eight baseline roles (KICK, CLAP, HAT, PERC, ACID, LEAD, BASS, POLY SYNTH) are a minimum, not a track limit.
- Distinguish BASS, BASSLINE and ACID.
- Allow independently duplicable tracks/instances and per-voice drumkit engine selection.
- Keep sound-kit selection separate from pattern/style/groove generation.
- Keep the audio-routing matrix separate from the modulation matrix.
- Do not expose a UI parameter unless it has a real, tested effect on the DSP.

## Acceptance checklist

- [ ] Select and reproduce a pure-DSP engine baseline.
- [ ] Validate AudioWorklet integration and block-size invariance.
- [ ] Test voice lifecycle, pitch, anti-aliasing and parameter smoothing.
- [ ] Measure CPU, memory, latency and polyphony.
- [ ] Run level-matched listening tests and document the audio chain.
- [ ] Define stable parameter IDs for UI, MIDI and automation.
- [ ] Integrate with CORE only through a documented, versioned event contract.
