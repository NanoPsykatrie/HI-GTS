/* HI-GTS V3 — DrumKitFactory V1.
   Un kit possède un moteur ; chaque piste possède une entrée registre distincte.
   Les AudioNodes restent possédés par le kit, jamais par les adaptateurs de piste. */
GTS3.createDrumKitFactory = function (options) {
  options = options || {};
  const registry = options.registry;
  if (!registry || typeof registry.register !== 'function' || typeof registry.unregister !== 'function') {
    throw new TypeError('DrumKitFactory : instrument registry requis');
  }
  const kitId = typeof options.kitId === 'string' && options.kitId.trim() ? options.kitId.trim() : 'drum-kit';
  const createEngine = options.createEngine || (ac => GTS3.createDrumEngine808(ac, options.engineOptions));
  if (typeof createEngine !== 'function') throw new TypeError('DrumKitFactory : createEngine invalide');
  const engine = createEngine(options.ac);
  if (!engine || typeof engine.trigger !== 'function' || typeof engine.dispose !== 'function') {
    throw new TypeError('DrumKitFactory : moteur batterie invalide');
  }
  const aliases = Object.assign({ kick: 'kick', clap: 'snare', hat: 'hat', perc: 'tom' }, options.roleMap || {});
  const tracks = new Map(), instrumentIds = new Set();
  let disposed = false;
  const assertActive = () => { if (disposed) throw new Error('DrumKitFactory disposed'); };
  const valid = x => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 120;

  function bindTrack(binding) {
    assertActive();
    if (!binding || typeof binding !== 'object') throw new TypeError('DrumKitFactory.bindTrack : binding requis');
    const trackId = valid(binding.trackId) ? binding.trackId.trim() : '';
    const instrumentId = valid(binding.instrumentId) ? binding.instrumentId.trim() : '';
    const roleId = valid(binding.roleId) ? binding.roleId.trim() : '';
    if (!trackId || !instrumentId || !roleId) throw new TypeError('trackId, instrumentId et roleId requis');
    if (tracks.has(trackId)) throw new Error('drum track already bound: ' + trackId);
    if (instrumentIds.has(instrumentId)) throw new Error('drum instrumentId already bound: ' + instrumentId);
    const voiceId = aliases[roleId];
    if (!valid(voiceId) || !engine.VOICE_IDS || !engine.VOICE_IDS.includes(voiceId)) {
      throw new TypeError('unsupported drum role/voice mapping: ' + roleId);
    }
    const adapter = Object.freeze({
      trigger(event, when, stepDuration) {
        assertActive();
        const mapped = Object.assign({}, event, { voiceId });
        return engine.trigger(mapped, when, stepDuration);
      }
    });
    registry.register({ instrumentId, trackId, roles: [roleId], audio: adapter, owned: false });
    tracks.set(trackId, { trackId, instrumentId, roleId, voiceId, adapter });
    instrumentIds.add(instrumentId);
    return Object.freeze({ kitId, trackId, instrumentId, roleId, voiceId });
  }

  function unbindTrack(trackId, when) {
    assertActive();
    const binding = tracks.get(trackId);
    if (!binding) return false;
    registry.unregister(binding.instrumentId, when);
    tracks.delete(trackId);
    instrumentIds.delete(binding.instrumentId);
    if (tracks.size === 0) {
      if (typeof engine.allNotesOff === 'function') engine.allNotesOff(when);
      engine.dispose(when);
      disposed = true;
    }
    return true;
  }

  function listBindings() {
    assertActive();
    return Array.from(tracks.values(), x => ({
      kitId, trackId: x.trackId, instrumentId: x.instrumentId,
      roleId: x.roleId, voiceId: x.voiceId
    }));
  }

  function dispose(when) {
    if (disposed) return;
    Array.from(tracks.values()).forEach(binding => {
      registry.unregister(binding.instrumentId, when);
    });
    tracks.clear(); instrumentIds.clear();
    if (typeof engine.allNotesOff === 'function') engine.allNotesOff(when);
    engine.dispose(when);
    disposed = true;
  }

  return {
    kitId, engine, output: engine.out, bindTrack, unbindTrack, listBindings, dispose,
    get trackCount() { return tracks.size; },
    get disposed() { return disposed; }
  };
};
