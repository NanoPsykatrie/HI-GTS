# HI-GTS — Harmonic Intelligence

## Source inventory
See [INVENTORY.md](INVENTORY.md) for the GHI core, adapter, evidence and integration contract.

## Mission
HI-GTS adds the GHI harmonic-intelligence layer to the GTS engine. GHI should remain a separable, optional layer and must not silently change the legacy engine when disabled.

## Reference material
- GHI geometry sandbox: `GTS psykatrie groove lab/GTS-GHI-geometrie-harmonique.html`.
- HI-GTS dev.0 and dev.1 packages: `GTS psykatrie groove lab/`.
- The modular OpenCode passport prototype is in `GTS psykatrie groove lab/hi-gts-passport/` and its ZIP archive.

## Status
**GHI prototype and integration snapshots exist; canonical integration is not yet frozen here.**

The geometry sandbox, a GHI core, an adapter and a full sequencer integration are distinct artifacts. Passing standalone GHI tests does not prove that the complete HI-GTS application is integrated or production-ready.

## Acceptance checklist
- [ ] Select the canonical GHI mathematical specification.
- [ ] Reproduce standalone GHI tests.
- [ ] Verify adapter behavior against the canonical CORE API.
- [ ] Verify GHI OFF preserves legacy output and project compatibility.
- [ ] Verify pitch behavior on Acid and Lead; document any later track expansion.
- [ ] Add reproducible musical examples and listening notes.
