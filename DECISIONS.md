# Decision log

Record decisions that affect architecture, compatibility, scope or the canonical source of truth.

## Template

### YYYY-MM-DD — Short decision title
- **Status:** proposed / accepted / superseded
- **Decision owner:**
- **Context:**
- **Decision:**
- **Alternatives considered:**
- **Consequences:**
- **Evidence / tests:**
- **Related files / PRs:**

### 2026-12-23 — Separate the dev.3 CORE candidate from the dev.1 GHI reference
- **Status:** proposed — not yet a canonical-baseline approval
- **Decision owner:** Dr. Nano (project owner)
- **Context:** Git blob comparison shows dev.1 is based on the dev.2 MIDI/transport branch, while dev.3 contains later SPP/Continue/clock-recovery work. The V2 engine/styles/audio files are identical across all compared snapshots.
- **Decision:** Use dev.3 as the leading V3 MIDI/transport candidate and dev.1 as the GHI behavior reference. Integrate the GHI components deliberately, retaining dev.3's V3 identity and transport. Keep dev.1's pure-DSP synth5-core as a separate portable-DSP candidate; keep dev.3's synth3 as a separate browser Web Audio reference.
- **Alternatives considered:** Promote dev.1 wholesale (would revert later transport behavior); promote the incomplete passport (its UI/build/test wiring is incomplete); promote dev.3 wholesale (would omit the dev.1 GHI integration and the synth5 pure-DSP path).
- **Consequences:** A new integration branch must add the GHI hook/API, core, adapter, serialization, UI and tests; no historical snapshot is edited. SYNTH selection remains open pending listening and performance validation.
- **Evidence / tests:** Static Git tree comparison at main commit `3ee11313b8787aba7b89d430e4e2ff05d02b147d`; dev.1/dev.0 and dev.2/dev.3 counts and hashes are in [SOURCE-COMPARISON-2026-12-23](90-ARCHIVES/SOURCE-COMPARISON-2026-12-23.md). No source tests were rerun as part of this comparison.
- **Related files / PRs:** [PR #1](https://github.com/NanoPsykatrie/HI-GTS/pull/1).
