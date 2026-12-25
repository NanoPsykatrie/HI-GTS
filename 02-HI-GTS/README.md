# HI-GTS — Harmonic Intelligence

## Mission
HI-GTS adds the GHI harmonic-intelligence layer to the GTS engine. GHI should remain a separable, optional layer and must not silently change the legacy engine when disabled.

## Reference material
- GHI geometry sandbox: `GTS psykatrie groove lab/GTS-GHI-geometrie-harmonique.html`.
- HI-GTS dev.0 and dev.1 packages: `GTS psykatrie groove lab/`.
- The modular OpenCode passport prototype is in `GTS psykatrie groove lab/hi-gts-passport/` and its ZIP archive.

## Status
**GHI prototype and integration snapshots exist; canonical integration is not yet frozen here.**

The geometry sandbox, a GHI core, an adapter and a full sequencer integration are distinct artifacts. Passing standalone GHI tests does not prove that the complete HI-GTS application is integrated or production-ready.

## Current isolated work (2026-12-23, not merged, not canonical)
- Branch `core/ghi-filter-2026-12-23` (stacked on `core/event-pipeline-foundation-2026-12-23`):
  `workbench/higts-dev4/src/v3/ghi-filter.js` exposes `GTS3.createGhiFilter(config, options)`, an independent filter with own
  configuration, progression cache, fault state and lifecycle; no DOM and no import-time side effect, no global `tickEvents`
  patch in the filter. `ghi-core.js` accepts an optional per-instance cache while keeping the historical default.
- `ghi-adapter.js` delegates to one instance, preserves the legacy `GTS3.ghi` API and installs a single compatibility gateway
  on `tickEvents` for the UI, serialization, live/export and historical tests. Those consumers are **not yet migrated** to
  `GTS3.events`. The global wrapper is therefore still present in the product.
- Evidence level: implemented, unit-tested and integration-tested in Node VM without DOM
  (`tests/v3/test-ghi-contract.js` 49 assertions; `tests/ghi/test-ghi.js` 67 historical assertions). Live/export routing,
  browser validation dedicated to the factory, listening, Live 12 and real MIDI hardware remain unvalidated.
- Details and limits: `workbench/higts-dev4/02-HI-GTS/GHI-FILTER-CONTRACT-2026-12-23.md` and
  `workbench/higts-dev4/INTEGRATION-STATUS.md`.

## Acceptance checklist
- [ ] Select the canonical GHI mathematical specification.
- [ ] Reproduce standalone GHI tests.
- [ ] Verify adapter behavior against the canonical CORE API.
- [ ] Verify GHI OFF preserves legacy output and project compatibility.
- [ ] Verify pitch behavior on Acid and Lead; document any later track expansion.
- [ ] Add reproducible musical examples and listening notes.
