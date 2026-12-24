# PLUGIN — Native plugin and standalone

## Mission

PLUGIN adapts stable CORE, GHI and SYNTH interfaces to a DAW or standalone host. It owns host transport adaptation, MIDI input/output, parameter automation, state save/restore and packaging. It must not redefine musical generation.

## Reference material

- Native plugin/standalone architecture proposals and GTS dev.4 specifications are preserved under GTS psykatrie groove lab/.
- The current DSP/audio reference shortlist and plugin integration plan are documented in [PR #16](https://github.com/NanoPsykatrie/HI-GTS/pull/16).

## Status

**Architecture and specifications exist; no working native VST3/AU plugin or validated plugin-host build is established.**

The dev.4 workbench is a browser application and does not prove native plugin readiness. Keep plugin work downstream of a stable CORE event contract, a reusable DSP boundary, licensing decisions and explicit parameter/state contracts.

## Acceptance checklist

- [ ] Resolve the project and third-party licensing strategy.
- [ ] Define the host-facing event, DSP and parameter contracts.
- [ ] Compare plugin frameworks with a reproducible minimal proof of concept.
- [ ] Build and test a native target in a real host.
- [ ] Verify MIDI, automation, state save/restore and preset compatibility.
- [ ] Test standalone startup, audio devices and crash recovery.
- [ ] Publish exact build instructions, CI and release artifacts.
