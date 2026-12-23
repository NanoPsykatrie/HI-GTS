# Decision log

Record decisions that affect architecture, compatibility, scope or the canonical source of truth.

## 2026-12-23 — Preserve CORE/GHI boundaries and require explicit QA gates
- **Status:** proposed for owner review
- **Decision owner:** project owner
- **Context:** independent audits of the GHI algorithm, CORE mutation behavior, Event Pipeline prototype and browser audio test.
- **Decision proposed:**
  1. Preserve the existing GHI mathematical core and its 67-test regression suite.
  2. Treat GHI as an optional pitch transformation layer, initially limited to Acid/Lead.
  3. Treat the PR #4 Event Pipeline as a laboratory prototype, not a production CORE foundation.
  4. Do not describe `tickEvents()` as pure; `evoBar()` mutates playback state `P`.
  5. Require explicit versioned FilterContext, immutable event-batch contract, safe raw rollback, compatibility oracle and exactly one GHI application path before integration.
  6. Route the same finalized event batch to live audio, live MIDI, MIDI export and offline render.
  7. Keep plugin real-time callbacks free of unbounded generation/filter work; prepare events outside the callback.
- **Alternatives considered:** rewrite GHI mathematics; directly connect the prototype pipeline; continue reading mutable globals inside filters.
- **Consequences:** preserve known algorithmic behavior while hardening its adapter/runtime architecture; add test gates before integration.
- **Evidence / tests:** Grok GHI audit (67/67, 14 geometry checks); Grok PR #4 audit; Claude CORE/GHI audit (reported 32,768 OFF-equivalent ticks and 82,616 whitelist-checked events); PR #7 CI run 51338176093 and independent Grok audit.
- **Related files / PRs:** PR #2, #4, #7; `00-START-HERE/ARCHITECTURE-CONTRACTS-V1.md`; `90-ARCHIVES/audits/QA-AND-GROK-MISSION-2026-12-23.md`.
- **Owner approval:** pending.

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
