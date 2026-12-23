# SYNTH — audio/DSP source inventory

## Purpose
SYNTH owns sound generation and DSP. It consumes musical events / MIDI; it must not become the owner of the GTS composition rules.

## Candidate DSP source
The V3 synth experiment package:
`GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.2-synth-exp/psykatrie-groove-lab-v3.0.0-dev.2-synth-exp/src/v3/synth5-core.js`

Related material:
- `tests/synth5/`: core/UI and browser test files plus Open303 reference fixtures.
- `rapport/RAPPORT-TESTS-synth-exp.txt`: experiment test report.
- In the HIGTS dev.1 package, `src/v3/synth5-core.js` is loaded by `build.js`; `docs/28-GHI-HIGTS.md` describes the improved Acid and Lead preview engines.

## Boundary
- Pure DSP belongs here; DOM, Web Audio graph ownership, UI and transport do not.
- Web Audio / AudioWorklet integration is an adapter/runtime layer, not automatically portable to a native plugin.
- Preserve license notices and upstream attribution, especially the Open303-derived code.
- Audio quality requires listening tests in addition to unit tests. CPU, underruns, clicks, latency and parameter automation need measured acceptance criteria.

## Current status
**DSP candidate identified; not certified as plugin-ready.** No claim is made here that the current JavaScript DSP is already a native VST3 implementation.
