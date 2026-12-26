# Drum Kit Multi-track Integration V1

Status: architecture proposal, not implemented.
Base reviewed: `feat/drum-engine-808-core-2026-12-25` at `c96dc3660b9076d8d80ab08329d575459a7e51a1`.
Scope: connect selectable drum-machine engines (starting with the 808-style core) to the V3 track/event/runtime model without changing the existing Acid P0/P1 contract.

## 1. Verified integration constraints

The current code has four constraints that make a direct Factory hookup incorrect:

1. `InstanceModel.ENGINES` currently recognizes only `gts-synth`; its bind path accepts only the `acid` role and enforces one instance per track.
2. `TrackModel.sanitize()` currently rejects duplicate `instrumentId` values across tracks. That prevents kick, snare, hat and tom tracks from referring to one shared kit instance.
3. `createInstrumentFactory()` is intentionally Acid-only: fixed engine ID `gts-synth`, default role `acid`, and one track binding per host.
4. `InstrumentRegistry` currently registers one `trackId` per entry. A shared kit needs one owned audio engine addressable by several track IDs and drum roles.

The 808 core itself already exposes separate voice outputs, a common output, `trigger()`, parameter access, panic and disposal. Its trigger accepts event voice IDs including `kick`, `snare`/`clap`, `hat`/`closedHat`/`openHat`, and `tom`/`perc`.

## 2. Target ownership model

Separate the musical tracks from the sound-producing kit:

- **DrumKit Definition**: immutable engine family/model and supported voice/parameter schema (for example `drum-808`).
- **DrumKit Instance**: one live engine allocation, one common output, one owner/lifecycle.
- **Drum Track**: one role and one independent pattern, e.g. kick or closed hat; references a DrumKit Instance.
- **Voice**: one sound channel within the kit, with its own parameters and output bus.
- **Mixer Channel**: independent track-level gain/mute/pan and future routing. Kit voice outputs may later expose optional per-voice mixer inserts, but this must not be required for first integration.

Several drum tracks may bind to the same kit instance. Synth instances retain the current 1:1 rule until a separate, explicit design changes it.

Example persisted relationship:

```json
{
  "drumKits": [
    { "instanceId": "kit-main", "engineId": "drum-808", "params": {} }
  ],
  "tracks": [
    { "trackId": "kick-1", "instrumentId": "kit-main", "roleId": "kick" },
    { "trackId": "snare-1", "instrumentId": "kit-main", "roleId": "clap" },
    { "trackId": "hat-1", "instrumentId": "kit-main", "roleId": "hat" },
    { "trackId": "tom-1", "instrumentId": "kit-main", "roleId": "perc" }
  ]
}
```

This is a conceptual shape; it is not the current serialization schema.

## 3. Runtime and registry contract

Do not make one complete 808 engine per drum track. Allocate one engine per DrumKit Instance.

Proposed registry entry (backward-compatible extension):

- `instrumentId`: unique kit instance ID.
- `trackIds`: non-empty set of tracks allowed to address this instance.
- `roles`: allowed drum roles.
- `audio`: the single kit engine.
- `owned: true`: registry unregister/panic owns disposal exactly once.

Keep the existing `trackId` property working for current Acid and legacy registrations. Matching must require both the event's instrument identity and an allowed track/role; never fall back to another kit merely because the role matches.

The event contract remains the existing V3 event contract. For a drum event, `event.id`/`roleId` identifies the voice role and `instrumentId` identifies the kit. The drum adapter must normalize role names to engine voice names (notably clap → snare and perc → tom) without mutating the source event.

The DrumKit Factory should:
- validate the selected definition and its schema before allocating audio nodes;
- create one engine and one kit-level gain/output host;
- register all bound track IDs and supported roles against that one engine;
- apply kit-level and voice-level parameters through explicit validated APIs;
- support atomic create/hydrate/swap and rollback;
- panic and dispose exactly once;
- expose a read-only list of kit hosts and bindings.

Do not force this into `createInstrumentFactory()` while that factory remains the Acid P0/P1 implementation. A separate DrumKit Factory is safer and can later share lower-level lifecycle helpers.

## 4. Track and persistence changes

Implement a dedicated `DrumKitModel` first, or introduce a generic Engine Catalog only with equivalent validation guarantees.

Required rules:
- Kit `instanceId` remains globally unique among live/persisted kit instances.
- Multiple drum tracks may reference the same kit `instrumentId`.
- Every track keeps its own unique `trackId`, `roleId`, pattern, generator and mixer settings.
- A drum track's role must be supported by its selected engine definition.
- Synth/Acid binding behavior remains unchanged and is covered by regression tests.
- Unknown engine IDs, unsupported roles, duplicate track IDs, orphan bindings and invalid parameter keys fail explicitly; no silent fallback.
- Serialization stores definitions, instance descriptors, track references and parameter values only. Never serialize AudioNodes or live engine objects.

## 5. Sequencing behavior

The existing single scheduler remains authoritative. No drum-specific clock or second scheduler is introduced.

At each tick:
1. TrackModel produces events for each enabled drum track.
2. Each event retains its own `trackId`, `instrumentId`, role, velocity, accent, probability, ratchet and microtiming.
3. The registry routes it to the shared kit instance.
4. The kit adapter maps the track role to the correct engine voice.
5. The kit's voice output is summed once into its kit output; track-level mixer controls remain independent.

Open-hat choke must be deterministic and scoped to the kit instance. A closed hat on one track must not choke an unrelated kit.

## 6. Implementation milestones

- **DRUM-INT-0 — Contract tests**: lock current Acid 1:1 behavior; add tests proving multiple drum tracks can reference one kit while retaining unique patterns and identities.
- **DRUM-INT-1 — Model**: implement DrumKitModel validation, sanitization, binding and serialization round-trip.
- **DRUM-INT-2 — Registry**: add multi-track matching with backward-compatible single-track entries; test wrong-kit, wrong-track and wrong-role rejection.
- **DRUM-INT-3 — Factory/runtime**: implement one-host-per-kit lifecycle, atomic hydration, parameter changes, panic and dispose.
- **DRUM-INT-4 — 808 adapter**: map kick/clap/hat/perc roles to the existing 808 engine; expose per-voice outputs without creating a second kit instance.
- **DRUM-INT-5 — UI/browser**: selectable kit definitions, track-to-kit assignment and per-voice controls; mobile-first progressive disclosure.
- **DRUM-INT-6 — Audio validation**: OfflineAudioContext render tests, Chromium smoke test, audio peak/silence checks, then human listening and measured CPU/memory profiling.

## 7. Acceptance criteria

- Four drum tracks (kick, clap, hat, perc) can share one 808 kit instance and produce four distinct voice events.
- Exactly one 808 engine is allocated for that kit; no duplicate hat oscillator bank or noise buffer per track.
- Two different kit instances remain isolated even when they use identical roles.
- Per-track patterns, mute/gain and microtiming remain independent.
- Panic, stop, replacement and dispose release each kit exactly once.
- Acid P0/P1 behavior, persistence and existing V2 output remain unchanged.
- Unknown engine/role/track combinations are rejected, never routed to a different instrument.
- Unit, integration, OfflineAudioContext and browser tests pass before the kit is considered operational.

## 8. Explicit non-goals

This proposal does not claim a faithful TR-808 emulation, implement a 909, create a kit browser UI, change the mixer architecture, or establish mobile performance. Those remain separate milestones. The 808-style engine is a first sound source, not a finished drum-machine product.
