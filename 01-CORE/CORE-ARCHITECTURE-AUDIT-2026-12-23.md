# CORE architecture audit — 2026-12-23

## Scope and evidence
Review of `workbench/higts-dev4` on `integration/higts-dev3-ghi`, compared with the Grok read-only architecture audit. This document records code-level findings, not a declaration that dev.4 is production-ready.

## Current structure (demonstrated by source)
- V2 remains the actual generation implementation: `engine.js` exposes global functions including `tickEvents` and `renderEvents`.
- V3 wraps V2 through the global `GTS3` namespace and `GTS3.v2`; it is not yet a standalone instantiated CORE library.
- Live scheduling is in `audio.js`: a 25 ms `setInterval` calls `sched()`, which schedules events ahead using Web Audio `currentTime`.
- `renderEvents` and live scheduling both call `tickEvents`, which is a useful shared event source.
- `ports.js` currently describes MIDI input/output, monotonic clock and storage. It does not yet define audio processing, parameter automation, state chunks or host transport contracts.

## Confirmed architectural risks
### CORE-01 — global event-function mutation (P0 for multi-host/plugin architecture)
`GTS3.v2.installTickFilter` captures the original global `tickEvents` in `GTS3._rawTick` and replaces `tickEvents` with a wrapper. The first installed filter wins. This makes installation order significant and provides no clean per-runtime filter selection.

### CORE-02 — global V2 state and helpers (P1)
V2 functions and state are global. The V3 namespace provides a façade, but does not yet encapsulate the legacy engine into independent runtime instances.

### CORE-03 — no explicit immutable event pipeline (P0)
There is no first-class API of the form raw events → ordered filters → consumers. The current GHI seam changes the global event function instead.

### CORE-04 — browser scheduler is not a native audio callback (P0 for native audio)
The current 25 ms timer / Web Audio lookahead is a browser playback scheduler. It is not a VST3 process-block implementation and has not been benchmarked as a low-latency native scheduler.

### CORE-05 — incomplete host contracts (P1)
Current ports omit audio sink/process, parameter IDs/automation, state serialization contract at host boundary, and host transport/PPQ position.

## Existing assets worth preserving
- V2 generation and MIDI/SMF export.
- V3 DNA, grammars, relations, composition, MIDI queue and transport logic.
- Deterministic seed/generator-version behavior.
- Existing V2-intact, V3 portability, unit, transport, compatibility, MIDI and browser regression suites.
- Historical packages remain immutable; no source snapshots are moved or rewritten as part of this audit.

## Recommended target boundary
1. CORE exposes raw deterministic `EventBatch` generation without DOM/audio/host APIs.
2. A per-runtime pipeline applies zero or more ordered filters.
3. GHI is one optional filter; future humanization/arrangement filters can be added without modifying CORE.
4. Consumers (browser scheduler, MIDI output, SMF renderer, future native host) consume the same post-filter event contract.
5. The V2 global `tickEvents` remains as a compatibility shim until all current consumers have been migrated and identity tests pass.

## Migration sequence
- C1: define event and filter contracts; add raw-tick access and an explicit pipeline alongside the legacy function.
- C2: route tests and offline rendering through the explicit pipeline; retain legacy output as the oracle.
- C3: route browser live scheduling through a selected runtime pipeline.
- C4: add `createRuntime()` with per-instance state/config/fault handling.
- C5: deprecate and eventually remove global monkey-patching only after compatibility and multi-instance tests pass.

## Required acceptance tests before C2/C3
- GHI disabled: strict event deep-equality against raw V2/V3 output across styles, seeds, evolution on/off and long sequences.
- GHI enabled: only permitted pitch fields change for Acid/Lead; all timing/rhythm/velocity/duration/track fields remain identical.
- Two runtime instances with distinct filter settings do not leak state or fault handling.
- Render/export and live scheduling produce equivalent ordered events for the same project and position.
- Repeated create/destroy/reload does not install duplicate filters or retain stale handlers.

## Current CI evidence
Run 51231729847 on commit 4ade8c79 failed only in the HIGTS browser test's six live-audio amplitude assertions (signal measured as 0.000). The build, CORE/V2/V3 unit and portability suites, GHI integration suite (67 assertions), MIDI export validation and other browser suites passed. This is not yet classified as an application defect or a headless-audio test-environment limitation. Do not mark the integrated candidate green until this is diagnosed and a valid browser audio proof is available.
