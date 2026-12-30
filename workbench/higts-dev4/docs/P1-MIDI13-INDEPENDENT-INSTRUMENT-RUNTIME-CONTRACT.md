# P1 — MIDI13 independent instrument runtime contract

**Status:** implementation contract / not implemented by this document.
**Base:** `88f4adfca5d332ec9e21e694d5c841e761b0cba3` (P0 #120 exact CI-green HEAD).
**Scope:** integrate canonical MIDI13 tracks with the existing instance/factory/runtime system. Preserve V2, GHI, Dual Acid legacy behavior and the existing GTS scheduler. No parallel scheduler and no general rewrite.

## 1. Canonical ownership

Each canonical track retains stable `trackId`, `instrumentId`, `roleId`, generator, pattern, mixer and MIDI route. An instrument descriptor is persisted separately as `{instanceId, engineId, params, version?}`; its live AudioNodes/voices are runtime-only and never serialized. A live binding is one track to one instance for this milestone. Reject duplicate IDs, missing engines and incompatible role/engine bindings explicitly; never silently redirect to a legacy voice.

## 2. Role capability

The engine registry must declare supported role(s), parameter schema, lifecycle capabilities and output contract. Initial role coverage is staged:
- **P1-A proof:** `acid_1` and `acid_2` each bind to a distinct live engine instance and independent parameter state.
- **Next role families:** kick; bass; snare/clap; closed/open hat; shaker/cymbals/percussion; lead 1/2. Their engine/profile choices must be explicit and role-appropriate before implementation; do not map them silently to shared `acid`, `lead` or `perc` destinations.

The factory owns instance lifecycle and per-instance output gain. Mixer/routing remains outside engine DSP. Shared buses may combine outputs only after per-instance outputs exist.

## 3. Runtime and scheduler

Use the existing GTS scheduler and canonical TrackModel events. Dispatch each event by stable track/instrument identity to its owning live instance. Preserve event timing, probability, ratchet, accent, slide and note-off ownership semantics. V2 and non-canonical legacy events must continue through their existing paths. A missing or failed instance must produce an explicit diagnostic/rejection, not fallback to a different instrument.

## 4. Parameter isolation

Track controls write only to the owning instance. Parameter changes must be validated against that engine's schema, applied to the live engine and reflected in persisted descriptors. No global mutable parameter object or cross-instance aliasing. Mute/gain are instance/track scoped; master mixer remains external.

## 5. Persistence and lifecycle

Save descriptors and stable track bindings. On load, validate the entire descriptor/binding set before replacing the current runtime. Hydrate new instances transactionally: if any required creation/binding fails, dispose staged instances and preserve the previous working runtime. Disposing or re-routing one instance must not affect another. Cleanup failures remain observable and retryable.

## 6. Required tests / evidence

1. Two Acid roles create two different engine objects, output nodes and registry owners.
2. Changing cutoff/resonance on Acid 1 leaves Acid 2 unchanged, and vice versa.
3. Events for each role reach only the owning engine; timing and Note-Off ownership are preserved.
4. Save → reload → hydrate preserves IDs, engine definitions and parameter values.
5. Disposing/muting/re-routing one instance does not affect the other.
6. Existing V2, GHI and Dual Acid regression suites remain green.
7. Browser/OfflineAudioContext signal measurements establish distinct non-silent outputs before any audio-independence claim. Human listening and hardware MIDI remain separate validation gates.

**Evidence labels:** source implementation ≠ runtime invocation ≠ integration test ≠ measured signal ≠ human listening ≠ physical hardware validation.
