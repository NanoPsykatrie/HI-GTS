/* GTS V3 — POLYSYNTH ENGINE V1 : contrat de paramètres, defaults, assainissement, descripteurs.
   Module PUR : aucun DOM, aucun Web Audio, aucun global V2, aucun aléa. Les paramètres sont plats (clés pointées)
   pour rester compatibles avec instrument.params de TrackModel et un futur panneau généré depuis descriptors(). */
GTS3.PolySynthParams = (() => {
  const ENGINE_ID = 'polysynth-v1';
  const ENGINE_VERSION = 1;
  const SCHEMA_VERSION = 1;
  const WAVES = Object.freeze(['sine', 'saw', 'square', 'pulse', 'triangle', 'noise']);
  const LFO_WAVES = Object.freeze(['sine', 'triangle', 'square', 'saw', 'random']);
  const FILTER_TYPES = Object.freeze(['lp', 'hp', 'bp', 'notch']);
  const STEALING = Object.freeze(['oldest', 'quietest', 'none']);
  const REPEATED = Object.freeze(['retrigger', 'stack']);
  const DIST_MODES = Object.freeze(['soft', 'hard', 'fold']);
  const SAT_MODES = Object.freeze(['tape', 'tube']);
  const DIVISIONS = Object.freeze(['', '1/1', '1/2', '1/4', '1/8', '1/16', '1/32', '1/4T', '1/8T', '1/16T', '1/4D', '1/8D', '1/16D']);
  const MOD_SOURCES = Object.freeze(['lfo1', 'lfo2', 'lfo3', 'ampEnv', 'filterEnv', 'modEnv', 'velocity', 'keyTrack', 'aftertouch', 'modWheel', 'pitchBend', 'constant', 'voiceRandom']);
  const MOD_DESTINATIONS = Object.freeze([
    'pitch', 'detune', 'filter.cutoff', 'filter.resonance', 'amp',
    'osc1.level', 'osc2.level', 'osc3.level',
    'pulseWidth', 'osc1.pw', 'osc2.pw', 'osc3.pw',
    'fx.chorus.mix', 'fx.chorus.rate', 'fx.chorus.depth',
    'fx.delay.mix', 'fx.delay.feedback', 'fx.delay.time',
    'fx.reverb.mix', 'fx.reverb.decay',
    'fx.distortion.drive', 'fx.distortion.mix',
    'fx.saturation.drive', 'fx.saturation.mix',
    'fx.phaser.mix', 'fx.phaser.rate', 'fx.phaser.depth'
  ]);
  const MAX_MATRIX_ROWS = 64;
  const SPEC_LIST = [];
  const SPECS = Object.create(null);
  const desc = (name, group, type, def, extra) => {
    const d = Object.assign({ name, group, type, default: def }, extra || {});
    if (d.min === undefined && d.type === 'number') d.min = 0;
    if (d.max === undefined && d.type === 'number') d.max = 1;
    if (d.label === undefined) d.label = name;
    if (Array.isArray(d.values)) d.values = Object.freeze(d.values.slice());
    if (d.type === 'matrix') d.default = Object.freeze([]);
    SPEC_LIST.push(d); SPECS[name] = d; return d;
  };
  const num = (name, group, def, min, max, extra) => desc(name, group, 'number', def, Object.assign({ min, max }, extra || {}));
  const int = (name, group, def, min, max, extra) => desc(name, group, 'int', def, Object.assign({ min, max }, extra || {}));
  const bool = (name, group, def, extra) => desc(name, group, 'bool', def, extra || {});
  const en = (name, group, def, values, extra) => desc(name, group, 'enum', def, Object.assign({ values }, extra || {}));

  /* ---- master / tempo / voix / unison ---- */
  num('master.volume', 'master', 0.8, 0, 2, { label: 'Volume master', unit: 'lin' });
  bool('master.limiter', 'master', true, { label: 'Limiteur de sécurité' });
  num('bpm', 'master', 120, 20, 300, { label: 'Tempo', unit: 'BPM' });
  int('polyphony', 'voice', 16, 1, 64, { label: 'Polyphonie', unit: 'voix' });
  en('voice.stealing', 'voice', 'oldest', STEALING, { label: 'Vol de voix' });
  bool('voice.protectHeld', 'voice', true, { label: 'Protéger les notes tenues' });
  en('voice.repeatedNote', 'voice', 'retrigger', REPEATED, { label: 'Notes répétées' });
  num('voice.glide', 'voice', 0, 0, 2, { label: 'Glide (voix réutilisée)', unit: 's' });
  num('voice.pan', 'voice', 0, -1, 1, { label: 'Pan de voix' });
  num('voice.level', 'voice', 0.25, 0, 1, { label: 'Niveau de voix' });
  int('unison.count', 'unison', 1, 1, 8, { label: 'Voix unison', unit: 'x' });
  num('unison.detune', 'unison', 12, 0, 100, { label: 'Écart de detune', unit: 'cents' });
  num('unison.width', 'unison', 0, 0, 1, { label: 'Largeur stéréo' });
  num('unison.phaseSpread', 'unison', 0, 0, 1, { label: 'Étalement de phase' });

  /* ---- oscillateurs ---- */
  const OSC_DEFAULTS = [
    { enabled: true, wave: 'saw', octave: 0, semi: 0, detune: 0, phase: 0, level: 0.65, pw: 0.5, fmSource: -1, fmAmount: 0, syncTo: -1 },
    { enabled: true, wave: 'saw', octave: 0, semi: 0, detune: 6, phase: 0.13, level: 0.35, pw: 0.5, fmSource: -1, fmAmount: 0, syncTo: -1 },
    { enabled: false, wave: 'triangle', octave: 0, semi: 0, detune: 0, phase: 0, level: 0, pw: 0.5, fmSource: -1, fmAmount: 0, syncTo: -1 }
  ];
  for (let i = 0; i < 3; i++) {
    const o = 'osc' + (i + 1), d = OSC_DEFAULTS[i], g = 'osc' + (i + 1);
    bool(o + '.enabled', g, d.enabled, { label: 'Oscillateur ' + (i + 1) + ' actif' });
    en(o + '.wave', g, d.wave, WAVES, { label: 'Forme d\'onde OSC' + (i + 1) });
    int(o + '.octave', g, d.octave, -4, 4, { label: 'Octave', unit: 'oct' });
    int(o + '.semi', g, d.semi, -24, 24, { label: 'Demi-tons', unit: 'st' });
    num(o + '.detune', g, d.detune, -100, 100, { label: 'Detune', unit: 'cents' });
    num(o + '.phase', g, d.phase, 0, 1, { label: 'Phase initiale' });
    num(o + '.level', g, d.level, 0, 1, { label: 'Niveau OSC' + (i + 1) });
    num(o + '.pw', g, d.pw, 0.05, 0.95, { label: 'Largeur d\'impulsion' });
    int(o + '.fmSource', g, d.fmSource, -1, 2, { label: 'Source FM (index)' });
    num(o + '.fmAmount', g, d.fmAmount, 0, 8, { label: 'Indice FM', unit: 'cycles' });
    int(o + '.syncTo', g, d.syncTo, -1, Math.max(-1, i - 1), { label: 'Sync dure vers OSC source' });
  }

  /* ---- filtre ---- */
  bool('filter.enabled', 'filter', true, { label: 'Filtre actif' });
  en('filter.type', 'filter', 'lp', FILTER_TYPES, { label: 'Type de filtre' });
  num('filter.cutoff', 'filter', 2400, 20, 20000, { label: 'Cutoff', unit: 'Hz' });
  num('filter.resonance', 'filter', 0.25, 0, 1, { label: 'Résonance' });
  num('filter.drive', 'filter', 0, 0, 1, { label: 'Drive entrée filtre' });
  num('filter.saturation', 'filter', 0, 0, 1, { label: 'Saturation sortie filtre' });
  num('filter.keyTracking', 'filter', 0, 0, 1, { label: 'Key tracking' });
  num('filter.envAmount', 'filter', 1, -6, 6, { label: 'Enveloppe filtre', unit: 'oct' });

  /* ---- enveloppes ---- */
  const ENVS = [
    ['ampEnv', 0.005, 0.25, 0.75, 0.3],
    ['filterEnv', 0.002, 0.3, 0.25, 0.3],
    ['modEnv', 0.01, 0.25, 0, 0.2]
  ];
  for (const e of ENVS) {
    const p = e[0], g = p;
    const label = p === 'ampEnv' ? 'Amp' : p === 'filterEnv' ? 'Filtre' : 'Mod';
    num(p + '.attack', g, e[1], 0.0005, 10, { label: label + ' attack', unit: 's' });
    num(p + '.decay', g, e[2], 0.001, 20, { label: label + ' decay', unit: 's' });
    num(p + '.sustain', g, e[3], 0, 1, { label: label + ' sustain' });
    num(p + '.release', g, e[4], 0.001, 20, { label: label + ' release', unit: 's' });
  }

  /* ---- LFO ---- */
  const LFO_DEFS = [
    ['sine', 5, 1, 0, true],
    ['triangle', 1, 1, 0, true],
    ['random', 4, 1, 0, true]
  ];
  for (let i = 0; i < 3; i++) {
    const p = 'lfo' + (i + 1), d = LFO_DEFS[i];
    en(p + '.wave', p, d[0], LFO_WAVES, { label: 'Forme LFO' + (i + 1) });
    num(p + '.rate', p, d[1], 0.01, 50, { label: 'Vitesse libre', unit: 'Hz' });
    desc(p + '.sync', p, 'division', '', { values: DIVISIONS, label: 'Division synchronisée (vide = libre)' });
    num(p + '.phase', p, d[3], 0, 1, { label: 'Phase LFO' });
    num(p + '.depth', p, d[2], 0, 1, { label: 'Profondeur LFO' });
    bool(p + '.retrigger', p, d[4], { label: 'Retrigger par note' });
  }

  /* ---- matrice de modulation ---- */
  desc('modMatrix', 'matrix', 'matrix', [], { maxRows: MAX_MATRIX_ROWS, label: 'Matrice de modulation' });

  /* ---- effets globaux ---- */
  bool('fx.enabled', 'fx', false, { label: 'Chaîne d\'effets active' });
  bool('fx.chorus.enabled', 'fx', true, { label: 'Chorus actif' });
  num('fx.chorus.rate', 'fx', 0.6, 0.05, 5, { label: 'Chorus vitesse', unit: 'Hz' });
  num('fx.chorus.depth', 'fx', 2.5, 0, 10, { label: 'Chorus profondeur', unit: 'ms' });
  num('fx.chorus.delay', 'fx', 12, 5, 30, { label: 'Chorus délai', unit: 'ms' });
  num('fx.chorus.feedback', 'fx', 0, 0, 0.9, { label: 'Chorus feedback' });
  num('fx.chorus.mix', 'fx', 0.2, 0, 1, { label: 'Chorus mix' });
  bool('fx.delay.enabled', 'fx', true, { label: 'Delay actif' });
  num('fx.delay.time', 'fx', 0.35, 0.01, 2, { label: 'Delay temps', unit: 's' });
  bool('fx.delay.sync', 'fx', false, { label: 'Delay synchronisé' });
  desc('fx.delay.division', 'fx', 'division', '1/8', { values: DIVISIONS.filter(x => x), label: 'Delay division' });
  num('fx.delay.feedback', 'fx', 0.35, 0, 0.92, { label: 'Delay feedback' });
  num('fx.delay.tone', 'fx', 0.7, 0, 1, { label: 'Delay tonalité' });
  num('fx.delay.mix', 'fx', 0.18, 0, 1, { label: 'Delay mix' });
  bool('fx.reverb.enabled', 'fx', true, { label: 'Reverb active' });
  num('fx.reverb.mix', 'fx', 0.15, 0, 1, { label: 'Reverb mix' });
  num('fx.reverb.decay', 'fx', 0.8, 0.2, 0.98, { label: 'Reverb decay (feedback)' });
  num('fx.reverb.damping', 'fx', 0.4, 0, 0.95, { label: 'Reverb damping' });
  num('fx.reverb.predelay', 'fx', 0.02, 0, 0.15, { label: 'Reverb pre-delay', unit: 's' });
  bool('fx.distortion.enabled', 'fx', true, { label: 'Distorsion active' });
  num('fx.distortion.drive', 'fx', 0.4, 0, 1, { label: 'Distorsion drive' });
  num('fx.distortion.tone', 'fx', 0.7, 0, 1, { label: 'Distorsion tonalité' });
  num('fx.distortion.mix', 'fx', 0, 0, 1, { label: 'Distorsion mix' });
  num('fx.distortion.output', 'fx', 0.8, 0, 1, { label: 'Distorsion sortie' });
  en('fx.distortion.mode', 'fx', 'soft', DIST_MODES, { label: 'Distorsion mode' });
  bool('fx.saturation.enabled', 'fx', true, { label: 'Saturation active' });
  num('fx.saturation.drive', 'fx', 0.5, 0, 1, { label: 'Saturation drive' });
  num('fx.saturation.tone', 'fx', 0.8, 0, 1, { label: 'Saturation tonalité' });
  num('fx.saturation.mix', 'fx', 0, 0, 1, { label: 'Saturation mix' });
  num('fx.saturation.output', 'fx', 0.8, 0, 1, { label: 'Saturation sortie' });
  en('fx.saturation.mode', 'fx', 'tape', SAT_MODES, { label: 'Saturation mode' });
  bool('fx.phaser.enabled', 'fx', true, { label: 'Phaser actif' });
  num('fx.phaser.rate', 'fx', 0.4, 0.02, 5, { label: 'Phaser vitesse', unit: 'Hz' });
  num('fx.phaser.depth', 'fx', 0.7, 0, 1, { label: 'Phaser profondeur' });
  num('fx.phaser.center', 'fx', 600, 100, 4000, { label: 'Phaser centre', unit: 'Hz' });
  num('fx.phaser.feedback', 'fx', 0.2, 0, 0.9, { label: 'Phaser feedback' });
  num('fx.phaser.mix', 'fx', 0, 0, 1, { label: 'Phaser mix' });

  /* ---- MIDI ---- */
  num('midi.bendRange', 'midi', 2, 0, 24, { label: 'Plage pitch bend', unit: 'st' });

  const SPEC = Object.create(null);
  for (const d of SPEC_LIST) SPEC[d.name] = Object.freeze(d);
  Object.freeze(SPEC);
  Object.freeze(SPEC_LIST);
  const clone = v => Array.isArray(v) ? v.map(clone) : (v && typeof v === 'object' ? Object.assign({}, v) : v);
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

  function defaults() {
    const p = {};
    for (const d of SPEC_LIST) p[d.name] = d.type === 'matrix' ? [] : d.default;
    return p;
  }

  function validRow(row, strict) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return null;
    if (!MOD_SOURCES.includes(row.source) || !MOD_DESTINATIONS.includes(row.destination)) return null;
    if (typeof row.depth !== 'number' || !Number.isFinite(row.depth)) return null;
    if (strict && (row.depth < -64 || row.depth > 64)) return null;
    return { source: row.source, destination: row.destination, depth: clamp(row.depth, -64, 64) };
  }

  function validateValue(d, value) {
    switch (d.type) {
      case 'bool': return typeof value === 'boolean' ? { ok: true, value } : { ok: false };
      case 'int': {
        if (typeof value !== 'number' || !Number.isFinite(value)) return { ok: false };
        return { ok: true, value: clamp(Math.round(value), d.min, d.max), clamped: value < d.min || value > d.max };
      }
      case 'number': {
        if (typeof value !== 'number' || !Number.isFinite(value)) return { ok: false };
        return { ok: true, value: clamp(value, d.min, d.max), clamped: value < d.min || value > d.max };
      }
      case 'enum': return d.values.includes(value) ? { ok: true, value } : { ok: false };
      case 'division': return typeof value === 'string' && d.values.includes(value) ? { ok: true, value } : { ok: false };
      case 'matrix': {
        if (!Array.isArray(value) || value.length > MAX_MATRIX_ROWS) return { ok: false };
        const rows = [];
        for (const row of value) { const r = validRow(row, true); if (!r) return { ok: false }; rows.push(r); }
        return { ok: true, value: rows };
      }
      default: return { ok: false };
    }
  }

  /* Assainit un objet de paramètres partiel : valeurs invalides/hors bornes -> note + valeur par défaut ou borne. */
  function sanitize(input, options) {
    options = options || {};
    const notes = [], out = defaults();
    if (input === undefined || input === null) { if (options.strictMissing) notes.push('paramètres absents : valeurs par défaut.'); return { params: out, notes }; }
    if (typeof input !== 'object' || Array.isArray(input)) { notes.push('paramètres invalides : valeurs par défaut.'); return { params: out, notes }; }
    for (const key of Object.keys(input)) {
      if (!SPECS[key]) { notes.push('paramètre inconnu ignoré : ' + key); continue; }
      if (key === 'modMatrix') {
        const raw = input[key];
        if (!Array.isArray(raw)) { notes.push('modMatrix invalide : matrice vide.'); continue; }
        const rows = [];
        for (let i = 0; i < raw.length && rows.length < MAX_MATRIX_ROWS; i++) {
          const r = validRow(raw[i], false);
          if (r) {
            if (raw[i].depth !== r.depth) notes.push('modMatrix[' + i + '] depth hors plage : borné.');
            rows.push(r);
          } else notes.push('modMatrix[' + i + '] invalide : ligne ignorée.');
        }
        if (raw.length > MAX_MATRIX_ROWS) notes.push('modMatrix tronqué à ' + MAX_MATRIX_ROWS + ' lignes.');
        out.modMatrix = rows; continue;
      }
      const d = SPECS[key], v = validateValue(d, input[key]);
      if (!v.ok) { notes.push(key + ' invalide : valeur par défaut.'); continue; }
      if (v.clamped) notes.push(key + ' hors plage : borné.');
      out[key] = v.value;
    }
    return { params: out, notes };
  }

  /* Applique UN paramètre sur place. Retourne {ok, value?, error?} sans lever d'exception. */
  function applyParam(params, name, value) {
    if (params === null || typeof params !== 'object' || Array.isArray(params)) return { ok: false, error: 'invalid params target' };
    const d = SPECS[name];
    if (!d) return { ok: false, error: 'unknown parameter: ' + name };
    const v = validateValue(d, value);
    if (!v.ok) return { ok: false, error: 'invalid value for ' + name };
    params[name] = v.value;
    return { ok: true, value: v.value, clamped: !!v.clamped };
  }

  function getDefault(name) {
    const d = SPECS[name];
    if (!d) return undefined;
    return d.type === 'matrix' ? [] : (d.type === 'enum' || d.type === 'division' || typeof d.default !== 'object' ? d.default : clone(d.default));
  }

  /* Divisions musicales : cycles LFO par temps (noire). '' -> null (mode libre en Hz). */
  function divisionCyclesPerBeat(division) {
    if (!division || typeof division !== 'string') return null;
    let s = division, mult = 1;
    if (s.endsWith('T')) { mult = 1.5; s = s.slice(0, -1); }
    else if (s.endsWith('D')) { mult = 2 / 3; s = s.slice(0, -1); }
    const m = /^(\d+)\/(\d+)$/.exec(s);
    if (!m) return null;
    const num = +m[1], den = +m[2];
    if (!num || !den) return null;
    return (den / (4 * num)) * mult;
  }

  function activeOscCount(params) {
    if (params === null || typeof params !== 'object') return 0;
    let n = 0;
    for (let i = 1; i <= 3; i++) if (params['osc' + i + '.enabled'] === true) n++;
    return n;
  }

  function descriptors() {
    return SPEC_LIST.map(d => Object.assign({}, d, d.values ? { values: d.values.slice() } : null, { default: d.type === 'matrix' ? [] : d.default }));
  }

  function groups() {
    const map = {};
    for (const d of SPEC_LIST) (map[d.group] = map[d.group] || []).push(d.name);
    return map;
  }

  return Object.freeze({
    ENGINE_ID, ENGINE_VERSION, SCHEMA_VERSION, MAX_MATRIX_ROWS, WAVES, LFO_WAVES, FILTER_TYPES, DIVISIONS,
    MOD_SOURCES, MOD_DESTINATIONS, SPEC, SPEC_LIST,
    defaults, sanitize, applyParam, getDefault, divisionCyclesPerBeat, activeOscCount,
    descriptors, groups, clone
  });
})();
