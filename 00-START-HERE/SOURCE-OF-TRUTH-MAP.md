# HI-GTS — source-of-truth map

**Review date:** 2026-12-23  
**Main reviewed:** `69ef215d1bc72fcda668857e08f9f26c2cfe8047`  
**Purpose:** identify the preserved source references and the current integration candidate without moving or rewriting historical files.

## Executive decision

There is **not yet one promoted, validated canonical source tree** for the complete CORE + GHI application.

For now, use these distinct authorities:

1. **CORE V2.2:** compatibility candidate/reference, not a newly selected active source directory.
2. **CORE V3:** the preserved dev.3 package is the provenance source for the V3 workbench components.
3. **GHI mathematics:** the preserved HIGTS dev.1 package is the provenance source for the GHI core.
4. **DEV.4 integration:** `workbench/higts-dev4/` on `integration/higts-dev3-ghi` is the current combined working candidate. It is experimental and must not be called a release or a validated canonical CORE/GHI implementation.

This is a source map, not a source-tree migration. No historical package is moved, flattened, deleted or overwritten by this document.

## 1. Preserved source references

### CORE V2.2

- The V2.2 candidate manifest is `tools/inventory/V2.2-reference-manifest.json`.
- It records the candidate archive SHA-256 as `59e62a6d7d76ff353364a3ea59ce62e3f361e859ff2b65bc03f2630922ca75ec` and individual file SHA-256 values.
- The exact standalone archive named by that manifest is not present as a separately tracked file in the current `main` tree. The manifest is useful evidence, but it does not by itself make the source archive available for a clean rebuild.
- The dev.2-synth-exp and dev.3 packages contain V2.2 reports, but a report inside a later snapshot is not proof that the snapshot's engine is byte-identical to the V2.2 candidate.

**Use:** preserve V2.2 as the compatibility candidate/oracle whose exact package must be made available and reproduced before promoting it as the sole active CORE source.

### CORE V3 / MIDI / browser audio

Preserved origin:

`GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.3/psykatrie-groove-lab-v3.0.0-dev.3/`

The DEV.4 provenance record identifies the following workbench files as copied unchanged from that dev.3 source: `src/engine.js`, `src/styles.js`, `src/audio.js`, `src/ui1.js`, `src/ui2.js`, `src/v3/midi3.js`, `src/v3/transport.js` and `src/synth3.js`.

The workbench's `src/v3/core3.js` is **not** an untouched copy: it was patched to add the GHI scale-access and tick-filter seam. The workbench build and test runner were also adapted. Check `workbench/higts-dev4/SOURCE-PROVENANCE.md` before comparing files or copying changes back.

**Use:** dev.3 is the preserved origin; the corresponding DEV.4 workbench files are the integration copies to review. Neither designation promotes DEV.4 to a stable release.

### HI-GTS / GHI

Preserved origin:

`GTS psykatrie groove lab/higts-v3.1.0-dev.1-ghi/higts-v3.1.0-dev.1-ghi/`

The DEV.4 provenance record confirms that the workbench `src/v3/ghi-core.js` matches the original dev.1 Git blob. The workbench `src/v3/ghi-adapter.js` has since been changed, as have integration-specific UI and test files. Treat the mathematical core, adapter, geometry sandbox and complete application integration as separate artifacts.

Geometry reference:

`GTS psykatrie groove lab/GTS-GHI-geometrie-harmonique.html`

**Use:** dev.1 is the preserved GHI reference; the DEV.4 adapter is an experimental integration copy, not a finalized per-runtime API.

## 2. Current combined candidate: DEV.4 workbench

Code branch: `integration/higts-dev3-ghi`  
Reviewed branch head: `811ebbae8e0d914851bfef4a313d20c0928bd0d5`  
Workbench: `workbench/higts-dev4/`  
PR: [#2](https://github.com/NanoPsykatrie/HI-GTS/pull/2), still open/draft at review time.

The workbench combines GTS dev.3 CORE/MIDI/transport/browser synth with HIGTS dev.1 GHI core/adapter/settings/UI. Its own README and integration status explicitly describe it as an experimental candidate. It contains 198 workbench files (228 tree entries including directories); PR #2 reports 199 changed files including the workflow.

### Confirmed implementation facts

- `build.js` loads V2, then V3 modules, then audio/UI. Its V3 file list includes `ghi-core.js` and `ghi-adapter.js`; the portable `dist/gts3-engine.js` bundle includes them too. There is no separate CORE-only build target in this workbench.
- `src/v3/ghi-adapter.js` creates the singleton `GTS3.ghi` and holds configuration in a module-level `cfg`.
- The same adapter overwrites `GTS3.onFault` and calls `GTS3.v2.installTickFilter(...)` as the file loads. GHI import therefore has a runtime side effect.
- `src/v3/core3.js` captures the global `tickEvents` as `GTS3._rawTick` and replaces the global function with a wrapper. The installation is guarded to happen only once; it is not an instance-scoped filter registry.
- `src/v3/ghi-core.js` contains a module-level `MEMO` map. It is shared by the loaded GHI module, not owned by a filter instance.
- The published source does **not** contain `createGhiFilter()` or a `ghi-filter.js` module. Those names describe a proposed target API/file, not code that Claude can simply finish.
- Existing GHI tests include OFF-identity and ON-pitch behavior checks. They do not establish independent filter instances, per-instance cache/fault isolation, side-effect-free import, or safe multi-runtime disposal.

### What the tests and CI do not establish

The combined suite is reproducible in CI, but the latest observed integration run is red:

- Commit: `811ebbae8e0d914851bfef4a313d20c0928bd0d5`
- Run: [51238067216](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51238067216)
- Result: **failure**, in the step `Rebuild and run integrated regression suite`.

Therefore the workbench is not currently CI-green. The repository's own `INTEGRATION-STATUS.md` also keeps listening, Ableton Live 12 and real MIDI hardware as separate validation gates. Automated tests are not a substitute for those checks.

## 3. What the “26 commits ahead of main” means

At this review:

- `main` was `69ef215d1bc72fcda668857e08f9f26c2cfe8047`.
- `architecture/core-ghi-foundation-2026-12-23` was `4d370eeda06e0be82d4862273956fcb37e2af6d6`.
- A direct comparison against current `main` reported 26 commits ahead and 24 behind. That count is affected by the older common base and includes the DEV.4 integration history; it is **not** 26 independent architecture features or 26 commits of new CORE/GHI source.
- Comparing the architecture branch with the current `integration/higts-dev3-ghi` head instead reported 6 commits ahead, 3 behind and 5 changed paths: the workflow, CORE/GHI audit notes, `DECISIONS.md` and `PROJECT-STATUS.md`.
- PR [#3](https://github.com/NanoPsykatrie/HI-GTS/pull/3) is documentation/workflow work based on the integration branch, not a second implementation of the CORE/GHI runtime. Its latest observed CI run, [51238064589](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51238064589), also failed.

**Conclusion:** the branch is valuable because it packages the DEV.4 workbench and its audit/provenance record. The high “ahead of main” count must not be used as evidence that the branch has a completed or validated new CORE/GHI architecture.

## 4. Recommended source policy until promotion

| Area | Authority to preserve | Current working candidate | Status |
|---|---|---|---|
| CORE V2.2 | V2.2 manifest and original candidate package/hash | No newly selected active copy | Compatibility candidate; reproduce exact source first |
| CORE V3 | Preserved dev.3 snapshot | DEV.4 workbench copies | Provenance identified; integration still experimental |
| GHI mathematics | Preserved dev.1 snapshot | DEV.4 workbench GHI core | Standalone behavior reference; algorithmic tests do not validate adapter architecture |
| GHI runtime adapter | Preserved dev.1 adapter as historical reference | DEV.4 workbench adapter | Singleton/global side effects; needs redesign |
| Combined application | Historical dev.3 and dev.1 packages remain immutable | `workbench/higts-dev4/` on the integration branch | Experimental; latest integrated CI failed |

### Promotion gates for a future canonical source tree

1. Reproduce the selected CORE baseline from its actual source package, with hashes and build instructions.
2. Implement a new GHI filter factory from scratch if the API remains desired; do not describe it as completion of an existing `createGhiFilter`.
3. Prove import has no hidden global mutation, and prove two or more filter/runtime instances have isolated configuration, cache and fault state.
4. Route one explicit, versioned event path to live playback, MIDI and export without double application; retain the raw CORE path as the compatibility oracle.
5. Pass historical, integration, browser and deterministic-build suites on the exact candidate SHA.
6. Complete listening, Live 12 and physical MIDI checks as separate evidence.
7. Only then decide whether the canonical source belongs directly in `01-CORE/` and `02-HI-GTS/`, or whether a single integrated source directory should remain authoritative and those folders should stay as component maps.

Until those gates pass, do not move files or promote a branch to production status.
