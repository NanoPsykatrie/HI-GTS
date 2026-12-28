/* HI-GTS P0/P1 — intégration runtime Dual Acid dans le scheduler historique.
   Les pistes V3 Acid revendiquées sont jouées par leurs instances propres.
   Les autres rôles restent sur le chemin V2/GTS Synth existant. */
const V3DUAL = { manager: null, dirty: true, ready: false, panel: null, error: null, pending: new Map(), sig: null, frame: 0, frameKind: null, generation: 0 };

function v3DualManager() {
  if (!ac) initAudio();
  if (!V3DUAL.manager || V3DUAL.manager.disposed) {
    V3DUAL.manager = GTS3.createAcidRuntimeManager({
      ac,
      createEngine: (ctx) => GTS3.synth.create(ctx),
      paramSchema: GTS3.synth.BYID,
      destination: i5EnsurePreviewBus()
    });
  }
  return V3DUAL.manager;
}

function v3DualHydrate() {
  if (!S) return false;
  /* Toute hydratation remplace la cible runtime : les écritures RAF préparées
     pour l'ancien projet ne doivent jamais atteindre le runtime publié ensuite. */
  v3DualCancelPending();
  const instances = Array.isArray(S.v3instances) ? S.v3instances : [];
  const tracks = Array.isArray(S.v3tracks) ? S.v3tracks : [];
  if (!instances.length && !tracks.length) {
    if (V3DUAL.manager && V3DUAL.manager.current) {
      const empty = V3DUAL.manager.hydrate([], []);
      V3DUAL.dirty = false;
      V3DUAL.ready = !!empty.ok;
      return !!empty.ok;
    }
    V3DUAL.dirty = false; V3DUAL.ready = false; return true;
  }
  try {
    const m = v3DualManager();
    const result = m.hydrate(instances, tracks);
    V3DUAL.dirty = !result.ok;
    V3DUAL.ready = !!result.ok && !!m.current && m.current.hostCount > 0;
    V3DUAL.sig = null;
    V3DUAL.error = result.ok ? null : result.error;
    if (result.ok) v3DualApplyPreviewFx();
    if (!result.ok && typeof msg === 'function') msg('Dual Acid : hydratation refusée — ' + result.error + '. Le runtime précédent est préservé ; le chemin historique reste disponible.');
    if (result.ok && result.notes && result.notes.length && typeof msg === 'function') msg('Dual Acid prêt.' + noteSummary(result.notes));
    return !!result.ok;
  } catch (e) {
    V3DUAL.dirty = true; V3DUAL.ready = false;
    V3DUAL.error = e && e.message ? e.message : String(e);
    if (typeof msg === 'function') msg('Dual Acid : ' + V3DUAL.error);
    return false;
  }
}

function v3DualHasAcid() {
  return !!(V3DUAL.ready && V3DUAL.manager && V3DUAL.manager.current &&
    V3DUAL.manager.claimRoles().includes('acid'));
}

/* Les macros d'écoute sont appliquées au runtime Dual Acid sans modifier les descripteurs persistés. */
function v3DualApplyPreviewFx() {
  if (!V3DUAL.ready || !V3DUAL.manager) return false;
  const patch = {};
  const cut = Number(fx.cut), res = Number(fx.res);
  if (Number.isFinite(cut)) patch['acid.cut'] = Math.abs(cut - 0.5) < 1e-8 ? null : cut;
  if (Number.isFinite(res)) patch['acid.res'] = Math.abs(res - 0.55) < 1e-8 ? null : res;
  V3DUAL.manager.list().forEach(host => {
    const live = V3DUAL.manager.get(host.instanceId);
    const engine = live && live.engine;
    if (!engine || typeof engine.setPreviewParam !== 'function') return;
    if (typeof engine.setPreviewParams === 'function') { engine.setPreviewParams(patch); return; }
    Object.keys(patch).forEach(id => {
      const current = engine.getPreviewParam(id), wanted = patch[id];
      if (wanted === null) { if (current !== undefined) engine.clearPreviewParam(id); }
      else if (current !== wanted) engine.setPreviewParam(id, wanted);
    });
  });
  return true;
}

/* Installé après ui5 : on garde son chemin V2 pour les rôles non revendiqués.
   Le scheduler i5 réutilise la même liste d'événements pour l'audio ET midiSend().
   On filtre donc uniquement l'entrée du runtime audio, jamais tickEvents lui-même. */
function v3DualRunLegacyWithoutAcidAudio(run) {
  if (typeof I5 === 'undefined' || I5.snd !== 'gts' || typeof i5Engine !== 'function') return false;
  try { i5Engine(); } catch (e) { return false; }
  const runtime = I5.runtime;
  if (!runtime || typeof runtime.processEvents !== 'function') return false;
  const originalProcessEvents = runtime.processEvents;
  runtime.processEvents = function (state, events, ...args) {
    const audioOnly = Array.isArray(events) ? events.filter(e => e.id !== 'acid') : events;
    if (Array.isArray(events) && audioOnly.length === 0) return;
    return originalProcessEvents.call(this, state, audioOnly, ...args);
  };
  try { run(); }
  finally { runtime.processEvents = originalProcessEvents; }
  return true;
}

const v3DualPreviousScheduleTick = scheduleTick;
scheduleTick = function (tk, t0) {
  if (!internal || !ac || (typeof I5 !== 'undefined' && I5.snd !== 'gts') || !S || !Array.isArray(S.v3instances) || !S.v3instances.length) {
    return v3DualPreviousScheduleTick(tk, t0);
  }
  if (V3DUAL.dirty || !V3DUAL.ready) v3DualHydrate();
  const useV3 = v3DualHasAcid();
  if (!useV3) return v3DualPreviousScheduleTick(tk, t0);

  const runCombinedTick = () => {
    const legacyAudioIsolated = v3DualRunLegacyWithoutAcidAudio(() => {
      v3DualPreviousScheduleTick(tk, t0);
    });
    if (!legacyAudioIsolated) {
      V3DUAL.error = 'Impossible d’isoler le traitement audio legacy ; fallback V2 pour ce tick.';
      if (typeof msg === 'function') msg('Dual Acid suspendu : runtime audio legacy indisponible ; retour au scheduler V2.');
      return v3DualPreviousScheduleTick(tk, t0);
    }
    v3DualSyncRuntime();
    const sd = stepSec(S.bpm);
    const when = t0 + swingOff(S, tk) * sd;
    V3DUAL.manager.current.processTick(S, tk, when, sd, S.seed);
  };
  /* ui4 peut appliquer un BPM externe temporaire pendant le tick. Le traitement V3
     doit être dans le même contexte BPM que le chemin V2, pas après sa restauration. */
  if (typeof v4WithBpm === 'function') v4WithBpm(runCombinedTick);
  else runCombinedTick();
};

/* Hydrate avant le premier tick programmé. L'ancien scheduler a déjà créé AudioContext,
   défini PS et démarré sa pompe ; le premier tick arrive ensuite via le timer de 25 ms. */
const v3DualPreviousStartPlay = startPlay;
startPlay = function () {
  v3DualPreviousStartPlay();
  V3DUAL.dirty = true;
  v3DualHydrate();
  if (typeof renderInsp === 'function') renderInsp();
};

/* Stop doit aussi couper les voix des instances V3. Le transport V2 arrête son timer,
   mais ne connaît pas ces moteurs indépendants : on leur envoie donc un panic ciblé. */
const v3DualPreviousStopPlay = stopPlay;
stopPlay = function () {
  v3DualPreviousStopPlay();
  if (typeof renderInsp === 'function') renderInsp();
  try { v3DualSyncRuntime(); } catch (e) { V3DUAL.dirty = true; }
  if (V3DUAL.manager && V3DUAL.manager.current && V3DUAL.manager.current.registry) {
    V3DUAL.manager.current.registry.allNotesOff();
  }
};

/* Les remplacements de projet (import, undo/redo) invalident les séquences compilées.
   La reconstruction est atomique via createAcidRuntimeManager.hydrate(). */
setTimeout(() => {
  if (typeof adoptState === 'function') {
    const previous = adoptState;
    adoptState = function () {
      const result = previous.apply(this, arguments);
      if (result) { V3DUAL.dirty = true; if (ac) v3DualHydrate(); v3DualRender(); }
      return result;
    };
  }
  if (typeof restoreState === 'function') {
    const previous = restoreState;
    restoreState = function () {
      const result = previous.apply(this, arguments);
      V3DUAL.dirty = true;
      if (ac) v3DualHydrate();
      v3DualRender();
      return result;
    };
  }
}, 0);

function v3DualSourcePattern(opts) {
  const demo = !(opts && opts.demo === false);
  const source = opts && opts.track ? opts.track : (S && Array.isArray(S.tracks) ? S.tracks.find(t => t.id === 'acid') : null);
  const length = source && Number.isInteger(source.len) ? source.len : 16;
  const steps = Array.from({ length }, (_, i) => {
    const s = source && source.steps && source.steps[i] ? source.steps[i] : {};
    const note = source && s.on && typeof pitch === 'function' ? pitch(S, source, s) : 45;
    return {
      on: !!s.on, note: Number.isFinite(note) ? note : 45,
      velocity: Math.max(1, Math.min(127, Math.round(Number(s.v) || 100))),
      duration: Math.max(0.01, Number(s.l) || 1),
      accent: !!s.a, slide: !!s.s,
      probability: s.p === undefined ? 100 : Math.max(0, Math.min(100, Number(s.p) || 0)),
      offset: 0, ratchet: 1, n: 0
    };
  });
  let usedDemo = false;
  if (demo && !steps.some(s => s.on)) {
    usedDemo = true;
    /* Pattern de démonstration déterministe si la piste Acid historique est vide. */
    [[0,45],[4,48],[7,52],[10,43],[12,45],[15,48]].forEach(([i,n]) => {
      if (i < steps.length) steps[i] = Object.assign({}, steps[i], { on: true, note: n, velocity: 100, duration: 1, accent: i === 0 || i === 12 });
    });
  }
  return { length, steps, usedDemo };
}

/* ---- Synchronisation grille Acid V2 → pistes Dual Acid -------------------------------------
   Donnée canonique : tant que generator.params.linkGrid === true, la grille Acid V2 (S.tracks[acid])
   est la source d'édition (Note +/−, Mut, Gen, Morph, Undo/Redo, import…). Les patterns des pistes
   V3 en sont une projection (hauteurs résolues par pitch()), recopiée à chaque changed() puis
   recompilée EN PLACE (sans reconstruire les moteurs). Le chemin audio legacy Acid reste filtré :
   aucun double déclenchement. linkGrid === false/absent = patterns V3 indépendants, jamais écrasés. */
const V3DUAL_STEP_KEYS = ['on', 'note', 'velocity', 'duration', 'accent', 'slide', 'probability', 'offset', 'ratchet', 'n'];
function v3DualLinkedTracks() {
  return (Array.isArray(S && S.v3tracks) ? S.v3tracks : []).filter(t => t && t.roleId === 'acid' &&
    t.generator && t.generator.id === 'dual-acid' && t.generator.params && t.generator.params.linkGrid === true);
}
function v3DualSamePattern(a, b) {
  if (!a || !b || a.length !== b.length || !Array.isArray(a.steps) || a.steps.length !== b.steps.length) return false;
  return a.steps.every((x, i) => V3DUAL_STEP_KEYS.every(k => x[k] === b.steps[i][k]));
}
/* Source effective du pattern Acid pour les pistes liées. Cycle de vie V2 (engine.js/audio.js) :
   PS.P = copie de S.tracks créée par playState() (startPlay, v4Seek) ; evoBar() la mute à chaque frontière de mesure,
   DANS tickEvents(), donc dans le même scheduleTick que le tick de la mesure. Capturer l'évolué copie PS.P vers S.
   S.v3tracks (persisté) garde toujours la projection de la BASE ; la projection de PS.P n'existe que dans la copie compilée. */
function v3DualAcidSource() {
  const base = S && Array.isArray(S.tracks) ? S.tracks.find(t => t.id === 'acid') : null;
  if (!base) return null;
  const idx = S.tracks.indexOf(base);
  const evolved = playing && PS && PS.P && PS.P.tracks ? PS.P.tracks[idx] : null;
  return { track: evolved || base, evolved: !!evolved, silent: !!(base.mute || (evolved && evolved.off)) };
}
function v3DualEffectiveTracks() {
  const raw = Array.isArray(S.v3tracks) ? S.v3tracks : [];
  const src = v3DualAcidSource();
  if (!src || (!src.evolved && !src.silent)) return raw;
  const proj = src.evolved ? v3DualSourcePattern({ demo: false, track: src.track }) : null;
  const linked = new Set(v3DualLinkedTracks());
  return raw.map(t => {
    if (!linked.has(t)) return t;
    const from = proj || t.pattern;
    return Object.assign({}, t, { pattern: { patternId: t.pattern.patternId, length: from.length,
      steps: from.steps.map(s => src.silent ? Object.assign({}, s, { on: false }) : s) } });
  });
}
function v3DualRuntimeSig() {
  const linked = new Set(v3DualLinkedTracks());
  return JSON.stringify(v3DualEffectiveTracks().filter(t => linked.has(S.v3tracks.find(x => x.trackId === t.trackId)))
    .map(t => [t.trackId, t.pattern.length, t.pattern.steps.map(s => V3DUAL_STEP_KEYS.map(k => s[k]))]));
}
function v3DualRecompile() {
  const m = V3DUAL.manager;
  if (!V3DUAL.ready || !m || !m.current) return false;
  try {
    const tm = GTS3.TrackModel.sanitize(v3DualEffectiveTracks());
    if (!tm.ok) { V3DUAL.dirty = true; return false; }
    m.current.compileTracks(tm.tracks, m.bindings);
    V3DUAL.sig = v3DualRuntimeSig();
    return true;
  } catch (e) { V3DUAL.dirty = true; return false; }
}
/* Appelé entre le tick legacy (qui a déjà appliqué evoBar) et processTick : l'état V3 du tick = l'état V2/MIDI du même tick. */
function v3DualSyncRuntime() {
  if (!V3DUAL.ready || !V3DUAL.manager || !V3DUAL.manager.current) return false;
  if (V3DUAL.sig === v3DualRuntimeSig()) return false;
  return v3DualRecompile();
}
function v3DualSyncGrid() {
  const linked = v3DualLinkedTracks();
  if (!linked.length) return false;
  const src = v3DualSourcePattern({ demo: false });
  let touched = 0;
  linked.forEach(t => {
    if (v3DualSamePattern(t.pattern, src)) return;
    t.pattern = { patternId: t.pattern && t.pattern.patternId ? t.pattern.patternId : t.trackId + ':pattern',
      length: src.length, steps: src.steps.map(s => Object.assign({}, s)) };
    touched++;
  });
  if (touched) v3DualRecompile();
  return touched > 0;
}
const v3DualPreviousChanged = changed;
changed = function () {
  const r = v3DualPreviousChanged.apply(this, arguments);
  try { v3DualSyncGrid(); } catch (e) { V3DUAL.error = e && e.message ? e.message : String(e); }
  return r;
};
function v3DualSetLink(on) {
  (S.v3tracks || []).forEach(t => {
    if (!t || t.roleId !== 'acid' || !t.generator || t.generator.id !== 'dual-acid') return;
    t.generator = Object.assign({}, t.generator, { params: Object.assign({}, t.generator.params, { linkGrid: !!on }) });
  });
  if (on) v3DualSyncGrid();
  changed();
  v3DualRender();
  msg(on ? 'Dual Acid : patterns liés à la grille Acid (édition de la grille audible sur les deux instances).'
         : 'Dual Acid : patterns V3 indépendants de la grille Acid.');
}

/* Évolution (verrou V2.2 conservé, lui-même annoncé) : l'inspecteur doit refléter l'état réel et dire comment sortir. */
const v3DualPreviousRenderInsp = renderInsp;
renderInsp = function () {
  v3DualPreviousRenderInsp.apply(this, arguments);
  if (typeof structLocked === 'function' && structLocked()) {
    const box = $('insp');
    if (box) {
      box.textContent = '';
      box.append(h('p', { class: 'hint', text: 'Lecture avec évolution : la grille montre le pattern évolué, l\'édition (pas, note, Gen, Mut, Morph) est verrouillée. ' +
        'Pour éditer : arrête la lecture, décoche « Muter pendant la lecture », puis relance — ou utilise « Capturer l\'évolué ».' }));
    }
  }
};

function v3DualCreatePair() {
  if (!S) return;
  if (playing) { msg('Arrête la lecture avant de modifier les instances Dual Acid.'); return; }
  const stamp = Date.now().toString(36);
  const pattern = v3DualSourcePattern();
  S.v3instances = Array.isArray(S.v3instances) ? S.v3instances.slice() : [];
  S.v3tracks = Array.isArray(S.v3tracks) ? S.v3tracks.slice() : [];
  ['A', 'B'].forEach((letter, index) => {
    const instanceId = 'acid-' + letter + '-' + stamp;
    const trackId = 'track-' + instanceId;
    const defaults = {};
    defaults['acid.cut'] = index === 0 ? 0.68 : 0.32;
    S.v3instances.push({ instanceId, engineId: 'gts-synth', params: defaults });
    S.v3tracks.push({
      trackId, instrumentId: instanceId, roleId: 'acid', name: 'Acid ' + letter,
      enabled: true,
      generator: { type: 'manual', id: 'dual-acid', params: { linkGrid: !pattern.usedDemo } },
      pattern: { patternId: trackId + ':pattern', length: pattern.length, steps: pattern.steps.map(s => Object.assign({}, s)) },
      instrument: { family: 'synth', engineId: 'gts-synth', presetId: null, params: {} },
      mixer: { gain: 1, pan: 0, mute: false, solo: false, groupId: null, sends: {} },
      midi: { enabled: false, port: '', channel: 1 }
    });
  });
  V3DUAL.dirty = true;
  changed();
  v3DualRender();
  msg('Deux instances Acid indépendantes ajoutées. Leurs paramètres et patterns sont séparés ; lance la lecture pour les hydrater.');
}

/* Les gestes tactiles peuvent émettre beaucoup d'input events par seconde.
   On conserve la dernière valeur par contrôle et on applique au moteur au plus une fois
   par frame. La persistance n'est déclenchée qu'au change (relâchement du contrôle). */
function v3DualCancelPending() {
  /* Le compteur protège aussi contre un callback déjà mis en file ou un cancel
     indisponible : un callback d'une génération antérieure devient inerte. */
  V3DUAL.generation++;
  if (V3DUAL.frame) {
    if (V3DUAL.frameKind === 'raf' && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(V3DUAL.frame);
    else if (V3DUAL.frameKind === 'timeout') clearTimeout(V3DUAL.frame);
  }
  V3DUAL.frame = 0;
  V3DUAL.frameKind = null;
  V3DUAL.pending.clear();
}

function v3DualQueueParam(instanceId, key, value, kind) {
  const token = instanceId + '|' + (kind || 'param') + '|' + key;
  V3DUAL.pending.set(token, { instanceId, key, value, kind: kind || 'param' });
  if (V3DUAL.frame) return;
  const generation = V3DUAL.generation;
  const flush = () => {
    if (generation !== V3DUAL.generation) return;
    V3DUAL.frame = 0;
    V3DUAL.frameKind = null;
    v3DualFlushPending();
  };
  if (typeof requestAnimationFrame === 'function') {
    V3DUAL.frameKind = 'raf';
    V3DUAL.frame = requestAnimationFrame(flush);
  } else {
    V3DUAL.frameKind = 'timeout';
    V3DUAL.frame = setTimeout(flush, 16);
  }
}

function v3DualFlushPending() {
  if (!V3DUAL.pending.size) return;
  const batch = Array.from(V3DUAL.pending.values());
  V3DUAL.pending.clear();
  if (!V3DUAL.ready || !V3DUAL.manager) return;
  batch.forEach(item => {
    if (item.kind === 'gain') V3DUAL.manager.setGain(item.instanceId, item.value);
    else V3DUAL.manager.setParam(item.instanceId, item.key, item.value);
  });
}

function v3DualUpdate(instanceId, key, value) {
  const instance = (S.v3instances || []).find(x => x.instanceId === instanceId);
  if (!instance) return;
  const schema = GTS3.synth.BYID[key];
  if (!schema || !Number.isFinite(Number(value))) return;
  const v = Math.max(schema.min, Math.min(schema.max, Number(value)));
  instance.params = Object.assign({}, instance.params, { [key]: v });
  v3DualQueueParam(instanceId, key, v, 'param');
}

function v3DualCommit(instanceId, key, value) {
  v3DualUpdate(instanceId, key, value);
  v3DualFlushPending();
  changed();
}

function v3DualUpdateMix(instanceId, key, value) {
  const track = (S.v3tracks || []).find(x => x.instrumentId === instanceId);
  if (!track) return;
  if (key === 'mute') {
    track.mixer.mute = !!value;
    if (V3DUAL.ready && V3DUAL.manager) V3DUAL.manager.setMute(instanceId, !!value);
    changed();
  } else {
    track.mixer.gain = Math.max(0, Math.min(4, Number(value) || 0));
    v3DualQueueParam(instanceId, 'gain', track.mixer.gain, 'gain');
  }
}

function v3DualCommitMix(instanceId, key, value) {
  v3DualUpdateMix(instanceId, key, value);
  v3DualFlushPending();
  changed();
}

function v3DualRender() {
  const box = V3DUAL.panel;
  if (!box || !S) return;
  box.textContent = '';
  const rows = [];
  const tracks = Array.isArray(S.v3tracks) ? S.v3tracks : [];
  const instances = Array.isArray(S.v3instances) ? S.v3instances : [];
  tracks.forEach(track => {
    const instance = instances.find(x => x.instanceId === track.instrumentId);
    if (!instance || track.roleId !== 'acid') return;
    const schemaCut = GTS3.synth.BYID['acid.cut'];
    const schemaRes = GTS3.synth.BYID['acid.res'];
    const cut = instance.params['acid.cut'] === undefined ? schemaCut.def : instance.params['acid.cut'];
    const res = instance.params['acid.res'] === undefined ? schemaRes.def : instance.params['acid.res'];
    const gain = track.mixer && track.mixer.gain !== undefined ? track.mixer.gain : 1;
    const mute = !!(track.mixer && track.mixer.mute);
    const field = (label, input) => h('label', { class: 'f' }, h('span', { class: 'lbl', text: label }), input);
    const cutInput = h('input', { type: 'range', min: schemaCut.min, max: schemaCut.max, step: 'any', value: cut, 'aria-label': track.name + ' cutoff', oninput: e => v3DualUpdate(instance.instanceId, 'acid.cut', e.target.value), onchange: e => v3DualCommit(instance.instanceId, 'acid.cut', e.target.value) });
    const resInput = h('input', { type: 'range', min: schemaRes.min, max: schemaRes.max, step: 'any', value: res, 'aria-label': track.name + ' resonance', oninput: e => v3DualUpdate(instance.instanceId, 'acid.res', e.target.value), onchange: e => v3DualCommit(instance.instanceId, 'acid.res', e.target.value) });
    const gainInput = h('input', { type: 'range', min: 0, max: 4, step: '0.01', value: gain, 'aria-label': track.name + ' gain', oninput: e => v3DualUpdateMix(instance.instanceId, 'gain', e.target.value), onchange: e => v3DualCommitMix(instance.instanceId, 'gain', e.target.value) });
    const muteInput = h('input', { type: 'checkbox', checked: mute ? '' : null, 'aria-label': track.name + ' mute', onchange: e => v3DualUpdateMix(instance.instanceId, 'mute', e.target.checked) });
    rows.push(h('div', { class: 'row', style: 'align-items:end;gap:12px;flex-wrap:wrap' },
      h('strong', { text: track.name }),
      field('Cutoff', cutInput), field('Résonance', resInput), field('Gain', gainInput),
      h('label', { class: 'chk' }, muteInput, ' Mute'),
      h('span', { class: 'v3tag', text: V3DUAL.ready && V3DUAL.manager.get(instance.instanceId) ? 'READY' : 'À hydrater' })
    ));
  });
  box.append(
    h('h2', {}, 'Dual Acid runtime ', h('span', { class: 'v3tag', text: 'instances V3 indépendantes' })),
    h('p', { class: 'hint', text: 'Chaque piste V3 possède son propre moteur, ses paramètres, son pattern et son gain. Les autres pistes continuent sur le chemin historique.' }),
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', text: 'Créer deux Acid indépendants', disabled: !!playing, onclick: v3DualCreatePair }),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', id: 'v3dualLink', 'aria-label': 'Patterns liés à la grille Acid', checked: (tracks.some(t => t.generator && t.generator.id === 'dual-acid') && tracks.filter(t => t.generator && t.generator.id === 'dual-acid').every(t => t.generator.params && t.generator.params.linkGrid === true)) ? '' : null, disabled: tracks.some(t => t.generator && t.generator.id === 'dual-acid') ? null : '', onchange: e => v3DualSetLink(e.target.checked) }), ' Patterns liés à la grille Acid'),
      h('span', { class: 'v3tag', text: instances.length + ' instance(s) persistée(s) · ' + (V3DUAL.ready ? 'runtime prêt' : 'runtime non hydraté') })
    ),
    ...rows
  );
}

function v3DualInit() {
  const box = document.createElement('section');
  box.className = 'panel'; box.id = 'v3dualacid';
  const after = document.getElementById('i5panel') || document.getElementById('v3panel');
  if (after && after.parentNode) after.after(box); else document.body.append(box);
  V3DUAL.panel = box;
  v3DualRender();
  const evo = document.getElementById('evoOn');
  if (evo) evo.addEventListener('change', () => {
    if (typeof msg !== 'function') return;
    if (playing && PS && PS.P) msg('Évolution : le verrou d\'édition reste actif jusqu\'à l\'arrêt de la lecture. Arrête puis relance pour éditer la grille' + (evo.checked ? '' : ' (« Muter pendant la lecture » est décoché).'));
    else if (playing) msg(evo.checked ? 'Évolution activée : prise en compte au prochain démarrage (l\'édition est verrouillée dès lors).' : 'Évolution désactivée.');
  });
}
setTimeout(v3DualInit, 0);
