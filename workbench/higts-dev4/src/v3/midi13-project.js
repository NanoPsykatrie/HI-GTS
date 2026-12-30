/* HI-GTS Preview A — adaptateur pur générateurs MIDI13 -> pistes canoniques.
   Ne touche jamais S.tracks (chemin historique V2). Les données produites vivent dans S.v3tracks
   et respectent TrackModel ; aucun runtime audio ou routage externe n'est revendiqué ici. */
GTS3.Midi13Project = (() => {
  const ROLES = GTS3.TrackModel.CANONICAL_ROLES;
  const DRUMS = new Set(['kick','snare','clap','closed_hat','open_hat','shaker','cymbals','percussion']);
  const DEFAULT_LENGTH = 32;
  const clone = o => JSON.parse(JSON.stringify(o));

  function paramsFor(role, supplied) {
    const p = supplied && typeof supplied === 'object' ? supplied : {};
    return {
      dens: Number.isFinite(+p.dens) ? +p.dens : .72,
      accent: Number.isFinite(+p.accent) ? +p.accent : .35,
      slide: Number.isFinite(+p.slide) ? +p.slide : .25
    };
  }

  function build(S, options) {
    options = options || {};
    if (!S || typeof S !== 'object') throw new TypeError('Midi13Project.build : projet attendu');
    const existing = Array.isArray(S.v3tracks) ? S.v3tracks : [];
    const byRole = new Map(existing.filter(t => t && ROLES.includes(t.roleId)).map(t => [t.roleId,t]));
    const styleId = options.styleId || S.style || 'acid';
    const bpm = options.bpm === undefined ? S.bpm : options.bpm;
    const seed = options.seed === undefined ? S.seed : options.seed;
    const length = Math.max(1,Math.min(256,Math.round(Number(options.length) || DEFAULT_LENGTH)));
    const preserve = options.preserveExisting === true;
    let created = 0, preserved = 0;
    const tracks = ROLES.map((role,index) => {
      const old = byRole.get(role);
      // Initialisation non destructive : une piste canonique existante est conservée telle quelle
      // (identifiants, phrase, paramètres, mixage, routage). Seules les pistes absentes sont créées.
      if (preserve && old) { preserved++; return clone(old); }
      if (!old) created++;
      const trackId = old ? old.trackId : 'midi13-track-' + role;
      const instrumentId = old ? old.instrumentId : 'midi13-instrument-' + role;
      const params = paramsFor(role, options.paramsByRole && options.paramsByRole[role] || old && old.generator && old.generator.params);
      const generated = GTS3.Midi13Generators.generate({
        roleId: role, trackId, instrumentId, styleId, bpm, seed, length, params
      });
      const base = old ? clone(old) : {
        trackId, instrumentId, roleId: role, name: role.replace(/_/g,' ').toUpperCase(),
        enabled: true,
        generator: { type:'style', id:'midi13:'+role, params },
        pattern: { patternId:trackId+':pattern', length, steps:[] },
        instrument: { family:DRUMS.has(role)?'drum':'synth', engineId:null, presetId:null, params:{} },
        mixer: { gain:1, pan:0, mute:false, solo:false, groupId:null, sends:{} },
        midi: { enabled:false, port:'', channel:index+1 }
      };
      base.roleId = role;
      base.generator = { type:'style', id:'midi13:'+role, params:clone(params) };
      base.pattern = {
        patternId: base.pattern && base.pattern.patternId || trackId+':pattern',
        length: generated.steps.length,
        steps: generated.steps.map(s => ({
          on:s.on, velocity:s.velocity, note:s.note, duration:s.duration,
          accent:s.accent, slide:s.slide, probability:s.probability,
          offset:s.offset, ratchet:s.ratchet, n:s.n
        }))
      };
      // Preserve user channel/port choices. Default channels follow the canonical MIDI13 map.
      base.midi = Object.assign({ enabled:false, port:'', channel:index+1 }, base.midi || {});
      return base;
    });
    // Preserve legacy/experimental V3 tracks (notably independently created Acid instances).
    existing.filter(t => t && !ROLES.includes(t.roleId)).forEach(t => tracks.push(clone(t)));
    const clean = GTS3.TrackModel.sanitize(tracks);
    if (!clean.ok) throw new TypeError('Midi13Project.build : '+clean.error);
    return { tracks:clean.tracks, report:{ roleCount:ROLES.length, created, preserved, totalTrackCount:clean.tracks.length, styleId, bpm:generatedBpm(bpm,styleId), seed:Number(seed)||0, length, notes:clean.notes } };
  }

  function generatedBpm(value, styleId) {
    const style = GTS3.Midi13Generators.STYLES[styleId] || GTS3.Midi13Generators.STYLES.acid;
    const n = Number(value);
    return Math.max(style.minBpm,Math.min(style.maxBpm,Number.isFinite(n)?n:style.bpm));
  }

  /* apply() = initialisation : ne régénère jamais une piste canonique déjà présente.
     La régénération est l'action explicite et ciblée regenerateTrack(). */
  function apply(S, options) {
    const result = build(S, Object.assign({}, options, { preserveExisting:true }));
    S.v3tracks = result.tracks;
    S.genVersion = 3;
    S.midi13 = GTS3.sanitizeMidi13Mode({mode:'midi13',styleId:result.report.styleId});
    if (GTS3.dna && !S.dna) S.dna = GTS3.dna.sanitize(null, []);
    return result.report;
  }

  function regenerateTrack(S, roleId, options) {
    if (!ROLES.includes(roleId)) throw new TypeError('MIDI13 rôle inconnu : '+roleId);
    const all = build(S, options);
    const current = Array.isArray(S.v3tracks) ? S.v3tracks.slice() : [];
    if (!current.some(t => t && ROLES.includes(t.roleId))) {
      S.v3tracks = all.tracks;
      S.genVersion = 3;
      S.midi13 = GTS3.sanitizeMidi13Mode({mode:'midi13',styleId:(options&&options.styleId)||S.style});
      if (GTS3.dna && !S.dna) S.dna = GTS3.dna.sanitize(null, []);
      return { roleId, trackCount:S.v3tracks.length, initialized:true };
    }
    const replacement = all.tracks.find(t=>t.roleId===roleId);
    const at = current.findIndex(t=>t.roleId===roleId);
    if (at < 0) current.push(replacement); else current[at] = replacement;
    const ordered = ROLES.map(role=>current.find(t=>t.roleId===role)).filter(Boolean)
      .concat(current.filter(t=>t && !ROLES.includes(t.roleId)));
    const clean = GTS3.TrackModel.sanitize(ordered);
    if (!clean.ok) throw new TypeError(clean.error);
    S.v3tracks = clean.tracks;
    S.genVersion = 3;
    S.midi13 = GTS3.sanitizeMidi13Mode({mode:'midi13',styleId:(options&&options.styleId)||S.style});
    if (GTS3.dna && !S.dna) S.dna = GTS3.dna.sanitize(null, []);
    return { roleId, trackCount:S.v3tracks.length };
  }

  return Object.freeze({ ROLES, DEFAULT_LENGTH, build, apply, regenerateTrack });
})();
