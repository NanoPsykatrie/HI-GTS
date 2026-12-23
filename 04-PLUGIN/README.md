# PLUGIN — VST3 / standalone

## Source inventory
See [INVENTORY.md](INVENTORY.md) for the native plugin proposal and implementation gates.

## Mission
Deliver the native plugin and standalone product architecture, parameter automation, preset handling, MIDI input/output and host integration.

## Reference material
- Plugin/standalone architecture proposal and GTS dev.4 specification are preserved under `GTS psykatrie groove lab/`.
- Pure-DSP synth experiments may inform a future native implementation.

## Status
**Architecture and specifications exist; this repository map does not establish that a working VST3/AU plugin or standalone application has been built.**

Keep plugin integration downstream of a stable CORE API and a tested DSP boundary. Avoid presenting a web AudioWorklet prototype as a native plugin.

## Acceptance checklist
- [ ] Choose framework and licensing strategy.
- [ ] Define shared DSP interface and parameter IDs.
- [ ] Build a minimal native proof of concept.
- [ ] Verify MIDI, automation, state save/restore and preset compatibility in hosts.
- [ ] Test standalone startup, audio devices and crash recovery.
- [ ] Publish reproducible build instructions and CI artifacts.
