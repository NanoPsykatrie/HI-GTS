/* HI-GTS V3 — constructeur canonique du projet MIDI-first.
   Ce module ne modifie jamais le moteur V2 : le projet V3 porte un état V2 compatible
   comme enveloppe historique et ses 13 pistes éditables dans S.v3tracks. */
GTS3.ProjectModel = (() => {
  const ROLES = GTS3.TrackModel.ROLES;
  const LABELS = Object.freeze({
    kick: 'KICK', bass: 'BASS', snare: 'SNARE', clap: 'CLAP',
    closed_hat: 'CLOSED HAT', open_hat: 'OPEN HAT', shaker: 'SHAKER',
    cymbals: 'CYMBALS', percussion: 'PERCUSSION', acid_1: 'ACID 1',
    acid_2: 'ACID 2', lead_1: 'LEAD 1', lead_2: 'LEAD 2'
  });
  const CHANNELS = Object.freeze(Object.fromEntries(ROLES.map((role, i) => [role, i + 1])));
  const FAMILY = Object.freeze({
    kick: 'drum', bass: 'synth', snare: 'drum', clap: 'drum',
    closed_hat: 'sample', open_hat: 'sample', shaker: 'sample',
    cymbals: 'sample', percussion: 'sample', acid_1: 'synth', acid_2: 'synth',
    lead_1: 'synth', lead_2: 'synth'
  });

  function createProjectV3(options) {
    options = options || {};
    const namespace = typeof options.namespace === 'string' && options.namespace.trim()
      ? options.namespace.trim().replace(/[^a-zA-Z0-9._:-]/g, '_').slice(0, 48)
      : 'project';
    const state = newState();
    const tracks = ROLES.map(roleId => {
      const id = namespace + ':' + roleId;
      return GTS3.TrackModel.create({
        trackId: 'track:' + id,
        instrumentId: 'instrument:' + id,
        roleId,
        name: LABELS[roleId],
        generator: { type: 'manual', id: 'manual', params: {} },
        pattern: { patternId: 'pattern:' + id, length: 16, steps: [] },
        instrument: { family: FAMILY[roleId], engineId: null, presetId: null, params: {} },
        mixer: { gain: 1, pan: 0, mute: false, solo: false, sends: {} },
        midi: { enabled: true, port: '', channel: CHANNELS[roleId] }
      });
    });
    const check = assertCanonical13(tracks);
    if (!check.ok) throw new Error('constructeur V3 : ' + check.error);
    state.v = 3;
    state.genVersion = 3;
    state.dna = GTS3.dna.sanitize(null, []);
    state.v3tracks = tracks;
    state.v3instances = [];
    return state;
  }

  function assertCanonical13(input) {
    if (Array.isArray(input)) {
      for (let i = 0; i < input.length; i++) for (let j = i + 1; j < input.length; j++) {
        const a = input[i] && input[i].pattern, b = input[j] && input[j].pattern;
        if (a && b && (a === b || a.steps === b.steps))
          return { ok: false, error: 'patterns partagés entre les entrées ' + i + ' et ' + j };
      }
    }
    const clean = GTS3.TrackModel.sanitize(input);
    if (!clean.ok) return { ok: false, error: clean.error };
    const tracks = clean.tracks;
    if (tracks.length !== ROLES.length) return { ok: false, error: '13 pistes attendues, ' + tracks.length + ' reçue(s)' };
    const ids = ['trackId', 'instrumentId'];
    for (const key of ids) {
      if (new Set(tracks.map(t => t[key])).size !== ROLES.length) return { ok: false, error: key + ' non uniques' };
    }
    if (new Set(tracks.map(t => t.pattern.patternId)).size !== ROLES.length) return { ok: false, error: 'patternId non uniques' };
    for (let i = 0; i < ROLES.length; i++) {
      if (tracks[i].roleId !== ROLES[i]) return { ok: false, error: 'ordre/role incorrect à l’index ' + i + ' : ' + tracks[i].roleId };
      if (tracks[i].midi.channel !== i + 1) return { ok: false, error: 'canal MIDI ' + (i + 1) + ' attendu pour ' + ROLES[i] };
      if (!tracks[i].midi.enabled) return { ok: false, error: 'MIDI désactivé pour ' + ROLES[i] };
      if (tracks[i].pattern.steps.length !== tracks[i].pattern.length) return { ok: false, error: 'pattern incomplet pour ' + ROLES[i] };
    }
    // Vérification anti-aliasing : aucun pattern ni tableau de steps partagé entre deux pistes.
    for (let i = 0; i < tracks.length; i++) for (let j = i + 1; j < tracks.length; j++) {
      if (tracks[i].pattern === tracks[j].pattern || tracks[i].pattern.steps === tracks[j].pattern.steps)
        return { ok: false, error: 'patterns partagés entre ' + tracks[i].roleId + ' et ' + tracks[j].roleId };
    }
    return { ok: true, tracks, roles: ROLES.slice() };
  }

  /* Migration explicite des anciens projets MIDI13 (où TOM était une piste séparée).
     Le pattern TOM complet est archivé dans generator.params.legacyTomTrack sur PERCUSSION.
     Il n'est pas silencieusement converti en Cymbals ni fusionné dans un pattern mono-événement. */
  function migrateLegacy13(input) {
    const clean = GTS3.TrackModel.sanitize(input);
    if (!clean.ok) return { ok: false, error: clean.error, tracks: [], notes: [] };
    const tracks = clean.tracks;
    if (tracks.length !== 13) return { ok: false, error: 'migration MIDI13 : 13 pistes attendues', tracks: [], notes: [] };
    const legacyOrder = ['kick','bass','snare','clap','closed_hat','open_hat','shaker','tom','percussion','acid_1','acid_2','lead_1','lead_2'];
    if (tracks.map(t => t.roleId).join(',') === ROLES.join(','))
      return { ok: true, tracks, notes: [], migrated: false };
    if (tracks.map(t => t.roleId).join(',') !== legacyOrder.join(','))
      return { ok: false, error: 'migration MIDI13 : ordre/rôles legacy non reconnus', tracks: [], notes: [] };

    const out = tracks.map(t => GTS3.util.deep(t));
    const tom = out[7], percussion = out[8];
    percussion.generator.params = Object.assign({}, percussion.generator.params, {
      legacyTomTrack: GTS3.util.deep(tom)
    });
    percussion.name = LABELS.percussion;
    percussion.midi.channel = 9;
    const cymbals = GTS3.TrackModel.create({
      trackId: (tom.trackId + ':cymbals').slice(0, 120),
      instrumentId: (tom.instrumentId + ':cymbals').slice(0, 120),
      roleId: 'cymbals',
      name: LABELS.cymbals,
      generator: { type: 'manual', id: 'manual', params: {} },
      pattern: { patternId: (tom.pattern.patternId + ':cymbals').slice(0, 120), length: tom.pattern.length, steps: [] },
      instrument: { family: FAMILY.cymbals, engineId: null, presetId: null, params: {} },
      mixer: { gain: 1, pan: 0, mute: false, solo: false, sends: {} },
      midi: { enabled: true, port: tom.midi.port || '', channel: 8 }
    });
    out[7] = cymbals;
    const reordered = ROLES.map(role => out.find(t => t.roleId === role));
    if (reordered.some(t => !t)) return { ok: false, error: 'migration MIDI13 : rôle canonique manquant', tracks: [], notes: [] };
    const check = assertCanonical13(reordered);
    if (!check.ok) return { ok: false, error: check.error, tracks: [], notes: [] };
    return {
      ok: true, tracks: check.tracks, migrated: true,
      notes: ['Ancienne piste TOM archivée intégralement dans PERCUSSION.generator.params.legacyTomTrack ; conversion musicale à traiter séparément.']
    };
  }

  function isCanonicalProject(state) {
    if (!state || state.v !== 3 || state.genVersion !== 3 || !Array.isArray(state.v3tracks)) return false;
    return assertCanonical13(state.v3tracks).ok;
  }

  return Object.freeze({
    ROLES, LABELS, CHANNELS, FAMILY,
    createProjectV3,
    migrateLegacy13,
    assertCanonical13,
    isCanonicalProject
  });
})();
