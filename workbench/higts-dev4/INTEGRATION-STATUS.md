# HI-GTS dev.4 integration workbench

**Status: experimental integration candidate. Not promoted, not a release.**

This workbench deliberately combines two separate historical references:
- GTS V3.0.0-dev.3 for the later V3 MIDI/transport behavior and browser synth.
- HIGTS V3.1.0-dev.1-ghi for the GHI core, adapter, project settings, UI and GHI tests.

The historical source packages remain untouched. This folder is a new copy for controlled integration and regression testing.

## Integration choices
- The dev.3 V2 engine/styles/audio files are copied unchanged.
- The dev.3 V3 identity and MIDI/transport files are retained.
- The dev.1 GHI core/adapter and `ui6.js` are added as optional modules.
- The dev.1 project serializer is used to persist `v3ghi` settings while retaining the running dev.3 app version.
- GHI wraps `tickEvents` with a guarded adapter. OFF mode must return the original event array; any exception must fall back to raw events and disable GHI.
- The dev.3 `synth3.js` Web Audio path remains the browser synth. The dev.1 `synth5-core.js` pure-DSP path is not silently merged into this runtime; it remains a separate DSP research candidate under the historical package.

## Build
From this directory:
```sh
node build.js
bash tests/run-all.sh
```
The build order includes GHI after the portable V3 modules and `ui6.js` after the existing UI modules but before `ui2.js` starts the app.

The checked-in `index.html` and `dist/` files are inherited generated snapshots; they are not yet regenerated for this integration. Always run `node build.js` after checkout before opening the app. CI rebuilds twice and checks that both generated outputs are byte-identical; a successful CI run also uploads the rebuilt standalone preview.

## Validation gates
1. Exact build reproduction (generated HTML and portable bundle).
2. Existing dev.3 V2/V3, MIDI, transport and synth test suites.
3. GHI deterministic integration tests, including OFF identity, ON pitch-only behavior, fault isolation, scale coverage and project round-trip.
4. Chromium browser tests.
5. Separate listening, actual Ableton Live 12 and real MIDI hardware tests.

A green automated suite is not evidence of musical quality, low latency on the user's actual system, or successful hardware synchronization.
