# Audit V1 — contrat des contrôles de mixage par piste

Date: 2026-12-26  
Status: audit source-level, documentation only; no runtime changes.  
Base: PR #52 head `d570acff756f96e7629d053885eb12ff527a02d`.  
Scope: verify the gap between persisted `TrackModel.mixer` fields and the live audio controls exposed by the current Acid and DrumKit runtime paths.

## 1. Executive finding

The project data model already stores per-track `gain`, `pan`, `mute`, `solo`, `groupId` and `sends`. The current runtime paths do not yet implement that complete contract.

This is not a claim that the project has no mixer at all: `synth3.js` has internal role strips (kick/clap/hat/perc/acid/lead), plus delay/reverb and master processing. Those are role/group-level paths inside one synth instance, not proof of independently controllable mixer channels for arbitrary tracks.

The main architectural risk is allowing UI/persistence to expose controls whose runtime behavior is absent, partial, or applied at the wrong ownership level.

## 2. Source observations

### 2.1 Persisted model

`src/v3/track-model.js` sanitizes and preserves:
- `mixer.gain`: 0..4, default 1;
- `mixer.pan`: -1..1, default 0;
- `mixer.mute`: boolean;
- `mixer.solo`: boolean;
- `mixer.groupId`: optional identifier;
- `mixer.sends`: object.

The fields are data-model capabilities; their presence alone does not demonstrate a live audio implementation.

### 2.2 Acid instrument runtime

`src/v3/instrument-factory.js` currently creates one GainNode per instrument instance and connects `engine.out -> gainNode -> common output`.

Its public live controls include `setGain` and `setMute`. The inspected implementation does not create a per-instance StereoPannerNode or expose `setPan`, `setSolo`, `setSends` or group/bus routing.

`compileTracks()` copies selected tracks with `mixer.mute: false`, while mute is separately applied to the live gain and registry enabled state. This split should remain explicit and be covered by tests so event generation and audio muting cannot drift apart.

### 2.3 DrumKit runtime prototype

`src/v3/drum-kit-factory.js` currently binds multiple track identities to adapters that call one shared engine. It exposes the kit output, but does not create a per-track gain/pan/mute/solo channel or a per-track output tap. This matches the known PR #52 limitation: independent track mixing is not yet implemented.

### 2.4 Existing synth strips

`src/synth3.js` contains role strips for kick, clap, hat, perc, acid and lead, with level/pan/delay/reverb sends. These strips are inside a synth instance and keyed by role. They are useful internal submixes, but they cannot be treated as a general TrackId-keyed mixer for several independent tracks of the same role.

## 3. Missing or unproven runtime semantics

| Control / capability | Persisted | Live runtime evidence in inspected paths | Status |
|---|---:|---|---|
| Track gain | Yes | Acid instance GainNode; DrumKit per-track path absent | Partial |
| Track pan | Yes | No per-track pan node/API in Acid factory or DrumKit adapter | Missing |
| Track mute | Yes | Acid gain + registry enabled; DrumKit path not independently applied | Partial |
| Track solo | Yes | No global solo arbitration / solo-safe mute policy found in inspected paths | Missing / unproven |
| Track sends | Yes | Synth role sends exist, but no generic TrackId send contract | Partial, different layer |
| Group/subgroup | groupId only | No generic group bus routing demonstrated | Missing / unproven |
| Bus / return / master routing | Not fully represented by TrackModel alone | Synth has internal FX/master chain; no general routing graph demonstrated | Separate architecture needed |

## 4. Recommended ownership contract

Keep the following responsibilities separate:

1. **TrackModel** — persistent musical track settings and stable route references; no AudioNodes.
2. **MixerChannel** — one live channel per track/output tap, owning gain, pan, mute and channel sends.
3. **MixerBus** — group, subgroup, parallel, FX return and master routing; owns bus processing and routing graph.
4. **Instrument/DrumKit** — produces voice audio and owns generator resources; it does not own track pan, solo arbitration or master processing.
5. **MixerGraph / Router** — validates connections, prevents cycles, resolves destinations and owns graph lifecycle.

For a shared DrumKit, the voice output must be separable by originating track before track-specific controls. If the engine only exposes a summed voice-family output, it cannot provide independent gain/pan/mute for two tracks that trigger that same family. The routing layer must either preserve per-track event audio taps or explicitly reject that unsupported configuration.

## 5. Required semantics before calling the mixer functional

- **Mute:** silence only the target channel, including its post/pre-fader send behavior according to explicit send mode.
- **Solo:** define whether solo is exclusive, solo-safe, group-aware and whether it affects sends/returns; recompute effective mute without overwriting persisted mute state.
- **Pan:** define mono-to-stereo and stereo balance behavior, and ensure it is applied per channel before summing into a bus.
- **Gain:** define linear or dB storage/display conversion and ramp policy; avoid clicks.
- **Sends:** identify destination bus, pre/post-fader mode, send level, feedback/cycle policy and lifecycle.
- **Groups:** define parent/child ownership and how child mute/solo interacts with parent controls.
- **Routing:** validate graph cycles and preserve deterministic teardown; no hidden duplicate master chain in generators.
- **Automation:** schedule AudioParam changes against the existing transport clock; do not create a second scheduler.

## 6. Acceptance tests

Minimum future tests, separate from the DrumKit voice tests:

1. Two tracks sharing one kit and the same voice family can be independently gain-controlled.
2. Pan-left on track A and pan-right on track B produce distinct stereo channel energy; no cross-talk in controls.
3. Muting A does not silence B; unbinding A does not disconnect B.
4. Solo A suppresses non-solo channels according to the documented policy, while preserving persisted mute values.
5. Pre-fader and post-fader sends behave differently and predictably.
6. Group mute/solo and channel mute/solo combine according to a written truth table.
7. Invalid route and feedback-cycle attempts fail closed.
8. Stop/panic/dispose are idempotent and do not leave active channel or send nodes.
9. Acid P0/P1, V2, DrumKit and portable build regressions remain green.
10. OfflineAudioContext verifies routing/signal behavior; real AudioContext browser tests verify runtime integration. Neither substitutes for human listening or CPU/RAM benchmarks.

## 7. Recommended sequence

- **MIX-0:** approve the semantic contract and solo/send truth table.
- **MIX-1:** implement MixerChannel with gain/pan/mute for one independent output.
- **MIX-2:** integrate per-track DrumKit taps and prove same-voice independence.
- **MIX-3:** implement solo arbitration without mutating persisted mute.
- **MIX-4:** add buses/groups and pre/post-fader sends.
- **MIX-5:** routing graph validation, automation, snapshots and UI.
- **MIX-6:** benchmark node count, CPU, memory and glitch behavior on desktop and representative Android hardware.

Do not block Claude's current PR #52 implementation by changing its files. The immediate DrumKit task should deliver its minimum independent track output contract; this audit defines the broader mixer work that follows.

## 8. Evidence limits

This is a source-level audit of the named files on the stated base. No runtime, browser, OfflineAudioContext, audio listening, CPU/RAM or hardware tests were run for this document. Absence statements are limited to the inspected code paths, not a proof that no related prototype exists elsewhere in the repository. No code was changed.
