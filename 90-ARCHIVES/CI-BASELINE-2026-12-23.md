# CI baseline — historical dev.3 and HIGTS dev.1 (2026-12-23)

## Purpose and scope

These are **independently rerun** results from GitHub Actions against the two original, preserved source packages. They are not results for the new combined dev.4 workbench.

Environment recorded by the workflow:
- GitHub-hosted Ubuntu runner.
- Node.js 22.
- Python 3.13.18.
- Playwright with Chromium 161.0.8219.4 (headless browser tests).

Both jobs completed with GitHub Actions conclusion **success** and the package runner reported **0 failures**.

## GTS V3.0.0-dev.3 — CORE / MIDI / transport / Web Audio

Run: [GitHub Actions 51227322080](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51227322080)  
Tested source commit: `446f8468f1a71a539a32af7f00dd4195d2fa3580` (the package source itself was unchanged by later workflow-only edits).

Reported output:
- V2 integrity: 11/11.
- V3 portability: 29/29.
- V3 unit: 126/126.
- V3 compatibility: 59/59.
- Musical tests: 14/14.
- Transport: 55/55.
- MIDI CC: 33/33.
- V3 audit: 30/30.
- Remaining MIDI limits suite: 44/44.
- Historical engine/V2/V2.1: 41 + 30 + 17.
- V2.2 regression: golden 3, B1 7, B4 6, B2 unit 11; all green.
- Independent MIDI file validation: Acid, Hardtek, Core, Tribe all accepted.
- Chromium: browser smoke and V2 (no JS errors), B4 35, B3 27, B2 9, V3 39, MIDI 44, synth 45, dev.3-specific 52 and C harness 19.
- V2.1 B2 reference run: 4 expected failures, deliberately used as a red control; current B2 suite passed.

Final runner summary: **0 failures**.

## HIGTS V3.1.0-dev.1-ghi — GHI / portable DSP / integration

Run: [GitHub Actions 51227322157](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51227322157)  
Tested source commit: `446f8468f1a71a539a32af7f00dd4195d2fa3580` (original dev.1 package source).

Reported output:
- V2 integrity: 11/11.
- V3 portability: 33/33.
- V3 unit: 126/126.
- V3 compatibility: 59/59.
- Musical tests: 14/14.
- Transport: 55/55.
- MIDI CC: 33/33.
- V3 audit: 30/30.
- Remaining MIDI limits suite: 25/25.
- Historical engine/V2/V2.1: 41 + 30 + 17.
- V2.2 regression: golden 3, B1 7, B4 6, B2 unit 11; all green.
- Pure-DSP synth5 core: 40/40; synth UI: 25/25.
- GHI integration: 68/68.
- Independent MIDI file validation: Acid, Hardtek, Core, Tribe all accepted.
- Chromium: browser smoke and V2 (no JS errors), B4 35, B3 27, B2 9, V3 39, MIDI 44, C harness 19, synth5 browser 19 and HIGTS browser 22.
- V2.1 B2 reference run: 5 expected failures, deliberately used as a red control; current B2 suite passed.

Final runner summary: **0 failures**.

## Interpretation and limits

What this demonstrates:
- The original dev.3 test suite can be reproduced in a clean CI environment.
- The original HIGTS dev.1 GHI + pure-DSP tests can be reproduced in a clean CI environment.
- Browser-level checks completed under headless Chromium.
- The historical package reports are no longer the only evidence for these two source snapshots: these two runs are fresh CI reruns.

What it does **not** demonstrate:
- That dev.1 GHI is already integrated with dev.3's newer MIDI/transport branch.
- That the combined dev.4 workbench passes; its own workflow is separate and must finish green.
- Listening quality, musical approval or performance on the user's actual PC.
- Ableton Live 12 plugin-host behavior, native VST3/standalone behavior or real hardware MIDI synchronization.

Keep those as separate acceptance gates.
