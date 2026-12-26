# PLUGIN — VST3 / standalone

## Mission
Deliver the native plugin and standalone product architecture, parameter automation, preset handling, MIDI input/output and host integration.

## Current status — 2026-12-26

**No native VST3, CLAP, AU or standalone binary is implemented in this repository.** The current work is architecture/specification plus a web integration workbench. The native plugin is not yet buildable.

The cross-folder feasibility review is in [PLUGIN-FEASIBILITY-AUDIT-2026-12-26.md](PLUGIN-FEASIBILITY-AUDIT-2026-12-26.md).

### Existing foundations
- Portable JavaScript musical engine bundle: `workbench/higts-dev4/dist/gts3-engine.js`.
- Experimental integrated web application: `workbench/higts-dev4/`.
- Historical pure-JavaScript DSP candidate: `GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.2-synth-exp/.../src/v3/synth5-core.js`.
- Proposed native architecture: historical document `docs/27-ARCHITECTURE-PLUGIN-STANDALONE.md` inside the dev.2-synth-exp package.

These are not a native plugin implementation.

## Required gates
1. Decide project licensing and native framework.
2. Build a minimal VST3 host probe for Windows 11 / Ableton Live 12 before porting the engine.
3. Measure MIDI input/output routing, channel behavior, PPQ/transport, loops, locate, tempo/signature changes and offline render in Live.
4. Freeze the CORE/event/parameter/state contracts.
5. Implement a real-time-safe native reader and DSP boundary.
6. Implement stable host parameter IDs, automation, state save/restore and preset migration.
7. Validate plugin and standalone builds in real hosts and on the target machine.

## Rules
- Keep the musical core independent of JUCE or any plugin wrapper.
- Do not use the Web Audio application runtime as the native plugin audio engine.
- Do not claim VST3/Live compatibility from browser tests.
- Do not choose JUCE licensing or the GTS project licence by assumption.
- Keep the web application and historical packages intact while the native path is developed.
