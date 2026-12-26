/* HI-GTS V3 — DrumKitFactory V2 : propriétaire logique d'un kit, chemin audio indépendant par piste.
   Topologie (une fois par piste liée) :
     VoiceHandle(rôle de la piste) → DrumTrackChannel (gain → pan) → kit.out (somme) → output du kit
   - Le kit est le SEUL propriétaire du cycle de vie (voix, canaux, somme) ; le registre n'alloue rien.
   - Chaque piste reçoit sa propre voix, spécialisée par rôle : deux pistes « hat » ont deux banques de charleston,
     deux enveloppes, deux filtres automatisés ; aucun bus de voix n'est partagé en amont du mixage.
   - Seule ressource partagée : le buffer de bruit immuable, mis en cache par AudioContext.
   - Une piste ne crée que la voix dont elle a besoin (pas de moteur 4 voix par piste).
   - Les événements source ne sont jamais copiés ni mutés ; l'identité (trackId, instrumentId, roleId) reste celle du scheduler.
   - Mute/solo : l'adaptateur ignore les déclenchements d'une piste silencieuse et le gain du canal descend à 0 (queues lissées). */
GTS3.createDrumKitFactory = function (options) {
  options = options || {};
  const ac = options.ac, registry = options.registry;
  if (!registry || typeof registry.register !== 'function' || typeof registry.unregister !== 'function') {
    throw new TypeError('DrumKitFactory : instrument registry requis');
  }
  if (!ac || typeof ac.createGain !== 'function') throw new TypeError('DrumKitFactory : AudioContext (ac) requis');
  const definition = typeof options.definition === 'string'
    ? (GTS3.drumKitDefinitions || {})[options.definition] : (options.definition || (GTS3.drumKitDefinitions || {})['drum-808']);
  if (!definition || typeof definition.createVoice !== 'function' || !definition.roles || !Array.isArray(definition.voiceIds)) {
    throw new TypeError('DrumKitFactory : définition de kit invalide');
  }
  const valid = x => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 120;
  const kitId = valid(options.kitId) ? options.kitId.trim() : 'drum-kit';
  const roles = Object.assign({}, definition.roles, options.roleMap || {});
  Object.keys(roles).forEach(r => { if (!definition.voiceIds.includes(roles[r])) throw new TypeError('DrumKitFactory : rôle ' + r + ' → voix inconnue ' + roles[r]); });
  const out = ac.createGain(); out.gain.value = 1;
  if (options.output) {
    if (typeof options.output.connect !== 'function') throw new TypeError('DrumKitFactory : output invalide');
    out.connect(options.output);
  }
  const tracks = new Map(), instrumentIds = new Set();
  let disposed = false, closing = null;
  const assertActive = () => { if (disposed) throw new Error('DrumKitFactory disposed'); };
  const mixerNum = (m, k, d, lo, hi) => {
    if (m[k] === undefined) return d;
    const n = typeof m[k] === 'boolean' || m[k] === null || m[k] === '' ? NaN : Number(m[k]);
    if (!Number.isFinite(n) || n < lo || n > hi) throw new TypeError('mixer.' + k + ' invalide (' + lo + '..' + hi + ') : ' + m[k]);
    return n;
  };

  /* Quand une piste devient silencieuse (mute ou solo d'une autre), son gain descend à 0 puis ses voix en cours sont
     arrêtées après le fondu : sinon les queues (charleston ouvert, kick long) réapparaîtraient au dé-mute. */
  const FADE_S = .1;
  function settleSilence(b, wasSilent, when) {
    if (wasSilent || !b.channel.silent || b.voice.disposed) return;
    const now = Number.isFinite(ac.currentTime) ? ac.currentTime : 0;
    try { b.voice.allNotesOff(Math.max(now, Number(when) || 0) + FADE_S); } catch (e) { /* ignore */ }
  }
  function recomputeSolo(when) {
    let anySolo = false;
    tracks.forEach(b => { if (b.channel.solo) anySolo = true; });
    tracks.forEach(b => { const was = b.channel.silent; b.channel.setSuppressed(anySolo && !b.channel.solo, when); settleSilence(b, was, when); });
  }

  function teardown(when) {
    if (disposed) return;
    disposed = true;
    try { out.disconnect(); } catch (e) { /* ignore */ }
  }

  /* Unique chemin de libération d'une piste (idempotent) : voix, canal, indices ; le dernier retrait détruit le kit. */
  function releaseTrack(trackId, when) {
    const b = tracks.get(trackId);
    if (!b) return false;
    tracks.delete(trackId); instrumentIds.delete(b.instrumentId);
    try { b.voice.dispose(when); } catch (e) { /* ignore */ }
    try { b.channel.dispose(when); } catch (e) { /* ignore */ }
    if (tracks.size === 0) teardown(when); else recomputeSolo(when);
    return true;
  }

  function bindTrack(binding) {
    assertActive();
    if (!binding || typeof binding !== 'object') throw new TypeError('DrumKitFactory.bindTrack : binding requis');
    const trackId = valid(binding.trackId) ? binding.trackId.trim() : '';
    const instrumentId = valid(binding.instrumentId) ? binding.instrumentId.trim() : '';
    const roleId = valid(binding.roleId) ? binding.roleId.trim() : '';
    if (!trackId || !instrumentId || !roleId) throw new TypeError('trackId, instrumentId et roleId requis');
    if (tracks.has(trackId)) throw new Error('drum track already bound: ' + trackId);
    if (instrumentIds.has(instrumentId)) throw new Error('drum instrumentId already bound: ' + instrumentId);
    const voiceId = Object.prototype.hasOwnProperty.call(roles, roleId) ? roles[roleId] : undefined;
    if (!valid(voiceId)) throw new TypeError('unsupported drum role/voice mapping: ' + roleId);
    const m = binding.mixer === undefined ? {} : binding.mixer;
    if (!m || typeof m !== 'object' || Array.isArray(m)) throw new TypeError('mixer : objet attendu');
    const gain = mixerNum(m, 'gain', 1, 0, 4), pan = mixerNum(m, 'pan', 0, -1, 1);
    let voice = null, channel = null, registered = false;
    try {
      voice = definition.createVoice(ac, voiceId, { params: binding.params });
      channel = GTS3.createDrumTrackChannel(ac, { destination: out, gain, pan, mute: !!m.mute, solo: !!m.solo });
      voice.output.connect(channel.input);
      const adapter = Object.freeze({
        trigger(event, when) {
          const b = tracks.get(trackId);
          if (!b || b.channel.silent) return false;
          return b.voice.trigger(event, when);
        },
        allNotesOff(when) { const b = tracks.get(trackId); if (b && !b.voice.disposed) b.voice.allNotesOff(when); },
        dispose() { releaseTrack(trackId, closing); }
      });
      registry.register({ instrumentId, trackId, roles: [roleId], audio: adapter, owned: true });
      registered = true;
      tracks.set(trackId, { trackId, instrumentId, roleId, voiceId, voice, channel });
      instrumentIds.add(instrumentId);
      recomputeSolo();
    } catch (e) {
      if (registered) { try { registry.unregister(instrumentId); } catch (ignored) { /* ignore */ } }
      tracks.delete(trackId); instrumentIds.delete(instrumentId);
      if (voice) { try { voice.dispose(); } catch (ignored) { /* ignore */ } }
      if (channel) { try { channel.dispose(); } catch (ignored) { /* ignore */ } }
      throw e;
    }
    return Object.freeze({ kitId, trackId, instrumentId, roleId, voiceId });
  }

  function unbindTrack(trackId, when) {
    assertActive();
    const b = tracks.get(trackId);
    if (!b) return false;
    closing = when;
    try {
      // Chemin nominal : le registre panique puis dispose l'adaptateur (propriétaire déclaré) → releaseTrack.
      if (!registry.disposed && registry.list().some(x => x.instrumentId === b.instrumentId)) registry.unregister(b.instrumentId, when);
      releaseTrack(trackId, when); // repli idempotent (entrée de registre déjà retirée ailleurs)
    } finally { closing = undefined; }
    return true;
  }

  const trackOrNull = trackId => tracks.get(trackId) || null;
  function setTrackGain(trackId, v, when) { assertActive(); const b = trackOrNull(trackId); return b ? b.channel.setGain(v, when) : false; }
  function setTrackPan(trackId, v, when) { assertActive(); const b = trackOrNull(trackId); return b ? b.channel.setPan(v, when) : false; }
  function setTrackMute(trackId, v, when) { assertActive(); const b = trackOrNull(trackId); if (!b) return false; const was = b.channel.silent; b.channel.setMute(v, when); settleSilence(b, was, when); return true; }
  function setTrackSolo(trackId, v, when) {
    assertActive(); const b = trackOrNull(trackId); if (!b) return false;
    b.channel.setSolo(v); recomputeSolo(when); return true;
  }
  function setTrackParam(trackId, key, v, when) { assertActive(); const b = trackOrNull(trackId); return b ? b.voice.setParam(key, v, when) : false; }

  function trackState(b) {
    return { kitId, trackId: b.trackId, instrumentId: b.instrumentId, roleId: b.roleId, voiceId: b.voiceId,
      mixer: b.channel.state, silent: b.channel.silent, params: b.voice.getParams() };
  }
  function getTrackState(trackId) { assertActive(); const b = trackOrNull(trackId); return b ? trackState(b) : null; }
  /* Taps audio d'UNE piste, en lecture seule : sortie de voix, entrée/gain/pan du canal. Pour mesure et diagnostic
     (analyseurs, tests) ; ne jamais rerouter ces nœuds : le kit en reste propriétaire. */
  function getTrackTaps(trackId) {
    assertActive(); const b = trackOrNull(trackId); if (!b) return null;
    return Object.freeze({ voiceOutput: b.voice.output, voiceBus: b.voice.bus, channelInput: b.channel.input, gainNode: b.channel.gainNode, panNode: b.channel.panNode });
  }
  function listBindings() {
    assertActive();
    return Array.from(tracks.values(), b => ({ kitId, trackId: b.trackId, instrumentId: b.instrumentId, roleId: b.roleId, voiceId: b.voiceId }));
  }
  /* Descripteur sérialisable (JSON pur) : définition, pistes, mixer, paramètres. Jamais de nœud audio. */
  function describe() {
    assertActive();
    return JSON.parse(JSON.stringify({ kitId, definitionId: definition.definitionId,
      tracks: Array.from(tracks.values(), b => ({ trackId: b.trackId, instrumentId: b.instrumentId, roleId: b.roleId, mixer: b.channel.state, params: b.voice.getParams() })) }));
  }
  /* Panic/stop : coupe les voix en cours de toutes les pistes du kit ; idempotent, sans détruire le kit. */
  function panic(when) {
    if (disposed) return false;
    tracks.forEach(b => { try { if (!b.voice.disposed) b.voice.allNotesOff(when); } catch (e) { /* ignore */ } });
    return true;
  }
  function dispose(when) {
    if (disposed) return;
    closing = when;
    try {
      Array.from(tracks.keys()).forEach(trackId => {
        const b = tracks.get(trackId); if (!b) return;
        try { if (!registry.disposed) registry.unregister(b.instrumentId, when); } catch (e) { /* ignore */ }
        releaseTrack(trackId, when);
      });
      teardown(when);
    } finally { closing = undefined; }
  }

  return {
    kitId, definitionId: definition.definitionId, out, output: out,
    bindTrack, unbindTrack, listBindings, getTrackState, getTrackTaps, describe,
    setTrackGain, setTrackPan, setTrackMute, setTrackSolo, setTrackParam, panic, dispose,
    get trackCount() { return tracks.size; },
    get disposed() { return disposed; }
  };
};

/* Hydratation atomique depuis un descripteur : tout ou rien (rollback du registre et des nœuds en cas d'échec). */
GTS3.createDrumKitFromDescriptor = function (descriptor, options) {
  if (!descriptor || typeof descriptor !== 'object' || !Array.isArray(descriptor.tracks)) throw new TypeError('descripteur de kit invalide');
  const defs = GTS3.drumKitDefinitions || {};
  if (!Object.prototype.hasOwnProperty.call(defs, descriptor.definitionId)) throw new TypeError('définition de kit inconnue : ' + descriptor.definitionId);
  const kit = GTS3.createDrumKitFactory(Object.assign({}, options, { kitId: descriptor.kitId, definition: descriptor.definitionId }));
  try {
    descriptor.tracks.forEach(t => kit.bindTrack({ trackId: t.trackId, instrumentId: t.instrumentId, roleId: t.roleId, mixer: t.mixer, params: t.params }));
  } catch (e) { kit.dispose(); throw e; }
  return kit;
};
