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

## 12. ChatGPT independent product-readiness audit — 2026-12-26

**Method:** read-only inspection through GitHub: repository metadata, branch/PR metadata, commit comparisons, source files, workflow run metadata and job logs. No source was modified and no local test suite was run by ChatGPT. Conclusions below distinguish direct source/CI observations from reported audit documents.

### 12.1 Executive verdict

Nano's product-completion roadmap is directionally correct, but it understates three immediate blockers:
1. The repository has no declared, main-rooted product baseline. The most advanced workbench is still a stacked candidate branch, not a released product line.
2. The current P0 DrumKit persistence design (PR #57 / DRUM-PERSIST-0) is not safe to implement as written; the later critique PR #70 identifies multiple concrete serialization and transaction errors.
3. Hardware MIDI lifecycle needs to be treated as a reliability gate, not only a later compatibility check: the Grok audit recorded a hot-port removal path that can strand ledger state and potentially leave notes held.

Positive correction to earlier project summaries: browser audio tests were in fact executed by GitHub Actions on the candidate SHA. Grok's separate replay did not run Playwright, but CI did. This is real evidence for measured routing/audio behavior, not sound-quality or listening validation.

### 12.2 Repository convergence and product baseline

Direct GitHub observations:
- Default branch is `main`, inspected at `69ef215d1bc72fcda668857e08f9f26c2cfe8047`. Its current combined status and workflow-run query returned no checks/runs for that SHA.
- The current dev.4 candidate branch `feat/project-load-coordinator-plc1-acid-staging-2026-12-26` at `6f96f4b1abbac9b587cbd4da38fd45b361a01c49` compares to main as **230 ahead / 24 behind**, status `diverged`, merge base `3ee11313b8787aba7b89d430e4e2ff05d02b147d`.
- PR #63 head `8e6d126761d2acccd8e159724b08652ce09bdbb0` is a 61-commit, 32-file aggregate candidate. It targets the older Drum Engine branch `feat/drum-engine-808-core-2026-12-25` at `c96dc3660b9076d8d80ab08329d575459a7e51a1`, not main. It descends from the PLC/DrumKit stack; it is not an isolated plugin PR.
- PR #63 remains Draft/open/unmerged. The candidate contains `workbench/higts-dev4/build.js`, generated `index.html`, `dist/artifact-fragment.html`, `dist/gts3-engine.js`, tests and workflow. This is a buildable candidate, not a promoted release baseline.
- Branch map PR #66 reports a separate divergence earlier in the Drum Engine history: PR #45→#47 and #47→#48 are divergent; PR #47 was `mergeable=false`. PR #48 onward has a verified DrumKit/PLC ancestry stack (#48→#50→#51→#52→#55→#59→#60), while #63 is an aggregate descendant targeting the older #48 base. Reconcile this history deliberately; do not merge stacked PRs as independent changesets.
- PR #66 is a Draft documentation map, not a merge or integration.

**Verdict:** P0-A (one baseline) is not closed. A reproducible candidate build exists, but no single release branch/tag/main-rooted SHA is designated and green.

### 12.3 CI evidence — important correction

**Run #109 / PR #61 validation-only**
- SHA: `dab77a12d832fc0e9d5e43229b4cfa85613d6705` (PLC-1A staging/disposal stack).
- GitHub Actions run `51961147523`: completed **success**.
- Job rebuilt the dev.4 app, ran the integrated suite and uploaded artifact `hi-gts-dev4-standalone-preview` (artifact ID `17917800735`, 14-day retention).
- Log summary: V2 intact 11; V3 portability 59; V3 unit 126; compatibility 59; transport 55; CC 33; GHI 67; InstanceModel 36; DrumKit factory 70; Dual Acid browser 12; DrumKit browser routing 24; browser synth 46; V2 golden/B suites; total **0 failures**.
- PR #61 is closed without merge; this is validation evidence for that exact SHA, not a release.

**Run #113 / PR #63 head**
- SHA: `8e6d126761d2acccd8e159724b08652ce09bdbb0`.
- GitHub Actions run `51963392818`: completed **failure**.
- Exactly two test groups failed in the log: `v3-track-model` and `v3-instance-model`. Their existing tests still expect `exportV2` to return a lossy V2 project; the candidate serializer now throws when V3 tracks/instances exist. This is a contract/test mismatch that must be resolved, not ignored.
- All browser suites shown later in the same log passed, including Dual Acid 12/12 and DrumKit routing 24/24. Thus the CI is not green overall, but browser audio tests did execute and pass on this exact SHA.
- Historical V2 and golden/B tests in this run passed; overall run remains failed.

**Interpretation:** Dual Acid and DrumKit audio routing have stronger browser evidence than previously recorded. The current #63 candidate still does not have a green full CI run.

### 12.4 Dual Acid — evidence and remaining gap

On `8e6d126...`, `tests/v3/test-browser-dual-acid.js` exercises:
- two distinct engine objects and two GainNodes;
- two distinct bindings and increasing dispatch counts;
- separate per-instance AudioContext analyser RMS above threshold;
- muting A makes A silent while B continues;
- disposing A leaves B active and audible;
- Stop sends allNotesOff to the remaining instance;
- Acid events route once to MIDI send and not to legacy Acid audio.

**DEMONSTRATED by GitHub CI:** browser-level two-instance audio independence, mute isolation, disposal isolation and scheduler dispatch on the tested Chromium run.

**Partial / not yet proven to the strict product criterion:** the save/reload portion checks canonical serialization success and the counts of two instances/two tracks after reload, but does not assert exact restored parameter values and exact pattern-step contents after the actual page reload. Add a golden before/after comparison of the full project state and runtime parameter values. The test does not prove physical MIDI output or listening quality.

**Verdict:** Dual Acid is close to the stated P0, not merely an in-memory object prototype. Close the exact-value save/reload assertions and rerun full CI on a published candidate SHA.

### 12.5 DrumKit — current state and PERSIST-0 design defects

**Runtime/audio:** PR #55 code and tests establish per-track 808 voices/channels and a shared kit output. GitHub CI on `dab77...` and `8e6d126...` reports 70 factory assertions and 24 Chromium browser routing/audio assertions. The browser test uses real 808 voice/channel/registry code in OfflineAudioContext and AudioContext; it measures cross-talk, gain, pan, mute, solo, hat isolation, parameter isolation, accent/velocity, linearity and lifecycle. It is not a listening test, fidelity certification, CPU/RAM benchmark or long-run test.

**Persistence is not implemented:** `serialize.js` on PR #63 head has no dedicated `v3drumkits` project-model path. The current `describe()` result is a runtime inspection descriptor, not a canonical project schema. No native project save/reload/recreate test for DrumKit is present in the inspected suite.

**PR #70 critique of PR #57 (documentation-only, Claude-authored; methodological rather than human-independent review) identifies these concrete defects on code SHA `cd9c918cc0242b89e652a8f559aa89c26ba91d49`:**
- `toProject` deep-copies unknown `v3drumkits` without validation, while `sanitizeProject` silently drops unknown keys; a V2 dormant file containing only this key can lose it without a note.
- `v3.requires` proposed in #57 is not a working mechanism: current serialization does not preserve/read it.
- `exportV2` can leak `v3drumkits` because it is not in the deletion list; it also removes `v3tracks` entirely, including their mixer state.
- `TrackModel.sanitize` strips `kitId`; do not store the association there without changing the model contract.
- Reusing the live shared registry for hydration fails when the same instrument IDs are already registered. Acid uses a separate staging factory/registry.
- “Kits before Acid” is not enough for atomic replacement: Acid hydrate's empty-target path destroys the prior Acid runtime; old kits also need to remain live until the new Acid and kits are verified and published together.
- No application path outside the V3 source calls `createDrumKit*`; DrumKit is not yet wired into UI/transport/project hydration. A future hook must prevent duplicate legacy V2 drum audio.
- `describe()` duplicates `mixer`, `instrumentId` and `roleId` already owned by TrackModel; persisting it directly creates two sources of truth.
- `releaseTrack` removes indexes before calling dispose and swallows exceptions; retry/reference recovery is not demonstrated.
- Solo restoration semantics and edit cascades (delete track/binding/kit, change role, duplicate track) remain unspecified.

**Recommended architecture (PR #70 proposal, NOT Nano-approved):**
- Separate pure `DrumKitModel` persisted as `S.v3drumkits`: `kitId`, `definitionId`, `bindings[{trackId, params}]`.
- `TrackModel.mixer` remains the single persisted source for gain/pan/mute/solo; do not duplicate it inside the kit model.
- Keep runtime DrumKit instances and AudioNodes out of project JSON.
- Unknown definitions should preferably remain opaque/dormant and round-trip without loss, rather than making the entire project unreadable. This requires an explicit envelope and tests.
- Replace nonfunctional `v3.requires` with a tested format-version policy; PR #70 suggests conditional `v:4` when kits exist. This needs Nano's arbitration.
- Hydrate new kits and Acid in staged, generation-scoped registries; publish only after all verify; dispose previous generation after commit.
- Add fault-injection lifecycle tests separately.

**Verdict:** DrumKit PERSIST-1 remains P0 and should not be implemented from PR #57 without adopting/correcting the PR #70 findings and resolving the open product decisions.

### 12.6 Transactional project loading

- PR #58 is a design document for **Acid-only** transactional project replacement. It explicitly excludes DrumKit, unified mixer and seamless playback; it is not a delivered coordinator.
- PR #59 implements non-publishing Acid runtime staging; PR #60 adds observable/retryable Acid disposal. These are Draft/unmerged. They do not prove one multi-engine ProjectLoadCoordinator across Acid + DrumKit + mixer + document state.
- The intended transaction must keep old document + all old runtimes active until all new family runtimes validate; only then publish a single coherent generation. Failure before commit leaves old project intact; post-commit cleanup failure is reported/retryable without reverting the new project.
- Treat cross-family transaction as a dependency of reliable DrumKit persistence, not a distant polish item. It can be a P0 sub-gate for a production-safe V1.

### 12.7 MIDI / transport reliability

- PR #69 is a Draft documentation record of Grok's audit, not a code fix or hardware test.
- Reported source risk: `removePort(name)` removes the port and queued messages without first panicking active notes or reconciling the note ledger; the UI hot-port removal path calls it without panic. Reconnecting under the same name may risk stale ledger state.
- The report proposes port-scoped panic before removal, explicit release/unconfirmed/cancelled states, port generations, and tests for repeated notes, queued Note Off, mode changes and slave-clock loss.
- No physical DAW/device campaign is evidenced by PR #69. SPP Master emission is a separate undecided product requirement.
- **Priority adjustment:** for a V1 that advertises reliable external MIDI, note lifecycle/hot-port safety and a basic real-device campaign should be P0/P1 release gates, not postponed after unrelated mixer expansion.

### 12.8 Generator and mixer scope — missing acceptance gates

Direct source observation on PR #63 head:
- `TrackModel` stores generator types (`manual/style/algorithm/ai/external-midi/imported`), but its `eventsForTracks()` reads `track.pattern`, applies probability/ratchets and emits events; it does not dispatch on `track.generator.type` or execute those generator engines.
- `compose.js` is a real generation path for grammar roles, but uses V2 `genTrack` for roles outside the grammar. This is a hybrid/legacy adapter, not proof of a generic V3 per-track generator registry.
- Therefore the V1 musical smoke test must exercise the actual intended user-facing generation workflow (style/DNA/compose or explicitly declared manual-pattern workflow) through scheduler to audio and MIDI. Do not advertise all TrackModel generator types as implemented.
- PR #53 mixer audit reports TrackModel persists gain/pan/mute/solo/group/sends, while Acid runtime has gain/mute but lacks per-instance pan/solo/sends/group routing; DrumKit has per-track channels but solo scope is kit-local. Full bus/group/parallel/send/automation mixer can remain P2, but a minimum honest per-track strip (gain, pan, mute, clearly scoped solo) should be P1 before calling the multi-instrument mixer complete.

### 12.9 Plugin / portable core

- `build.js` emits `dist/gts3-engine.js` without DOM or Web Audio adapters, which is a useful portable JavaScript bundle.
- It still includes V2 `engine.js` and `styles.js`; V3 `core3.js` delegates to `GTS3.v2`, and `compose.js` uses V2 generation for legacy roles. It is not yet an independent V2-free musical CORE.
- No native VST3/CLAP/AU project, native host adapter, parameter ABI/state contract, or plugin binary was identified in the inspected candidate. Native plugin/standalone remains a later phase.

### 12.10 Revised priority recommendation

| Priority | Close-out gate |
|---|---|
| **P0-A** | Select one candidate SHA; reconcile the 24-commit main divergence and the earlier #47/#48 history; produce reproducible build + green full CI + published smoke-test evidence. |
| **P0-B** | Dual Acid: preserve exact patterns and parameter values through save/reload; two measured independent outputs; mute/dispose isolation; V2 golden/non-regression. |
| **P0-C** | DrumKit project model + save/reload + recreate runtime; schema/versioning and unknown-definition policy decided; no lossy V2 leak. |
| **P0-D** | Cross-family transactional load for document + Acid + DrumKit; old runtime survives any pre-commit failure; cleanup retry after commit. |
| **P0/P1-E** | MIDI note lifecycle/hot-port panic and no stale port generations; then DAW/hardware clock/transport validation. |
| **P1-F** | Browser audio/session stability: clicks/transients, RMS/headroom, L2 aliasing/nonlinearities/THD+N/IMD where applicable, CPU/RAM, long-run and listening. Existing OfflineAudio routing tests are a strong base, not final quality proof. |
| **P1-G** | Minimum live per-track mixer controls (gain/pan/mute and defined solo semantics); full buses/groups/sends/automation later. |
| **P2** | Additional drum definitions, full PolySynth, advanced mixer, broader UI/skins, native plugin after portable-core boundary. |

### 12.11 Shortest low-risk sequence

1. Freeze feature work temporarily; declare the candidate source SHA and reconcile Git ancestry. Do not merge the 61-commit aggregate PR #63 wholesale.
2. Fix the two exportV2 test failures on top of the strict contract; rerun the entire workflow and require a green run on the exact new SHA.
3. Tighten Dual Acid browser test to assert exact serialized patterns/params before and after reload, not only instance/track counts.
4. Implement a corrected DrumKitModel and project serializer/hydrator; do not copy `describe()` as project JSON.
5. Integrate DrumKit and Acid under one staged cross-family transaction and generation-scoped registries; fault-inject failures.
6. Fix MIDI hot-port removal/note ledger and add mock regression tests; then run the physical DAW/hardware campaign.
7. Validate minimum per-track mixer and audio quality on Chromium; listen and run long sessions before release.
8. Tag and publish Web V1; only then expand kits/PolySynth and start native plugin extraction.

This is ChatGPT's read-only audit and recommendation, not an independent code execution or an approval to merge. The cited PRs #53/#57/#58/#62/#64/#66/#69/#70 remain proposals/audits unless their live GitHub state changes.


## 13. User hands-on test report — dev4 standalone preview (2026-12-26)

**Source:** direct user testing of the downloadable standalone preview associated with workflow run `51961147523`, candidate SHA `dab77a12d832fc0e9d5e43229b4cfa85613d6705`. These are user observations on this build, not universal product certification.

### 13.1 Positive observations

- The machine generates sound and the different styles correctly.
- Generators and synths have noticeably evolved and are beginning to sound good.
- GHI changes harmonics and appears musically coherent to the user.

### 13.2 Defects / limitations observed

- MIDI output still causes audible crackling/grizzling on the user's external hardware.
- MIDI appears to transmit notes that are too low for the user's external synthesizers to play usefully. Root cause is not established; investigate note-number/octave mapping, per-track transpose, external synth key ranges, timing/clock congestion, event density, velocity and port routing before changing behavior.
- “Composition coordonnée V3 · expérimental” does not work in the user's test.
- The user cannot return from that V3 mode to V2. This is a serious usability/recovery defect: mode switching must be reversible and failure-safe, and V2 must remain accessible. Do not treat coordinated V3 composition as a usable feature in this build.

### 13.3 Classification and next verification

- Style/sound generation: **USER-OBSERVED WORKING** on this candidate.
- Synth/generator sound quality: **USER-OBSERVED IMPROVED / PROMISING**, subjective listening evidence, not formal audio measurement.
- GHI harmonic behavior: **USER-OBSERVED COHERENT**, not a full harmonic correctness audit.
- MIDI crackling and low note range: **USER-OBSERVED DEFECTS**, root cause **UNKNOWN / NOT DIAGNOSED**.
- Coordinated V3 composition: **USER-OBSERVED NOT WORKING**.
- V3-to-V2 fallback: **USER-OBSERVED NOT WORKING**; elevate reversible mode selection/fallback to a release-blocking usability requirement if the experimental mode is exposed in the test build.

Recommended focused test missions: (1) capture actual MIDI note numbers, timestamps, channels, velocities and clock bytes for a short pattern; compare with expected pitch and target synth ranges; (2) isolate MIDI note output from MIDI clock/transport and test event density/throttling; (3) reproduce V3 composition failure with console/error trace and define a reliable V2 fallback; (4) repeat on a clean reload and record exact build SHA/browser/device setup.

## 14. Dual Acid / Évolution — contre-expertise Grok et CI PR #74 (2026-12-27)

### 14.1 Correction de provenance

La référence dab77a12d832fc0e9d5e43229b4cfa85613d6705, utilisée dans le premier rapport de Claude principal, est un commit docs(plc) sans lien technique direct avec Dual Acid (vérification API signalée par Grok). Ne pas l'utiliser comme base technique du diagnostic Dual Acid.

Références pertinentes :
- Base / preview : 10465554fe23c3d3f9fb63769dd72c542aaf3961
- PR #74 head : 04a200f3d8a63231965afa401e48de31aaa210c2
- PR #74 : fix/dual-acid-raf-invalidation-2026-12-27 → base fix/preview-controls-routing-2026-12-27
- PR #74 reste Draft / ouverte / non fusionnée.

### 14.2 Contre-expertise indépendante Grok — lecture seule

Méthode : inspection statique + diff. Aucun navigateur, test, audio ou MIDI matériel exécuté par Grok.

**Dual Acid pattern — CONFIRMÉ comme défaut de modèle produit (P1) :**
- v3DualCreatePair copie le pattern Acid historique vers S.v3tracks[].pattern sous forme de snapshot.
- Aucun chemin ultérieur identifié ne réécrit ces patterns V3 depuis les éditions de la grille V2 (Note +/−, Mut, Gen, Morph).
- Le chemin audio Dual Acid consomme les patterns V3 compilés ; le chemin historique/MIDI peut continuer à lire S.tracks.acid.
- La sérialisation conserve séparément S.tracks et v3tracks : save/reload conserve donc le snapshot V3, pas une synchronisation live implicite.
- Conséquence : risque de divergence grille affichée / MIDI / audio Dual Acid si l'utilisateur continue à éditer la grille historique après création de la paire.
- Il s'agit d'une absence de synchronisation observée statiquement, pas d'une mesure audio. La décision produit reste à arbitrer : snapshot explicite (avec UI claire) ou synchronisation live avec contrat de source de vérité et tests.

**Évolution — verrouillage voulu, pas bug Dual Acid :**
- structLocked() correspond à la lecture avec pattern évolué actif (playing && PS.P), pas au seul flag persistant evoOn.
- Les éditions structurelles de la base sont bloquées pendant cette lecture afin de ne pas éditer une base alors que la grille représente le pattern évolué.
- Le verrouillage est réversible à l'arrêt ; la capture de l'évolué est une voie prévue.
- Ne pas supprimer ce verrouillage sans décision produit. Les deux symptômes Dual Acid et Évolution sont indépendants ; éviter de les fusionner dans un seul diagnostic.

**PR #74 — SA3 :**
- Grok confirme statiquement que l'invalidation RAF/timeout et le garde de génération ciblent le scénario d'ancienne écriture après hydrate/restore avec ID réutilisé.
- Le correctif ne synchronise pas les patterns et ne peut pas résoudre le défaut de snapshot pattern.
- Les paramètres Dual sont d'abord écrits dans le modèle S ; le factory/hydrate les réapplique depuis S. Aucun chemin connu ne met uniquement une valeur dans pending sans l'écrire dans S.
- Pas de corruption JSON démontrée.
- Test de régression SA3 présent, mais son exécution effective est maintenant couverte par le run CI #143 ci-dessous.

### 14.3 Résultat réel CI — PR #74 / run #143

Workflow : HI-GTS integration candidate
Run : 52175980884 — job 161341993557
Commit : 04a200f3d8a63231965afa401e48de31aaa210c2
Lien : https://github.com/NanoPsykatrie/HI-GTS/actions/runs/52175980884

**Conclusion : FAILURE**, mais le test navigateur Dual Acid ajouté dans PR #74 a réussi dans cette exécution.

Détails observés dans les logs :
- Reconstruction déterministe : OK.
- v2-intact : FAIL, 1 échec sur 11.
- Cause précise affichée : src/ui2.js : aucune ligne non balisée ajoutée ou modifiée (1).
- Contrôle src/ui1.js : OK.
- Contrôles V2 byte-for-byte : OK pour engine.js, styles.js, audio.js, standalone-shim.js et golden V2.1.
- Suites V3 portabilité, unit, compat, musical, transport, CC, audit et MIDI limites : OK.
- Intégration GHI : OK.
- Suites runtime EventPipeline, EventIdentity, InstrumentRegistry, disposal, TrackModel, InstanceModel : OK.
- Dual Acid Runtime : 13/13 OK.
- Tests historiques V2 : 30/30 ; V2.1 : 17/17 ; golden/B1/B4/B2-unit : OK.
- Validation MIDI SMF pour acid/hardtek/core/tribe : OK.
- Playwright/Chromium installé et réellement exécuté.
- v3-browser-dual-acid : 13/13 OK — inclut le test navigateur ajouté pour SA3.
- Autres suites navigateur affichées vertes, dont preview controls, preview acid live, dev3, drum routing et HI-GTS browser.
- Résumé global : 1 échec, exit code 1. Upload du build standalone sauté.

**Interprétation :**
- Le scénario navigateur SA3 ajouté à PR #74 est PASSÉ dans le run #143.
- La PR ne peut pas être déclarée entièrement verte : le workflow global échoue sur le garde-fou V2 de src/ui2.js.
- Les contrôles V2 byte-for-byte listés sont verts ; l'échec concerne le contrôle de balisage de l'interface ui2.js, pas une différence détectée dans les fichiers moteur V2.
- V2.2 n'est donc pas intégralement certifié par ce run, même si les suites historiques/golden exécutées sont vertes.
- Aucun test audio mesuré/écouté ni test MIDI matériel n'a été réalisé par ce run.

### 14.4 Décisions et actions suivantes

1. Ne pas merger PR #74 tant que le contrôle v2-intact n'est pas vert et que la base de la PR n'a pas été vérifiée.
2. Diagnostiquer précisément la ligne non balisée de src/ui2.js sur le SHA #74 et son historique. Ne pas ajouter un marqueur V3 artificiel si le changement est réellement V2 ou partagé.
3. Conserver PR #74 limitée à SA3 ; ne pas y mélanger la synchronisation des patterns.
4. Demander à Claude principal d'arbitrer explicitement le contrat Dual Acid : snapshot figé annoncé comme tel ou sync live depuis une source de vérité unique. Pas de « re-hydrate plus souvent » sans synchronisation des données.
5. Pour une sync live, ajouter des tests navigateur sur édition grille → lecture Dual, Mut/Gen/Morph, MIDI/audio séparés et save/reload.
6. Conserver le verrouillage Évolution historique ; améliorer seulement la clarté UX si une confusion est reproduite.
7. Continuer à distinguer code présent, test exécuté, événement simulé, audio mesuré/écouté et matériel MIDI.

**Étiquettes de preuve :**
- Pattern snapshot / absence de sync : CONFIRMÉ par inspection statique indépendante Grok.
- Verrouillage Évolution voulu/réversible : CONFIRMÉ par inspection statique indépendante Grok.
- SA3 : code et test présents ; test navigateur exécuté et PASSÉ dans run #143.
- Workflow complet PR #74 : FAIL.
- Audio réel / écoute / matériel MIDI : NON TESTÉS.


### 14.5 Clarification du contrôle ui2.js

Après le run #143, comparaison directe du fichier `workbench/higts-dev4/src/ui2.js` entre la base PR #74 (`10465554fe23c3d3f9fb63769dd72c542aaf3961`) et le head PR (`04a200f3d8a63231965afa401e48de31aaa210c2`) : **blob SHA identique** dans les deux cas (`c8e0ac6571e21a4be8a49d7c0a298e73fc95a834`). Le correctif SA3 n'a donc apporté aucun changement à `ui2.js`. L'échec `v2-intact` est préexistant à la branche de correctif relativement à sa base ; il ne doit pas être imputé aux trois commits de PR #74. Il reste néanmoins un échec du workflow sur le candidat de base et empêche de qualifier ce run de vert. Le diagnostic suivant doit comparer la base `10465554` au référentiel exact utilisé par le garde-fou V2 (et non attribuer automatiquement le défaut à la PR #74).


### 14.6 Convergence du point d'entrée candidat — PR #76 et CI #144 (2026-12-27)

**Désignation de candidat testable (pas baseline, pas release) :**
- Label : HI-GTS Playable Candidate — Dual Acid stack (2026-12-27).
- Head : `14ad8871b75ff3642a0f3d9e838fd66e7bc057e4`.
- PR #75, branche `fix/dual-acid-grid-sync-evo-lock-2026-12-27`.
- Chaîne de dépendance : PR #75 @ `14ad8871` → PR #74 @ `04a200f3` → base preview `fix/preview-controls-routing-2026-12-27` @ `10465554fe23c3d3f9fb63769dd72c542aaf3961`.
- Workbench : `workbench/higts-dev4/`.
- README workbench vérifié au SHA candidat : requirements Node 18+, Python 3 (validation MIDI), Chromium/Playwright pour navigateur ; `node build.js`, puis `node serve.js`; suite `bash tests/run-all.sh`. Le README dit explicitement que les artefacts générés doivent être reconstruits après checkout.

**PR #76 — ancre documentaire proposée :**
- PR Draft #76 : `docs/current-build-entry-and-convergence-2026-12-27` → `main`.
- Ajoute `00-START-HERE/CURRENT-BUILD-CANDIDATE.md`, actualise `PROJECT-STATUS.md`, `00-START-HERE/WORK-QUEUE.md` et le README racine.
- Head actuel après correctifs documentaires et clarification de la chaîne/visibilité : `a9b43e50816dbce9c44540d8121f8be6c46c47d7` (PR #76).
- **Important :** PR #76 n'étant pas fusionnée, l'ancre n'est pas encore visible depuis un clone de `main`. Aucun merge n'a été fait. Le point d'entrée existe dans la branche/PR de documentation, pas encore dans la branche par défaut.
- Aucun tag Git immuable n'a été créé : les outils GitHub disponibles dans cette session ne fournissent pas d'action de création de tag/ref. Le SHA complet reste la référence exacte. Ne pas présenter une branche candidate comme un tag immuable.
- Aucun draft n'a été fermé, aucune licence ajoutée, aucune baseline promue.

**Correction de preuve CI — PR #75 / run #144 :**
- GitHub Actions run #144, ID `52178239713`, commit exact `14ad8871b75ff3642a0f3d9e838fd66e7bc057e4`, événement `push`, associé à PR #75.
- Job ID `161349289721`, workflow `HI-GTS integration candidate`, conclusion globale **FAILURE**.
- Log précis : reconstruction déterministe OK ; unique suite rouge `v2-intact`, avec `src/ui2.js : aucune ligne non balisée ajoutée ou modifiée (1)`.
- `v3-browser-dual-acid` : **13/13 PASS**.
- Nouvelle suite `v3-browser-dual-grid` : PASS (“Tous les tests Dual Acid grille↔V3 passent.”).
- Les autres suites listées (V3, GHI, runtime, MIDI SMF, historique V2/V2.1, browser preview/dev3/drum/HI-GTS) sont vertes dans ce run.
- Upload du standalone build sauté après le code retour 1.
- Environnement : Node 22.24.0, Python 3.13.18, Chromium 161.0.8219.4 / Playwright v1260, Ubuntu 26.04.1.
- Ce run confirme des événements et tests navigateur automatisés pour grid sync, pas le save/reload complet, l'écoute ou la mesure audio, la compatibilité DAW, ni le MIDI matériel.
- Commentaire ajouté à PR #75 avec ces résultats ; description de PR #76 corrigée pour ne plus dire “CI non vérifiée”.

**Triage / gouvernance :**
- Dépendances actives : #72 (preview base/reference), #74 (RAF), #75 (Dual Acid grid sync).
- Audits/docs utiles conservés ; pas de fermeture massive.
- Travaux larges Plugin, PolySynth, DrumKit, mixer, Session TX, GHI avancé et refactor scheduler différés jusqu'à stabilisation Dual Acid/persistence/browser.
- Choix LICENSE reste à Nano.
- Pas de merge, pas de promotion de baseline.

**Suite immédiate :**
1. Diagnostiquer la ligne non balisée `ui2.js` contre la référence exacte utilisée par le garde-fou, sans assouplissement cosmétique.
2. Confirmer les tests de save/reload, état linkGrid et indépendance A/B.
3. Arbitrer le mismatch Évolution : V3 Dual Acid joue base tandis que V2/MIDI joue pattern évolué.
4. Effectuer test manuel navigateur puis studio ; écouter/mesurer audio et vérifier MIDI matériel séparément.
5. Pour rendre l'entrée visible sur `main`, Nano devra approuver la PR #76 ; aucun merge n'est autorisé par cette mise à jour.


## 15. Consolidation PC / mobile conversations — verified GitHub state (2026-12-30)

**Purpose:** restore continuity after Nano noticed that recent PC and mobile conversations were not all visible together. This section records the recent workstreams that must not be lost. GitHub PRs and exact SHAs remain authoritative; adding conversations to one ChatGPT Project does not automatically merge their histories.

### 15.1 MIDI13 runtime and preview chain — important recovered work

The following PR ancestry was verified through GitHub metadata:

`#105` pure MIDI13 generators @ `d46f30ca54873958ef537fd62b38da8262643990`
→ `#106` canonical project adapter @ `eb5f3e6d03e580f3f7e82974f0048220eae89c4c`
→ `#107` generator input contract @ `da9bcc4a6d69df6d7d4ccbc8dceb11af069f2643`
→ `#108` scheduler runtime bridge @ `d40d79ed5cb4f17f012e200cd26db2e3dd9085f7`
→ `#109` opt-in live preview / standalone packaging @ `5bdcf677e5d1ce5c63111143410c0c032056f8b7`
→ `#110` non-destructive initialization, per-track MIDI routing and effective dispatch @ `0d9dff9eb65aa147a28d6bd0941eb2bcf50aa87d`
→ `#112` adapter identity and owner-aware note cleanup @ `8553a45621225839772814a24a583bc52b19ed29`
→ `#114` owner/port lifecycle reconciliation @ `98a1b893bdbd040f24e79adb477bedb4a15d6ab1`.

All listed PRs were observed **open, draft, unmerged** at the time of this check. #111 is a parallel documentation contract branch based on #110. #113 is a parallel P2-A baseline fixture branch based on #112; it is not included in #114.

**#108 evidence (PR body reported, GitHub workflow action_required):**
- Scheduler bridge reads canonical `S.v3tracks` through the existing GTS scheduler; no second scheduler.
- TrackModel tick events include solo filtering, tick and identities.
- P0 mappings still use historical voices; no dedicated 13 independent instrument engines.
- PR body reports unit/integration/Playwright tests and deterministic builds; listening and hardware are not done.
- GitHub Actions run `52432419466` on #108 head concluded `action_required`; do not call the workflow green.

**#109 evidence (PR body reported, GitHub workflow action_required on corrected head):**
- Opt-in entry point `?midi13Preview=1`; V2 remains default.
- Play/Stop use the existing transport; live Chromium test; standalone packaging and human test protocol.
- PR body reports local suite pass and 20/20 live scheduler assertions, but corrected head workflow `52437526580` concluded `action_required`.
- Do not claim a current GitHub Actions green run or a published artifact from #109 itself.

**#110 — strongest current hands-on preview artifact recovered:**
- GitHub Actions run ID `52442301210`, head `0d9dff9eb65aa147a28d6bd0941eb2bcf50aa87d`, completed **success**; job `162228074645` completed success, including integrated regression suite and standalone package upload.
- PR body reports: full `tests/run-all.sh` 0 failures; `v2-intact` 11/11; DrumKit factory 70/70; MIDI routing 16; dispatch 34; live scheduler 20; deterministic two-build output.
- Actual workflow artifact inspected: artifact ID `18112066909`, name `hi-gts-midi13-preview-p0-de22ede068ed4cd6afd272cf01e561da5d66de89`, SHA-256 `ccb5b7ca83f90db0daa44f157ca65505eaba796556702afeba3356b94b1e4e07`.
- Downloaded artifact contained a nested `HI-GTS-MIDI13-PREVIEW-P0.zip`; its manifest identifies Git SHA `0d9dff9`, workflow run `52442301210`, and exact hashes:
  - `index.html`: `ebb0133e51758faca4e47a98ebe6ec8f9d66f9b4a8fcf5c2205f4b195ae2ac34`
  - `dist/artifact-fragment.html`: `a8bbf1e0eb22952a81258f025e47374a395dbbbe8136f7c14fb3fcae0fc8e207`
  - `dist/gts3-engine.js`: `cec7a66a661207b6b6591129fcd4754a06838dd740b99a8068b9d83d8d05f3f4`
  - test protocol: `5699d05e8ed3f6c6e51ab64ebe69930b4f759829520829920b906283a26f7a51`
- The ZIP was extracted and its internal manifest checked; the outer ZIP integrity test passed. A flattened convenience ZIP was created locally for Nano at `HI-GTS-MIDI13-PREVIEW-P0-0d9dff9-flat.zip` (SHA-256 `f4d5f098a66963dcb96dc0dc81d23be23b9ab6401e0587cc72527b5247776eeb`). This is a convenience repack of the verified artifact contents, not a new GitHub release or a new build.
- The human protocol says: serve the extracted directory with `python -m http.server 8000`; open `http://localhost:8000/index.html?midi13Preview=1`; test initialization, Play, Stop, resume, styles, at least 60 seconds listening per style, console and V2 fallback. Without the query parameter, normal V2 is expected.
- Important limits from the same protocol and PR: MIDI ports tested with mocks only; no L2 measurement, no human listening evidence, no physical hardware MIDI validation. The 13 roles still share provisional historical voice mappings (including Bass→Acid and shared Acid/Lead voices); not 13 independent engines. No SMF export. No visible regenerate button. MIDI13 routing is opt-in and does not fall back to V2 default port.

**#112 / #114 lifecycle work:**
- #112 preserves adapter identity so Note-Offs return to the exact adapter that received Note-On; adds track-owned note cleanup.
- #114 adds owner-aware deduplication, strict owner Note-Off matching, port-removal cleanup, and scheduler reconciliation for mute/disable/solo exclusion/track removal/route-channel changes.
- #114 HEAD `98a1b893bdbd040f24e79adb477bedb4a15d6ab1`; base #112 HEAD `8553a45621225839772814a24a583bc52b19ed29`.
- PR #114 body reports JS syntax and isolated V8 harness checks, but explicitly says full Node suite, build, browser, CI, hardware MIDI and audio are not validated. GitHub Actions lookup for this exact HEAD returned no workflow runs. No green CI claim.
- This is a meaningful later source state than the #110 downloadable artifact. The artifact is specifically #110 SHA, not #114. Do not silently substitute one for the other.

### 15.2 Other concurrent workstreams recovered — keep them separate

- **Dual Acid preview controls:** PR #89, branch `fix/acid-preview-contract-a-efface-2026-12-28`, HEAD `1a33567b3a16beddecd4fe14b24d1316352b33cc`, open/draft. Run `52386987900` success on that SHA. PR #90 is stacked on #89 (HEAD `9f300f4f86c8641637f784987a79cec65c7b830e`) and fixes Dual Acid local preview priority; it remains a separate open draft. Do not imply #90's own CI was green without checking its exact SHA.
- **V2 MIDI isolation:** PR #100 HEAD `9d29c08ac3995e604187a877d2600d9e0a5853ab`; PR #101 adds tests for existing engine and Learn isolation, HEAD `adbe9333b3d5df05b122ed0b5c401632d226f4f3`. Both open/draft.
- **V2 / MIDI13 canonical track chain:** #102 canonical data contract HEAD `6c50c379770b7887bcfc289595be4f48383073e6`; #103 preview F1/F3 runtime fixes HEAD `ecdbf0d9b7c0dab0ef41f4896930d041f6a25531`; #104 deterministic 13-role generators HEAD `e75ceae45a664d132bbd1d79bb9c3b8535113786). These are separate branch ancestry from the later clean generator chain #105–#110; do not combine without an explicit ancestry/diff review.
- **#113 P2-A baseline:** 13 roles × 4 styles × 100 seeds = 5,200 MIDI fixtures, 52 role/style configurations; source-blob provenance guard. HEAD `fb408c6b556e517aa269552394f122d593deb534`; run not found; PR explicitly says execution not verified. Comparisons across styles are observational only because style and BPM enter the generator seed.
- **Dual Acid V2 isolation / F1-F3** remains represented by #94 and #103; preserve these results and limitations rather than assuming the latest MIDI13 chain supersedes them.

### 15.3 Product direction and next engineering increment

- Nano explicitly wants the **13 canonical instrument tracks** to generate instrument- and style-appropriate MIDI phrases with independent track controls and per-track routing to hardware/Ableton.
- Preserve the existing V2 path and the existing GTS scheduler. Do not recreate the rejected separate “Projet MIDI-first V3 · 13 parties” sequencer panel as a parallel product.
- The current #110 artifact is the earliest currently verified downloadable MIDI13 preview, not a stable release. The later #114 lifecycle head is newer source code but lacks a current green workflow/artifact.
- The IGNITE-inspired idea remains a **new feature proposal, not implemented code**: per-track main phrase + variation/Fill, deterministic and role-aware, generated and played through the existing model/transport, persisted and independently testable. Do not add a parallel scheduler. Do not copy AGPL source code; reimplement the functional concept cleanly.
- Before implementing Fill, inspect current #114 model/generator/scheduler/persistence files and choose a branch with verified ancestry. Tests must prove deterministic generation, per-track isolation, persistence round-trip and correct transport selection. Do not claim audible Fill until browser playback and listening are completed.
- Near-term user-facing action: Nano can test the #110 artifact package while code work continues. Record the exact tested SHA and distinguish browser listening from MIDI hardware validation.
- No merges, baseline promotion, tags, or stable release are authorized by this register update.

### 15.4 Governance correction

The most recent conversation-based summary had underemphasized PRs #108–#110. Those are not disposable experiments: #110 contains the current verified preview artifact and successful integrated workflow. Preserve this chain alongside the later lifecycle corrections #112/#114 and the separate Dual Acid/V2 workstreams.

## 16. MIDI13 explicit mode P0 — current continuation (2026-12-30)

**PR #120** “fix(p0): persist explicit V2 / MIDI13 sequencer mode” remains Draft and unmerged.
- Branch: fix/p0-explicit-v2-midi13-mode-2026-12-30.
- Base: #119 branch fix/midi13-audio-regression-guard-2026-12-30, SHA 04005ef2607550a4fefd87b9155c3c80a285c4e7.
- Current HEAD: 88f4adfca5d332ec9e21e694d5c841e761b0cba3; comparison to base = 3 commits ahead, 0 behind.
- Previous HEAD 376c9914ab1d6c678169e2a3f769e300ff718d46 failed both push/PR runs 52697505821 and 52697509464 (same test failure).
- Actual failure output: “migration V3 historique sans midi13 → MIDI13” returned {"mode":"v2","n":13,"hidden":true}. The 13 dormant tracks survived, but mode was V2.
- Corrected diagnosis: removing the pagehide listener did not isolate the fixture because the anonymous visibilitychange listener in src/ui1.js could still call flushProjectSave() during reload and overwrite the injected legacy V3 fixture with the live V2 state.
- New test-only commit 88f4adfca5d332ec9e21e694d5c841e761b0cba3 changes only workbench/higts-dev4/tests/v3/test-browser-midi13-mode-persistence.js: V3 and V2 legacy fixtures are injected in separate fresh Playwright pages via addInitScript before app boot. This avoids pagehide/visibilitychange listeners from a previously running page. Production code is unchanged in this commit.
- CI on exact HEAD 88f4adf: push run 52825220680 completed SUCCESS; job 163520763147 passed integrated regression, MIDI13 P0 standalone packaging and artifact upload. PR run 52825229065 was still IN_PROGRESS at the latest poll; job 163520788874 was in the integrated regression step. P0 is therefore improved but not fully closed until the PR run completes and is checked. No hardware MIDI or human audio listening is validated.
- PR description now documents the test failure cause, corrected fixture isolation, current exact HEAD and validation limitations. It also explicitly records the product-scope boundary below.

**P0 status / evidence**
- P0 scope: explicit persistent S.midi13.mode, legacy V3 migration to MIDI13, V2 migration retaining dormant MIDI13 tracks without scheduling them, V2/MIDI13 UI visibility and scheduler selection, immediate save and lifecycle flush.
- Existing suite logs from failed HEAD 376c9914 showed the rest of the integrated suite passing, including v2-intact 11, V3 portability 63, V3 unit 126, compat 59, transport 88, GHI integration 67, event pipeline 31, event identity 16, registry 28, disposal 11, runtime 13, TrackModel 23, MIDI13 generators 162, MIDI13 project 26, MIDI13 scheduler 22, Dual Acid Runtime 13, Acid Disposal 18, Acid Staging 25, Drum 808 16, DrumKit factory 70, browser Dual Acid 12, live scheduler 25, MIDI13 routing 17, MIDI13 dispatch 34, drum routing 24, and HIGTS browser 26. The sole reported red test was the mode-persistence legacy V3 fixture test. These results belong to the failed old HEAD and must not be used as validation for 88f4adf.
- 88f4adf still requires both new CI runs to finish. No real MIDI hardware, DAW or human audio listening is validated by these browser tests.

**Critical product gap — do not confuse 13 track identities with 13 autonomous instruments**
- The current I5_MIDI13_DEST dispatch in src/ui5.js maps canonical roles onto six legacy synth destinations: kick, acid, perc, clap, hat, lead. Bass and both Acid roles share acid; both Lead roles share lead; Snare/Shaker/Cymbals/Percussion share perc; closed/open hats share hat.
- The live scheduler test demonstrates 13 distinct trackId / instrumentId / roleId identities reaching the runtime. That is not proof of 13 independent audio engines.
- InstanceModel currently defines only gts-synth; its binding validation is Acid-only. The instrument-factory is an instance lifecycle primitive, but the canonical MIDI13 dispatch is not yet using it to create 13 role-appropriate independent engines.
- The current MIDI13 UI exposes per-track regenerate, MIDI enable, channel and port, but not a full set of independently editable role-specific sound/generator controls. Generator data carries dens/accent/slide defaults, but that is not yet a complete per-track control surface with verified effect on separate engines.
- MIDI13 routing tests use fake ports and verify per-track channel/port Note-On/Off logic. They do not prove physical MIDI hardware output.
- Therefore #120 is a P0 persistence/mode milestone, not completion of the main product objective.

**Main objective remains unchanged**
- 13 canonical instrument tracks must generate role- and style-appropriate MIDI phrases, with truly independent instrument instances/controls, applied parameter changes, per-track MIDI channel/port routing, reliable save/reload and preserved V2 compatibility.
- After P0 passes, next implementation should be a narrow P1 integration of the existing instance/factory/runtime contract with canonical MIDI13 tracks. Preserve the existing scheduler; do not build a parallel sequencer or start a general rewrite.
- P1 acceptance must test (a) unique live engine instance per independent track where required, (b) changing one track's parameters cannot alter another, (c) engine/track identity survives save/reload and rebinds correctly, (d) role-specific sound destination and generator behavior, (e) per-track MIDI routing, and (f) no V2/GHI/Dual Acid regression.
- Evidence ladder remains: code present → runtime invoked → integration tested → signal measured → human listened / hardware checked. Never collapse these levels.
- No merge, baseline promotion, tag, release or trial ZIP without Nano's explicit approval.


## 17. P0 CI completion and P1 implementation inspection (2026-12-30)

**P0 CI final status — exact HEAD `88f4adfca5d332ec9e21e694d5c841e761b0cba3`:**
- Push run `52825220680`, job `163520763147`: completed SUCCESS. Integrated regression suite, MIDI13 P0 standalone packaging and artifact upload all succeeded.
- PR run `52825229065`, job `163520788874`: completed SUCCESS. Integrated regression suite, MIDI13 P0 standalone packaging and artifact upload all succeeded.
- PR #120 remains Draft and unmerged. This is automated CI validation only; no human listening, audio measurement or physical MIDI hardware validation.

**P1 source inspection at #120 HEAD:**
- `src/v3/instance-model.js`: `ENGINES` currently contains only `gts-synth`, declared role `acid`; `bind()` rejects any role other than `acid`. One instance is bound to one track.
- `src/v3/instrument-factory.js`: factory creates only `gts-synth`; create() rejects other engineIds and non-Acid roles. It does support independent hosts, injected engine creation, per-instance gain, registry integration and cleanup retry structures. Factory is not yet a general 13-role engine factory.
- `src/v3/midi13-project.js`: canonical tracks are generated with role identities and generator data; initial instrument descriptors use `engineId:null`, and generator params are limited to dens/accent/slide. It does not instantiate role-specific engines.
- `src/v3/serialize.js`: instance descriptors are sanitized and bound during project serialization/hydration, but the model remains Acid-only.
- `src/ui5.js`: MIDI13 UI currently exposes per-track regenerate, MIDI enable, channel and port. The inspected path does not yet expose a complete per-role instrument parameter surface. Existing MIDI13 audio dispatch still uses legacy shared destinations; do not claim independent engines.
- These are direct source observations, not runtime/audio proof.

**Recommended P1 implementation sequence:**
1. Define a narrow role-to-engine capability contract, preserving existing Acid engine compatibility and avoiding a second scheduler.
2. Extend InstanceModel sanitization/binding to supported role-specific engine definitions; reject invalid role/engine combinations explicitly.
3. Extend factory creation/reconciliation so canonical tracks create, update and dispose their own engine hosts with isolated params and outputs.
4. Add an explicit MIDI13 runtime bridge from canonical track events to the owning engine instance, preserving legacy V2/GHI/Dual Acid paths.
5. Persist stable engine/instance identity and restore/rebind transactionally on project load.
6. Add tests for two Acid instances first (parameter isolation, distinct audio nodes/outputs, save/reload, disposal isolation), then expand to remaining roles and per-track controls/routing.
7. Only claim audio independence after OfflineAudioContext/browser signal measurements and later human listening.

**Governance:** no merge of #120, no main/baseline promotion, no release or trial ZIP. Start P1 on a dedicated branch based on a verified exact parent; retain PR #120 as Draft until Nano explicitly authorizes further disposition.


## 18. P1 independent MIDI13 instrument runtime — kickoff (2026-12-30)

**P0 closure:** #120 exact HEAD `88f4adfca5d332ec9e21e694d5c841e761b0cba3` has two completed SUCCESS runs: push `52825220680` / job `163520763147`; PR `52825229065` / job `163520788874`. Both ran integrated regression, standalone P0 packaging and upload. P0 CI validation complete; no audio listening or physical MIDI proof.

**P1 contract PR #121:**
- Draft, open, unmerged: https://github.com/NanoPsykatrie/HI-GTS/pull/121
- Branch: `feat/p1-midi13-independent-instrument-runtime-2026-12-30`
- Base: #120 HEAD `88f4adfca5d332ec9e21e694d5c841e761b0cba3`
- HEAD: `78176cf276afa355f737254a2d9c16ee0b7f3f46`
- One file added: `workbench/higts-dev4/docs/P1-MIDI13-INDEPENDENT-INSTRUMENT-RUNTIME-CONTRACT.md` (41 lines).
- Documentation-only contract; no production code changed and no P1 runtime implementation claimed.
- Scope: first prove Acid 1/2 as separate engine instances, then expand role families; preserve existing GTS scheduler, V2, GHI and Dual Acid; explicit role-to-engine capabilities, independent params, transactional persistence/hydration, owner-aware dispatch and lifecycle.
- Required gates: two distinct engine/output instances; parameter isolation; event ownership/timing; save/reload; disposal isolation; regression CI; then measured audio and later listening/hardware.

**Direct source observations that motivate P1:**
- InstanceModel only registers `gts-synth` and only binds `roleId='acid'`.
- instrument-factory only accepts `engineId='gts-synth'` and Acid role; it has per-instance hosts/gain/registry support but no general role-aware engine mapping.
- MIDI13 canonical tracks have role identities and generator patterns but initially set `instrument.engineId=null`; MIDI13Project does not instantiate role engines.
- ui5.js `I5_MIDI13_DEST` still maps the 13 roles to six shared legacy destinations and `i5SyncMidi13Registry` wraps those destinations rather than creating independent engines.
- MIDI13 UI exposes regenerate, MIDI enable, channel and port, not a complete per-role instrument-control panel.
- These are code observations only, not runtime/audio proof.

**Next implementation action:** inspect exact registry/runtime APIs and existing Dual Acid boot/hydration call sites; then create a narrowly scoped P1 implementation commit on the #121 branch (or a child implementation PR) only after confirming the minimal integration seam. Start with two Acid instances, add focused tests before expanding roles. No merge, main promotion, release or trial ZIP without Nano's explicit approval.

## 19. P1-A canonical MIDI13 Acid 1/2 implementation candidate (2026-12-30)

**PR #121:** https://github.com/NanoPsykatrie/HI-GTS/pull/121
- Title: `feat(p1): bind canonical MIDI13 Acid 1/2 to independent runtime`
- Draft / open / unmerged.
- Branch: `feat/p1-midi13-independent-instrument-runtime-2026-12-30`
- Base: P0 #120 exact HEAD `88f4adfca5d332ec9e21e694d5c841e761b0cba3`
- Latest verified branch HEAD at this register update: `96a386f541691805b4b1cf2ec80dad627e7c62af`
- Exact-HEAD PR workflow run for `96a386f541691805b4b1cf2ec80dad627e7c62af`: run `52827183548`, job `163527533098`, queued at last check. Earlier run `52827067406` was for preceding HEAD `94f7fe38915a840914894042285a47c8282f8c12` and is not proof for current HEAD. Do not mark CI green until run `52827183548` finishes SUCCESS.

**Implementation changes present on branch:**
- `src/v3/instance-model.js`: binding accepts legacy `acid` and canonical `acid_1` / `acid_2`; other roles remain rejected by this P1-A scope.
- `src/v3/instrument-factory.js`: factory accepts canonical Acid roles. A per-instance dispatch adapter preserves canonical event identity in the registry and maps only the DSP-facing event `id` to the existing GTS Synth Acid voice, because `GTS3.synth.trigger()` recognizes the legacy voice identifier `acid`. This is a local adapter per engine instance, not a shared routing destination.
- `src/ui7-dual-acid.js`: the existing Dual Acid action binds the two canonical MIDI13 Acid tracks to separate descriptors when both canonical roles exist; legacy standalone Acid pair creation remains available when the canonical pair is absent. UI rendering and Acid-role detection include `acid_1` and `acid_2`.
- Existing `createAcidRuntimeManager`, existing scheduler, TrackModel identity events and registry ownership are reused; no second scheduler introduced.

**Tests added / extended:**
- `tests/v3/test-instance-model.js`: accepts separate canonical ACID 1/2 bindings.
- `tests/v3/test-dual-acid-runtime.js`: verifies canonical roles hydrate to distinct engines and GainNodes, events preserve canonical `roleId` while the DSP adapter supplies `id='acid'`, cutoff isolation and disposal.
- New `tests/v3/test-browser-midi13-acid-runtime.js`: UI binding, canonical serialization/reload, live scheduler dispatch, independent engines/outputs, signal RMS and cutoff isolation.
- `tests/run-all.sh`: includes the new browser test.

**Important technical correction found during implementation:** merely allowing `acid_1` / `acid_2` in the registry would not trigger sound, because the current GTS Synth engine only dispatches its Acid voice when `event.id === 'acid'`. The factory now performs a per-instance DSP adapter mapping while preserving canonical track/instrument identity for registry matching and observability. This must remain covered by unit and browser tests.

**Evidence/status:**
- Source implementation: present on branch.
- Runtime/integration: test coverage added; exact-HEAD CI run `52827067406` was queued at last check, so validation is pending.
- Audio: browser RMS test is planned as software signal evidence only. No human listening or hardware MIDI proof.
- Scope remains only ACID 1/2. The other 11 canonical roles still do not have independent role-appropriate production engines.
- No merge, baseline promotion, tag, release or trial ZIP authorized.


## 20. P1-A hostile audit — source findings and test repair (2026-12-30)

**Audit snapshot remains immutable:** `96a386f541691805b4b1cf2ec80dad627e7c62af`. Grok and DeepSeek missions are scoped to this exact tree; do not silently substitute the moving PR HEAD.

**PR #121 current state:**
- Draft, open, unmerged: https://github.com/NanoPsykatrie/HI-GTS/pull/121
- Branch: `feat/p1-midi13-independent-instrument-runtime-2026-12-30`
- Base: `fix/p0-explicit-v2-midi13-mode-2026-12-30`, base SHA `88f4adfca5d332ec9e21e694d5c841e761b0cba3`
- Current HEAD after test-only follow-ups: `453bd508ba7dcbee7c5ebefd6acf89de355b78c9`
- Follow-up commit `77927e158e128a6d88b8a1e7d825099a6b25e624`: corrected obsolete Dual Acid browser button selector.
- Follow-up commit `453bd508ba7dcbee7c5ebefd6acf89de355b78c9`: changed browser analyzer setup from `manager.list()` summaries to `manager.get(instanceId)` full hosts; added assertions for per-engine state and Acid filter/envelope node identity; labels RMS as signal-presence evidence, not anti-cross-talk proof.
- Original SHA `96a386f` remains present and is still the exact audit target; the two follow-up commits do not alter its contents.

**Original CI evidence on the audit snapshot:**
- Run `52827183548`, job `163527533098`: FAILURE, exit code 2.
- `v3-browser-dual-acid`: obsolete button selector timed out.
- `v3-browser-midi13-acid-runtime`: test attempted `gainNode.connect()` on objects from `manager.list()`; `list()` intentionally returns reduced summaries without `engine` or `gainNode`. The test crashed before RMS sampling.
- Before the analyzer crash, seven browser assertions passed: canonical MIDI13 Acid initialization; two descriptor bindings; save/reload binding persistence; live hydration of both canonical roles; distinct engine/output objects; scheduler dispatch to both instances; zero Acid double-dispatches into the legacy shared engine.
- Therefore no RMS value was produced on `96a386f`; do not cite RMS as evidence for that SHA.

**Source-level DSP audit observations (not yet a signal measurement):**
- Actual engine source is `workbench/higts-dev4/src/synth3.js`, not the checked-in generated `index.html`. CI's `tests/run-all.sh` runs `node build.js` before browser tests, so the generated page is rebuilt from source.
- `GTS3.synth.create(ac)` allocates `P`, `state`, `PREVIEW`, noise buffer, master graph, strips, Acid voice closure `A`, oscillators, filters, envelopes and output nodes inside each call's local `create()` scope.
- `src/ui7-dual-acid.js` supplies `createEngine: ctx => GTS3.synth.create(ctx)`; the factory calls it once per instance.
- `src/v3/instrument-factory.js` creates a local adapter per host. For canonical roles it maps the DSP-facing event `id` to legacy `acid`, while the registry retains canonical `roleId`, `instrumentId` and `trackId`. In the inspected engine, `trigger()` selects its own closure-local Acid voice when `event.id === 'acid'`. Thus the remap alone does not demonstrate a shared DSP voice; actual cross-talk still needs adversarial testing.
- New browser assertion uses `engine.state`, `engine.P`, and `_acidNodes()` references for distinct per-instance DSP state/filter nodes. This is structural runtime evidence, not yet proof that opposing parameter changes leave the other rendered waveform invariant.

**Lifecycle risks found in source review; failure paths not yet reproduced:**
- `createAcidRuntimeManager.hydrate()` publishes the staged runtime, then retires the previous runtime. If retirement fails, it returns `ok: true` with `cleanup.status: 'pending'`.
- `src/ui7-dual-acid.js:v3DualHydrate()` sets `V3DUAL.ready` from `result.ok` and host count but does not inspect `result.cleanup.status`; no call to `retryCleanup()` was found in the UI module. A failed retirement could leave an old runtime pending while the new runtime is reported ready.
- Public factory/manager `disposeInstance()` uses legacy `registry.unregister()`. In `src/v3/instrument-registry.js`, that method catches and reports target.dispose errors but deletes the registry entry regardless. The factory then removes the host. The detailed retryable path exists, but the public single-instance method does not use it.
- `unregisterDetailed()` returns `alreadyRemoved: true` if the registry entry is absent; the factory's detailed disposal currently treats that as registry cleanup complete without an explicit fallback `engine.dispose()`. This deserves a failure-injection test.
- Required adversarial tests: intentional shared-state mock; real OfflineAudioContext waveform invariance under opposing Acid 2 changes; Note-Off A/B and AllNotesOff isolation; dispose A while B plays; failed second-engine creation preserves old runtime; failed old-runtime retirement is surfaced/retried; registry-entry-missing disposal does not leak the engine.

**Follow-up CI:**
- Run `52833728465`, job `163549696405`, for current HEAD `453bd508...`: IN_PROGRESS at last check (integrated regression step running). No new CI result is established yet.

**Status:** P1-A remains NOT VALIDATED as an independent audio milestone. Do not merge, promote baseline, release, package a ZIP, or request hardware retest. Browser/OfflineAudioContext evidence is not human listening or hardware MIDI proof.


## 21. P1-A CI repair verified — 2026-12-30

- Current PR #121 HEAD: `453bd508ba7dcbee7c5ebefd6acf89de355b78c9`; base remains P0-A #120 HEAD `88f4adfca5d332ec9e21e694d5c841e761b0cba3`.
- Follow-up CI run `52833728465`, job `163549696405`: SUCCESS; integrated regression step and package/upload steps all completed successfully.
- The repaired browser tests pass: `v3-browser-dual-acid` 12/12; `v3-browser-midi13-acid-runtime` 12/12; MIDI13 scheduler 25/25; routing 17/17; mode persistence 9/9; dispatch 34/34. Relevant unit suites: Dual Acid Runtime 17/17; Acid Disposal 18/18; Acid Staging 25/25.
- The MIDI13 Acid browser test now reaches RMS sampling for both host outputs. It also checks distinct engine/state/filter/envelope object references, dispatch to both instances, no legacy double-dispatch, and cutoff getter isolation. RMS is signal presence only; getter isolation is not waveform invariance or anti-cross-talk evidence.
- Workflow generated/uploaded P0 preview artifact ID `18274383895`, SHA-256 `a379b52843c28f951dc2cfb2ece8f54cc0d96e5b8b5532bc4aa5fa95d18f758d`. CI artifact only; no release or baseline promotion.
- PR #121 body updated to record the green run and evidence limits. PR remains Draft/open/unmerged.
- P1-A remains NOT VALIDATED as an adversarial independent-audio milestone. Still missing: waveform cross-talk invariance under opposing parameter/voice changes; Note-Off/AllNotesOff isolation; intentionally shared-state negative mock; destructive lifecycle and failure-injection/retry tests.
- Grok/DeepSeek audit consensus: original `96a386f` is test-only as a commit diff; full PR tree includes production code, but the test-only commit alone does not prove P1 integration. Grok and ChatGPT independently inspected `src/synth3.js` and found Acid voice state `A`, parameters `P`, engine state and AudioNodes allocated inside each `GTS3.synth.create()` closure. This is strong structural evidence that `id:'acid'` remapping is local to each engine, not proof of adversarial waveform independence.
- No merge, baseline promotion, user hardware retest or release authorized.


## 22. P0-D1 isolation V2 / MIDI13 — PR #122 ouverte, CI non déclenchée

- Autorisation utilisateur : appliquer le patch P0-D1 sur une branche dédiée, PR Draft empilée sur #121 ; laisser `index.html` et `dist/` au chantier D7.
- Base exacte : PR #121 branch `feat/p1-midi13-independent-instrument-runtime-2026-12-30`, HEAD `453bd508ba7dcbee7c5ebefd6acf89de355b78c9`.
- Branche créée : `fix/p0-d1-v2-midi13-isolation-2026-12-30`.
- Commit : `7bd44651cdacd47a22576e3890cfcb739d6a20a8`, message `fix(p0): isolate canonical Acid runtime from V2 mode`.
- PR #122 : https://github.com/NanoPsykatrie/HI-GTS/pull/122 ; Draft/open/unmerged ; base #121 branch above; head SHA exact `7bd44651cdacd47a22576e3890cfcb739d6a20a8`.
- Diff verified against #121 HEAD: 1 commit, 4 files, +181/−2:
  1. `workbench/higts-dev4/src/ui5.js` — calls `v3DualOnModeChange()` after explicit mode change.
  2. `workbench/higts-dev4/src/ui7-dual-acid.js` — filters canonical `acid_1/acid_2` from runtime tracks outside MIDI13; panic + rehydrate on mode change; mode-key detection for import/undo; avoid rehydrating an empty eligible set on every tick.
  3. `workbench/higts-dev4/tests/run-all.sh` — registers the new browser test.
  4. `workbench/higts-dev4/tests/v3/test-browser-midi13-v2-isolation.js` — 146-line browser test for V2 legacy continuity, dormant canonical descriptors, MIDI13 restart, MIDI13→V2 note closure/silence/descriptor retention, reload, and legacy Dual Acid control.
- No `index.html`, `dist/`, generated preview, or other artifacts changed. No changes to #118 or main. No merge, baseline promotion, release, ZIP or hardware test.
- Claude's supplied preparation report states: red control on faulty `453bd50` (13 pass / 5 fail), patched test 18/18, full `run-all.sh` 64 pass / 0 fail on its local copy. These are reported by Claude, not independently reproduced by ChatGPT or CI yet.
- **CI blocker discovered:** `.github/workflows/higts-dev4.yml` pull_request base-branch allowlist does not include #121's base branch `feat/p1-midi13-independent-instrument-runtime-2026-12-30`; its push-branch allowlist also does not include the new D1 branch. Exact-head Actions query for `7bd44651...` returned zero workflow runs and zero check runs; commit status is pending with no statuses. Thus PR #122 currently has no CI evidence. Need decide whether to add a narrowly scoped push trigger/branch allowlist entry or another permitted way to run the suite. Do not claim CI success.
- Next gate: resolve CI triggering, then require exact-head run-all success including new 18-assertion browser suite and all existing V2/GHI/Dual Acid/MIDI13 regressions. Keep D2-D7 and P2 issues separate.

## 23. P0-D1 CI confirmé sur HEAD final — 2026-12-31

- PR #122 current HEAD `b371cd63d004cb8f7c1e393b051bda55faedaa38`, base #121 branch at `453bd508ba7dcbee7c5ebefd6acf89de355b78c9`; Draft/open/unmerged.
- CI push run `52852516606` (run 422), job `163613447658`: **SUCCESS** on the exact HEAD. Steps 6 (rebuild + integrated regression suite), 7 (package standalone MIDI13 P0 preview) and 8 (upload artifact) all completed successfully.
- Artifact ID `18282991755`, name `hi-gts-midi13-preview-p0-b371cd63d004cb8f7c1e393b051bda55faedaa38`, size 350,122 bytes, artifact SHA-256 `7eb8e3902698af814e8b88adeb99d9464e3344ef5eb467f7a8b6401021aef666`. Artifact outer ZIP contains the inner standalone preview ZIP and manifest. Manifest Git SHA and run ID match `b371cd63...` / `52852516606`; inner manifest records hashes for index, artifact fragment, GTS3 engine bundle and preview instructions.
- PR #122 description updated with exact CI and artifact details. P0-D1 is CI-validated on this HEAD. This remains Chromium/automated regression evidence only: no human audio listening L3 or hardware MIDI L4.
- P0-A PR #120 PR-triggered run `52825229065`, job `163520788874`: **SUCCESS** on exact HEAD `88f4adfca5d332ec9e21e694d5c841e761b0cba3`. Its PR body was updated to replace the stale in-progress status. PR #120 remains Draft/open/unmerged.
- No merge, baseline promotion, release, or hardware retest.

## 24. P1-D3 fail-closed — PR #123 opened, CI queued

- Audit found a concrete fail-open path at D1 HEAD: if `v3DualHydrate()` fails, `V3DUAL.ready` remains false and the Dual Acid wrapper falls back to the previous scheduler. The MIDI13 legacy registry adapter can then route canonical `acid_1` / `acid_2` events to the shared legacy destination `id:'acid'`. This is contrary to independent-engine semantics.
- Minimal fix: canonical ACID 1/2 events are now rejected by the legacy shared adapter with reason `canonical-acid-requires-independent-runtime`. Normal successful Dual Acid runtime still intercepts them before the legacy registry. Failure therefore becomes silence, not shared-voice fallback.
- PR #123: `fix/p1-d3-acid-hydration-fail-closed-2026-12-31`, Draft/open/unmerged, stacked on #122 at base SHA `b371cd63d004cb8f7c1e393b051bda55faedaa38`.
- Runtime/test commits: `2cb57b8c129fc198a8b7acf4acd557315c9cf49f` (guard), `e4c0c87842b19679945ae3d9b16d20767ab25a42` (adversarial browser test injecting independent-engine creation failure), `e99993caa50432cfffa3203572abe93ea1ff681e` (register test in run-all).
- CI-only commit: `0145faa81514388de2a2f19cd9deb4a3c25678bc`, adds D3 branch to the workflow push allowlist because the PR base-branch allowlist does not include D1. No source behavior changed in this commit.
- PR #123 final HEAD at last check: `0145faa81514388de2a2f19cd9deb4a3c25678bc`; 4 commits, 4 changed files. Push CI run `52890012291` (run 423) is **queued** on this exact HEAD. No pass/fail conclusion yet.
- D3 test checks failed hydration, runtime not ready, zero canonical Acid dispatches into legacy shared engine, and no uncaught browser exception. This test is not yet CI-proven.
- D3 does not claim audio listening or hardware proof. Keep PR Draft/unmerged; no merge or baseline promotion.
## 25. P1-D2 implementation PR #124 — 2026-12-31

- Claude read-only audit on exact #122 HEAD `b371cd63d004cb8f7c1e393b051bda55faedaa38` verdict **FAIL** for live track-state mute/solo/disable audio. Browser probes reported: state mute A1 still 11 triggers / RMS 0.29; disable A1 12 triggers / RMS 0.22; solo A1 leaves A2 12 triggers / RMS 0.31; solo Kick leaves both Acid instances audible. Dual Acid UI mute checkbox itself worked, with ~100 ms output fade; instance independence remained intact. Claude used headless Chromium and fake MIDI ports; not L3 listening or L4 hardware.
- Root cause: `compileTracks` snapshots bound tracks at hydrate and forces `mixer.mute:false`; instance audio uses this snapshot, while MIDI reconciliation reads live canonical tracks. Solo was therefore evaluated over only the two bound Acid tracks and only when recompiled on Start.
- PR #124: `fix/p1-d2-live-mute-solo-disable-2026-12-31`, Draft/open/unmerged, based on #122 exact SHA `b371cd63d004cb8f7c1e393b051bda55faedaa38`.
- Implementation commit `258a55479c568a1759264361fa508dce3e81d095`: add `v3DualSyncTrackState()` to active Dual Acid tick; compute `active = enabled !== false && !mute && (!anySolo || solo)` over all canonical roles; call manager.setMute only on state changes; preserve immediate UI mute and reset state cache on successful hydration. No new scheduler and no compileTracks change.
- Test commit `72d11e281f03919ad118744d3bccc1e3ecf3d971`: adversarial Chromium test checks actual engine trigger counts for state mute, solo Acid 1, solo Kick (outside Acid runtime), and disable. Registered by `764d23acc3a3cb5e2d5178ea550eebc6350b7d7b`.
- CI-only workflow allowlist commit `078a137983bca18c2a31840c98a9f1cb89275a23`. Push CI run `52891388418` (run 424) queued at last check on exact PR #124 HEAD `078a137...`. No pass/fail yet.
- PR #124 is an implementation proposal pending CI. No merge or baseline promotion.

## 26. P1-D3 CI regression found — 2026-12-31

- PR #123 HEAD `0145faa81514388de2a2f19cd9deb4a3c25678bc`, run `52890012291`, job `163739470997`: **FAIL** at integrated regression step 6.
- New fail-closed test: 3 pass / 1 fail; its assertion that canonical Acid did not reach legacy shared voice failed.
- Existing MIDI13 dispatch regression: 29 pass / 5 fail. The unconditional ui5 legacy-adapter guard rejects acid_1/acid_2 in the dispatch contract test. Other roles passed. Packaging skipped.
- D3 is not validated. Need narrow the guard to the actual hydration-failure fallback while preserving the explicit registry dispatch contract. Keep PR #123 Draft/unmerged. Do not treat D3 as complete.