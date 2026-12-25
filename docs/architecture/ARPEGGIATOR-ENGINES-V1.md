# HI-GTS — Arpeggiator Engines V1
Status: **design proposal**. No arpeggiator implementation is claimed by this document.

## Purpose

Provide two complementary, instrument-independent event processors:
1. a **Note Arpeggiator** for leads, monophonic synths, polyphonic synths and MIDI instruments;
2. a **Rhythmic Event Arpeggiator** for drum voices, percussion, bass patterns and other trigger/event lanes.

They share timing, transport, determinism and human-control principles, but they do not share musical semantics. A chord-note processor must not be forced onto drum triggers, and a ratchet processor must not reinterpret pitched notes as drum hits.

The processors sit between a track's authored/generated musical material and its destination instrument or MIDI output. They do not own sound generation, track identity, instrument state, mixer routing or the master clock.

## Architectural placement

Conceptual flow:

`Source (keyboard / MIDI clip / generated phrase / pattern)
→ Track event stream
→ optional Note Arpeggiator OR Rhythmic Event Arpeggiator
→ timing/transport scheduler
→ Instrument instance or MIDI output
`

- The source remains authoritative. The arpeggiator transforms events; it does not silently replace the source phrase.
- Processing is per track or per explicitly selected lane/voice, not a global hidden effect.
- A track may use one processor at a time in V1. A later processor graph may allow deliberate serial composition.
- The scheduler remains the single authority for clock, look-ahead, transport, cancellation and event dispatch.
- The arpeggiators must use the existing event identity/pipeline contracts rather than creating a parallel scheduler.
- MIDI export must serialize the resulting events using the same timing and note-off guarantees as live playback.
- Bypass must pass through the original event stream unchanged: same event values, identity, order and timing. No extra quantization, random draw or note regeneration while bypassed.

## A. Note Arpeggiator

### Inputs

- Live MIDI note-on/note-off from a keyboard or controller.
- Notes from a MIDI clip or track phrase.
- Chord events or a set of held notes from a polyphonic source.
- Optional internally authored chord/scale material, only when the user explicitly chooses that source mode.

The processor must preserve the distinction between incoming notes and internally generated chord tones. It must handle overlapping note-ons, repeated pitches, note-offs, sustain/hold and transport stop without stuck notes.

### Ordering modes

- As Played / Input Order
- Up
- Down
- Up-Down
- Down-Up
- Converge / Diverge (optional V1.1)
- Random with deterministic seed
- User-defined order (optional V1.1)

### Musical controls

- Octave span and direction.
- Rate: whole, half, quarter, eighth, sixteenth and finer supported divisions; straight, dotted and triplet families.
- Gate/length, legato and overlap policy.
- Swing and bounded microtiming.
- Velocity modes: preserve, accent pattern, ramp, alternate, random within bounds.
- Transpose by semitone/octave; optional scale-constrained transpose.
- Step pattern: rests, accents, ties and per-step probability.
- Phrase restart policy: transport start, bar, source-note change or free-running.
- Hold/Latch with clear note-off and panic semantics.
- Note priority and maximum simultaneous notes for polyphonic destinations.

### Polyphonic and monophonic behavior

- Polyphonic destinations may receive each arpeggiated note as an independent note event.
- Monophonic destinations must receive explicit note-off before a conflicting new note when legato is disabled.
- With legato enabled, note transitions follow a documented overlap/retrigger policy; never leave orphaned notes.
- When the held chord changes, the active sequence updates deterministically at a defined boundary (immediate, next step or next phrase, user-selectable).
- If all source notes are released, the processor releases all generated notes unless Hold is active.

## B. Rhythmic Event Arpeggiator

This is an event-density and articulation processor, not a pitch arpeggiator.

### Target events

- Drum-kit voices: kick, snare/clap, closed/open hat, tom, cymbal and percussion.
- Trigger-based synth voices and one-shot samples.
- Bassline or other pitched patterns when the user explicitly enables rhythmic subdivision; pitch and note-off data must be retained.

### Transformations

- Ratchets/repeats: 2, 3, 4, 6 or 8, plus custom bounded counts.
- Rolls, bursts and alternating subdivisions.
- Flam and grace-hit offsets.
- Accent, ghost-note and velocity curves.
- Per-hit probability and controlled omission.
- Pattern rotation, phase offset and step displacement.
- Swing, triplets and bounded microtiming.
- Density envelopes and step masks.
- Optional Euclidean placement as a pattern-generation mode, not a destructive rewrite of the source.

### Drum-specific rules

- A ratchet expands one source hit into a group of events while preserving the original voice identity and relevant parameters.
- Choke groups (for example open/closed hat) must remain valid after expansion.
- Repeats must respect voice polyphony/voice-stealing policy and avoid unbounded node creation.
- A kick ratchet is opt-in and should expose density/low-frequency collision warnings or constraints; it must not be enabled implicitly by a style preset.
- Event probability is resolved deterministically from a seed and stable event identity so playback, preview and MIDI export agree.

## C. Groove Intelligence integration

Groove Intelligence may propose or automate bounded changes to:
- rhythmic density and subdivision;
- accent/ghost-note distribution;
- rests and repetition/variation;
- phrase transitions and tension/release;
- interaction between kick, bass role, bassline, hats and percussion.

It must not own the arpeggiator's core timing or bypass switch. User-defined limits take precedence:
- maximum density / ratchet count;
- allowed note range and octave span;
- probability bounds;
- permitted voices/lanes;
- variation amount and change frequency;
- locked steps or protected events.

The user can freeze a generated variation, revert to the source, or disable Groove Intelligence while leaving manual arpeggiation active.

## D. Determinism, transport and safety

- One scheduler/clock; no timers or independent audio clocks inside processors.
- Stable seeded randomness; same source + settings + seed yields same output events.
- Start, Stop, Continue, seek and loop boundaries must not duplicate or strand events.
- Stop/panic cancels scheduled generated events and releases every generated note.
- Live input latency must be bounded and documented; no hidden full-bar buffering.
- Changing settings during playback applies at a documented boundary and cannot reorder already-dispatched events.
- Event expansion must have explicit caps for events per source event, per step and per phrase.
- Invalid settings are rejected or clamped according to schema; never silently create pathological event density.

## E. User interface principles

- Per-track enable/bypass and clear processor type.
- Simple view first: rate, mode, range/octaves, gate, swing, intensity/density.
- Advanced view: step accents, rests, probability, velocity curve, phase, seed, phrase restart and note priority.
- Rhythmic view uses a step/event grid and hit-density feedback, not chord-oriented controls.
- Show the source pattern separately from the transformed preview.
- Mobile controls must be touch-sized, avoid per-frame full-state writes and expose a clear reset/bypass.
- Presets are starting points, not hidden style locks. Every generated change remains editable.

## F. MIDI and project persistence

- Persist processor type, enabled state, settings, seed, source mode and versioned schema.
- Store source events separately from derived events; do not overwrite the user's MIDI clip/pattern.
- Provide render-to-MIDI / commit-generated-events as an explicit action with undo.
- MIDI export must include note-offs, correct durations, channel/voice identity and deterministic timing.
- Reopening a project must reproduce the same generated result when the seed and source are unchanged.

## G. V1 scope and staged delivery

1. **ARP-0 — contracts**: event input/output contract, bypass invariance, deterministic seed, scheduler integration and panic semantics.
2. **ARP-1 — Note Arpeggiator**: As Played, Up, Down, Up-Down, octave span, rate, gate, velocity/accent and MIDI note lifecycle.
3. **ARP-2 — Rhythmic Event Arpeggiator**: ratchets, rolls, flam, accent/ghost notes, probability and pattern rotation for drum/percussion events.
4. **ARP-3 — MIDI workflow**: preview, deterministic render-to-MIDI, persistence and undoable commit.
5. **ARP-4 — Groove Intelligence hooks**: bounded suggestions/automation, user locks and freeze/revert.
6. **ARP-5 — UI refinement**: mobile-first simple/advanced views and presets.

## H. Acceptance tests

### Shared
- Disabled/bypassed processor emits the exact original event stream.
- Same seed and input produce identical output; different seeds vary only randomized dimensions.
- Stop, panic, seek and loop transitions leave no stuck notes or duplicate events.
- No event is scheduled twice for the same stable identity.
- Event count remains within configured caps.

### Note Arpeggiator
- Correct ordering for all modes, including repeated pitches and overlapping note-ons.
- Correct triplet/dotted timing, gate, swing and phrase restart.
- Chord change follows selected update boundary.
- Hold/Latch, sustain, note-off and panic never strand notes.
- Monophonic and polyphonic destinations receive valid note lifecycles.

### Rhythmic Event Arpeggiator
- Ratchet counts and offsets are exact and bounded.
- Original voice, velocity/accent mapping and choke groups are preserved.
- Probability is deterministic across preview, playback and export.
- Pattern rotation and Euclidean generation do not mutate the source pattern.
- Pitched bassline events retain pitch, duration and note-off semantics.

### Integration
- Existing scheduler remains the only timing authority.
- MIDI export matches live event timing within the project's defined tick precision.
- Project save/load round-trips settings and seed.
- Mobile performance is measured on target devices before claiming an optimization.

## Design decisions deliberately deferred

- Chord recognition/voicing engine and automatic harmony generation.
- Full generative phrase composer.
- Serial chaining of multiple arpeggiators.
- Per-note MPE expression generation.
- Style-specific automatic presets and adaptive groove behaviors.

These belong to later design/research; they must not inflate the first implementation.
