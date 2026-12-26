# HI-GTS — Project status

**Status refresh:** 2026-12-26  
**This file is a confidence summary, not a release declaration.** The repository's default `main` branch is not yet the complete current development candidate.

## Candidate sources

| Area | Current reference | Confidence / status |
|---|---|---|
| CORE | `workbench/higts-dev4/src/engine.js` + `src/v3/` | JavaScript web engine; integrated test candidate, not yet native/plugin core |
| HI-GTS / GHI | `workbench/higts-dev4/src/v3/ghi-*.js` | Integrated in experimental dev.4 web workbench; native port absent |
| SYNTH | dev.4 `src/synth3.js` + historical dev.2 `synth5-core.js` | Web Audio runtime active; pure-DSP JS candidate is historical/not integrated; native DSP absent |
| DRUMS | dev.4 `drum-voices-808.js`, `drum-engine-808.js`, `drum-kit-factory.js` | 808 prototype and per-track routing; project persistence and scheduler integration incomplete |
| MIXER | `TrackModel.mixer`, `DrumTrackChannel`, Acid factory | Partial per-track controls/data; no complete dynamic mixer/bus graph |
| PLUGIN | `04-PLUGIN/PLUGIN-FEASIBILITY-AUDIT-2026-12-26.md` + historical architecture proposal | Design only; no native VST3/CLAP/AU/standalone build |
| ARCHIVES | `GTS psykatrie groove lab/` | Historical snapshots preserved; do not bulk-delete or modify |

## Current development candidate

- Web integration workbench: `workbench/higts-dev4/`.
- Candidate PLC-1A stack head audited: `dab77a12d832fc0e9d5e43229b4cfa85613d6705`.
- PR #55 (DrumKit per-track routing), #59 (Acid staging) and #60 (retryable Acid cleanup) are Draft and unmerged.
- PR #61 is a temporary CI-validation PR only; it is not a release or merge target.
- GitHub Actions run on the PLC-1A stack: PASS — [run 51961147523](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51961147523). This proves the configured web integration regression workflow only.

## Main gaps

1. Select one canonical source tree and define promotion rules from workbench to component folders.
2. Finish DrumKit project persistence, scheduler integration, registry ownership and failure-safe lifecycle.
3. Implement a general TrackId-keyed mixer and apply all persisted mixer fields to runtime.
4. Separate generator definitions/instances from tracks and complete generator dispatch for supported generator types.
5. Select and validate the pure DSP reference; implement a native real-time DSP boundary.
6. Build a minimal VST3 probe for Windows 11 / Ableton Live 12; measure host MIDI/transport behavior.
7. Define stable plugin parameter IDs, host state save/restore, automation and preset migrations.
8. Decide the GTS project licence and the plugin framework/licence strategy.
9. Add human listening, real hardware MIDI and target-machine CPU/latency tests as separate gates.

## Immediate plugin priority

Do not port the entire application yet. First build a minimal native VST3 probe and measure Ableton Live 12 behavior (MIDI routing/channels, PPQ, tempo/signature, loops, locate, stop/restart and offline render). Keep the core independent from JUCE.

See [PLUGIN feasibility audit](04-PLUGIN/PLUGIN-FEASIBILITY-AUDIT-2026-12-26.md).

## Evidence discipline

Use the terms exactly:
- **Implemented** — code exists.
- **Unit-tested** — automated unit tests ran and passed.
- **Integration-tested** — connected components were tested together.
- **Browser-tested** — tested in a real browser, not only a mock.
- **Listened** — a human listened to the output.
- **Hardware-validated** — tested with physical MIDI/audio hardware.
- **Proposed** — design only; not implemented.
- **Simulated** — tested with mocks or simulated devices.

A green browser/Node workflow is not evidence of native plugin compatibility, hardware sync, sound quality, or CPU performance.
