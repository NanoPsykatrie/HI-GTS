# HI-GTS — GHI source inventory

## Purpose
HI-GTS is the optional harmonic-intelligence layer over the GTS musical engine. GHI must remain separable and switchable. With GHI OFF, the event stream must remain identical to the CORE baseline.

## Main experimental reference
`GTS psykatrie groove lab/higts-v3.1.0-dev.1-ghi/higts-v3.1.0-dev.1-ghi/`

Relevant files:
- `src/v3/ghi-core.js`: harmonic model / decision logic.
- `src/v3/ghi-adapter.js`: connection to the GTS event pipeline.
- `docs/28-GHI-HIGTS.md`: feature description, provenance and known limitations.
- `docs/29-CONTRE-AUDIT-HIGTS.md`: counter-audit findings.
- `tests/ghi/` and `tests/audit/`: GHI-specific and audit tests.
- `00-LISEZ-MOI-HIGTS.md`: explicitly marks dev.1 experimental and not the frozen/audited package.

## Evidence and limits
The dev.1 documentation reports GHI-specific, browser and synth test results, but also states that the synths have not been listened to by the developer and that musical quality / cross-browser behavior remain unvalidated. These are **reported results**, not independently reproduced by this repository organization pass.

## Integration contract to preserve
- GHI affects Acid/Lead pitch only in the documented implementation.
- Rhythm, duration, velocity, accents, slides, drums, transport and MIDI timing must remain unchanged.
- OFF mode must be byte-/event-identical to the selected CORE baseline.
- The adapter must fail safely: invalid GHI state must fall back to original events, not stop playback.

## Current status
**Experimental reference identified; no source promoted into the new component folder yet.** Keep GHI core and adapter separate from CORE.
