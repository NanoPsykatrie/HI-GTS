# PLUGIN — VST3 / standalone

## Mission
Deliver the native plugin and standalone product architecture, parameter automation, preset handling, MIDI input/output and host integration.

## Source inventory
See [INVENTORY.md](INVENTORY.md) and the [source comparison](../90-ARCHIVES/SOURCE-COMPARISON-2026-12-23.md).

## Current technical reading
The plugin/standalone architecture document remains a proposal. No native VST3/AU/CLAP or standalone binary is established by the repository. The leading research paths are a stable CORE event API and a portable DSP implementation; browser Web Audio integration is not a native plugin.

**Status: design/specification stage; no native plugin build claimed.**

## Acceptance checklist
- [ ] Freeze a tested CORE API and deterministic test vectors.
- [ ] Select DSP implementation and confirm licenses.
- [ ] Build a minimal host probe in Ableton Live 12 / Windows 11.
- [ ] Measure host position, MIDI routing, channel handling, automation and state restore.
- [ ] Build and validate a minimal native plugin.
- [ ] Test standalone startup, audio devices and crash recovery.
- [ ] Publish reproducible build instructions and CI artifacts.
