# Historical package index

The following package roots are preserved in the original upload area. Treat each as a self-contained snapshot until its internal dependencies have been mapped.

| Snapshot / artifact | Intended role | Handling |
|---|---|---|
| `GTS psykatrie groove lab/higts-v3.1.0-dev.1-ghi/` | HI-GTS dev.1 snapshot | Best current GHI behavior reference; adapt, do not wholesale promote |
| `GTS psykatrie groove lab/higts-v3.1.0-dev.0-ghi/` | HI-GTS dev.0 snapshot | Historical predecessor and original counter-audit target |
| `GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.2-synth-exp/` | GTS V3 dev.2 with synth experiment | Preserve for pure-DSP research and comparison |
| `GTS psykatrie groove lab/psykatrie-groove-lab-v3.0.0-dev.3/` | GTS V3 dev.3 | Leading V3 MIDI/transport candidate; preserve as separate branch |
| `GTS psykatrie groove lab/hi-gts-passport/` | OpenCode modular passport prototype | Incomplete migration experiment; not a buildable active baseline |
| `GTS psykatrie groove lab/GTS-GHI-geometrie-harmonique.html` | GHI geometry sandbox | Standalone experimental reference |
| `presets GTS3 dev3/` | Preset data | Preserve as project data |

## Comparison report
See [SOURCE-COMPARISON-2026-12-23.md](SOURCE-COMPARISON-2026-12-23.md) for exact file-count and blob-SHA comparisons, plus the proposed migration strategy.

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
- [x] Compare dev.2-synth-exp and dev.3 at source-file / blob level.
- [ ] Inspect each ZIP manifest and verify it against the extracted folder.
- [ ] Identify which reports correspond to which exact source hashes.
- [ ] Record all test commands and runtime versions.
- [ ] Only then decide whether any archive can be reorganized or slimmed.
