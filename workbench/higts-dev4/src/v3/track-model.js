/* GTS V3 — modèle de pistes/instances indépendant du moteur sonore et du générateur.
   Une piste possède son rôle, sa programmation, son générateur, son instrument, son mixer et sa route MIDI.
   Changer instrument.engineId ou instrument.params ne réécrit jamais pattern.steps. */
GTS3.TrackModel = (() => {
  // Contrat canonique MIDI-first : 13 identites stables. Les anciens roles restent acceptes
  // en lecture pour ne pas invalider les projets V3 deja sauvegardes.
  const ROLES = Object.freeze([
    'kick', 'bass', 'snare', 'clap', 'closed_hat', 'open_hat', 'shaker', 'cymbals', 'percussion',
    'acid_1', 'acid_2', 'lead_1', 'lead_2'
  ]);
  const LEGACY_ROLES = Object.freeze(['hat', 'perc', 'tom', 'acid', 'lead', 'bassline', 'poly-synth']);
  const GENERATORS = Object.freeze(['manual', 'style', 'algorithm', 'ai', 'external-midi', 'imported']);
  const FAMILIES = Object.freeze(['drum', 'synth', 'sample', 'external-midi']);
  const DRUM_ROLES = new Set(['kick', 'snare', 'clap', 'closed_hat', 'open_hat', 'shaker', 'cymbals', 'tom', 'percussion', 'hat', 'perc']);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const validId = x => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 120;
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const clone = x => JSON.parse(JSON.stringify(x));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const number = (x, d, a, b, notes, label) => {
    const n = Number(x);
    if (!Number.isFinite(n)) { if (x !== undefined) notes.push(label + ' invalide : valeur par défaut.'); return d; }
    const v = clamp(n, a, b);
    if (v !== n) notes.push(label + ' hors plage : valeur limitée.');
    return v;
  };
  const boolean = (x, d) => x === undefined ? d : !!x;
  const plain = (x, d) => obj(x) ? clone(x) : clone(d);
  const familyFor = role => ['closed_hat', 'open_hat', 'shaker', 'cymbals', 'percussion', 'hat', 'perc'].includes(role) ? 'sample' : (DRUM_ROLES.has(role) ? 'drum' : 'synth');

  function create(spec) {
    const r = sanitize([spec]);
    if (!r.ok) throw new TypeError(r.error);
    return r.tracks[0];
  }

  function sanitize(input) {
    if (!Array.isArray(input)) return { ok: false, error: 'v3tracks doit être un tableau', tracks: [], notes: [] };
    const notes = [], tracks = [], trackIds = new Set(), instrumentIds = new Set();
    for (let i = 0; i < input.length; i++) {
      const x = input[i], at = 'v3tracks[' + i + ']';
      if (!obj(x)) return { ok: false, error: at + ' doit être un objet', tracks: [], notes };
      if (!validId(x.trackId)) return { ok: false, error: at + '.trackId absent ou invalide', tracks: [], notes };
      if (!validId(x.instrumentId)) return { ok: false, error: at + '.instrumentId absent ou invalide', tracks: [], notes };
      const trackId = x.trackId.trim(), instrumentId = x.instrumentId.trim();
      if (trackIds.has(trackId)) return { ok: false, error: 'trackId dupliqué : ' + trackId, tracks: [], notes };
      if (instrumentIds.has(instrumentId)) return { ok: false, error: 'instrumentId dupliqué : ' + instrumentId, tracks: [], notes };
      trackIds.add(trackId); instrumentIds.add(instrumentId);
      if (!ROLES.includes(x.roleId) && !LEGACY_ROLES.includes(x.roleId)) return { ok: false, error: at + '.roleId inconnu', tracks: [], notes };

      const name = typeof x.name === 'string' && x.name.trim() ? x.name.trim().slice(0, 64) : x.roleId.toUpperCase();
      const gen = obj(x.generator) ? x.generator : {};
      let generatorType = GENERATORS.includes(gen.type) ? gen.type : 'manual';
      if (gen.type !== undefined && generatorType !== gen.type) notes.push(at + '.generator.type inconnu : manual appliqué.');
      const pattern = obj(x.pattern) ? x.pattern : {};
      const rawLength = Number(pattern.length);
      const length = Number.isInteger(rawLength) && rawLength >= 1 && rawLength <= 4096 ? rawLength : 16;
      if (pattern.length !== undefined && length !== rawLength) notes.push(at + '.pattern.length invalide : 16 appliqué.');
      const sourceSteps = Array.isArray(pattern.steps) ? pattern.steps : [];
      if (sourceSteps.length > 4096) return { ok: false, error: at + '.pattern.steps dépasse 4096 pas', tracks: [], notes };
      const steps = Array.from({ length }, (_, step) => {
        const s = obj(sourceSteps[step]) ? sourceSteps[step] : {};
        return {
          on: boolean(s.on, false),
          velocity: Math.round(number(s.velocity, 100, 1, 127, notes, at + '.pattern.steps[' + step + '].velocity')),
          note: Math.round(number(s.note, 60, 0, 127, notes, at + '.pattern.steps[' + step + '].note')),
          ...((x.roleId === 'lead_1' || x.roleId === 'lead_2') && Array.isArray(s.notes) ? { notes: [...new Set(s.notes.slice(0, 8).map(n => Math.round(number(n, 60, 0, 127, notes, at + '.pattern.steps[' + step + '].notes'))))] } : {}),
          duration: number(s.duration, 1, .01, 4096, notes, at + '.pattern.steps[' + step + '].duration'),
          accent: boolean(s.accent, false),
          slide: boolean(s.slide, false),
          probability: number(s.probability, 100, 0, 100, notes, at + '.pattern.steps[' + step + '].probability'),
          offset: number(s.offset, 0, -0.5, 0.5, notes, at + '.pattern.steps[' + step + '].offset'),
          ratchet: Math.round(number(s.ratchet, 1, 1, 16, notes, at + '.pattern.steps[' + step + '].ratchet')),
          n: Math.round(number(s.n, 0, 0, 127, notes, at + '.pattern.steps[' + step + '].n'))
        };
      });
      if (sourceSteps.length > length) notes.push(at + '.pattern.steps tronqués à la longueur du pattern.');
      const inst = obj(x.instrument) ? x.instrument : {};
      const family = FAMILIES.includes(inst.family) ? inst.family : familyFor(x.roleId);
      if (inst.family !== undefined && family !== inst.family) notes.push(at + '.instrument.family inconnu : famille par rôle appliquée.');
      const mixer = obj(x.mixer) ? x.mixer : {};
      const midi = obj(x.midi) ? x.midi : {};
      tracks.push({
        trackId, instrumentId, roleId: x.roleId, name,
        enabled: boolean(x.enabled, true),
        generator: {
          type: generatorType,
          id: validId(gen.id) ? gen.id.trim() : generatorType,
          params: plain(gen.params, {})
        },
        pattern: {
          patternId: validId(pattern.patternId) ? pattern.patternId.trim() : trackId + ':pattern',
          length, steps
        },
        instrument: {
          family,
          engineId: validId(inst.engineId) ? inst.engineId.trim() : null,
          presetId: validId(inst.presetId) ? inst.presetId.trim() : null,
          params: plain(inst.params, {})
        },
        mixer: {
          gain: number(mixer.gain, 1, 0, 4, notes, at + '.mixer.gain'),
          pan: number(mixer.pan, 0, -1, 1, notes, at + '.mixer.pan'),
          mute: boolean(mixer.mute, false),
          solo: boolean(mixer.solo, false),
          groupId: validId(mixer.groupId) ? mixer.groupId.trim() : null,
          sends: plain(mixer.sends, {})
        },
        midi: {
          enabled: boolean(midi.enabled, false),
          port: typeof midi.port === 'string' ? midi.port.slice(0, 120) : '',
          channel: Math.round(number(midi.channel, 1, 1, 16, notes, at + '.midi.channel'))
        }
      });
    }
    return { ok: true, tracks, notes };
  }

  function eventsForTracks(tracks, tick, seed) {
    if (!Number.isInteger(tick) || tick < 0) throw new TypeError('track tick must be a non-negative integer');
    const out = [], projectSeed = Number.isFinite(+seed) ? (+seed >>> 0) : 0;
    tracks.forEach(track => {
      if (!track.enabled || track.mixer.mute) return;
      const pattern = track.pattern, stepIndex = tick % pattern.length, step = pattern.steps[stepIndex];
      if (!step || !step.on) return;
      const chance = GTS3.v2.hash01('v3track:' + track.trackId, tick, projectSeed) * 100;
      if (chance >= step.probability) return;
      const count = step.ratchet, duration = step.duration / count;
      for (let i = 0; i < count; i++) {
        const offset = step.offset + i / count;
        out.push({
          id: track.roleId, roleId: track.roleId,
          trackId: track.trackId, instrumentId: track.instrumentId,
          eventId: track.trackId + '@' + tick + ':' + i,
          note: step.note, vel: step.velocity, dur: duration,
          acc: step.accent, slideIn: step.slide, n: step.n,
          ch: track.midi.channel, offset,
          ratchetIndex: i, ratchetCount: count, patternId: pattern.patternId
        });
      }
    });
    return out;
  }

  function compile(input) {
    const clean = sanitize(input);
    if (!clean.ok) throw new TypeError(clean.error);
    const snapshot = clean.tracks;
    let disposed = false;
    return Object.freeze({
      eventsAtTick(tick, seed) {
        if (disposed) throw new Error('compiled track sequence disposed');
        return eventsForTracks(snapshot, tick, seed);
      },
      get trackCount() { return disposed ? 0 : snapshot.length; },
      dispose() { if (disposed) return; snapshot.length = 0; disposed = true; },
      get disposed() { return disposed; }
    });
  }

  function eventsAtTick(input, tick, seed) {
    const sequence = compile(input);
    try { return sequence.eventsAtTick(tick, seed); }
    finally { sequence.dispose(); }
  }

  function assert(input) {
    const r = sanitize(input);
    if (!r.ok) throw new TypeError(r.error);
    return true;
  }

  return Object.freeze({ ROLES, LEGACY_ROLES, GENERATORS, FAMILIES, create, sanitize, assert, compile, eventsAtTick });
})();
