/* GTS V3 — registre d'instances d'instruments audio/MIDI.
   Ce registre route par instrumentId + trackId + roleId ; il ne déduit jamais une instance du seul rôle.
   Les moteurs et adaptateurs restent possédés par l'appelant, sauf owned:true explicite. */
GTS3.createInstrumentRegistry = function (options) {
  options = options || {};
  const entries = new Map();
  const onError = typeof options.onError === 'function' ? options.onError : () => {};
  let disposed = false;
  const valid = x => typeof x === 'string' && x.trim().length > 0;
  const assertActive = () => { if (disposed) throw new Error('instrument registry disposed'); };

  function rolesOf(value) {
    const roles = (Array.isArray(value) ? value.slice() : [value]).map(x => valid(x) ? x.trim() : x);
    if (!roles.length || roles.some(x => !valid(x))) throw new TypeError('instrument roles must be non-empty strings');
    if (new Set(roles).size !== roles.length) throw new TypeError('instrument roles must be unique');
    return roles;
  }

  function register(spec) {
    assertActive();
    if (!spec || typeof spec !== 'object') throw new TypeError('instrument registration must be an object');
    const instrumentId = spec.instrumentId, trackId = spec.trackId;
    if (!valid(instrumentId) || !valid(trackId)) throw new TypeError('instrumentId and trackId are required');
    const instrumentKey = instrumentId.trim(), trackKey = trackId.trim();
    if (entries.has(instrumentKey)) throw new Error('instrument already registered: ' + instrumentKey);
    const roles = rolesOf(spec.roles);
    const audio = spec.audio || null, midi = spec.midi || null;
    if (audio && (typeof audio !== 'object' || typeof audio.trigger !== 'function')) {
      throw new TypeError('audio instance must expose trigger(event, when, stepDuration)');
    }
    if (midi && (typeof midi !== 'object' || typeof midi.send !== 'function')) {
      throw new TypeError('MIDI route must expose send(event, when, stepDuration)');
    }
    if (!audio && !midi) throw new TypeError('instrument requires an audio engine or MIDI route');
    entries.set(instrumentKey, {
      instrumentId: instrumentKey, trackId: trackKey, roles: new Set(roles),
      audio, midi, enabled: spec.enabled !== false, owned: spec.owned === true, dispatches: 0
    });
    return instrumentKey;
  }

  function match(event) {
    if (!event || typeof event !== 'object' || Array.isArray(event)) return { entry: null, reason: 'invalid-event' };
    const roleId = event.roleId || event.id;
    if (!valid(roleId) || (valid(event.roleId) && valid(event.id) && event.roleId !== event.id)) {
      return { entry: null, reason: 'invalid-role' };
    }
    if (!valid(event.instrumentId) || !valid(event.trackId)) return { entry: null, reason: 'missing-identity' };
    const entry = entries.get(event.instrumentId);
    if (!entry) return { entry: null, reason: 'unknown-instrument' };
    if (!entry.enabled) return { entry: null, reason: 'disabled' };
    if (entry.trackId !== event.trackId) return { entry: null, reason: 'track-mismatch' };
    if (!entry.roles.has(roleId)) return { entry: null, reason: 'role-mismatch' };
    return { entry, reason: null };
  }

  function dispatchAudio(event, when, stepDuration) {
    assertActive();
    const m = match(event); if (!m.entry || !m.entry.audio) return { routed: false, reason: m.reason || 'no-audio-engine' };
    m.entry.audio.trigger(event, when, stepDuration); m.entry.dispatches++;
    return { routed: true, instrumentId: m.entry.instrumentId, target: 'audio' };
  }

  function dispatchMidi(event, when, stepDuration) {
    assertActive();
    const m = match(event); if (!m.entry || !m.entry.midi) return { routed: false, reason: m.reason || 'no-midi-route' };
    m.entry.midi.send(event, when, stepDuration); m.entry.dispatches++;
    return { routed: true, instrumentId: m.entry.instrumentId, target: 'midi' };
  }

  function dispatch(event, when, stepDuration) {
    const audio = dispatchAudio(event, when, stepDuration);
    const midi = dispatchMidi(event, when, stepDuration);
    return { audio, midi, instrumentId: audio.routed || midi.routed ? event.instrumentId : null };
  }

  function panic(entry, at) {
    const errors = [];
    if (entry.audio && typeof entry.audio.allNotesOff === 'function') {
      try { entry.audio.allNotesOff(at); } catch (e) { errors.push(e); }
    }
    if (entry.midi && typeof entry.midi.allNotesOff === 'function') {
      try { entry.midi.allNotesOff(at); } catch (e) { errors.push(e); }
    }
    errors.forEach(error => { try { onError({ instrumentId: entry.instrumentId, error }); } catch (ignored) {} });
    return errors.length === 0;
  }

  function allNotesOff(instrumentId, at) {
    assertActive();
    if (instrumentId != null) {
      const entry = entries.get(instrumentId); return entry ? panic(entry, at) : false;
    }
    let clean = true; entries.forEach(entry => { if (!panic(entry, at)) clean = false; });
    return clean;
  }

  function unregister(instrumentId, at) {
    assertActive();
    const entry = entries.get(instrumentId); if (!entry) return false;
    panic(entry, at);
    if (entry.owned) {
      [entry.audio, entry.midi].forEach(target => {
        if (target && typeof target.dispose === 'function') {
          try { target.dispose(); } catch (error) { try { onError({ instrumentId, error }); } catch (ignored) {} }
        }
      });
    }
    entries.delete(instrumentId);
    return true;
  }

  function setEnabled(instrumentId, enabled) {
    assertActive(); const entry = entries.get(instrumentId); if (!entry) return false;
    entry.enabled = !!enabled; if (!entry.enabled) panic(entry);
    return true;
  }

  function list() {
    assertActive();
    return Array.from(entries.values()).map(e => ({
      instrumentId: e.instrumentId, trackId: e.trackId, roles: Array.from(e.roles),
      enabled: e.enabled, hasAudio: !!e.audio, hasMidi: !!e.midi, owned: e.owned, dispatches: e.dispatches
    }));
  }

  function clear(at) {
    assertActive();
    Array.from(entries.keys()).forEach(id => unregister(id, at));
  }

  function dispose(at) {
    if (disposed) return;
    Array.from(entries.keys()).forEach(id => unregister(id, at));
    disposed = true;
  }

  return {
    register, unregister, setEnabled, list, dispatch, dispatchAudio, dispatchMidi,
    allNotesOff, clear, dispose,
    get size() { return entries.size; },
    get disposed() { return disposed; }
  };
};
