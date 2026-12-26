# HI-GTS — MASTER MEMORY REGISTER

**Version:** 0.1  
**Created:** 2026-12-26  
**Purpose:** durable coordination index for HI-GTS across ChatGPT, Grok, Claude, DeepSeek and OpenCode.  
**Status:** initial baseline assembled from the currently available conversation context. This is not yet a complete reconstruction of every historical project decision.

> GitHub is the durable technical source of truth. This register is an index and coordination record, not a substitute for source code, test logs, release archives or signed commits. Never mark an artifact as published or verified unless the remote object has been inspected.

---

## 0. Operating rules

1. Preserve provenance: distinguish user-provided information, AI-reported results, direct code inspection, and independently reproduced tests.
2. Use explicit evidence labels:
   - **DEMONSTRATED** — reproducible test or directly verified evidence.
   - **OBSERVED** — directly inspected code or artifact.
   - **REPORTED** — reported by an agent/user but not independently verified here.
   - **HYPOTHESIS** — plausible interpretation, not proven.
   - **NOT TESTED** — no execution/evidence.
   - **REJECTED / OUT OF SCOPE** — explicitly not accepted or not included.
3. Use explicit work statuses: **DONE**, **IN PROGRESS**, **BLOCKED**, **NOT STARTED**, **ACCEPTED WITH CONDITIONS**.
4. Never turn a reported test result into a ChatGPT-verified result.
5. Never infer that a local commit, ZIP, branch or report exists on GitHub. Verify the remote branch/file/commit.
6. Keep original archives immutable. Work on dedicated branches and preserve SHA-256 values.
7. No merge without Nano's explicit approval. Draft PRs are acceptable for review; do not silently merge.
8. When a new report supersedes an old one, retain the old record and mark the new state with date and reason.
9. Keep workstreams separate when their evidence differs (runtime, persistence, audio quality, lifecycle fault recovery).
10. When context is missing, search this register, GitHub and available artifacts before asking Nano to repeat information.

## 1. Project identity and coordination

- Project: **HI-GTS / GTS** (Generative Tekno Sequencer and related synth/plugin work).
- Artistic identity **Dr. Nano-Psykatrie** is distinct from the HI-GTS software project.
- Direction: web + desktop, plugin + standalone; hybrid musical intelligence (rules + generative/adaptive algorithms) with human control priority; open-source/community ambition.
- Coordination roles:
  - **Nano:** project owner and final decision-maker.
  - **ChatGPT:** coordinator, state register, technical synthesis and cross-audit; must distinguish evidence from claims.
  - **Grok:** independent auditor / counter-expertise and artifact examination.
  - **Claude / OpenCode:** development agents on bounded missions.
  - **DeepSeek:** technical auditor where assigned.
- Do not conflate separate Claude sessions or attribute a commit to a particular session without evidence.
- All missions for another AI must be provided in full, copy-ready text in the conversation. Do not contact the agent or publish a mission on GitHub unless explicitly requested.

## 2. Current master status

| Workstream | Current status | Key note |
|---|---|---|
| Phase 2 PR #63 strict export correction | **ACCEPTED WITH CONDITIONS** | Independent Grok replay reported; remote publication still unverified/absent at last check. |
| DrumKit factory/runtime | **DEMONSTRATED in Node + fake-audio** | Topology, isolation, nominal lifecycle, descriptor runtime hydrate. Not project persistence or real audio validation. |
| DrumKit PERSIST-1 | **NOT DONE** | No dedicated project schema/sanitize/restore path demonstrated. |
| DrumKit lifecycle retry | **OPEN** | dispose exceptions swallowed and registry removal occurs before successful disposal, per code audit. |
| Drum browser/audio validation | **NOT TESTED in recent audits** | Browser routing test exists; do not claim it ran. |
| DrumKit expansion (707/909/Analog Rytm/DRM1) | **NOT STARTED / DEPENDENT** | After persistence and definition registry architecture. |
| Plugin/standalone architecture | **IN PROGRESS across project** | Requires per-workstream current PR/status verification. |
| GHI harmonic intelligence | **PLANNED / INTEGRATION WORKSTREAM** | Torus/scale-circle model; affects Acid/Lead pitch only in prior plan; verify current branch before implementation claims. |
| Mixer / routing | **ARCHITECTURAL REQUIREMENT** | Dynamic channel strips, groups, buses, sends/returns, inserts, sidechain, FX, snapshots, automation, mastering; audio routing matrix distinct from musical relations. |

## 3. Phase 2 — PR #63 strict export correction

### 3.1 Baseline and artifacts

- Repository: `NanoPsykatrie/HI-GTS`.
- Examined base: `8e6d126761d2acccd8e159724b08652ce09bdbb0`.
- Original candidate ZIP SHA-256:  
  `f65c0762d31ae8aaf3548b83122b3fd22d06fc0c542b717e71c2b7b967a61952`
- Strict fix ZIP SHA-256:  
  `1390c9a216b5e2278d07c01dcb428fb1068087db5609e84acbf0e0922ecc95e8`
- Developer replay logs SHA-256:  
  `6b32af08398f8961a36ed73100776cc72fcd84daa0b798717ca39026da0fcd7b`
- Independent Grok replay logs SHA-256:  
  `f7504943242a2486c67a6be897e52b4b1d7bd9c5af736b925804f1e4b172de45`
- Independent Grok report SHA-256:  
  `d95c6a7ceb22e1a6abb5a7a5382e2e56e57240887f961811fb7cd17bfbe24464`
- Latest Grok DrumKit gap/PERSIST plan report SHA-256:  
  `b141059b005fd7df7def3e685a15ac68f6b3fe80f26ec5f2bf1b06947ea77ca5`
- Local commit reported: `d320f4f85f2121946289346ad86e34b417d884a6`.
- Local branch reported: `fix/pr63-phase2-export-contract-strict-2026-12-26`.
- **Remote status:** commit/branch was reported as not pushed and was not verifiable on GitHub in the latest reports. Do not claim published.

### 3.2 Contents and required integration

The strict ZIP contains five members:
- `serialize.js`
- `test-serialize-export-contract.js`
- `PR63-PHASE2-DRUMKIT-SCOPE.md`
- `PR63-PHASE2-FIX-REPORT.md`
- `PR63-PHASE2-FIX-REPLAY-LOGS.txt`

It does **not** contain the candidate's TrackModel, InstanceModel and V3 compatibility tests. Full integration/replay requires:
- model/compat test files from the original candidate; plus
- strict `serialize.js` and strict contract test from the fix ZIP.

Keep original candidate and strict fix archives unchanged.

### 3.3 Findings

- Strict destructive confirmation: `opts.confirm !== true`; truthy non-boolean values rejected.
- Malformed/empty V3 structures including `dna: []`, `v3tracks: {}`, `v3instances: {}` are detected as export losses.
- `exportV2` throws if losses are detected; source project is not mutated in tested cases.
- `known` whitelist is explicitly top-level only; nested unknown fields are outside the contract.
- `dna: null` is treated as absent; Grok assessed this as a minor residual.
- `saveNativeProject` is an alias of `toProject`, not a separate durable storage backend.

### 3.4 Independent replay reported by Grok

Reported executed by Grok on a clean base clone with candidate model/compat tests and strict overlay:
- build: exit 0
- strict serialize-export contract: 30/30
- track model: 20
- instance model: 38
- V3 compatibility: 65
- V2 suite: exit 0
- dual-acid: 13
- drum-kit factory: 70
- extra adversarial tests: 12/12
- Playwright: **NOT EXECUTED**

These are **GROK-REPORTED independent results**, not a claim that ChatGPT reran them.

### 3.5 Decision and remaining gates

**Decision: ACCEPTED WITH CONDITIONS.**
1. Publish exact verified content to a dedicated GitHub branch and Draft PR.
2. No merge without Nano + ChatGPT approval.
3. Do not claim browser/Playwright validation.
4. Do not claim DrumKit PERSIST-1 complete.
5. Decide explicitly whether generated `dist/` artifacts belong in the integration.

## 4. DrumKit — evidence boundary and roadmap

### 4.1 Existing tests

Base: `8e6d126`; directory: `workbench/higts-dev4/tests/v3/`.

Files:
- `test-drum-kit-factory.js` (~246 lines; ~56 `ok()` calls; report states 70 green assertions including sub-assertions)
- `test-drum-engine-808.js`
- `test-browser-drum-routing.js`

Factory test header explicitly says it proves topology and lifecycle only; real sound/levels are assigned to browser test / OfflineAudioContext.

Factory tests use fake Web Audio graph (`fake-audio.js`) but real 808 voice/channel/registry/runtime code.

### 4.2 Demonstrated factory/runtime coverage

Reported test coverage:
1. Four tracks/one kit; bindings and registry; kick/snare/hat/tom mapping; disjoint paths converging at kit output; initial gain/pan.
2. Two independent kick instances; separate nodes and parameters; no cross-talk; separate hat oscillator banks.
3. Mute/solo, multi-solo, mute precedence and restoration.
4. Multi-kit isolation; solo/panic/dispose of one kit does not affect another; duplicate instrumentId rejected.
5. Track removal, voice destruction, node disconnect, repeated removal no-op, last track destroys kit once.
6. Idempotent dispose/panic and registry disposal.
7. Scheduler event routing; frozen events not mutated; timing/microtiming/ratchets; mismatched track rejected.
8. Validation failures and rollback; missing StereoPannerNode fails explicitly without orphan nodes in tested case.
9. `describe()` contains no AudioNode; descriptor hydrate reproduces descriptor; hydrated mute works; invalid descriptor/unknown definition rollback registry.
10. Dense scheduler preserves ratchets, accents and offsets without loss/duplication in fake graph.

**Evidence class:** DEMONSTRATED in Node + fake-audio for topology, isolation, nominal lifecycle and descriptor runtime round-trip. This is not project-file persistence.

### 4.3 Explicit non-claims

Not demonstrated by current factory suite:
- `toProject` / project sanitizer / `v3drumKits` project schema;
- file-project round-trip and recreation of kits/audio;
- retry when `voice.dispose()` throws;
- actual browser audio quality, RMS, clicks, nonlinearities;
- multiple drum definitions such as 707/909/Analog Rytm/DRM1;
- PERSIST-1;
- V2 export-loss detection does not restore DrumKits.

`describe()` / `createDrumKitFromDescriptor` is a kit descriptor (definition + tracks + mixer), not a global HI-GTS project schema.

### 4.4 Code observations and lifecycle risk

Grok reports:
- `toProject` / project sanitize has no dedicated `v3drumKits` branch; deep-copy preservation is opportunistic only.
- `releaseTrack` / `dispose` catches and swallows exceptions; track is removed before successful disposal. If disposal throws, retry/reference recovery is not demonstrated and an orphan/resource leak is possible.
- Browser test file exists but was not executed in the recent audit.

### 4.5 Grok's PERSIST-1 direction (proposal, not approved implementation)

Use the existing descriptor from `describe()` as the persistence representation:
- `kitId`
- `definitionId`
- `tracks[]` with `trackId`, `instrumentId`, `roleId`, `params`, mixer data.

Proposed source of truth: persist descriptors in `S.v3drumKits`; avoid a redundant second bindings array if the descriptor already contains track bindings. Recreate runtime via `createDrumKitFromDescriptor` after project sanitization.

Unknown `definitionId` policy (soft skip/warning vs hard load failure) requires Nano's decision. This proposal is **not yet an approved schema or implementation**.

Suggested acceptance test: `describe → JSON → createDrumKitFromDescriptor → describe` deep equality plus multi-kit isolation. Also test unknown definition policy.

### 4.6 Separate DrumKit workstreams

Recommended decomposition:
1. **PERSIST-1** — native project serialization + hydration.
2. **DRUM-LIFECYCLE-RETRY** — fault-injection for dispose errors, visible errors, retained references/retry/rollback.
3. **DRUM-AUDIO-VALIDATION** — browser / OfflineAudioContext, levels/RMS/clicks and relevant L0–L5 criteria; no imaginary L2 pass.
4. **DRUM-KIT-EXPANSION** — future 707/909/Analog Rytm/Vermona DRM1 definitions, only after persistence and definition registry are ready.

Grok's suggested order: PERSIST-1 → LIFECYCLE-RETRY → AUDIO-VALIDATION → EXPANSION. Lifecycle can potentially overlap slightly; dependency order should be rechecked by implementation agents.

## 5. Wider architecture requirements already recorded

- Mixer: dynamic per-track/per-instance console with no fixed eight-channel ceiling; channel strips, groups/subgroups, audio buses, parallel buses, pre/post sends/returns, inserts, sidechain, FX, snapshots, automation and mastering. Keep audio routing matrix distinct from musical relationships.
- Drumkit browser: selectable profiles including TR-707 (digital/sample), TR-808 (analog-style synthesis), TR-909 (hybrid), Elektron Analog Rytm (machines/algorithms per voice, sample layer and processing), Vermona DRM1 (eight analog channels).
- GHI: harmonic intelligence based on Áureo Puerta Carreño / “Secret Pattern of Music” torus and scale circles mirrored around D; earlier integration concept affects Acid/Lead pitch only and should be gated so GHI OFF is behavior-identical. Verify current source/branch before implementation claims.
- Groove intelligence: use the reusable “Skill — Ingénierie de l’intelligence musicale”; distinguish audio observations, documented history, producer practices, corpus regularities, interpretations, hypotheses and design decisions. BASSE ≠ BASSLINE; separate musical function, rhythmic organization, pitch, articulation, timbre.
- Plugin/standalone: pure DSP may be portable to native plugin; Web Audio nodes are not native plugin code. Preserve human control and host integration.
- MIDI/transport: previous V3 audit questions included Start on first F8 after FA, Stop+Continue, same-timestamp Web MIDI ordering, CC/transport. Do not treat unverified claims as resolved.

## 6. Studio and workflow context (only when relevant)

- Ableton Live 12 on Windows 11; MPC X original OS 3.10.1; StudioLive 16.0.2 USB; USAMO sync reported excellent but consumes one channel + one aux.
- Two Yamaha RS7000 are in repair; 24-point Neutrik patchbay not currently used but intended for studio reintegration.
- Mixer comparison previously considered Tascam Model 24 vs Tascam 2400; preference leaned Model 24 subject to routing/USAMO trade-offs.
- Gear inventory includes Moog Sub Phatty, MAM MB33, Korg EA-1, UB-Xa Mini, Crave, Edge, K-2, Volca Sample 2, TB-3, Shruti-1, effects, BeatStep Pro, APC Mini, Launch Control classic, UC-33, Kenton MIDI Thru-5, Beyerdynamic DT 900 Pro X, LD Dave 15, JBL PartyBox 120 and Mackie Mix5. Reconfirm current setup before making purchases/routing decisions.

## 7. Immediate next actions

1. **Grok / publication task:** publish the exact Phase 2 strict fix only after validating that the local archive contents and required candidate test files are available; create a dedicated branch + Draft PR; no merge.
2. **ChatGPT coordinator:** verify remote branch, commit, file list, SHA-relevant content and CI status after publication. Do not infer success from a report.
3. **Nano decision required:** unknown DrumKit `definitionId` policy for PERSIST-1 (warning/skip vs hard failure).
4. **Development mission:** implement PERSIST-1 only after architecture review confirms the descriptor schema and project load pipeline.
5. Keep lifecycle retry and audio validation as distinct workstreams.

## 8. Missing information / reconstruction queue

This initial register does not yet contain a complete file-by-file inventory of every historical PR, all prior architecture decisions, all test suites, or every SHA ever discussed. These must be reconstructed from GitHub PRs, branches, commits and project docs, then added with provenance. Do not pretend the index is exhaustive.

---

## 9. Update log

- **2026-12-26:** Initial master register created from available context. Added Phase 2 strict audit status, DrumKit test evidence boundary, Grok PERSIST-1 proposal, open risks and next actions.

---

## 10. Product completion gates — HI-GTS as a usable instrument

**Source:** Nano's product-level assessment supplied 2026-12-26. This is a strategic assessment/roadmap, not an independently audited code report. Preserve the distinction between existing reported components and integrated product proof.

### 10.1 Existing foundation (reported baseline, not necessarily one merged product)

- Sequencer/pattern V2 core and V3 layers (tracks, instances, DNA, partial GHI).
- DrumKit 808 runtime in memory with isolation, mute/solo and nominal dispose.
- Dual Acid and instance factories advanced on some branches, not necessarily unified in one merged product.
- Strict V2 export correction reduces silent data loss, but remains subject to publication/integration gates in §3.
- Substantial architecture documents exist (Session TX, PLC, Groove, PolySynth primitives), but many are not integrated into one build.

### 10.2 Definition of “finished” — web instrument V1

HI-GTS is not considered a finished web instrument until there is one reproducible product baseline, not a collection of disconnected branches and prototypes.

Required product gates:

**P0-A — Unified product baseline**
- One designated release branch/tag and one reproducible web build.
- CI green on that exact SHA.
- A repeatable musical smoke-test scenario executed against that build.
- All agents and contributors work against the same declared baseline.

**P0-B — End-to-end multi-instrument chain**
- Two independent Acid instances produce separately measurable audio (not merely two objects).
- Save/reload preserves their parameters and patterns.
- Disposing one instance does not break the other.
- V2 backward compatibility/non-regression is tested.
- All evidence must be tied to a published SHA.

**P0-C — DrumKit project persistence**
- Native project persistence for DrumKit descriptors, including sanitize, save, reload and runtime recreation.
- This is PERSIST-1; current factory descriptor hydration alone does not satisfy it.
- Unknown `definitionId` policy must be explicitly decided and tested.

### 10.3 Instrument-grade validation gates

**P1-A — Audio proof**
- Execute browser/OfflineAudio tests and document actual measurements.
- Validate clicks/transients, levels/RMS, nonlinearities where relevant, and long-session stability.
- Do not infer audio quality from fake-audio graph tests or Node green counts.
- Respect the existing L0–L5 validation framework; do not claim an L2 pass without measurements and thresholds.

**P1-B — Transactional project replacement**
- A failed multi-engine project load must leave the previous runtime intact.
- Define and test transactional load/rollback across synths, DrumKits and other engines.
- This is a separate reliability gate beyond simply serializing descriptors.

**P1-C — Real hardware MIDI/transport**
- Verify master/slave, clock, Start/Stop/Continue, stuck-note prevention, port changes and recovery on real DAW/hardware.
- Evidence should identify the actual DAW/device, connection/routing, test scenario and observed result.
- Code presence or simulated MIDI tests do not count as real hardware proof.

### 10.4 Native plugin / standalone gate

A VST3/standalone product requires an additional portability phase:
- Extract a portable core (generation, event model, project state) independent of DOM, `localStorage` and browser-only Web Audio.
- Establish a clean boundary between portable DSP/core and web adapter/UI.
- Build and test a first native binary (MIDI-first may be a sensible first milestone; audio follows).
- A feasibility study or architecture document is not a delivered native plugin.

This phase follows the integrated web instrument gates; it must not substitute for them.

### 10.5 Priority roadmap

| Priority | Deliverable |
|---|---|
| **P0** | One unified web build + Dual Acid measurable audio + save/reload + isolated disposal |
| **P0** | DrumKit PERSIST-1: descriptor → native project → recreate runtime |
| **P1** | Lifecycle disposal under injected failures; no orphaned resources |
| **P1** | Browser audio suite + long-session stability |
| **P1** | Real studio MIDI output/transport validation |
| **P1** | Transactional project replacement / rollback |
| **P2** | Expanded mixer, additional drum definitions, full PolySynth engine |
| **P2** | Native portable core and first plugin/standalone binary (after web baseline and core proof) |

### 10.6 Product-level conclusion

The principal blocker is not a shortage of feature ideas or architecture documents. It is the absence, so far, of integrated proof on one declared build SHA.

Shortest credible path to a usable V1:
1. Declare and stabilize one product baseline.
2. Close Dual Acid measurable audio + save/reload + independent disposal.
3. Close DrumKit PERSIST-1.
4. Prove V2 non-regression.
5. Run browser audio and long-session validation.
6. Validate real MIDI/transport on studio hardware.
7. Only then widen engines/kits and proceed to native plugin extraction.

This sequence is a roadmap recommendation, not evidence that these gates have already passed.

## 11. Update log

- **2026-12-26:** Initial master register created from available context.
- **2026-12-26:** Added Nano's product-level completion gates: unified build, Dual Acid end-to-end proof, DrumKit persistence, transactional project replacement, browser audio, real MIDI hardware, and native plugin portability phase.