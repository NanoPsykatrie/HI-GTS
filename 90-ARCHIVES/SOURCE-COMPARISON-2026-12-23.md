# Source comparison — 2026-12-23

## Scope and method

This comparison is based on the recursive Git tree of `main` at commit
`3ee11313b8787aba7b89d430e4e2ff05d02b147d` (857 blobs; tree not truncated).
It compares Git blob SHAs, not filenames alone. Package-relative paths were
normalized by removing each package's outer and repeated inner version folder.

**Important:** this is a repository/source inventory, not a fresh execution of
the test suites. Test totals below are transcribed from package reports and are
identified as reported evidence, not independently reproduced results.

## 1. Package-level comparison

| Package | Files | Bytes | Comparison |
|---|---:|---:|---|
| GTS V3.0.0-dev.2-synth-exp | 198 | 4,245,201 | DSP-focused reference |
| GTS V3.0.0-dev.3 | 187 | 1,800,683 | MIDI/transport + Web Audio synth branch |
| HIGTS V3.1.0-dev.0-ghi | 207 | 4,590,556 | First GHI integration snapshot |
| HIGTS V3.1.0-dev.1-ghi | 209 | 4,646,369 | Revised GHI integration snapshot |
| hi-gts-passport | 16 | 393,796 | Incomplete modularization prototype |

### HIGTS dev.0 → dev.1

Normalized tree comparison:

- 191 files have identical Git blobs.
- 14 files changed.
- 2 files exist only in dev.0.
- 4 files exist only in dev.1.

The important stable boundary is that the V2 engine and V2 styles/audio/UI foundations
remain identical between dev.0 and dev.1. The files `src/engine.js`,
`src/styles.js`, `src/audio.js`, `src/ui1.js`, `src/ui2.js`,
`src/v3/midi3.js`, and `src/v3/transport.js` have the same blobs.

The meaningful dev.1 changes are concentrated in:

- GHI logic: `src/v3/ghi-core.js` and `src/v3/ghi-adapter.js`.
- Integration seam: `src/v3/core3.js` and `src/v3/serialize.js`.
- GHI UI: `src/ui6.js`.
- Synth DSP: `src/v3/synth5-core.js`.
- GHI tests and browser tests.
- Generated HTML and bundles, plus docs/reports.

dev.1 adds an explicit scale-key ownership check, support for Chromatic and Acidcore
GHI structures, harmonic-distance weighting, a progression anchor for behavior
changes, an event-filter fault fallback, and `v3ghi` project serialization.
Those changes are described in `docs/28-GHI-HIGTS.md` and exercised by the
dev.1 GHI tests. This makes dev.1 the better **GHI reference** than dev.0.

Caveat: `docs/29-CONTRE-AUDIT-HIGTS.md` and the audit script still identify
themselves as an audit of dev.0. Keep that document as the original finding log;
use dev.1's `docs/28`, test report and updated tests for the claimed corrections.
The test report says the dev.1 run completed with 31 reported OK lines and no
failures, then lists separate browser reruns. This report was not rerun in this
comparison pass. No real-time listening or hardware validation is claimed.

### GTS dev.2-synth-exp → dev.3

Normalized tree comparison:

- 165 files have identical Git blobs.
- 18 files changed.
- 15 files exist only in dev.2-synth-exp.
- 4 files exist only in dev.3.

The V2 foundation remains byte-identical across these two packages:
`src/engine.js`, `src/styles.js`, `src/audio.js`, `src/ui1.js`,
and `src/ui2.js`.

dev.3 changes important V3 files:

- `src/v3/core3.js`: application version changes to dev.3.
- `src/v3/midi3.js` and `src/v3/transport.js`: updated MIDI ordering,
  SPP/Continue and clock recovery behavior.
- `src/ui4.js`, `src/ui5.js`, `build.js`, tests and MIDI-limit documentation.

dev.3 removes the dev.2 `src/v3/synth5-core.js` and its associated standalone
DSP test/reference files, and adds `src/synth3.js` plus browser tests. The
dev.3 sound implementation is a Web Audio graph/synth integration, not the same
portable pure-DSP module as `synth5-core.js`.

The dev.3 report documents five MIDI/transport limitation fixes and later audio
adjustments for live parameter response, level staging, delay audibility and CPU.
It also explicitly says the final sound was not listened to or verified on the
user's actual machine, and no DAW or hardware test was done. Treat these as
reported measurements, not user-machine acceptance.

## 2. Exact source fingerprints

| Component | Package | Git blob SHA |
|---|---|---|
| V2 engine `src/engine.js` | dev.2, dev.3, HIGTS dev.0, dev.1 | `5af6d0331e7389f79fc5ceaa9eaa0bf94816dfea` |
| V2 styles `src/styles.js` | dev.2, dev.3, HIGTS dev.0, dev.1 | `e9937676bacbccbb8753d6ecfdb2bef7e2215302` |
| V2 audio `src/audio.js` | dev.2, dev.3, HIGTS dev.0, dev.1 | `dcf9c83aa0fd4acda09ae51a7a2c8661b5a159fc` |
| V3 MIDI `src/v3/midi3.js` | dev.2, HIGTS dev.0, dev.1 | `a2e352cd435844d7769ac66562e22f18ebc6512b` |
| V3 transport `src/v3/transport.js` | dev.2, HIGTS dev.0, dev.1 | `cef2b7984796e2c75325dfab4c4e470541ef9bc7` |
| V3 transport `src/v3/transport.js` | dev.3 | `ccd924b5525cda2a2f175dfabd069c8c6bf444b0` |
| V3 MIDI `src/v3/midi3.js` | dev.3 | `88d4633326984e2e5403763afe8a4434e524294a` |
| GHI core `src/v3/ghi-core.js` | HIGTS dev.1 | `53f5ffbcac18b725b2b4d4216aa8f03e9f7ffd6f` |
| GHI adapter `src/v3/ghi-adapter.js` | HIGTS dev.1 | `c8a4ec6b17b574b3c1ae5b6a68fd66907838af0c` |
| GHI integration seam `src/v3/core3.js` | HIGTS dev.1 | `7292f3b35e519802265ac5875961d853578b2ebf` |
| GHI persistence `src/v3/serialize.js` | HIGTS dev.1 | `46cb029010ed78bb02496d50e696ecfbc6bb1977` |
| Pure DSP `src/v3/synth5-core.js` | HIGTS dev.1 | `21f245ae52791fdb6aba9e897b4da29d82710422` |
| Web Audio synth `src/synth3.js` | dev.3 | `d77176d4f2461706c22a5cdeced23e870336c33c` |

## 3. Modular passport assessment

The passport directory has 16 files and no complete test tree. It must not be used
as the active application baseline yet.

Concrete blockers visible in the current files:

1. `src/ui.js` labels itself a base structure and contains TODO placeholders for
   voice generation, scheduler, MIDI, track rendering, undo/redo, V3 composition,
   GHI UI, export and application initialization.
2. `build.js` is a placeholder: it prints a message but does not assemble or
   validate a build. It sets `ROOT = path.resolve(__dirname, '..')`, which points
   outside the passport package if the script is run from its current location.
3. `src/index.html` loads `engine.js`, `ghi-core.js`, `synth-engine.js` and
   `ui.js`, but does not load `ghi-adapter.js`. It also does not load the
   modular V3 engine files (core3, DNA, relations, grammar, MIDI, transport or
   serialization).
4. The passport adapter expects a `GTS3.GHI` and `GTS3.v2` API, while the
   passport's extracted `engine.js` is a V2 engine and does not itself provide
   that V3 namespace. The integration contract is therefore not wired by the
   current entry page.
5. `package.json` points `test` at `tests/run-all.js`, but no tests directory
   is present in this 16-file package. Its `start` script invokes
   `http-server` without declaring it as a dependency.

The passport contains useful extraction experiments and a separate synth-engine
prototype, but it is **not a reproducible build of HIGTS dev.1**. Retain it as
an experiment and selectively reuse audited ideas only.

## 4. Recommended technical direction (proposal, not yet accepted)

### CORE
- Keep the V2 engine/styles/audio files as the compatibility baseline; their
  identical blob SHAs across all four GTS/HIGTS packages provide a strong anchor.
- Use dev.3's V3 MIDI/transport as the leading candidate because it contains
  the later documented SPP/Continue/clock-recovery work.
- Do not copy all of dev.3 wholesale: its UI and sound branch are separate choices.
- Before promotion, rebuild dev.3 from a clean checkout and reproduce its V2,
  V3 compatibility, transport and MIDI suites.

### HI-GTS
- Treat HIGTS dev.1 as the GHI behavior reference, not as the whole future base.
- Integrate GHI deliberately on top of the selected CORE, retaining dev.3's
  application version, V3 MIDI and transport.
- Port the minimal GHI integration seam (`installTickFilter` and the V2 scale
  accessor), the dev.1 GHI core/adapter, the `v3ghi` serialization changes,
  and `ui6.js`.
- Add GHI tests to the selected CORE suite. Require OFF-mode identity in V2 and
  V3, project round-trip, malformed-input fallback and musical tests.

### SYNTH
- Keep the dev.1 `synth5-core.js` as the leading **portable DSP candidate** for
  native-port research because it is a pure-JS DSP core with no DOM/Web Audio
  dependency. It is experimental and needs independent listening and
  performance/parameter tests.
- Keep dev.3 `synth3.js` as a separate Web Audio implementation/reference for
  browser sound work. Do not equate it with the native plugin DSP source or
  silently discard the documented real-time control fixes.

### PLUGIN
- Keep plugin work downstream of a stable event API and DSP contract.
- First build a small host probe in Ableton Live 12 / Windows 11 to measure
  host position, MIDI routing, channel handling, automation and state restore.
- A native VST3/standalone is not present in the repository at this point.

## 5. Safe next implementation pass

1. Create a new modular integration branch from the selected dev.3 candidate,
   not from the passport.
2. Add GHI as a separately testable module without changing V2 source blobs.
3. Add a compatibility layer for the GHI adapter's API needs.
4. Add GHI project serialization and UI as optional modules.
5. Add a combined build script that preserves the order of dependencies.
6. Run every non-browser suite, then Chromium browser suites, then listening,
   real Ableton and hardware validation as separate gates.
7. Only after the combined tests pass, promote the modular source from
   experimental to candidate status.

No source package was moved, renamed, deleted or modified to produce this report.
