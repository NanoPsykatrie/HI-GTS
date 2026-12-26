# Drum Runtime Integration Readiness Audit V1

Status: static source audit; no runtime code changed and no integration is claimed.
Date: 2026-12-26.
Scope: V3 track model, instrument registry/factory, and standalone 808-style engine at the PR #48 baseline.

## Executive result

**The 808 engine is a valid isolated prototype, but it is not ready to be wired directly into the current V3 runtime.** The blockers are structural, not cosmetic. The safest next step is a separate DrumKit runtime adapter/factory and a registry extension that preserves the existing Acid path.

This audit is based on source inspection. It is not a browser, audio-quality, performance, or hardware test.

## Verified source findings

| Area | Current source behavior | Integration consequence |
|---|---|---|
| Track identity | `TrackModel.sanitize()` rejects duplicate `instrumentId` values across tracks. | Kick/snare/hat/perc tracks cannot yet share one kit instance. |
| Instrument factory | `createInstrumentFactory()` accepts only `engineId === 'gts-synth'` and `roleId === 'acid'`. | The 808 engine cannot be registered through this factory without weakening Acid-specific validation. |
| Registry | Each entry stores one `trackId`; event matching requires exact equality with it. | A single kit cannot currently accept events from multiple drum tracks. |
| Event/voice naming | Track events expose `roleId` / `id`; the 808 engine resolves `event.voiceId || event.id`. | A dedicated adapter must map role IDs and aliases explicitly; do not modify scheduler events. |
| Voice outputs | 808 exposes one shared output bus per voice and one kit output. | Multiple tracks sharing a voice bus would lose independent post-sum gain/pan/mute unless routing is designed deliberately. |
| Lifecycle ownership | Registry `unregister()` calls `dispose()` only for `owned: true`; factory cleanup assumes registry ownership after registration. | Kit instance, registry entry, and per-track routing need one explicit disposal owner to avoid double-dispose or leaks. |

Source files inspected:
- `src/v3/track-model.js`
- `src/v3/instrument-registry.js`
- `src/v3/instrument-factory.js`
- `src/v3/drum-engine-808.js`
- `tests/v3/test-drum-engine-808.js`

## Required design before implementation

1. **Separate DrumKitFactory** — do not make the Acid factory generic by removing its role guard. The new factory owns one DrumKitInstance and its engine lifecycle.
2. **Many-track binding** — registry entries need an explicit allowed-track set (or an equivalent binding table), while keeping the current single-track contract unchanged for existing instruments.
3. **Explicit role adapter** — map `kick → kick`, `clap → snare`, `hat → hat`, `perc → tom`; preserve original event identity and all timing/velocity/accent fields.
4. **Per-track mixer isolation** — each track must have its own gain/pan/mute/solo path before any shared summing point. A shared kit voice bus alone cannot provide this. Do not silently downgrade to kit-wide controls.
5. **Single lifecycle owner** — panic may be routed to the kit, but disposal must happen exactly once even when several tracks unbind.
6. **Persistence** — serialize kit definition/instance identity and track-to-voice bindings, never live AudioNodes.

## Minimal implementation sequence

- **DRUM-INT-0:** add tests that express one kit bound to four tracks, with independent per-track mixer controls and unchanged Acid behavior.
- **DRUM-INT-1:** add the DrumKitFactory and role adapter around the existing 808 engine; no UI yet.
- **DRUM-INT-2:** add multi-track registry binding without changing legacy single-track semantics.
- **DRUM-INT-3:** implement per-track routing taps and prove independent gain/mute/pan by graph assertions and OfflineAudioContext renders.
- **DRUM-INT-4:** add persistence/hydration and stop/panic/unbind/dispose tests.
- **DRUM-INT-5:** browser AudioContext smoke test; then human listening and measured desktop/mobile CPU/RAM work.

## Acceptance gates

- Four tracks (kick, clap, hat, perc) dispatch into exactly one kit instance.
- Two kits remain isolated; one kit's panic/dispose cannot affect the other.
- Each track's gain, pan, mute and solo remain independent even when two tracks address the same voice family.
- Aliases are mapped only in the adapter; scheduler events remain unchanged.
- Unbinding one track does not dispose a shared kit still used by other tracks.
- Last unbind disposes the kit exactly once.
- Acid P0/P1, existing V2, portable build and all current tests remain green.
- No CPU/RAM or sound-quality claim is made without measurements and listening.

## Explicit non-claims

This audit does not implement a 909, 707, Analog Rytm-inspired or DRM1-inspired engine. It does not claim that the current 808-style model sounds like original hardware. It does not claim any CPU/RAM improvement. The current fake-Web-Audio test suite is contract/lifecycle evidence only.
