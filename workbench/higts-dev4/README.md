# HI-GTS — dev.4 integration workbench

**Experimental integration candidate · not a release · not yet validated.**

This package tests a controlled combination of:
- GTS V3 dev.3 as the CORE / MIDI / transport and browser-audio base.
- HIGTS dev.1 as the GHI behavior reference (core, adapter, project settings, UI and tests).

The original dev.2, dev.3 and HIGTS dev.0/dev.1 snapshots remain untouched elsewhere in the repository.

## Start

Requirements: Node.js 18+, Python 3 (for MIDI validation), and Chromium/Playwright for browser tests.

```sh
node build.js
# Open index.html in Chrome/Edge, or use the existing server:
node serve.js
# Full regression suite:
bash tests/run-all.sh
```

`index.html` and the `dist/` files are generated outputs. After checkout or any source change, run `node build.js` before opening the app; do not edit those generated files directly.

The build produces:
- `index.html`: standalone browser application.
- `dist/artifact-fragment.html`: distributable HTML fragment.
- `dist/gts3-engine.js`: portable CORE + optional GHI bundle (no UI/audio graph).

## Component boundaries

| Area | Workbench implementation |
|---|---|
| CORE | V2 engine/styles and V3 dev.3 generation, MIDI and transport |
| HI-GTS | HIGTS dev.1 GHI core + guarded event adapter + project settings + UI |
| SYNTH | dev.3 Web Audio synth remains the browser playback engine |
| DSP research | dev.1 pure-DSP synth5 is deliberately kept separate from this runtime |
| PLUGIN | No native plugin build is included; see the architecture proposal in the archive |

## GHI integration contract

- GHI defaults to OFF.
- OFF returns the original event array unchanged.
- ON only re-harmonizes Acid/Lead pitch in the current implementation.
- Rhythm, note duration, velocity, accents, slides, drums and transport must remain unchanged.
- A GHI exception falls back to original events, records the fault and disables GHI.
- GHI settings are stored as optional `v3ghi` project data; V2-compatible export removes them.

## Test evidence

The suite runs the dev.3 CORE/MIDI/transport tests and the HIGTS GHI integration tests together. Results are not assumed from historical reports: the current branch's GitHub Actions run is the evidence for this workbench. A successful automated run still does not establish listening quality, performance on the user's actual computer, Ableton Live behavior or hardware MIDI compatibility.

See [INTEGRATION-STATUS.md](INTEGRATION-STATUS.md) for provenance and validation gates.
