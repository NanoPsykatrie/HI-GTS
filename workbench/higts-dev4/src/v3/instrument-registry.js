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
      audio, midi, enabled: spec.enabled !== false, owned: spec.owned === true, dispatches: 0,
      disposal: { audioDone: !audio || !spec.owned || typeof audio.dispose !== 'function', midiDone: !midi || !spec.owned || typeof midi.dispose !== 'function' }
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
    const detail = m.entry.audio.trigger(event, when, stepDuration);
    // Un moteur peut refuser explicitement l'événement en renvoyant { rejected: true } : il n'est alors pas compté
    // comme routé. Les autres retours (undefined, false pour une piste muette, objet de détail) restent « routés ».
    if (detail && typeof detail === 'object' && detail.rejected === true) {
      return { routed: false, reason: 'audio-rejected', instrumentId: m.entry.instrumentId };
    }
    m.entry.dispatches++;
    const out = { routed: true, instrumentId: m.entry.instrumentId, target: 'audio' };
    if (detail !== undefined) out.detail = detail;
    return out;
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

  /* Detailed, retryable unregister for transactional retirement.
     Legacy unregister remains behavior-compatible; new coordinators must use this API. */
  function unregisterDetailed(instrumentId, at) {
    assertActive();
    const entry = entries.get(instrumentId);
    if (!entry) return { ok: true, removed: false, alreadyRemoved: true, errors: [], warnings: [] };
    entry.enabled = false;
    const warnings = [];
    const errors = [];
    const panicErrors = [];
    if (entry.audio && typeof entry.audio.allNotesOff === 'function') {
      try { entry.audio.allNotesOff(at); } catch (error) { panicErrors.push(error); }
    }
    if (entry.midi && typeof entry.midi.allNotesOff === 'function') {
      try { entry.midi.allNotesOff(at); } catch (error) { panicErrors.push(error); }
    }
    panicErrors.forEach(error => {
      warnings.push({ phase: 'panic', message: error && error.message ? error.message : String(error) });
      try { onError({ instrumentId, error }); } catch (ignored) {}
    });
    if (entry.owned) {
      const targets = [
        { key: 'audioDone', target: entry.audio },
        { key: 'midiDone', target: entry.midi }
      ];
      targets.forEach(item => {
        if (entry.disposal[item.key]) return;
        if (!item.target || typeof item.target.dispose !== 'function') {
          entry.disposal[item.key] = true;
          return;
        }
        try {
          item.target.dispose(at);
          entry.disposal[item.key] = true;
        } catch (error) {
          errors.push({
            target: item.key === 'audioDone' ? 'audio' : 'midi',
            message: error && error.message ? error.message : String(error)
          });
          try { onError({ instrumentId, error }); } catch (ignored) {}
        }
      });
    }
    if (errors.length) return { ok: false, removed: false, pending: true, instrumentId: entry.instrumentId, errors, warnings };
    entries.delete(instrumentId);
    return { ok: true, removed: true, instrumentId: entry.instrumentId, errors: [], warnings };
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

  function disposeDetailed(at) {
    if (disposed) return { ok: true, alreadyDisposed: true, pending: [], errors: [] };
    const results = Array.from(entries.keys()).map(id => unregisterDetailed(id, at));
    const pending = results.filter(result => !result.ok);
    if (entries.size === 0) {
      disposed = true;
      return { ok: true, pending: [], errors: [], warnings: results.flatMap(result => result.warnings || []) };
    }
    return {
      ok: false,
      pending: Array.from(entries.keys()),
      errors: pending.flatMap(result => result.errors || []),
      warnings: results.flatMap(result => result.warnings || [])
    };
  }

  return {
    register, unregister, unregisterDetailed, setEnabled, list, dispatch, dispatchAudio, dispatchMidi,
    allNotesOff, clear, dispose, disposeDetailed,
    get size() { return entries.size; },
    get disposed() { return disposed; }
  };
};
