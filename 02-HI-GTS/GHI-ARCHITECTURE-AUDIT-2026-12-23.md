# GHI architecture audit — 2026-12-23

## Scope and evidence
Review of `workbench/higts-dev4/src/v3/ghi-core.js`, `ghi-adapter.js`, `ui6.js`, serialization and GHI tests, using the independent Grok report as a second opinion. This is a technical audit, not a validation of the underlying musical theory or of the source book's complete formalism.

## What is actually separated today
- The geometric/harmonic core contains pure calculations for pitch classes, scales, triads, P/L/R transformations, Tonnetz distance, fifth distance, progression context and pitch resolution.
- The adapter translates project state and generated events into GHI parameters and filters Acid/Lead pitches.
- The UI is separate from the core, but synchronizes a single global GHI configuration.
- Project settings are stored as optional `S.v3ghi`; V2 export deliberately removes them.
- Existing tests cover mathematical self-tests, determinism, GHI OFF identity, pitch-only behavior, fault fallback, project round-trip and browser UI behavior.

## Confirmed limitations
### GHI-01 — singleton configuration (P1)
`ghi-adapter.js` closes over one mutable `cfg`. `GTS3.ghi.get/set/replace/rebase` all address that singleton. Two project/plugin instances in one JS runtime cannot own independent GHI settings through the current public API.

### GHI-02 — global fault path (P1)
The adapter assigns `GTS3.onFault` and stores the fault in `GTS3._fault`. Fault state is global rather than owned by a runtime instance.

### GHI-03 — adapter installs itself as a module-load side effect (P1)
Loading `ghi-adapter.js` calls `GTS3.v2.installTickFilter` immediately. GHI is therefore installed even when its configuration is OFF; OFF preserves returned events, but does not mean the adapter is absent from the execution path.

### GHI-04 — GHI memo cache is global (P2)
The pure core has a module-level progression memo map. Keys include parameters and seed, so ordinary projects are separated by key, but cache lifecycle/eviction is global and should become instance-owned or bounded by an explicit cache policy for embedded/multi-instance use.

### GHI-05 — pitch-only contract is currently adapter-enforced (P1)
The adapter currently copies only events whose IDs are Acid/Lead and changes `note` and possibly `prev`. This is a good constraint, but it should be an explicit filter contract with tests against every field, not an informal promise in comments.

## Important distinction about mathematical provenance
The code itself distinguishes:
- source-attributed concepts (clock numbering, interval cycles, mirror relationships) attributed to Áureo Puerta Carreño;
- standard theory (Tonnetz, P/L/R, fifth-cycle distances);
- experimental GTS behavior (STABLE/TENSION/TRANSFORM/EXPLORE, weighting/cost function and torus visualization).

The self-tests demonstrate internal consistency of selected implemented properties. They do not, by themselves, prove that the experimental algorithm is a faithful formalization of the entire source theory or that its musical results are aesthetically successful. Musical listening and a separate mathematical/specification review remain necessary.

## Recommended GHI API
- `createGhiInstance(config, dependencies)` returns an isolated instance with `get/set/rebase/filter/reset/dispose`.
- `filter(context, eventBatch)` is pure from the caller's perspective and returns the original batch unchanged when disabled.
- The adapter must not mutate global `tickEvents`, `GTS3.onFault` or global runtime fault state.
- Per-instance cache and deterministic seed context; cache size/eviction explicitly bounded.
- Restrict write permissions to `note` and `prev` on Acid/Lead events; preserve all other fields and ordering.

## Required tests
1. Two instances with different roots/behaviors/amounts produce independent output.
2. Changing one instance while the other is running has no effect on the other.
3. Fault in one instance disables/reports only that instance.
4. GHI OFF returns the original batch and preserves strict event identity.
5. GHI ON changes only allowed pitch fields on Acid/Lead; test all other event fields and order.
6. Rebase, save/load, project replacement and disposal do not leak anchors or cached state.
7. Deterministic output across call order, seeking, repeated calls and cache eviction.
8. Listening review for STABLE/TENSION/TRANSFORM/EXPLORE across styles, roots and scales.

## Decision recommendation
Keep GHI mathematically independent and optional. First integrate it through an explicit per-runtime event pipeline; then convert its adapter from singleton to instance factory. Do not expand beyond Acid/Lead until those contracts and listening tests are stable.
