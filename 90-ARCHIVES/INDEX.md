# Historical package index

The following package roots are preserved in the original upload area. Treat each as a self-contained snapshot until its internal dependencies have been mapped.

| Snapshot / artifact | Intended role | Handling |
|---|---|---|
| `GTS psykatrie groove lab/higts-v3.1.0-dev.1-ghi/` | HI-GTS dev.1 snapshot | Candidate HI-GTS integration reference; audit before promotion |
| `GTS psykatrie groove lab/higts-v3.1.0-dev.0-ghi/` | HI-GTS dev.0 snapshot | Historical predecessor |
| `GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.2-synth-exp/` | GTS V3 dev.2 with synth experiment | Preserve for DSP research and comparison |
| `GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.3/` | GTS V3 dev.3 | Preserve for comparison and audit history |
| `GTS psykatrie groove lab/hi-gts-passport/` | OpenCode modular passport prototype | Migration experiment; not assumed buildable |
| `GTS psykatrie groove lab/GTS-GHI-geometrie-harmonique.html` | GHI geometry sandbox | Standalone experimental reference |
| `presets GTS3 dev3/` | Preset data | Preserve as project data |

## Newly organized reference material
- [Convergence plan](../00-START-HERE/CONVERGENCE-PLAN.md) — source map and proposed integration sequence; not an approved baseline decision.
- [Passport audit](audits/30-AVIS-ET-AUDIT-PASSEPORT-HIGTS.md) — audit of the modular passport package.
- [Received dev.1 HTML snapshot](received-snapshots/HIGTS-V3.1.0-dev.1-ghi-upload-20261223.html) — byte-identical to the dev.1 HTML already preserved in the historical package.
- [DSP prototype](../03-SYNTH/prototypes/synth-engine-v2.js) and its [tests](../03-SYNTH/prototypes/tests/test-synth-engine-v2.js).

## Test and release evidence
- [QUALITY](../05-QUALITY/README.md) — cross-component QA policy.
- [TEST BUILD 1 release record](../05-QUALITY/TESTBUILD-1-RELEASE-RECORD.md) — external ZIP identity, verified checksums, reported tests, human validation gaps and packaging defect. The ZIP itself is not stored in this repository.

## Root-level reports and specifications

Other useful material in the upload area includes:
- V2.2 compatibility, differences/limitations, technical handoff and validation reports.
- GHI / HI-GTS design and counter-audit documents.
- Improved synth and plugin/standalone architecture proposals.
- GTS dev.4 specification PDFs.
- Test reports, SHA256 manifest and counter-audit script.
- JSON project, MIDI patterns, WAV demonstrations and original ZIP deliveries.

## Next archive-audit actions
- [ ] Compare dev.0 and dev.1 source trees and identify actual changes.
- [ ] Compare dev.2-synth-exp and dev.3, especially audio/DSP and transport.
- [ ] Inspect each ZIP manifest and verify it against the extracted folder.
- [ ] Identify which reports correspond to which exact source hashes.
- [ ] Record all test commands and runtime versions.
- [ ] Only then decide whether any archive can be retired.
