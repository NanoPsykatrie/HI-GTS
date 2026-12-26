# Drum Generator Architecture V1 — qualité, modularité et budget CPU/RAM

Status: technical architecture proposal; no runtime implementation or performance gain is claimed.
Parent: Drum Kit multi-track integration proposal (PR #50), based on the 808-style engine core.
Scope: a reusable generator layer for selectable drum-machine families, designed for Web Audio first and compatible with a future native/plugin backend.

## 1. Objectives and non-goals

### Objectives
- Sound engines are specialized by instrument role and machine family; a kick is not a generic synth voice with a different filter preset.
- One DrumKit Instance owns one engine graph and can be addressed by several independent musical tracks.
- Voice parameters, track patterns, track mixer controls and kit-level processing remain separate.
- Keep idle kits cheap, cap simultaneous work, release temporary nodes and buffers deterministically.
- Preserve the existing Acid and V2 paths until explicit integration and regression tests pass.
- Make quality/performance trade-offs explicit and measurable rather than guessing from node counts.

### Non-goals for V1
- Claiming circuit-perfect TR-808/TR-909/DRM1 emulation.
- Creating a full modular DAW mixer before the drum routing contract is stable.
- Requiring AudioWorklet for every voice. Native Web Audio nodes are the baseline; custom DSP is introduced only where benchmarks or sound design justify it.
- Sharing live oscillators, envelopes, filters or voice state between independent kits.

## 2. Layered ownership model

Keep these concepts distinct:

1. **MachineDefinition** — immutable metadata, family, role map, parameter schema, generator factory and capabilities.
2. **GeneratorDefinition** — algorithm for one voice (for example 808 kick sine/pitch-drop, 909 kick hybrid transient+oscillator, 707 sample voice).
3. **DrumKitDefinition** — immutable collection of voice definitions and default values.
4. **DrumKitInstance** — one live kit, one lifecycle owner, one shared output and references to its voice instances.
5. **DrumVoiceInstance** — independent parameters, event state and voice output for one role in one kit.
6. **DrumTrack** — independent pattern, generator, mute/solo, track mixer controls and a reference to kit + voice role.
7. **MixerChannel / Bus** — downstream routing and processing; not owned by a generator.

A track does not allocate a complete kit. A kit does not own musical patterns. A voice generator does not create a master limiter, reverb or global mixer.

## 3. Generator API contract

Every generator implements a small stable contract. Optional capabilities are explicit rather than inferred.

```js
{
  id, family, role,
  capabilities: { pitched, sampleBased, supportsChoke, supportsLayers },
  createVoice(context, sharedResources, options) -> VoiceHandle,
  dispose()
}

VoiceHandle:
  trigger(event, when)
  setParam(key, value, when?)
  getParam(key)
  getParams()
  allNotesOff(when?)
  dispose(when?)
  output                 // voice output node
  getDiagnostics?()      // optional counters, never required in render path
```

Contract rules:
- `trigger` schedules an event; it must not rebuild the whole kit graph.
- Parameters are validated against the definition before reaching the audio graph.
- Unknown keys and invalid values fail explicitly.
- Trigger calls accept absolute AudioContext time and never create a second clock.
- No DOM, UI, project serialization or global transport access inside a generator.
- No live AudioNode is serialized.
- `dispose` is idempotent; panic and cleanup have one clear owner.
- Source events are immutable; adapters map role aliases (clap→snare, perc→tom) without editing the original event.

## 4. Audio graph and resource policy

### 4.1 Allocate by lifetime, not by convenience
- **Context lifetime:** immutable decoded sample buffers, deterministic noise buffers, static wavetables and immutable coefficient tables. Cache by AudioContext plus content/version/sample-rate key. Use WeakMap ownership so a closed context can be collected.
- **Kit lifetime:** kit output, voice buses, persistent filters only when they are actually useful, and kit-local choke/state.
- **Voice lifetime:** temporary oscillators, one-shot buffer sources and short envelopes. Disconnect and release references on end.
- **Mixer lifetime:** channel strips, sends, buses and master processing. These must not be duplicated inside each generator.

Do not share mutable live voice state across kits. Sharing a noise/sample buffer is safe because it is immutable after creation; sharing an active oscillator, envelope, filter automation or choke state is not.

### 4.2 Persistent nodes versus event-scoped nodes
There is no universal winner:
- Persistent oscillator + gain envelope can reduce repeated node allocation for continuous metallic/noise machines, but it keeps nodes running and accumulates automation events unless carefully managed.
- Event-scoped oscillator/source + envelope is simple and naturally bounded by event duration, but allocates nodes per hit.
- Reusable AudioWorklet voice pools can be appropriate for dense polyphony, but add implementation and compatibility complexity.

Benchmark all three patterns for representative workloads. Do not select based on assumptions or fake-node tests alone. AudioBufferSourceNode is one-shot and must never be started twice; pool decoded AudioBuffers, not already-started source nodes.

### 4.3 Effects
- Dry voice generation is the default.
- Per-voice filter only when part of the machine's sound design or explicitly enabled.
- Saturation, waveshaping, oversampling, convolution and reverb are opt-in and shared at the narrowest meaningful bus.
- No per-track duplicate master chain.
- Avoid inserting automation events for unchanged values; coalesce UI updates and use appropriate AudioParam automation rates.
- Any FX quality mode must declare latency, CPU cost and memory footprint.

## 5. Specialized machine catalog

The catalog is a set of distinct machine definitions, not skins over one generic generator.

| Family | Generator strategy | Voice-specific character |
|---|---|---|
| TR-808 style | Analog-style synthesis | kick pitch sweep, snare tone/noise, metallic hats, tuned toms, clap noise bursts, cowbell partials |
| TR-909 style | Hybrid synthesis + selected samples/transients | kick body plus transient, snare noise/tone, metallic hats/cymbals, clap and tom voices |
| TR-707 style | Sample playback | compact decoded one-shots, pitch/rate, start/end, envelope, choke groups |
| Analog Rytm-inspired | Per-voice machine algorithms + optional sample layer | selectable kick/snare/hat/percussion algorithms, layer balance, filter, drive and per-voice sample |
| Vermona DRM1-inspired | Dedicated analog-style voice algorithms | eight independent channel models, per-channel tuning/decay/colour; no claim of exact hardware circuit emulation |

The first integrated release should be 808-style, then a clearly distinct 909 hybrid, followed by 707 sample playback. Rytm-inspired multi-machine and DRM1-inspired channels follow after the shared voice contract and mixer routing are proven.

## 6. CPU/RAM governance

### 6.1 Quality tiers
- **Eco:** simplest valid algorithm, limited active tails/voices, no optional oversampling or convolution, low sample preload.
- **Normal:** default production mode, full intended voice character, bounded polyphony, optional lightweight saturation.
- **Studio:** highest supported quality, optional oversampling/high-quality interpolation and richer processing, with explicit CPU/memory warnings.

Quality tiers may simplify DSP or resource loading; they must never alter pattern timing, probability, velocity, swing, microtiming or generated musical events.

### 6.2 Voice budgets and stealing
- Define maximum simultaneous voices per role and per kit in each tier.
- Prefer deterministic stealing: quietest/oldest release-stage voice first; never steal a protected long-tail voice unless policy permits.
- Open/closed hat choke is kit-local and deterministic.
- Panic immediately silences all active voices and clears scheduled state.
- Tail limits and voice stealing must be observable through diagnostics and covered by tests.
- A disabled kit should release or suspend expensive resources according to a documented policy; no hidden permanent background DSP.

### 6.3 Memory policy
- Cache decoded immutable assets once per AudioContext and reference-count their use where explicit disposal is required.
- Do not duplicate the same sample buffer for each track/voice.
- Preload only selected kit assets; lazy-load other families.
- Bound sample duration, sample rate, channel count and cache size; expose cache statistics.
- Dispose kit-owned nodes and references on unload; context-level immutable caches remain weakly owned by the context.
- No unbounded arrays, per-tick object churn or diagnostic allocations in hot audio paths.

## 7. Scheduling and integration

- Keep the existing single scheduler authoritative.
- Scheduler sends immutable events with `trackId`, `instrumentId`, `roleId`, velocity, accent, offset and scheduled time.
- DrumKit registry matches exact kit identity plus allowed track and role; no role-only fallback.
- Several tracks may route to one kit, but each retains independent pattern and mixer controls.
- Kit adapter resolves track role to the correct voice generator.
- Track gain/pan/mute should be applied downstream in the mixer. If a single kit voice output is shared by multiple tracks, do not pretend track-specific gain can be applied after summing: either use per-track send taps/voice routing or define a deliberate shared-voice mix policy. This is a key integration decision to test before committing to a topology.
- Kit-level output is connected once to the mixer. Master processing exists once at the master bus.

## 8. Measurement plan — required before performance claims

### Workloads
1. Idle: 1, 4 and 8 loaded kits, no events.
2. Typical: one 4-voice 808 kit, 120–160 BPM, common patterns.
3. Dense: 4 drum tracks, ratchets/rolls, long open hats and overlapping snares.
4. Multi-kit: 4 independent kits with simultaneous events.
5. Sample-heavy: 707-style sample kit with realistic decoded asset count and duration.
6. FX-heavy: selected distortion/oversampling/reverb on shared buses.
7. Stress: maximum declared voices and repeated panic/stop/restart.

### Variants to compare
- Event-scoped Web Audio nodes.
- Persistent nodes with scheduled envelopes.
- AudioWorklet pooled DSP where a real implementation exists.
- Eco / Normal / Studio quality tiers.

### Measurements
- Main-thread CPU and audio-rendering load where browser instrumentation permits.
- AudioWorklet `process()` execution time versus the render quantum budget.
- Glitches/underruns and scheduler lateness during real-time runs.
- Peak and steady-state heap where browser tooling permits; decoded AudioBuffer bytes calculated from sample count × channels × 4 bytes.
- Node creation/disposal counts, active voice peak, cache hit rate and loaded asset bytes.
- Repeat on desktop Chromium and a representative Android device; record browser, OS, sample rate, buffer/latency settings and hardware.

OfflineAudioContext validates deterministic signal generation and lifecycle, but it does not prove real-time CPU headroom or absence of glitches. Fake Web Audio tests validate API contracts only. Report those evidence levels separately.

## 9. Automated acceptance tests

- Every generator obeys the common API and rejects unknown parameters.
- Two kits using one AudioContext share immutable noise/sample resources but have independent voice state, filters, choke and disposal.
- One kit can be triggered by multiple tracks without duplicate engine allocation.
- Per-track mixer controls remain independent when tracks share a kit; if the graph cannot provide that, integration must fail closed rather than silently merge controls.
- No new scheduler or transport clock.
- No source event mutation.
- Voice limits and deterministic voice stealing hold under stress.
- Panic, stop, dispose and repeated dispose leave no active voices or leaked kit-owned nodes.
- Sample cache is bounded, keyed and released according to policy.
- Existing Acid P0/P1, V2 audio and portable build regression suites remain green.
- Browser tests cover actual AudioContext and OfflineAudioContext paths where supported.
- Performance benchmark records baseline and candidate results; no target is declared achieved until measured.

## 10. Delivery sequence

- **DG-0:** contract and test harness; audit current 808 node allocation/lifecycle.
- **DG-1:** shared resource manager for immutable buffers/tables with cache tests.
- **DG-2:** common generator adapter and one 808 DrumKit Instance, preserving existing engine API through an adapter if needed.
- **DG-3:** multi-track registry + independent track mixer taps; prove exact routing.
- **DG-4:** benchmark event-scoped vs persistent vs pooled DSP; choose per voice family based on results.
- **DG-5:** 909 hybrid and 707 sample family.
- **DG-6:** Rytm-inspired machine catalog and DRM1-inspired eight-channel model.
- **DG-7:** quality tiers, kit browser and diagnostics UI.

Each milestone is a separate, testable change. No automatic merge or baseline promotion.

## 11. Evidence and decision log

Current evidence:
- The standalone 808-style engine exists and its fake-Web-Audio regression suite passed in CI run #103 on commit `c96dc3660b9076d8d80ab08329d575459a7e51a1`.
- The engine creates transient oscillator/source nodes for kick/snare/tom events and persistent metallic hat/noise nodes; this is visible in the current implementation.
- No measured desktop/mobile CPU, RAM, real-time glitch rate, human listening or hardware validation is available yet.

Therefore:
- Resource sharing and lifecycle rules above are architecture decisions.
- The best node strategy per voice remains a benchmark question.
- No numerical CPU/RAM savings are claimed.
