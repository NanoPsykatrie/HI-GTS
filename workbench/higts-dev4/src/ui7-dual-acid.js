/* HI-GTS P0/P1 — intégration runtime Dual Acid dans le scheduler historique.
   Les pistes V3 Acid revendiquées sont jouées par leurs instances propres.
   Les autres rôles restent sur le chemin V2/GTS Synth existant. */
const V3DUAL = { manager: null, dirty: true, ready: false, panel: null, error: null, pending: new Map(), frame: 0, previewWinners: new Set(), previewLast: {}, appliedMute: new Map() };

/* P0-D1 — isolation V2 / MIDI13.
   Les pistes canoniques acid_1 / acid_2 (et leurs instances) ne sont exécutées que si le mode explicite
   du projet est MIDI13 (S.midi13.mode === 'midi13', cf. P0-A). En mode V2 elles restent dans S.v3tracks /
   S.v3instances (sauvegardées, jamais supprimées) mais ne sont pas hydratées : aucun moteur, aucun trigger.
   Le Dual Acid historique (rôle 'acid') n'est pas concerné. */
const V3DUAL_CANONICAL_ACID = ['acid_1', 'acid_2'];
function v3DualMode() { return S && S.midi13 && S.midi13.mode === 'midi13' ? 'midi13' : 'v2'; }
function v3DualRuntimeTracks() {
  const tracks = S && Array.isArray(S.v3tracks) ? S.v3tracks : [];
  return v3DualMode() === 'midi13' ? tracks : tracks.filter(t => !(t && V3DUAL_CANONICAL_ACID.includes(t.roleId)));
}
function v3DualHasEligibleBinding() {
  const ids = new Set((S && Array.isArray(S.v3instances) ? S.v3instances : []).map(i => i && i.instanceId));
  return v3DualRuntimeTracks().some(t => t && ids.has(t.instrumentId));
}
function v3DualPanic() {
  try {
    const registry = V3DUAL.manager && V3DUAL.manager.current && V3DUAL.manager.current.registry;
    if (registry) registry.allNotesOff();
  } catch (e) { /* le runtime est de toute façon retiré par la ré-hydratation */ }
}
/* Appelé par le sélecteur de mode (ui5) : ferme les notes, puis neutralise (V2) ou reconstruit (MIDI13) le runtime. */
function v3DualOnModeChange() {
  v3DualPanic();
  V3DUAL.dirty = true;
  if (ac && V3DUAL.manager) v3DualHydrate();
  v3DualRender();
}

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
  const instances = Array.isArray(S.v3instances) ? S.v3instances : [];
  const tracks = v3DualRuntimeTracks();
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
    if (result.ok) V3DUAL.modeKey = v3DualMode();
    V3DUAL.ready = !!result.ok && !!m.current && m.current.hostCount > 0;
    V3DUAL.error = result.ok ? null : result.error;
    if (result.ok) { V3DUAL.appliedMute.clear(); v3DualApplyPreviewFx(); v3DualRender(); }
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
    V3DUAL.manager.claimRoles().some(role => role === 'acid' || role === 'acid_1' || role === 'acid_2'));
}

function v3DualPreviewStatus(instanceId) {
  const host = V3DUAL.ready && V3DUAL.manager ? V3DUAL.manager.get(instanceId) : null;
  const engine = host && host.engine;
  const cutMasked = !!(engine && engine.getPreviewParam('acid.cut') !== undefined);
  const resMasked = !!(engine && engine.getPreviewParam('acid.res') !== undefined);
  return cutMasked || resMasked ? 'Aperçu FX actif — valeur persistante masquée' : 'Valeurs persistantes effectives';
}

function v3DualRefreshPreviewBadges() {
  const box = V3DUAL.panel;
  if (!box) return;
  box.querySelectorAll('[data-preview-status]').forEach(el => {
    el.textContent = v3DualPreviewStatus(el.getAttribute('data-preview-status'));
  });
}

/* H1 : l'exception est locale à un couple (instance, paramètre). Elle reste
   volatile et n'entre jamais dans les descripteurs persistés. */
function v3DualMarkPreviewWinner(instanceId, key) {
  if (key !== 'acid.cut' && key !== 'acid.res') return;
  V3DUAL.previewWinners.add(instanceId + '|' + key);
  const live = V3DUAL.ready && V3DUAL.manager ? V3DUAL.manager.get(instanceId) : null;
  const engine = live && live.engine;
  if (engine && typeof engine.getPreviewParam === 'function' && engine.getPreviewParam(key) !== undefined) {
    engine.clearPreviewParam(key);
  }
}

function v3DualClearPreviewFx() {
  V3DUAL.previewWinners.clear();
  if (V3DUAL.ready && V3DUAL.manager) {
    V3DUAL.manager.list().forEach(host => {
      const live = V3DUAL.manager.get(host.instanceId);
      const engine = live && live.engine;
      if (!engine || typeof engine.getPreviewParam !== 'function' || typeof engine.clearPreviewParam !== 'function') return;
      ['acid.cut', 'acid.res'].forEach(id => { if (engine.getPreviewParam(id) !== undefined) engine.clearPreviewParam(id); });
    });
  }
  v3DualRefreshPreviewBadges();
  return true;
}

function v3DualPurgePreviewWinners(id) {
  Array.from(V3DUAL.previewWinners).forEach(token => {
    if (token.slice(-(id.length + 1)) === '|' + id) V3DUAL.previewWinners.delete(token);
  });
}

/* Un geste explicite sur une macro FX globale réactive cette macro sur toutes
   les instances, y compris celles ayant une exception locale pour ce paramètre. */
function v3DualPreviewGesture(key) {
  const id = key === 'cut' ? 'acid.cut' : key === 'res' ? 'acid.res' : null;
  if (!id) return false;
  v3DualPurgePreviewWinners(id);
  return true;
}

/* Les macros d'écoute sont appliquées au runtime Dual Acid sans modifier les descripteurs persistés. */
function v3DualApplyPreviewFx() {
  if (typeof I5 === 'undefined' || I5.snd !== 'gts') return false;
  if (!V3DUAL.ready || !V3DUAL.manager) return false;
  const patch = {};
  const cut = Number(I5.previewFx.cut), res = Number(I5.previewFx.res);
  if (Number.isFinite(cut)) patch['acid.cut'] = Math.abs(cut - 0.5) < 1e-8 ? null : cut;
  if (Number.isFinite(res)) patch['acid.res'] = Math.abs(res - 0.55) < 1e-8 ? null : res;
  // Retour au neutre : la macro n'a plus d'overlay ni d'exception locale.
  // Un changement de valeur de macro (dernier geste gagnant, même hors geste
  // explicite) lève aussi les exceptions de ce paramètre ; une simple
  // resynchronisation à valeur inchangée les conserve.
  Object.keys(patch).forEach(id => {
    const changed = Object.prototype.hasOwnProperty.call(V3DUAL.previewLast, id) && V3DUAL.previewLast[id] !== patch[id];
    if (patch[id] === null || changed) v3DualPurgePreviewWinners(id);
    V3DUAL.previewLast[id] = patch[id];
  });
  V3DUAL.manager.list().forEach(host => {
    const live = V3DUAL.manager.get(host.instanceId);
    const engine = live && live.engine;
    if (!engine || typeof engine.setPreviewParam !== 'function') return;
    const localPatch = {};
    Object.keys(patch).forEach(id => {
      if (!V3DUAL.previewWinners.has(host.instanceId + '|' + id)) localPatch[id] = patch[id];
    });
    if (!Object.keys(localPatch).length) return;
    if (typeof engine.setPreviewParams === 'function') { engine.setPreviewParams(localPatch); return; }
    Object.keys(localPatch).forEach(id => {
      const current = engine.getPreviewParam(id), wanted = localPatch[id];
      if (wanted === null) { if (current !== undefined) engine.clearPreviewParam(id); }
      else if (current !== wanted) engine.setPreviewParam(id, wanted);
    });
  });
  // L'état « masqué par aperçu » est une propriété visible des commandes Dual.
  v3DualRefreshPreviewBadges();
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
    const audioOnly = Array.isArray(events) ? events.filter(e => e.id !== 'acid' && e.roleId !== 'acid_1' && e.roleId !== 'acid_2') : events;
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
  if (V3DUAL.modeKey !== undefined && V3DUAL.modeKey !== v3DualMode()) { v3DualPanic(); V3DUAL.dirty = true; } // bascule de mode sans passer par le sélecteur (import, undo)
  if (V3DUAL.dirty || (!V3DUAL.ready && v3DualHasEligibleBinding())) v3DualHydrate();
  const useV3 = v3DualHasAcid();
  if (!useV3) return v3DualPreviousScheduleTick(tk, t0);

/* P1-D2 : réconcilie l'état audio des instances à partir des pistes canoniques vivantes.
   Le MIDI relit déjà ces états à chaque tick ; compileTracks est un snapshot et ne doit pas
   devenir un second scheduler. anySolo est calculé sur les 13 pistes, pas sur les seuls Acid. */
function v3DualSyncTrackState() {
  if (!V3DUAL.ready || !V3DUAL.manager || !V3DUAL.manager.current || !S ||
      !Array.isArray(S.v3tracks) || v3DualMode() !== 'midi13') return false;
  const roles = new Set(GTS3.TrackModel.CANONICAL_ROLES);
  const tracks = S.v3tracks.filter(track => track && roles.has(track.roleId));
  const anySolo = S.v3tracks.some(track => track && track.mixer && track.mixer.solo);
  V3DUAL.manager.list().forEach(summary => {
    const track = tracks.find(item => item.trackId === summary.trackId &&
      item.instrumentId === summary.instanceId);
    if (!track) return;
    const active = track.enabled !== false &&
      !(track.mixer && track.mixer.mute) &&
      (!anySolo || !!(track.mixer && track.mixer.solo));
    const muted = !active;
    if (V3DUAL.appliedMute.get(summary.instanceId) === muted) return;
    if (V3DUAL.manager.setMute(summary.instanceId, muted)) {
      V3DUAL.appliedMute.set(summary.instanceId, muted);
    }
  });
  return true;
}

  const runCombinedTick = () => {
    const legacyAudioIsolated = v3DualRunLegacyWithoutAcidAudio(() => {
      v3DualPreviousScheduleTick(tk, t0);
    });
    if (!legacyAudioIsolated) {
      V3DUAL.error = 'Impossible d’isoler le traitement audio legacy ; fallback V2 pour ce tick.';
      if (typeof msg === 'function') msg('Dual Acid suspendu : runtime audio legacy indisponible ; retour au scheduler V2.');
      return v3DualPreviousScheduleTick(tk, t0);
    }
    v3DualSyncTrackState();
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
};

/* Stop doit aussi couper les voix des instances V3. Le transport V2 arrête son timer,
   mais ne connaît pas ces moteurs indépendants : on leur envoie donc un panic ciblé. */
const v3DualPreviousStopPlay = stopPlay;
stopPlay = function () {
  v3DualPreviousStopPlay();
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
      if (result) { V3DUAL.previewWinners.clear(); V3DUAL.dirty = true; if (ac) v3DualHydrate(); v3DualRender(); }
      return result;
    };
  }
  if (typeof restoreState === 'function') {
    const previous = restoreState;
    restoreState = function () {
      const result = previous.apply(this, arguments);
      V3DUAL.previewWinners.clear();
      V3DUAL.dirty = true;
      if (ac) v3DualHydrate();
      v3DualRender();
      return result;
    };
  }
}, 0);

function v3DualSourcePattern() {
  const source = S && Array.isArray(S.tracks) ? S.tracks.find(t => t.id === 'acid') : null;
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
  if (!steps.some(s => s.on)) {
    /* Pattern de démonstration déterministe si la piste Acid historique est vide. */
    [[0,45],[4,48],[7,52],[10,43],[12,45],[15,48]].forEach(([i,n]) => {
      if (i < steps.length) steps[i] = Object.assign({}, steps[i], { on: true, note: n, velocity: 100, duration: 1, accent: i === 0 || i === 12 });
    });
  }
  return { length, steps };
}

function v3DualCreatePair() {
  if (!S) return;
  if (playing) { msg('Arrête la lecture avant de modifier les instances Dual Acid.'); return; }
  const canonical = ['acid_1', 'acid_2'].map(role => (S.v3tracks || []).find(track => track && track.roleId === role));
  if (canonical.every(Boolean)) {
    S.v3instances = Array.isArray(S.v3instances) ? S.v3instances.slice() : [];
    canonical.forEach((track, index) => {
      const instanceId = track.instrumentId;
      const existing = S.v3instances.find(instance => instance.instanceId === instanceId);
      if (existing && existing.engineId !== 'gts-synth') throw new Error('Moteur non compatible pour ' + track.roleId);
      if (!existing) {
        const params = { 'acid.cut': index === 0 ? 0.68 : 0.32 };
        S.v3instances.push({ instanceId, engineId: 'gts-synth', params });
      }
      track.instrument = Object.assign({}, track.instrument || {}, { family: 'synth', engineId: 'gts-synth' });
    });
    V3DUAL.dirty = true;
    changed();
    v3DualRender();
    msg('ACID 1 et ACID 2 canoniques reliés à deux instances indépendantes. Lance la lecture pour les hydrater.');
    return;
  }
  if (canonical.some(Boolean)) { msg('Les deux pistes canoniques ACID 1 et ACID 2 doivent être présentes avant leur liaison.'); return; }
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
      generator: { type: 'manual', id: 'dual-acid', params: {} },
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
function v3DualQueueParam(instanceId, key, value, kind) {
  const token = instanceId + '|' + (kind || 'param') + '|' + key;
  V3DUAL.pending.set(token, { instanceId, key, value, kind: kind || 'param' });
  if (V3DUAL.frame) return;
  const flush = () => { V3DUAL.frame = 0; v3DualFlushPending(); };
  V3DUAL.frame = typeof requestAnimationFrame === 'function'
    ? requestAnimationFrame(flush) : setTimeout(flush, 16);
}

function v3DualFlushPending() {
  if (!V3DUAL.pending.size) return;
  const batch = Array.from(V3DUAL.pending.values());
  V3DUAL.pending.clear();
  if (!V3DUAL.ready || !V3DUAL.manager) return;
  batch.forEach(item => {
    if (item.kind === 'gain') V3DUAL.manager.setGain(item.instanceId, item.value);
    else {
      const applied = V3DUAL.manager.setParam(item.instanceId, item.key, item.value);
      if (applied !== false) v3DualMarkPreviewWinner(item.instanceId, item.key);
    }
  });
  v3DualRefreshPreviewBadges();
}

function v3DualUpdate(instanceId, key, value) {
  const instance = (S.v3instances || []).find(x => x.instanceId === instanceId);
  if (!instance) return;
  const schema = GTS3.synth.BYID[key];
  if (!schema || !Number.isFinite(Number(value))) return;
  const v = Math.max(schema.min, Math.min(schema.max, Number(value)));
  instance.params = Object.assign({}, instance.params, { [key]: v });
  if (key === 'acid.cut' || key === 'acid.res') v3DualMarkPreviewWinner(instanceId, key);
  v3DualQueueParam(instanceId, key, v, 'param');
  v3DualRefreshPreviewBadges();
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
    if (V3DUAL.ready && V3DUAL.manager) {
      V3DUAL.manager.setMute(instanceId, !!value);
      V3DUAL.appliedMute.set(instanceId, !!value);
    }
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
    if (!instance || !['acid', 'acid_1', 'acid_2'].includes(track.roleId)) return;
    const schemaCut = GTS3.synth.BYID['acid.cut'];
    const schemaRes = GTS3.synth.BYID['acid.res'];
    const cut = instance.params['acid.cut'] === undefined ? schemaCut.def : instance.params['acid.cut'];
    const res = instance.params['acid.res'] === undefined ? schemaRes.def : instance.params['acid.res'];
    const gain = track.mixer && track.mixer.gain !== undefined ? track.mixer.gain : 1;
    const mute = !!(track.mixer && track.mixer.mute);
    const previewStatus = v3DualPreviewStatus(instance.instanceId);
    const field = (label, input) => h('label', { class: 'f' }, h('span', { class: 'lbl', text: label }), input);
    const cutInput = h('input', { type: 'range', min: schemaCut.min, max: schemaCut.max, step: 'any', value: cut, 'aria-label': track.name + ' cutoff', oninput: e => v3DualUpdate(instance.instanceId, 'acid.cut', e.target.value), onchange: e => v3DualCommit(instance.instanceId, 'acid.cut', e.target.value) });
    const resInput = h('input', { type: 'range', min: schemaRes.min, max: schemaRes.max, step: 'any', value: res, 'aria-label': track.name + ' resonance', oninput: e => v3DualUpdate(instance.instanceId, 'acid.res', e.target.value), onchange: e => v3DualCommit(instance.instanceId, 'acid.res', e.target.value) });
    const gainInput = h('input', { type: 'range', min: 0, max: 4, step: '0.01', value: gain, 'aria-label': track.name + ' gain', oninput: e => v3DualUpdateMix(instance.instanceId, 'gain', e.target.value), onchange: e => v3DualCommitMix(instance.instanceId, 'gain', e.target.value) });
    const muteInput = h('input', { type: 'checkbox', checked: mute ? '' : null, 'aria-label': track.name + ' mute', onchange: e => v3DualUpdateMix(instance.instanceId, 'mute', e.target.checked) });
    rows.push(h('div', { class: 'row', style: 'align-items:end;gap:12px;flex-wrap:wrap' },
      h('strong', { text: track.name }),
      field('Cutoff', cutInput), field('Résonance', resInput), field('Gain', gainInput),
      h('label', { class: 'chk' }, muteInput, ' Mute'),
      h('span', { class: 'v3tag', 'data-preview-status': instance.instanceId, 'data-v3-preview-badge': instance.instanceId, text: previewStatus }),
      h('span', { class: 'v3tag', text: V3DUAL.ready && V3DUAL.manager.get(instance.instanceId) ? 'READY' : 'À hydrater' })
    ));
  });
  box.append(
    h('h2', {}, 'Dual Acid runtime ', h('span', { class: 'v3tag', text: 'instances V3 indépendantes' })),
    h('p', { class: 'hint', text: 'Chaque piste V3 possède son propre moteur, ses paramètres, son pattern et son gain. Les autres pistes continuent sur le chemin historique.' }),
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', text: 'Créer / lier les deux Acid indépendants', disabled: !!playing, onclick: v3DualCreatePair }),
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
}
setTimeout(v3DualInit, 0);
