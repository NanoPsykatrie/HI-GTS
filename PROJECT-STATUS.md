# HI-GTS — Project status

Last organization update: 2026-12-23.

This file is a navigation and confidence summary. It is not a substitute for individual test reports. See the [source comparison](90-ARCHIVES/SOURCE-COMPARISON-2026-12-23.md) and [reproduced CI baseline](90-ARCHIVES/CI-BASELINE-2026-12-23.md).

| Component | Current evidence in repository | Confidence / status |
|---|---|---|
| CORE | Identical V2 engine/styles/audio blobs across dev.2, dev.3, HIGTS dev.0/dev.1; dev.3 contains later V3 MIDI/transport | Historical dev.3 suite independently rerun on GitHub Actions: 0 failures. Leading V3 candidate, not yet promoted |
| HI-GTS | HIGTS dev.1 contains GHI core/adapter, project persistence, UI and GHI-specific tests | Historical dev.1 suite independently rerun: 0 failures, including GHI 68/68 and Chromium 22/22. GHI integration with dev.3 is a separate workbench and still pending |
| SYNTH | dev.1 pure-DSP synth5; dev.3 Web Audio synth3 | dev.1 CI: synth5 core 40/40, UI 25/25, browser 19/19. Separate implementations; listening and target-machine validation remain outstanding |
| PLUGIN | Architecture proposals and dev.4 specification | Design/specification stage; native plugin build not established |
| ARCHIVES | Historical ZIPs, reports, presets, projects and exports | Preserved; no source packages moved or deleted |

## Confirmed source selection (provisional)
- Do not promote the OpenCode passport to active baseline: its UI/build are placeholders, GHI adapter is not wired, and its test script references a missing test tree.
- Use dev.3 as the leading V3 MIDI/transport candidate and dev.1 as the GHI behavior reference. They are distinct branches; neither whole package should replace the other.
- Keep dev.1 `synth5-core.js` as a portable-DSP research candidate and dev.3 `synth3.js` as a separate browser Web Audio implementation.
- These are engineering recommendations, not accepted production-baseline decisions.

## Integration workbench
A separate branch and draft PR combine dev.3 CORE/MIDI/transport with dev.1 GHI:
- Branch: `integration/higts-dev3-ghi`
- Draft: [PR #2](https://github.com/NanoPsykatrie/HI-GTS/pull/2)
- Workbench: `workbench/higts-dev4/`
- Scope: add GHI core/adapter, optional project serialization, GHI UI and tests; preserve dev.3 transport/MIDI and browser audio.
- Status: experimental; its combined GitHub Actions run must pass before review/promotion. This is not a native plugin and not hardware validated.

## Immediate priorities
1. Complete the dev.4 combined regression suite and fix any failures.
2. Review the workbench integration diff, especially the event hook, GHI OFF identity, project round-trip and fallback behavior.
3. Audit synth5 pure DSP and compare it with synth3 using repeatable CPU, parameter and listening tests.
4. Only after the event/DSP interfaces are stable, proceed with the native plugin host probe.
5. Keep all evidence separated into source inspection, deterministic tests, browser tests, listening, DAW and hardware validation.

## Validation discipline
For every component, record separately:
- Static source review and Git blob fingerprints.
- Unit / deterministic tests.
- Browser tests (browser/version and headless vs desktop).
- Listening tests (monitor/headphones, output chain and settings).
- DAW / plugin host tests.
- Real hardware MIDI and audio tests.

A green unit suite is not proof of musical quality, low latency on the user's machine, or hardware compatibility.
