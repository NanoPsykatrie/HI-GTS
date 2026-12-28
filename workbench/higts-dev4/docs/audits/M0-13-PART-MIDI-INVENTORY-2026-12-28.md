# M0 — Inventory audit before 13-part MIDI implementation
Date: 2026-12-28
Status: STATIC SOURCE AUDIT / NOT IMPLEMENTED
Audited candidate: `14ac5b39f350763f9d143448a8b02db74f44557f` (PR #78 head)
Contract: PR #80, commit `41fc27392a42d33e9f68b1ccf38ac73b57ba5e59`
Scope: `workbench/higts-dev4`; read-only inspection of the audited SHA.

## Executive finding

The current Ableton preview is a working local browser preview (user-confirmed interface and internal playback), but the MIDI implementation at this SHA is still fundamentally the legacy V2.2 six-part arrangement. V3 has a generic per-track data model and Dual Acid audio-instance machinery, but the live MIDI route does not yet consume the V3 track event stream. Therefore the 13-part requirement is not implemented and the two V3 Acid instances are not yet proven as two independent MIDI streams.

## Evidence inventory

| Requirement | Source evidence at audited SHA | Status |
|---|---|---|
| 13 canonical roles | `src/engine.js` `TRACK_DEFS` contains only kick, clap, hat, perc, acid, lead. | NOT IMPLEMENTED in legacy project model |
| V3 role vocabulary | `src/v3/track-model.js` `ROLES` contains kick, clap, hat, perc, acid, lead, bass, bassline, poly-synth. | Generic role vocabulary only; lacks snare, closed/open hat split, shaker, tom, two Acid identities, two Lead identities |
| Independent V3 patterns | `track-model.js` stores a pattern per `trackId`; `eventsForTracks` emits `trackId`, `instrumentId`, `patternId`. | CODE PRESENT; no proof of 13-role live MIDI dispatch |
| Dual Acid data | `ui7-dual-acid.js`, `instance-model.js`, `instrument-factory.js`; browser test creates two Acid instances/tracks and tests independent patterns/persistence. | CODE PRESENT / AUDIO runtime path; MIDI integration not established |
| Engine families | `instance-model.js` registers only `gts-synth`, role acid. | NOT IMPLEMENTED for BASS Sub Phatty family or polyphonic Leads |
| Polyphony | V3 track step model stores one `note` per step; V3 `eventsForTracks` emits one note event per step/ratchet. Legacy LEAD generator likewise creates one note per step. | NOT IMPLEMENTED as chord/overlapping-note pattern model |
| MIDI track routing | V3 `track-model.js` stores per-track channel and port; `midi3.js` config routes are keyed by legacy `V.trackIds()`; `ui4.js` `midiSend` consumes legacy events and routes by `e.id`. | Partial generic model; no V3 track event-to-MIDI adapter |
| Live MIDI source | `audio.js` `scheduleTick` calls `tickEvents(S,PS.P,PS.B,tk)` then `midiSend(e,...)`. `ui7-dual-acid.js` adds Dual Acid to audio scheduler but does not replace MIDI event source. | LEGACY V2.2 path |
| Ableton routing | `docs/ABLETON-LIVE-12-MIDI-TEST.md` explicitly says one output port and legacy V2.2 live MIDI; Dual Acid V3 MIDI not proven. | One-port/channel-based preview only |
| MIDI export examples | `examples/01..07` include separate files for Kick, Clap, Hat, Perc, Acid, Lead (six role files); no Bass, Snare, separate Acid2, or Lead2. | NOT 13-track export |
| Tempo defaults | `src/engine.js` STYLES currently acid 160, hardtek 178, tribe 168, core 190 BPM. | Conflicts with user requirements 147/167/163/155 |
| Persistence | `src/v3/serialize.js` persists `v3tracks` and `v3instances` through canonical project JSON; V2 export deliberately removes V3 fields. | V3 serialization mechanism exists; no 13-role/Lead-polyphony round-trip fixture |

## Key technical details

### Legacy model and MIDI
- `src/engine.js` defines six legacy tracks only: KICK, CLAP, HAT (closed/open represented as note variants 42/46), PERC (GM note variants), ACID, LEAD.
- Legacy drum parts share MIDI channel 10; Acid uses channel 1; Lead uses channel 2.
- The legacy BPM range is clamped to 100–220 and style application overwrites the current BPM.
- Legacy MIDI live output in `src/audio.js` derives events from `tickEvents()`, then passes them to `midiSend()`.
- `src/ui4.js` wraps that legacy `midiSend` and routes by legacy `event.id`; configured route keys are constrained by legacy track IDs.
- The current Ableton protocol itself documents that live output is a single selected port, tracks are separated by MIDI channel, and V3 Dual Acid is not represented by this path.

### V3 track model
- `TrackModel.ROLES` is generic, not the requested 13-part canonical role list.
- A V3 track has a separate `trackId`, `instrumentId`, `roleId`, pattern, instrument descriptor, mixer state and MIDI channel/port.
- A step stores one pitch, velocity, duration, accent, slide, probability, offset and ratchet. This supports monophonic per-step events; it does not represent multiple simultaneous pitches in one step.
- `eventsForTracks()` returns V3 events with track/instrument/pattern identity and channel, but the audited live scheduler does not send this event array through the MIDI queue.

### Dual Acid
- V3 Acid has two instance descriptors and two independent track patterns in the relevant browser test.
- `ui7-dual-acid.js` installs the Dual Acid engines into the audio scheduler and filters legacy Acid audio so the V3 engines can sound.
- This is not equivalent to independent MIDI output. The live MIDI send still happens in the wrapped legacy scheduler path. The current docs state this limitation.

## Implementation blockers in dependency order

1. **Canonical role/schema migration:** define stable IDs for all 13 roles, explicit distinction between generic family and role, migration of legacy `hat` to closed/open hat without loss, and handling of existing one-ACID/one-LEAD projects.
2. **Event model:** replace single-note-only assumption where needed with event arrays/voice IDs so LEAD 1/2 can sustain overlapping notes/chords; preserve separate Note-Off ownership per note.
3. **Engine contracts:** distinct BASS subtractive engine family (Sub Phatty-inspired), ACID_1/2 as separate TB-303-family mono instances, LEAD_1/2 polyphonic engines or externally addressable roles. Do not label an engine implemented merely because a role ID exists.
4. **Generator/pattern ownership:** 13 independent patterns; two Acid patterns must be distinct by default; optional complement/answer relationship must be explicit, not duplicate phrase aliasing.
5. **MIDI event adapter:** connect canonical V3 events to a per-track MIDI transport; preserve trackId/instrumentId/roleId/eventId and channel/port; ensure V3 Acid accent/slide semantics have a documented, target-aware mapping.
6. **Note lifecycle:** overlap-safe Note-Off, Stop, mute, pattern replace, project reload, port disconnect/reconnect, panic. Do not key note ownership only by pitch/channel if same-note overlaps are possible; use event/voice ownership internally.
7. **Export and DAW workflow:** 13 stable named tracks in SMF format 1 / separate files; preserve simultaneous Lead notes and all event data that SMF can represent; test Ableton recording per part.
8. **Persistence and compatibility:** round-trip all 13 patterns, channels/routes, polyphonic events and Acid flags; keep V2.2 guard and explicit V2 export behavior.
9. **Tempo defaults:** set user values in authoritative style definitions and every preset/seed entry point: Acid Techno 147, Hardtek 167, Mental/Tribe 163, Acidcore 155.
10. **Regression and evidence:** existing V2.2 tests remain green; add tests by stage, then real browser/loopMIDI/Ableton validation. Fake Web MIDI and CI are not DAW proof.

## User-approved musical requirements

- Roles: KICK, BASS, SNARE, CLAP, CLOSED_HAT, OPEN_HAT, SHAKER, TOM, PERCUSSION, ACID_1, ACID_2, LEAD_1, LEAD_2.
- BASS is subtractive, Moog Sub Phatty-inspired; it is not an Acid/Bassline alias.
- ACID_1 and ACID_2 are independent monophonic TB-303-inspired parts with accent/slide; second part can complement or answer first but is not a duplicated phrase.
- LEAD_1 and LEAD_2 are polyphonic and independent.
- User BPM defaults: Acid Techno 147; Hardtek 167; Mental/Tribe 163; Acidcore 155.
- Internal HAT/PERC/LEAD timbres and current SEED/GHI musical behavior were judged unacceptable by the user. These remain open defects, deferred behind MIDI-first implementation. User prefers sample-based hats/percussion for Ableton.
- SNARE must be a dedicated role, not inferred from clap/tom.

## Evidence boundaries

- User-confirmed: local preview opened, interface rendered, internal playback worked on the user's PC.
- Static source evidence: six legacy roles; generic nine-role V3 vocabulary; V3 Acid audio instance machinery; legacy V2.2 live MIDI path; one selected MIDI output port; current style BPM values.
- Not demonstrated: loopMIDI installation, real Web MIDI output to loopMIDI, Ableton MIDI reception/recording, 13-part routing, independent Dual Acid MIDI, polyphonic Lead MIDI, MIDI export of 13 parts.
- No audio measurement or independent human listening by the auditor is claimed.

## Recommended next implementation slice

Do not start by rewriting GHI, audio timbres, or all generators. First create a separate implementation branch from the agreed candidate after this audit is reviewed. Implement and test in small layers:
- M1: canonical 13-role IDs + migration + schema fixtures;
- M2: polyphonic event/voice model + V3-to-MIDI adapter for the 13 roles;
- M3: Note-Off/stop/port lifecycle + SMF multipiste export;
- M4: save/reload round-trip and browser integration;
- M5: Ableton studio validation.

No main changes, no merge, no promotion of baseline without explicit user approval.
