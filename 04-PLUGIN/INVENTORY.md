# PLUGIN — native plugin and standalone architecture

## Current source of truth
`GTS psykatrie groove lab/higts-v3.1.0-dev.1-ghi/higts-v3.1.0-dev.1-ghi/docs/27-ARCHITECTURE-PLUGIN-STANDALONE.md`

The document is explicitly a **proposal** and says that none of the proposed native plugin architecture is implemented. Its stated first validation target is Windows 11 + Ableton Live 12 + standalone Windows.

## Proposed separation
- CORE: musical engine and deterministic event generation.
- SYNTH: portable DSP.
- PLUGIN: native host wrapper, parameter/state API, MIDI input/output, host transport integration, standalone application shell and skin/theme packaging.
- UI/skins must not own musical or DSP logic.

## Gate before implementation
1. Freeze a selected CORE reference and test vectors.
2. Select the DSP implementation and confirm licensing.
3. Build a minimal host probe in Live 12 to measure MIDI routing, host PPQ/transport, channel behavior and automation.
4. Choose framework/build system only after licensing and platform constraints are checked.
5. Establish offline render, real-time safety, plugin validation and standalone acceptance tests.

## Current status
**Architecture proposal only. No native VST3/AU/CLAP or standalone binary is established by the files mapped here.**
