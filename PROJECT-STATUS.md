# HI-GTS — Project status

Last organization update: 2026-12-23.

This is a navigation and confidence summary. It is not a test report. The source comparison is available in [90-ARCHIVES/SOURCE-COMPARISON-2026-12-23.md](90-ARCHIVES/SOURCE-COMPARISON-2026-12-23.md).

| Component | Current evidence in repository | Confidence / status |
|---|---|---|
| CORE | Identical V2 engine/styles/audio blobs across dev.2, dev.3, HIGTS dev.0/dev.1; dev.3 has later V3 MIDI/transport files | V2 compatibility anchor identified; dev.3 V3 candidate pending clean rerun |
| HI-GTS | HIGTS dev.1 has 14 changed files vs dev.0, including GHI core/adapter, safety, serialization and tests | Best GHI behavior reference identified; requires deliberate integration with dev.3 |
| SYNTH | dev.1 pure-DSP synth5-core; dev.3 Web Audio synth3 | Separate experimental engines; listening and target-machine validation remain outstanding |
| PLUGIN | Architecture proposals and dev.4 specification | Design/specification stage; native plugin build not established |
| ARCHIVES | Historical ZIPs, reports, presets, projects and exports | Preserved; no source packages moved or deleted |

## Decisions from source comparison
- Do not promote the OpenCode passport to active baseline: its UI and build are placeholders, GHI adapter is not wired, and its test script references a missing test tree.
- Do not combine dev.1 and dev.3 by copying whole folders. dev.1 supplies the later GHI implementation; dev.3 supplies the later MIDI/transport implementation.
- Preserve dev.1 `synth5-core.js` as the leading portable-DSP research candidate and dev.3 `synth3.js` as a separate Web Audio reference.
- These are engineering recommendations, not accepted product-baseline decisions. See [DECISIONS.md](DECISIONS.md).

## Immediate priorities
1. Create a clean modular integration branch from the dev.3 candidate package.
2. Port the dev.1 GHI hook, core, adapter, serialization, UI and tests without changing V2 source blobs.
3. Rebuild and run dev.3's existing regression suite, then the combined GHI suite.
4. Audit synth5-core and compare it with synth3 using repeatable CPU, parameter and listening tests.
5. Establish CI only after the clean build/test commands are verified.

## Validation discipline
For every component, record separately:
- Static source review and Git blob fingerprints.
- Unit / deterministic tests.
- Browser tests (browser/version and headless vs desktop).
- Listening tests (monitor/headphones, output chain and settings).
- DAW / plugin host tests.
- Real hardware MIDI and audio tests.

A green unit suite is not proof of musical quality, low latency on the user's machine, or hardware compatibility.
