# HI-GTS MIDI-first production contract — 13 independent parts
Date: 2026-12-27
Status: USER-APPROVED REQUIREMENTS / DOCUMENTATION ONLY
Base candidate: `14ac5b39f350763f9d143448a8b02db74f44557f` (PR #78 Ableton preview head)
Branch: `docs/midi-first-13-part-requirements-2026-12-27`

## 1. Product decision

Prioritize a usable, multitrack MIDI generator for Ableton Live before spending further effort on internal sound-design quality. Internal audio remains available for audition, but poor HAT/PERC/LEAD timbres, weak SEED presets, and incoherent GHI behavior are explicitly open product defects, not accepted quality.

This document does not claim that the 13-part MIDI system is implemented. It is the acceptance contract for the next implementation series.

## 2. Canonical 13-part arrangement

Every part must have a stable identity, independent pattern data, independent mute/solo state where supported, and an independently addressable MIDI output stream.

| Order | Role ID | User-facing name | Required behavior |
|---:|---|---|---|
| 1 | KICK | Kick | Independent rhythmic pattern |
| 2 | BASS | Bass | Independent monophonic subtractive bass part, Moog Sub Phatty-inspired |
| 3 | SNARE | Snare | Dedicated snare part; not aliased to clap or tom |
| 4 | CLAP | Clap | Independent clap part |
| 5 | CLOSED_HAT | Closed Hat | Independent closed-hat part |
| 6 | OPEN_HAT | Open Hat | Independent open-hat part |
| 7 | SHAKER | Shaker | Independent shaker part |
| 8 | TOM | Tom | Independent tom part |
| 9 | PERCUSSION | Percussion | Independent percussion part |
| 10 | ACID_1 | Acid 1 | Independent monophonic TB-303-family pattern |
| 11 | ACID_2 | Acid 2 | Independent monophonic TB-303-family pattern |
| 12 | LEAD_1 | Lead 1 | Independent polyphonic MIDI part |
| 13 | LEAD_2 | Lead 2 | Independent polyphonic MIDI part |

BASS is not BASSLINE and must not be conflated with either Acid role. BASS is a subtractive, Moog Sub Phatty-inspired voice family; ACID_1 and ACID_2 are separate TB-303-inspired monophonic roles with accent/slide semantics. LEAD_1 and LEAD_2 must support overlapping notes/chords, not merely monophonic sequences.

## 3. Dual Acid musical behavior

ACID_1 and ACID_2 must never be implemented as duplicate projections of one MIDI phrase by default.

- ACID_1 is the principal acid bassline.
- ACID_2 is a separately generated/composed complementary or answering line.
- Each has its own pattern, event IDs, pitch, gate/duration, velocity/accent, slide, mute/solo, edit history and persistence.
- A user can make ACID_2 complement, answer, punctuate, or independently play against ACID_1.
- Any optional relationship/derivation mode must be explicit and reversible; independent patterns are the default.
- Editing, muting, regenerating, saving or reloading one must not silently overwrite the other.
- Preserve TB-303-specific accent and slide information in the canonical event model and define a documented MIDI translation. Do not claim ordinary MIDI notes encode all 303 behavior unless the target instrument mapping supports it.

## 4. MIDI output contract

- One independently selectable/addressable part per role (13 total).
- Prefer separate MIDI tracks/streams and configurable MIDI channels; document channel allocation and collision handling.
- Distinct note/event ownership per part; no accidental phrase duplication or cross-track state sharing.
- Correct Note-On/Note-Off lifecycle, including stop, panic, port loss/reconnect, mute, pattern replacement and project reload.
- LEAD_1/LEAD_2 polyphony must preserve simultaneous notes and independent note lifetimes.
- Drum parts must be separately routable to Ableton Drum Rack/Simpler/sample instruments.
- MIDI clock/tempo and event scheduling must remain coherent; do not silently alter octave, timing, note lengths or swing to mask routing defects.
- Provide deterministic export/import or recording workflow for all parts, with stable role/track identity.
- If Web MIDI only exposes one physical/virtual output port, use channel separation as a transport fallback, but retain independently addressable track streams in the project and document the limitation.
- Do not claim multi-output hardware ports, per-track MIDI routing, or DAW integration until exercised in a real browser + loopMIDI + Ableton session.

## 5. Tempo defaults requested by the user

| Style | Default BPM |
|---|---:|
| Acid Techno | 147 |
| Hardtek | 167 |
| Mental / Tribe | 163 |
| Acidcore | 155 |

These are user-requested genre defaults, not claims that every track in a genre must use one tempo. Remove/replace the current Acidcore 190 BPM default. Verify all SEED/preset entry points, not only the visible BPM label.

## 6. Presets, GHI and internal audio — deferred but tracked as defects

User studio assessment on 2026-12-27:
- SEED presets are very poor.
- GHI variations/harmonic behavior sound random and non-harmonic, including Stable; Transform and Explore are especially incoherent.
- Internal HAT, PERC and LEAD sounds are unacceptable; user prefers samples for hats/percussion.
- No snare part was available in the tested pattern set.

These defects are acknowledged and deferred behind the MIDI-first milestone. Do not relabel them as accepted, resolved, or validated. Later work must include musical/harmonic constraints, controlled variation, style-aware seed quality, and sample-first drum options.

## 7. Data model, persistence and compatibility

- Extend canonical project/track/pattern data without breaking V2.2 projects or the existing V2 guard.
- Role identity must be distinct from engine identity and pattern identity.
- One role/track owns its pattern; no singleton pattern state shared across tracks.
- Persist all 13 roles, their independent patterns, MIDI routing/channel configuration, polyphonic note events and Acid accent/slide fields.
- Save/reload must round-trip exact role IDs, event IDs, pitches, timing, durations, velocities, accents, slides, channels, mute/solo and independent pattern content.
- Missing/unknown roles in older projects must migrate deterministically and non-destructively; never silently discard data.
- Keep mixer ownership outside instrument engines; no engine singleton state.

## 8. Required staged acceptance gates

**M0 — Contract and inventory**
- Map current role IDs, pattern storage, serializer, runtime dispatch, MIDI output path, UI, tests and build.
- Identify exactly which of the 13 roles exist in source, are instantiated, have patterns, and can emit MIDI.
- No implementation claim from UI labels alone.

**M1 — Canonical 13-part model**
- Schema + migration + validation + independent pattern ownership.
- Unit tests for 13 role identities and no aliasing.

**M2 — MIDI event transport**
- Per-part event stream/routing, channel map, polyphony, Note-Off/panic/hot-port behavior.
- Tests for overlap, isolation, stop, mute, port loss/reconnect and no stuck notes.

**M3 — Persistence**
- Save/reload round-trip for all 13 patterns and routing metadata.
- Include two distinct Acid patterns and overlapping Lead chords in fixtures.

**M4 — Browser integration**
- Real browser test proving all 13 streams are emitted with correct identities/channels and event payloads.
- Fake ports and simulated events are explicitly lower-level evidence only.

**M5 — Ableton studio test**
- loopMIDI virtual port + Chrome/Edge Web MIDI + Ableton Live 12.
- Confirm all parts can be received/recorded/routed independently, including simultaneous Acid 1/2 and polyphonic Leads.
- Record exact build SHA, OS/browser/Ableton versions, port/channel map, test patterns, failures and user listening report.
- No hardware/audio proof inferred from CI.

**M6 — Internal sound and GHI quality**
- Separate later milestone: sample-based drum choices, dedicated snare, BASS/Acid/Lead timbral improvements, seed quality and harmonic intelligence.
- Validate by listening and documented musical tests, not only random-seed assertions.

## 9. Evidence labels

Use explicit statuses: NOT IMPLEMENTED / DOCS ONLY / CODE PRESENT / RUNTIME CALLED / UNIT TESTED / BROWSER INTEGRATION TESTED / ABLETON TESTED / AUDIO MEASURED / HUMAN LISTENED.

Never describe fake-port tests as Ableton or hardware validation. Never claim musical quality from code presence or CI success.

## 10. Scope and governance

- This is a new requirement contract based on the user’s studio test; it does not rewrite or replace PR #78 or #79.
- Build implementation in a separate focused branch/PR series after M0 inventory.
- Preserve V2.2; no broad rewrite, no unrelated Session TX/PolySynth production expansion, no baseline promotion.
- Do not merge this PR or any dependent implementation PR without explicit Nano approval.
- Do not modify main directly.
