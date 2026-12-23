# HI-GTS — Harmonic Intelligence

## Mission

HI-GTS adds the GHI harmonic-intelligence layer to the GTS engine. GHI must remain separable and optional; when disabled it must not silently change legacy engine behavior.

## Source authority today

There is no promoted canonical GHI runtime in `02-HI-GTS/` yet.

- **Mathematical/behavior reference:** `GTS psykatrie groove lab/higts-v3.1.0-dev.1-ghi/higts-v3.1.0-dev.1-ghi/`.
- **Geometry sandbox:** `GTS psykatrie groove lab/GTS-GHI-geometrie-harmonique.html`.
- **Current combined adapter candidate:** `workbench/higts-dev4/src/v3/ghi-adapter.js` on `integration/higts-dev3-ghi`. It is an experimental integration copy and differs from the preserved dev.1 source.
- **Current combined GHI core:** `workbench/higts-dev4/src/v3/ghi-core.js`; provenance identifies it as matching the dev.1 Git blob.

See [Source-of-truth map](../00-START-HERE/SOURCE-OF-TRUTH-MAP.md) and `workbench/higts-dev4/SOURCE-PROVENANCE.md`.

## Confirmed integration limits

The DEV.4 adapter currently:
- creates a singleton `GTS3.ghi` with module-level configuration;
- installs a global `tickEvents` wrapper during module load;
- overwrites the global `GTS3.onFault` callback;
- uses a module-level GHI memo cache;
- is included in the portable engine bundle even when GHI is OFF.

This may be sufficient for the current single-instance browser experiment, but it is not an accepted per-instance architecture for multiple runtimes or plugin embedding.

The inspected published branches do not contain `createGhiFilter()` or `ghi-filter.js`. Those are proposed target names, not existing unfinished source files.

## Status

**GHI mathematics is worth preserving; the DEV.4 adapter is experimental; the canonical integration API is not frozen.** Standalone algorithm tests do not prove adapter isolation, side-effect-free imports, plugin suitability or musical quality.

## Acceptance checklist

- [ ] Preserve and reproduce the standalone GHI tests.
- [ ] Define a versioned filter/event context contract.
- [ ] Implement a side-effect-free filter factory with instance-owned config, caches, faults and disposal.
- [ ] Verify two or more independent GHI instances.
- [ ] Verify GHI OFF exact identity, including evolution and cloned state.
- [ ] Verify GHI ON changes only permitted Acid/Lead pitch fields.
- [ ] Verify one GHI pass across live playback, MIDI and export.
- [ ] Add reproducible musical examples and listening notes.
