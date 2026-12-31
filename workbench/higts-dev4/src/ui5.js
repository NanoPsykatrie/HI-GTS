/* ---------- GTS 3.0.0-dev.3 : synthé interne, mode INSTRUMENT (phrases MIDI d'un DAW), skins (interface) ----------
   Fichier NOUVEAU. Le moteur V2 (audio.js) n'est pas modifié : `voice` est ENVELOPPÉE (comme ui4.js enveloppe scheduleTick). Les réglages de son, d'instrument et de skin
   sont des préférences d'ordinateur (localStorage, jamais le projet) : le format de projet V3 est inchangé.
   STATUT : synthé mesuré en rendu hors-ligne ; mode instrument testé avec un FAUX Web MIDI. Rien n'a été écouté ni essayé avec un vrai DAW (niveaux S/mesure, pas C/M). */
const I5 = { snd: 'gts', eng: null, registry: null, runtime: null, params: {}, previewFx: { cut: 0.5, res: 0.55, dly: 0.25, vol: 0.8 }, previewMaster: null, previewVol: null, inst: null, learn: null, log: [], tab: 'kick', meterOk: false };
const I5_SKIN_KEY = 'gts3-skin', I5_SND_KEY = 'gts3-sound', I5_INST_KEY = 'gts3-inst';
const i5Load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const i5Store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };

/* ---------------- skins : variables CSS + quelques retouches de forme ---------------- */
const I5_SKINS = {
  atelier: { name: 'Atelier (par défaut)', vars: null, css: '' },
  freeparty: { name: 'Free Party', vars: '--bg:#08090a;--panel:#111315;--panel2:#191c1f;--cell:#202428;--cell2:#2a2f34;--line:#2e3a22;--fg:#eaffd0;--mute:#8aa070;--accent:#b6ff00;--accent-ink:#0a1200;--on-ink:#0a1200;--t-kick:#ff3b8b;--t-clap:#ffe600;--t-hat:#00f0ff;--t-perc:#c77dff;--t-acid:#b6ff00;--t-lead:#ff7a00;--display:"Arial Narrow",Impact,sans-serif;color-scheme:dark', css: 'h1,.tn{text-transform:uppercase;letter-spacing:.14em}.panel{border-radius:0;border-color:var(--line);box-shadow:inset 0 0 0 1px #000}.btn{border-radius:0}' },
  darkpsy: { name: 'Darkpsy', vars: '--bg:#0b0820;--panel:#140f33;--panel2:#1c1646;--cell:#251d58;--cell2:#31276f;--line:#3a2f86;--fg:#e8e4ff;--mute:#9a92d6;--accent:#4af2c2;--accent-ink:#021a14;--on-ink:#021a14;--t-kick:#ff5ea8;--t-clap:#ffd166;--t-hat:#4af2c2;--t-perc:#b79cff;--t-acid:#9dff5e;--t-lead:#ff8be8;color-scheme:dark', css: 'body{background:radial-gradient(1200px 600px at 20% -10%,#241a66 0,transparent 60%),var(--bg)}.panel{border-radius:10px}.btn{border-radius:8px}' },
  industriel: { name: 'Industriel', vars: '--bg:#161412;--panel:#221f1c;--panel2:#2b2723;--cell:#332e29;--cell2:#3d3731;--line:#4a423a;--fg:#e6dfd5;--mute:#a1968a;--accent:#e0701a;--accent-ink:#1a0c02;--on-ink:#1a0c02;--t-kick:#e0701a;--t-clap:#d8b04a;--t-hat:#8fb5a8;--t-perc:#b08fb0;--t-acid:#a8c04a;--t-lead:#d86a6a;--display:"Courier New",monospace;color-scheme:dark', css: '.panel{border-radius:0;border-width:2px}.btn{border-radius:0;font-family:var(--display)}h1,h2,.lbl,.tn{font-family:var(--display)}' },
  labo: { name: 'Labo (clair, façade de machine)', vars: '--bg:#cfcbbd;--panel:#ddd9ca;--panel2:#d2cebf;--cell:#c4c0b0;--cell2:#b9b5a5;--line:#9d998a;--fg:#1d1c19;--mute:#5e5b52;--accent:#d8281e;--accent-ink:#fff;--on-ink:#fff;--t-kick:#c4361a;--t-clap:#9a7000;--t-hat:#0b7a70;--t-perc:#5b3fb0;--t-acid:#4f7800;--t-lead:#b42868;color-scheme:light', css: '.panel{border-radius:4px;box-shadow:0 1px 0 #fff8 inset,0 2px 0 #0002}' },
  lcd: { name: 'LCD vert', vars: '--bg:#0a140a;--panel:#0f1e0f;--panel2:#142614;--cell:#1a301a;--cell2:#214021;--line:#2f5a2f;--fg:#b8f58a;--mute:#6fa254;--accent:#d4ff5a;--accent-ink:#0a1a00;--on-ink:#0a1a00;--t-kick:#d4ff5a;--t-clap:#b8f58a;--t-hat:#8fe6a8;--t-perc:#a8d870;--t-acid:#e6ff7a;--t-lead:#9ad06a;--display:"Courier New",monospace;--body:"Courier New",monospace;color-scheme:dark', css: '.panel{border-radius:2px}.btn{border-radius:0}body{letter-spacing:.02em}' }
};
function i5Skin(id) {
  if (!I5_SKINS[id]) id = 'atelier';
  let st = document.getElementById('i5skin'); if (!st) { st = document.createElement('style'); st.id = 'i5skin'; document.head.append(st); }
  const s = I5_SKINS[id];
  st.textContent = s.vars ? ':root[data-skin="' + id + '"]{' + s.vars + '}' + s.css.replace(/(^|\})([^{}]+)\{/g, (m, a, sel) => a + sel.split(',').map(x => ':root[data-skin="' + id + '"] ' + x.trim()).join(',') + '{') : '';
  if (id === 'atelier') document.documentElement.removeAttribute('data-skin'); else document.documentElement.setAttribute('data-skin', id);
  i5Store(I5_SKIN_KEY, id);
}

/* Réconcilie toute mutation persistante du moteur GTS (potard, CC, appel externe,
   reset ou import) avec les préférences locales. Le wrapper n'est posé que sur I5.eng,
   jamais sur les moteurs Dual Acid indépendants. */
function i5ReconcileGtsMutation(before, after) {
  let changedAny = false;
  Object.keys(after).forEach(id => {
    if (before[id] === after[id]) return;
    I5.params[id] = after[id]; changedAny = true; i5PaintAcidKnob(id);
  });
  if (changedAny) i5Store(I5_SND_KEY, { snd: I5.snd, params: I5.params });
}
function i5ObserveGtsEngine(engine) {
  if (!engine || engine.__i5Observed) return;
  const setParam = engine.setParam.bind(engine), cc = engine.cc.bind(engine);
  engine.setParam = (id, value, when) => {
    const before = engine.getParams(), result = setParam(id, value, when);
    if (result) {
      i5ReconcileGtsMutation(before, engine.getParams());
      if (id === 'acid.cut' || id === 'acid.res' || id === 'lead.dly') i5LinkAcidFxFromSynth(id, engine.getParam(id));
    }
    return result;
  };
  engine.cc = (target, num, value) => {
    const before = engine.getParams(), result = cc(target, num, value);
    if (result) {
      i5ReconcileGtsMutation(before, engine.getParams());
      if (num !== 1) {
        let key = Object.keys(engine.ccMap || {}).find(k => engine.ccMap[k] === num);
        if (target === 'drums') { target = 'master'; if (key === 'level') key = 'vol'; }
        const id = key ? target + '.' + key : '';
        if (id === 'acid.cut' || id === 'acid.res' || id === 'lead.dly') i5LinkAcidFxFromSynth(id, engine.getParam(id));
      }
    }
    return result;
  };
  Object.defineProperty(engine, '__i5Observed', { value: true });
}

/* ---------------- moteur son : création paresseuse, enveloppe de `voice` ---------------- */
const I5D = { late: 0, maxLateMs: 0, events: 0, cpuAvg: null, cpuPeak: null, underrun: null };
function i5Diag() {                                                                      // diagnostic réel de la machine : charge CPU audio (renderCapacity, Chrome 126+), retard d'ordonnancement, latences
  const r = [];
  if (ac) r.push('tampon ' + (ac.baseLatency * 1000).toFixed(0) + ' ms · sortie ' + (ac.outputLatency ? (ac.outputLatency * 1000).toFixed(0) + ' ms' : 'n/d') + ' · ' + ac.sampleRate + ' Hz');
  r.push(I5D.cpuAvg === null ? 'charge audio : n/d (renderCapacity absent)' : 'charge audio moy ' + (I5D.cpuAvg * 100).toFixed(0) + ' % · pic ' + (I5D.cpuPeak * 100).toFixed(0) + ' % · coupures ' + (I5D.underrun * 100).toFixed(1) + ' %');
  r.push('notes envoyées en retard : ' + I5D.late + ' / ' + I5D.events + (I5D.late ? ' (retard max ' + I5D.maxLateMs.toFixed(0) + ' ms)' : ''));
  return r.join('  |  ');
}
function i5EnsurePreviewBus() {
  if (!ac) initAudio();
  if (!I5.previewMaster) {
    I5.previewMaster = ac.createGain();
    I5.previewMaster.gain.value = I5.previewFx.vol;
    I5.previewVol = Number(I5.previewFx.vol);
    I5.previewMaster.connect(ac.destination);
  }
  return I5.previewMaster;
}
function i5Engine() {
  if (!ac) initAudio();
  if (!I5.eng) { I5.eng = GTS3.synth.create(ac, { params: I5.params, ccMap: I5.inst.ccMap }); i5ObserveGtsEngine(I5.eng); I5.eng.out.connect(i5EnsurePreviewBus()); i5ApplyPreviewVolume(); i5ApplyPreviewOverlays();
    try { if (ac.renderCapacity) { ac.renderCapacity.addEventListener('update', e => { I5D.cpuAvg = e.averageLoad; I5D.cpuPeak = e.peakLoad; I5D.underrun = e.underrunRatio; }); ac.renderCapacity.start({ updateInterval: 1 }); } } catch (e) { } }
  if (!I5.registry || !I5.runtime) {
    I5.registry = GTS3.createInstrumentRegistry();
    I5.canonicalInstrumentIds = new Set();
    GTS3.v2.trackIds().forEach(role => I5.registry.register({
      instrumentId: 'legacy-instrument:' + role,
      trackId: 'legacy-track:' + role,
      roles: role,
      audio: I5.eng
    }));
    I5.runtime = GTS3.createInstrumentRuntime({ registry: I5.registry });
  }
  return I5.eng;
}
/* Destination audio de chaque rôle canonique MIDI13 dans le moteur GTS (ids hérités de synth3.trigger).
   Fonction pure : elle sert à la fois à l'adaptateur et aux tests, pour distinguer un appel de fonction
   d'une destination effectivement sélectionnée. Rôle inconnu => null (jamais de pass-through silencieux). */
const I5_MIDI13_DEST = Object.freeze({
  kick: { id: 'kick', n: 0 }, bass: { id: 'acid', n: 0 }, snare: { id: 'perc', n: 0 }, clap: { id: 'clap', n: 0 },
  closed_hat: { id: 'hat', n: 0 }, open_hat: { id: 'hat', n: 1 }, shaker: { id: 'perc', n: 0 }, cymbals: { id: 'perc', n: 0 },
  percussion: { id: 'perc', n: 0 }, acid_1: { id: 'acid', n: 0 }, acid_2: { id: 'acid', n: 0 }, lead_1: { id: 'lead', n: 0 }, lead_2: { id: 'lead', n: 0 }
});
function i5Midi13Destination(roleId) {
  return Object.prototype.hasOwnProperty.call(I5_MIDI13_DEST, roleId) ? I5_MIDI13_DEST[roleId] : null;
}
function i5SyncMidi13Registry() {
  if (!I5.registry || !I5.eng || !Array.isArray(S.v3tracks)) return;
  const roles = new Set(GTS3.TrackModel.CANONICAL_ROLES);
  S.v3tracks.filter(track => track && roles.has(track.roleId)).forEach(track => {
    if (I5.canonicalInstrumentIds.has(track.instrumentId)) return;
    I5.registry.register({
      instrumentId: track.instrumentId,
      trackId: track.trackId,
      roles: [track.roleId],
      audio: {
        /* Renvoie la destination réellement choisie, ou { rejected: true } si le moteur est absent / le rôle sans destination :
           le registre ne compte alors pas l'événement comme routé. */
        trigger: (event, when, stepDuration) => {
          /* P1-D3 fail-closed : ACID 1/2 ne doivent JAMAIS retomber sur la voix Acid
             partagée du synthé legacy si leur runtime indépendant échoue à l'hydratation.
             En fonctionnement normal ui7-dual-acid intercepte ces événements avant ce registre.
             Si l'interception/runtime indépendant n'est pas prêt, on rejette plutôt que partager. */
          if (event && (event.roleId === 'acid_1' || event.roleId === 'acid_2')) {
            return { rejected: true, reason: 'canonical-acid-requires-independent-runtime', roleId: event.roleId };
          }
          const dest = i5Midi13Destination(event.roleId);
          if (!dest || !I5.eng) return { rejected: true, roleId: event.roleId };
          const legacy = Object.assign({}, event, { id: dest.id, n: dest.id === 'hat' ? dest.n : event.n });
          I5.eng.trigger(legacy, when, stepDuration);
          return { engineId: dest.id, n: legacy.n, roleId: event.roleId };
        }
      }
    });
    I5.canonicalInstrumentIds.add(track.instrumentId);
  });
}
/* Sortie MIDI des pistes canoniques MIDI13 : chemin DÉDIÉ, indépendant de midiSend() / routes V2.
   Les identifiants canoniques (kick, snare, clap…) recoupent ceux de V2 : on ne passe donc jamais par
   V4.conf.routes[e.id] ni par le port MIDI par défaut. Règles :
   - piste absente ou midi.enabled !== true : aucun message ;
   - port vide, inconnu de la file V4 ou égal au port V2 par défaut : message abandonné, jamais redirigé ;
   - Note-On et Note-Off partent du même port, sur le même canal (1..16 -> statut 0..15). */
let I5_MIDI13_EVENT_SEQ = 0;
function i5Midi13Send(e, when, sd) {
  if (!S.midi13 || S.midi13.mode !== 'midi13') return false;
  if (!ac || typeof V4 === 'undefined' || !V4.q) return false;
  const track = Array.isArray(S.v3tracks) ? S.v3tracks.find(t => t && t.trackId === e.trackId && t.instrumentId === e.instrumentId) : null;
  if (!track || !track.midi || track.midi.enabled !== true) return false;
  const port = track.midi.port;
  if (typeof port !== 'string' || !port || port === '__default__' || !V4.q.ports.has(port)) return false;
  const ms = v4Ms(when), off = ms + e.dur * sd * 1000;
  const ch = clamp(track.midi.channel | 0, 1, 16) - 1, nt = clamp(e.note | 0, 0, 127), vl = clamp(e.vel | 0, 1, 127);
  const meta = { owner: track.trackId, roleId: track.roleId, noteId: 'midi13-' + (++I5_MIDI13_EVENT_SEQ) }; V4.q.push(port, [0x90 | ch, nt, vl], ms, meta); V4.q.push(port, [0x80 | ch, nt, 0], off, meta);
  return true;
}
/* Réconcilie le cycle de vie MIDI13 avec l'état canonique des pistes.
   Un mute/disable/solo ou une modification de route ferme les notes déjà ouvertes
   par cette piste avant que ses prochains événements soient filtrés/routés ailleurs. */
const I5_MIDI13_OWNER_STATE = new Map();
function i5Midi13ReconcileOwners() {
  if (typeof V4 === 'undefined' || !V4.q || typeof V4.q.stopOwner !== 'function' || typeof S === 'undefined' || !S) return;
  const roles = new Set(GTS3.TrackModel.CANONICAL_ROLES);
  const tracks = S.midi13 && S.midi13.mode==='midi13' && Array.isArray(S.v3tracks) ? S.v3tracks.filter(t => t && roles.has(t.roleId)) : [];
  const anySolo = tracks.some(t => t.mixer && t.mixer.solo);
  const live = new Set();
  tracks.forEach(track => {
    const owner = track.trackId;
    live.add(owner);
    const midi = track.midi || {};
    const active = track.enabled !== false && !(track.mixer && track.mixer.mute) &&
      (!anySolo || !!(track.mixer && track.mixer.solo));
    const signature = JSON.stringify([midi.enabled === true, midi.port || '', Number(midi.channel) || 1]);
    const previous = I5_MIDI13_OWNER_STATE.get(owner);
    if (previous && (previous.track !== track || previous.signature !== signature || (previous.active && !active))) V4.q.stopOwner(owner);
    I5_MIDI13_OWNER_STATE.set(owner, { active, signature, track });
  });
  for (const owner of I5_MIDI13_OWNER_STATE.keys()) {
    if (live.has(owner)) continue;
    V4.q.stopOwner(owner);
    I5_MIDI13_OWNER_STATE.delete(owner);
  }
}
// Réconciliation indépendante du transport : mute/solo/disable/route/suppression restent actifs à l'arrêt.
setInterval(i5Midi13ReconcileOwners, 25);

/* Macros « Son de l'écoute » : volume global et overlays instrumentaux appliqués séparément. */
const I5_PREVIEW_IDS = [['acid.cut', 'cut', 0.5], ['acid.res', 'res', 0.55], ['lead.dly', 'dly', 0.25]];
function i5PreviewPatch() {
  const patch = {};
  I5_PREVIEW_IDS.forEach(([id, key, neutral]) => {
    const value = Number(I5.previewFx[key]);
    if (!Number.isFinite(value)) return;
    patch[id] = Math.abs(value - neutral) < 1e-8 ? null : value;
  });
  return patch;
}
function i5ApplyPreviewVolume() {
  if (!ac || I5.snd !== 'gts') return;
  const master = i5EnsurePreviewBus(), value = Number(I5.previewFx.vol);
  if (!Number.isFinite(value) || I5.previewVol === value) return;
  master.gain.value = value;
  I5.previewVol = value;
}
function i5ApplyPreviewOverlays() {
  if (!ac || !I5.eng || I5.snd !== 'gts') return;
  const patch = i5PreviewPatch();
  if (typeof I5.eng.setPreviewParams === 'function') { I5.eng.setPreviewParams(patch); return; }
  I5_PREVIEW_IDS.forEach(([id]) => {
    if (!(id in patch)) return;
    const current = I5.eng.getPreviewParam(id), wanted = patch[id];
    if (wanted === null) { if (current !== undefined) I5.eng.clearPreviewParam(id); }
    else if (current !== wanted) I5.eng.setPreviewParam(id, wanted);
  });
}
// Compatibilité pour les éventuels outils externes qui appelaient l'ancien nom.
function i5ApplyPreviewFx() { i5ApplyPreviewVolume(); i5ApplyPreviewOverlays(); }
const i5PreviousSyncFx = syncFx;
syncFx = function () {
  i5PreviousSyncFx();
  if (I5.snd !== 'gts') return;
  i5ApplyPreviewVolume();
  i5ApplyPreviewOverlays();
  if (typeof v3DualApplyPreviewFx === 'function') v3DualApplyPreviewFx();
};
function i5PaintFxSliders() {
  const src = I5.snd === 'v2' ? fx : I5.previewFx;
  ['cut', 'res', 'dly', 'vol'].forEach(key => {
    const slider = $(key); if (!slider) return;
    slider.value = String(Math.round(Number(src[key]) * 100));
    const readout = $(key + 'V'); if (readout) readout.textContent = slider.value + ' %';
  });
}
/* Neutralisation volatile des overlays : ne touche jamais aux paramètres persistants. */
function i5NeutralizePreviewFx() {
  I5.previewFx.cut = 0.5; I5.previewFx.res = 0.55; I5.previewFx.dly = 0.25; I5.previewFx.vol = 0.8;
  if (I5.previewMaster) I5.previewMaster.gain.value = 0.8;
  I5.previewVol = 0.8;
  if (I5.eng) ['acid.cut', 'acid.res', 'lead.dly'].forEach(id => {
    if (typeof I5.eng.clearPreviewParam === 'function' && I5.eng.getPreviewParam(id) !== undefined) I5.eng.clearPreviewParam(id);
  });
  if (typeof v3DualClearPreviewFx === 'function') v3DualClearPreviewFx();
  i5PaintFxSliders();
}
/* Véritable handler du sélecteur I5.snd : bascule de mode et remet les aperçus
   volatils au neutre sans modifier P, I5.params ni le stockage des paramètres. */
function i5SetSoundMode(mode) {
  I5.snd = mode === 'v2' ? 'v2' : 'gts';
  i5NeutralizePreviewFx();
  i5Store(I5_SND_KEY, { snd: I5.snd, params: I5.params });
  syncFx();
  i5PaintAcidKnob('acid.cut'); i5PaintAcidKnob('acid.res'); i5PaintAcidKnob('lead.dly');
}
const i5Targets = () => { const t = new Set(); if (I5.inst && I5.inst.enabled && I5.inst.takeover) Object.keys(I5.inst.map).forEach(c => { const v = I5.inst.map[c]; if (v === 'drums') ['kick', 'clap', 'hat', 'perc'].forEach(x => t.add(x)); else if (v) t.add(v); }); return t; };
const i5_voice = voice;
voice = function (e, when, sd) {
  if (!internal || !ac) return;
  if (I5.snd !== 'gts') return i5_voice(e, when, sd);
  if (i5Targets().has(e.id)) return;                                         // piste « reprise » par l'entrée MIDI instrument : le séquenceur se tait (MIDI et export continuent)
  I5D.events++; { const late = (ac.currentTime - when) * 1000; if (late > 0) { I5D.late++; if (late > I5D.maxLateMs) I5D.maxLateMs = late; } }
  i5Engine().trigger(e, when, sd);
};

/* Le scheduler live passe désormais par la chaîne V3 identité → pipeline → registre pour GTS Synth.
   Le wrapper historique reste le fallback V2 et les appels voice() hors scheduler. */
const i5_scheduleTick = scheduleTick;
scheduleTick = function (tk, t0) {
  const roles = GTS3.TrackModel ? new Set(GTS3.TrackModel.CANONICAL_ROLES) : null;
  const canonicalTracks = roles && S.midi13 && S.midi13.mode === 'midi13' && Array.isArray(S.v3tracks)
    ? S.v3tracks.filter(t => t && roles.has(t.roleId)) : [];
  // Préserver le runtime V3 historique pour GHI et l'interception Acid legacy.
  // Sans AudioContext, ou sans MIDI13 et sans moteur GTS actif, garder le scheduler historique.
  const audioEnabled = !!(internal && I5.snd === 'gts');
  if (!ac || (!canonicalTracks.length && !audioEnabled)) return i5_scheduleTick(tk, t0);
  const runTick = () => {
    i5Midi13ReconcileOwners();
    const sd = stepSec(S.bpm), when = t0 + swingOff(S, tk) * sd;
    const canonical = canonicalTracks.length > 0;
    const events = canonical
      ? GTS3.TrackModel.eventsAtTick(canonicalTracks, tk, S.seed)
      : tickEvents(S, PS.P, PS.B, tk);
    const audioEvents = audioEnabled ? events.filter(e => !i5Targets().has(e.id)) : [];
    if (audioEvents.length) {
      I5D.events += audioEvents.length;
      const late = (ac.currentTime - when) * 1000;
      if (late > 0) { I5D.late += audioEvents.length; if (late > I5D.maxLateMs) I5D.maxLateMs = late; }
      i5Engine();
      if (canonical) i5SyncMidi13Registry();
      I5.runtime.processEvents(S, audioEvents, tk, when, sd);
    }
    // MIDI13 utilise son dispatcher dédié ; les pistes historiques gardent midiSend().
    events.forEach(e => canonical ? i5Midi13Send(e, when, sd) : midiSend(e, when, sd));
    if (typeof v4Tick === 'function') v4Tick(tk, t0);
    if (PS.P && tk > 0 && tk % 16 === 0) uiDirty = true;
  };
  if (typeof v4WithBpm === 'function') v4WithBpm(runTick); else runTick();
};
const i5_stopPlay = stopPlay;
stopPlay = function () {
  i5_stopPlay();
  if (I5.eng && typeof I5.eng.allNotesOff === 'function') I5.eng.allNotesOff();
};

/* Les deux façades pilotent les mêmes paramètres Acid : Synthé GTS et Son de l'écoute. */
function i5PaintAcidKnob(id) {
  const el = document.querySelector('#i5panel [data-id="' + id + '"]');
  if (el && typeof el._paint === 'function') el._paint();
}
function i5FxControlChanged(key, value) {
  const id = key === 'cut' ? 'acid.cut' : key === 'res' ? 'acid.res' : null;
  if (!id || !Number.isFinite(value)) return;
  I5.params[id] = value;
  if (I5.eng) I5.eng.setParam(id, value);
  i5PaintAcidKnob(id);
  i5Store(I5_SND_KEY, { snd: I5.snd, params: I5.params });
}
function i5LinkAcidFxFromSynth(id, value) {
  if (I5.snd !== 'gts') return;
  const key = id === 'acid.cut' ? 'cut' : id === 'acid.res' ? 'res' : id === 'lead.dly' ? 'dly' : null;
  if (!key) return;
  // A-efface : une écriture persistante gagne la priorité et efface uniquement
  // l'overlay du paramètre concerné ; elle ne transforme jamais le potard en FX.
  const neutral = key === 'cut' ? 0.5 : key === 'res' ? 0.55 : 0.25;
  I5.previewFx[key] = neutral;
  if (I5.eng && typeof I5.eng.clearPreviewParam === 'function') I5.eng.clearPreviewParam(id);
  const slider = $(key), readout = $(key + 'V');
  if (slider) slider.value = String(Math.round(neutral * 100));
  if (readout) readout.textContent = Math.round(neutral * 100) + ' %';
  syncFx();
}

/* ---------------- potards ---------------- */
function i5Fmt(s, v) { const a = Math.abs(v), d = s.unit === 'Hz' || s.unit === 'ct' || s.unit === 'ms' || s.unit === 'pas' ? (s.unit === 'pas' ? 0 : a < 100 ? 1 : 0) : a >= 10 ? 1 : 2; return v.toFixed(d) + (s.unit ? ' ' + s.unit : ''); }
function i5Knob(s) {
  const val = () => (I5.eng ? I5.eng.P[s.id] : (I5.params[s.id] !== undefined ? I5.params[s.id] : s.def));
  const el = h('div', { class: 'i5k', role: 'slider', tabindex: '0', 'aria-label': s.groupName + ' ' + s.label, 'aria-valuemin': s.min, 'aria-valuemax': s.max, 'data-id': s.id });
  const dial = h('div', { class: 'i5d' }), out = h('output', { class: 'i5v' }), lab = h('span', { class: 'i5l', text: s.label });
  el.append(dial, lab, out);
  const paint = () => { const v = val(); el.style.setProperty('--p', GTS3.synth.toNorm(s, v)); el.setAttribute('aria-valuenow', v); out.textContent = i5Fmt(s, v); };
  const set = v => { v = Math.max(s.min, Math.min(s.max, v)); I5.params[s.id] = v; if (I5.eng) I5.eng.setParam(s.id, v); else { i5Store(I5_SND_KEY, { snd: I5.snd, params: I5.params }); if (s.id === 'acid.cut' || s.id === 'acid.res' || s.id === 'lead.dly') i5LinkAcidFxFromSynth(s.id, v); } paint(); };
  const nudge = d => set(GTS3.synth.fromNorm(s, GTS3.synth.toNorm(s, val()) + d));
  let y0 = null, n0 = 0;
  el.addEventListener('pointerdown', e => { y0 = e.clientY; n0 = GTS3.synth.toNorm(s, val()); el.setPointerCapture(e.pointerId); e.preventDefault(); });
  el.addEventListener('pointermove', e => { if (y0 === null) return; set(GTS3.synth.fromNorm(s, n0 + (y0 - e.clientY) / (e.shiftKey ? 600 : 150))); });
  el.addEventListener('pointerup', () => { y0 = null; });
  el.addEventListener('dblclick', () => set(s.def));
  el.addEventListener('wheel', e => { e.preventDefault(); nudge(e.deltaY < 0 ? .02 : -.02); }, { passive: false });
  el.addEventListener('keydown', e => { const k = { ArrowUp: .02, ArrowRight: .02, ArrowDown: -.02, ArrowLeft: -.02, PageUp: .1, PageDown: -.1 }[e.key]; if (k) { e.preventDefault(); nudge(k * (e.shiftKey ? .25 : 1)); } else if (e.key === 'Home') set(s.min); else if (e.key === 'End') set(s.max); });
  el._paint = paint; el._set = set; paint(); return el;
}

/* ---------------- panneau « Synthé GTS » ---------------- */
const I5_CSS = '#i5panel .i5g{display:flex;flex-wrap:wrap;gap:12px 8px;padding:10px 0}#i5panel .i5k{display:grid;justify-items:center;gap:3px;width:78px;cursor:ns-resize;touch-action:none;user-select:none;border-radius:4px}' +
  '#i5panel .i5d{--p:0;width:46px;height:46px;border-radius:50%;background:conic-gradient(from 225deg,var(--accent) calc(var(--p)*270deg),var(--cell2) 0 270deg,transparent 0);position:relative}' +
  '#i5panel .i5k{--p:0}#i5panel .i5d::after{content:"";position:absolute;inset:6px;border-radius:50%;background:var(--panel2);box-shadow:0 0 0 1px var(--line)}' +
  '#i5panel .i5d::before{content:"";position:absolute;left:50%;top:50%;width:2px;height:15px;margin-left:-1px;background:var(--fg);transform-origin:50% 0;transform:rotate(calc(var(--p)*270deg - 135deg + 180deg));z-index:1}' +
  '#i5panel .i5l{font:600 11px var(--display);letter-spacing:.08em;text-transform:uppercase;color:var(--mute);text-align:center;line-height:1.1}#i5panel .i5v{font:11px var(--mono);color:var(--fg)}' +
  '#i5panel .i5tabs{display:flex;flex-wrap:wrap;gap:4px}#i5panel .i5tabs .btn{min-height:28px;padding:2px 9px}#i5panel .i5m{height:8px;background:var(--cell);border:1px solid var(--line);border-radius:2px;overflow:hidden;min-width:120px;flex:1 1 120px}#i5panel .i5m>i{display:block;height:100%;width:0;background:var(--accent)}' +
  '#i5panel pre{white-space:pre-wrap;font-size:11px;margin:6px 0 0;color:var(--mute);max-height:130px;overflow:auto}#i5panel .i5cc{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:6px 10px}#i5panel .i5cc input{width:100%}#i5panel .v3tag{font:600 11px var(--display);letter-spacing:.12em;text-transform:uppercase;color:var(--mute)}';
const I5_GROUPS = ['kick', 'clap', 'hat', 'perc', 'acid', 'lead', 'fx', 'master'];
function i5Panel() {
  const sec = $('i5panel'); if (!sec) return; sec.textContent = '';
  const fld = (label, el) => h('div', { class: 'f' }, h('span', { class: 'lbl', text: label }), el);
  const groups = {}; GTS3.synth.SCHEMA.forEach(s => (groups[s.group] = groups[s.group] || []).push(s));
  const tabs = h('div', { class: 'i5tabs', role: 'tablist' }, I5_GROUPS.map(g => h('button', { class: 'btn sm', type: 'button', role: 'tab', 'aria-pressed': String(I5.tab === g), 'data-tab': g, text: groups[g][0].groupName, onclick: () => { I5.tab = g; i5Panel(); } })));
  const knobs = h('div', { class: 'i5g' }, groups[I5.tab].map(i5Knob));
  const skinSel = h('select', { id: 'i5skin-sel', 'aria-label': 'Skin de l\'interface', onchange: e => i5Skin(e.target.value) }, Object.keys(I5_SKINS).map(k => h('option', { value: k, text: I5_SKINS[k].name, selected: (document.documentElement.getAttribute('data-skin') || 'atelier') === k ? '' : null })));
  const sndSel = h('select', { id: 'i5snd', 'aria-label': 'Moteur son', onchange: e => i5SetSoundMode(e.target.value) }, [['gts', 'GTS Synth (synthèse pure)'], ['v2', 'Simple (V2, comme avant)']].map(([v, t]) => h('option', { value: v, text: t, selected: I5.snd === v ? '' : null })));
  const pad = (txt, fn) => h('button', { class: 'btn sm', type: 'button', text: txt, onclick: () => { if (I5.snd !== 'gts') return; initAudio(); ac.resume(); const e = i5Engine(); fn(e, ac.currentTime + .02); } });
  const ev = o => Object.assign({ vel: 110, dur: 4, n: 0 }, o);
  sec.append(
    h('h2', {}, 'Synthé GTS ', h('span', { class: 'v3tag', text: 'dev.3 · synthèse pure · mesuré hors-ligne, pas écouté' })),
    h('div', { class: 'row' }, fld('Moteur son', sndSel), fld('Skin', skinSel), h('div', { class: 'f grow' }, h('span', { class: 'lbl', text: 'Niveau de sortie' }), h('div', { class: 'i5m' }, h('i', { id: 'i5meter' })))),
    h('div', { class: 'row' }, h('span', { id: 'i5diag', class: 'v3tag', text: '…' }), h('button', { class: 'btn sm', type: 'button', text: 'Remettre à zéro', onclick: () => { I5D.late = 0; I5D.maxLateMs = 0; I5D.events = 0; } })),
    h('div', { class: 'row', style: 'margin-top:8px' }, pad('Kick', (e, t) => e.trigger(ev({ id: 'kick' }), t, stepSec(S.bpm))), pad('Clap', (e, t) => e.trigger(ev({ id: 'clap' }), t, stepSec(S.bpm))), pad('Hat', (e, t) => e.trigger(ev({ id: 'hat' }), t, stepSec(S.bpm))),
      pad('Hat ouvert', (e, t) => e.trigger(ev({ id: 'hat', n: 1 }), t, stepSec(S.bpm))), pad('Perc', (e, t) => e.trigger(ev({ id: 'perc', n: 1 }), t, stepSec(S.bpm))),
      pad('Acid La2', (e, t) => e.trigger(ev({ id: 'acid', note: 45, dur: 3 }), t, stepSec(S.bpm))), pad('Acid accent', (e, t) => e.trigger(ev({ id: 'acid', note: 45, acc: true, dur: 3 }), t, stepSec(S.bpm))),
      pad('Lead La3', (e, t) => e.trigger(ev({ id: 'lead', note: 57, dur: 6 }), t, stepSec(S.bpm)))),
    tabs, knobs,
    h('div', { class: 'row' },
      h('button', { class: 'btn sm', type: 'button', text: 'Réinitialiser ce groupe', onclick: () => { groups[I5.tab].forEach(s => { I5.params[s.id] = s.def; if (I5.eng) I5.eng.setParam(s.id, s.def); else if (s.id === 'acid.cut' || s.id === 'acid.res' || s.id === 'lead.dly') i5LinkAcidFxFromSynth(s.id, s.def); }); i5Store(I5_SND_KEY, { snd: I5.snd, params: I5.params }); i5Panel(); } }),
      h('button', { class: 'btn sm', type: 'button', text: 'Exporter le preset', onclick: () => saveFile('preset-gts-synth.json', JSON.stringify({ gtsSynth: 1, params: Object.assign({}, I5.eng ? I5.eng.getParams() : I5.params), ccMap: I5.inst.ccMap }, null, 1), 'preset du synthé') }),
      h('div', { class: 'f' }, h('span', { class: 'lbl', text: 'Importer un preset (.json)' }), h('input', { type: 'file', accept: '.json,application/json', id: 'i5impre', onchange: e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const n = i5Import(r.result); msg(n < 0 ? 'Preset refusé (JSON invalide).' : 'Preset importé : ' + n + ' paramètre(s) valide(s).'); i5Panel(); }; r.readAsText(f); e.target.value = ''; } }))),
    h('p', { class: 'hint', text: 'Glisser un potard (Maj = précis), molette, flèches, double-clic = valeur par défaut. Les valeurs par défaut sont des hypothèses à régler à l\'oreille : aucune écoute n\'a été faite pour les valider.' }),
    i5InstUi(fld));
}
function i5Import(text) {
  let o; try { o = JSON.parse(text); } catch (e) { return -1; }
  if (!o || typeof o !== 'object' || !o.params || typeof o.params !== 'object' || Array.isArray(o.params)) return -1;
  let n = 0; Object.keys(o.params).forEach(k => { if (Object.prototype.hasOwnProperty.call(GTS3.synth.BYID, k) && Number.isFinite(+o.params[k])) { const s = GTS3.synth.BYID[k], v = Math.max(s.min, Math.min(s.max, +o.params[k])); I5.params[k] = v; if (I5.eng) I5.eng.setParam(k, v); else if (k === 'acid.cut' || k === 'acid.res' || k === 'lead.dly') i5LinkAcidFxFromSynth(k, v); n++; } });
  if (o.ccMap && typeof o.ccMap === 'object') Object.keys(o.ccMap).forEach(k => { if (Object.prototype.hasOwnProperty.call(GTS3.synth.DEFAULT_CCMAP, k) && Number.isInteger(+o.ccMap[k]) && +o.ccMap[k] >= 0 && +o.ccMap[k] <= 127) { I5.inst.ccMap[k] = +o.ccMap[k]; if (I5.eng) I5.eng.ccMap[k] = +o.ccMap[k]; } });
  i5Store(I5_SND_KEY, { snd: I5.snd, params: I5.params }); i5Store(I5_INST_KEY, I5.inst); return n;
}

/* ---------------- mode instrument : notes/CC/pitch bend d'un DAW ---------------- */
const I5_TARGETS = [['', '— rien —'], ['acid', 'ACID (mono, glissé si legato, accent = vélocité forte)'], ['lead', 'LEAD (polyphonique)'], ['drums', 'Batterie (notes GM : 36 kick, 38 clap, 42/44 hat, 46 hat ouvert, 37/41/43/45 perc)']];
function i5InstDefault() { return { enabled: false, input: '', map: { 1: 'acid', 2: 'lead', 10: 'drums' }, accentVel: 100, bend: 2, takeover: true, ccMap: Object.assign({}, GTS3.synth.DEFAULT_CCMAP) }; }
function i5InstSanitize(o) {
  const d = i5InstDefault(); if (!o || typeof o !== 'object') return d;
  const r = { enabled: !!o.enabled, input: typeof o.input === 'string' && o.input.length <= 120 ? o.input : '', map: {}, accentVel: Math.max(1, Math.min(127, Math.round(+o.accentVel) || 100)), bend: Math.max(0, Math.min(24, +o.bend || 2)), takeover: o.takeover !== false, ccMap: Object.assign({}, d.ccMap) };
  if (o.map && typeof o.map === 'object') for (let c = 1; c <= 16; c++) { const v = o.map[c]; if (v === 'acid' || v === 'lead' || v === 'drums') r.map[c] = v; } else r.map = d.map;
  if (o.ccMap && typeof o.ccMap === 'object') Object.keys(d.ccMap).forEach(k => { const n = Math.round(+o.ccMap[k]); if (Number.isInteger(n) && n >= 0 && n <= 127) r.ccMap[k] = n; });
  return r;
}
/* Les messages arrivent par le gestionnaire d'entrée de ui4.js (v4Ports) qui appelle i5OnMidi(nomDuPort, octets) : un seul gestionnaire par entrée, aucune concurrence. */
function i5OnMidi(port, b) { const I = I5.inst; if (I && I.enabled && I.input && port === I.input) i5Msg(b); }
const i5Resub = () => { };
function i5Msg(b) {
  const I = I5.inst; if (!I.enabled || b[0] >= 0xF0) return;
  const st = b[0] & 0xF0, ch = (b[0] & 15) + 1, tg = I.map[ch];
  I5.log.push(b.map(x => x.toString(16).toUpperCase().padStart(2, '0')).join(' ') + '  ch' + ch + ' → ' + (tg || '—')); if (I5.log.length > 40) I5.log.shift();
  if (I5.learn && st === 0xB0) { const k = I5.learn; I5.learn = null; I.ccMap[k] = b[1]; if (I5.eng) I5.eng.ccMap[k] = b[1]; i5Store(I5_INST_KEY, I); i5Panel(); return; }
  if (!tg) return;
  // Les canaux configurés pour le synthé GTS interne restent inertes en mode V2.
  // Le moniteur et le mode Learn restent disponibles ; aucun moteur/paramètre GTS n'est touché.
  if (I5.snd !== 'gts') return;
  if (!ac) initAudio(); if (ac.state === 'suspended') ac.resume();
  const e = i5Engine();
  if (st === 0x90 && b[2] > 0) e.noteOn(tg, b[1], b[2], undefined, { accentVel: I.accentVel });
  else if (st === 0x80 || (st === 0x90 && b[2] === 0)) e.noteOff(tg, b[1]);
  else if (st === 0xB0) { if (b[1] === 123 || b[1] === 120) e.allNotesOff(); else e.cc(tg, b[1], b[2]); }
  else if (st === 0xE0) e.pitchBend(tg, (((b[2] << 7) | b[1]) - 8192) / 8192 * I.bend);
}
function i5InstUi(fld) {
  const I = I5.inst, ins = typeof V4 !== 'undefined' && V4.ins ? [...V4.ins.keys()] : [];
  const save = () => { i5Store(I5_INST_KEY, I); i5Resub(); };
  const chRow = c => h('div', { class: 'f' }, h('span', { class: 'lbl', text: 'Canal ' + c }), h('select', { 'aria-label': 'Cible du canal ' + c, 'data-ch': c, onchange: e => { if (e.target.value) I.map[c] = e.target.value; else delete I.map[c]; save(); } },
    I5_TARGETS.map(([v, t]) => h('option', { value: v, text: t.split(' (')[0], selected: (I.map[c] || '') === v ? '' : null }))));
  const chans = Array.from(new Set([1, 2, 3, 4, 10].concat(Object.keys(I.map).map(Number)))).sort((a, b) => a - b);
  const ccKeys = ['cut', 'res', 'envmod', 'decay', 'slide', 'drive', 'wave', 'atk', 'rel', 'sus', 'detune', 'sub', 'chorus', 'level', 'pan', 'dly', 'rev'];
  return h('div', { id: 'i5inst', style: 'margin-top:14px' },
    h('h2', {}, 'Instrument (phrases MIDI d\'un DAW) ', h('span', { class: 'v3tag', text: 'testé avec un faux Web MIDI, pas avec un vrai DAW' })),
    h('div', { class: 'row' },
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', id: 'i5on', checked: I.enabled ? '' : null, onchange: e => { I.enabled = e.target.checked; if (!I.enabled && I5.eng) I5.eng.allNotesOff(); save(); i5Panel(); } }), ' Mode instrument actif'),
      h('button', { class: 'btn', type: 'button', id: 'i5midi', text: typeof V4 !== 'undefined' && V4.access ? 'MIDI activé (rafraîchir les entrées)' : 'Activer MIDI', onclick: async () => { if (typeof V4 !== 'undefined' && !V4.access) await v4Connect(); else if (typeof v4Ports === 'function') v4Ports(); i5Resub(); i5Panel(); } }),
      fld('Entrée MIDI (le DAW)', h('select', { id: 'i5in', 'aria-label': 'Entrée MIDI du mode instrument', onchange: e => { I.input = e.target.value; save(); } }, [['', '— choisir —']].concat(ins.concat(I.input && !ins.includes(I.input) ? [I.input] : []).map(n => [n, n])).map(([v, t]) => h('option', { value: v, text: t + (v && !ins.includes(v) ? ' (absente)' : ''), selected: I.input === v ? '' : null })))),
      fld('Accent si vélocité ≥', h('input', { type: 'number', min: 1, max: 127, value: I.accentVel, id: 'i5acc', onchange: e => { I.accentVel = Math.max(1, Math.min(127, Math.round(+e.target.value) || 100)); save(); } })),
      fld('Pitch bend (± demi-tons)', h('input', { type: 'number', min: 0, max: 24, step: .5, value: I.bend, id: 'i5bend', onchange: e => { I.bend = Math.max(0, Math.min(24, +e.target.value || 0)); save(); } })),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', id: 'i5take', checked: I.takeover ? '' : null, onchange: e => { I.takeover = e.target.checked; save(); } }), ' Le séquenceur se tait sur les pistes pilotées')),
    h('div', { class: 'row', style: 'margin-top:8px' }, chans.map(chRow)),
    h('p', { class: 'hint', text: 'Chaque canal MIDI pilote une voix du synthé : Note-On/Off (hauteur, vélocité), accent (vélocité forte), slide (notes qui se chevauchent = legato glissé), pitch bend, molette (CC1 = ouverture du filtre), CC des enveloppes et du filtre (table ci-dessous). Dans un DAW, cela se pilote avec des clips MIDI vers un port virtuel (loopMIDI sous Windows) — non essayé ici.' }),
    h('details', {}, h('summary', { text: 'Table des CC du synthé (numéros à toi ; Learn = bouge un potard du DAW)' }),
      h('div', { class: 'i5cc' }, ccKeys.map(k => h('div', { class: 'f' }, h('span', { class: 'lbl', text: k }),
        h('div', { class: 'row' }, h('input', { type: 'number', min: 0, max: 127, value: I.ccMap[k], 'aria-label': 'CC de ' + k, onchange: e => { const n = Math.round(+e.target.value); if (n >= 0 && n <= 127) { I.ccMap[k] = n; if (I5.eng) I5.eng.ccMap[k] = n; i5Store(I5_INST_KEY, I); } } }),
          h('button', { class: 'btn sm', type: 'button', text: 'Learn', onclick: () => { I5.learn = k; msg('Learn : envoie un CC depuis le DAW pour « ' + k + ' ».'); } })))))),
    h('details', {}, h('summary', { text: 'Moniteur des messages reçus' }), h('pre', { id: 'i5mon', text: '…' })));
}

function i5Init() {
  const saved = i5Load(I5_SND_KEY, {}); I5.snd = saved.snd === 'v2' ? 'v2' : 'gts'; I5.params = {};
  if (saved.params && typeof saved.params === 'object') Object.keys(saved.params).forEach(k => { if (Object.prototype.hasOwnProperty.call(GTS3.synth.BYID, k) && Number.isFinite(+saved.params[k])) { const s = GTS3.synth.BYID[k]; I5.params[k] = Math.max(s.min, Math.min(s.max, +saved.params[k])); } });
  I5.inst = i5InstSanitize(i5Load(I5_INST_KEY, null));
  i5Skin(i5Load(I5_SKIN_KEY, 'atelier'));
  const st = document.createElement('style'); st.id = 'i5css'; st.textContent = I5_CSS; document.head.append(st);
  const sec = document.createElement('section'); sec.className = 'panel'; sec.id = 'i5panel';
  const after = $('v4panel') || $('v3panel'); if (after) after.after(sec); else document.body.append(sec);
  i5Panel(); i5PaintFxSliders(); i5Resub();
  i5Midi13PreviewMount();
  setInterval(() => { const dg = $('i5diag'); if (dg && dg.offsetParent !== null) dg.textContent = i5Diag(); }, 1000);
  setInterval(() => { const m = $('i5mon'); if (m && m.offsetParent !== null) m.textContent = I5.log.slice(-14).join('\n') || '…'; const a = I5.eng && I5.eng.analyser, bar = $('i5meter');
    if (a && bar && bar.offsetParent !== null) { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); let p = 0; for (const x of d) p = Math.max(p, Math.abs(x)); bar.style.width = Math.min(100, p * 100) + '%'; } }, 100);
}
setTimeout(i5Init, 0);                                                                   // après le démarrage de l'application (ui2.js, dernière ligne) : v3panel et v4panel existent

/* Mode persistant explicite : V2 par défaut ; MIDI13 n'est activé que par une action ou un projet restauré. */
function i5Midi13PreviewMount() {
  S.midi13 = GTS3.sanitizeMidi13Mode(S.midi13, S.genVersion===3?'midi13':'v2');
  const panel = document.createElement('section');
  panel.className = 'panel';
  panel.id = 'i5midi13-preview';
  panel.innerHTML = '<h2>HI-GTS · mode séquenceur</h2>' +
    '<p class="hint">Le mode V2 conserve les données MIDI13 sans les jouer. Le mode MIDI13 active les 13 pistes canoniques et leur scheduler.</p>' +
    '<div class="row"><button id="i5m13-mode-v2" class="btn" type="button">Séquenceur V2</button><button id="i5m13-mode-midi13" class="btn pri" type="button">Séquenceur MIDI13 · 13 pistes</button></div>' +
    '<div class="row" style="align-items:end">' +
    '<div class="f"><label class="lbl" for="i5m13-style">Style</label><select id="i5m13-style"><option value="acid">Acid Tekno</option><option value="hardtek">Hardtek</option><option value="tribe">Mental / Tribe</option><option value="core">AcidCore</option></select></div>' +
    '<div class="f"><label class="lbl" for="i5m13-bpm">BPM</label><input id="i5m13-bpm" type="number" step="1"></div>' +
    '<div class="f"><label class="lbl" for="i5m13-seed">Seed projet</label><input id="i5m13-seed" type="number" min="0" max="4294967295"></div>' +
    '<button id="i5midi13-init" class="btn" type="button">Initialiser si absent</button>' +
    '<button id="i5m13-generate" class="btn pri" type="button">Tout générer · 13 pistes</button>' +
    '<button id="i5midi13-start" class="btn" type="button">Lecture MIDI13</button>' +
    '<button id="i5midi13-stop" class="btn" type="button">Stop</button></div>' +
    '<p id="i5midi13-status" class="hint" aria-live="polite">MIDI13 non initialisé</p>' +
    '<div id="i5m13-tracks" style="display:grid;gap:7px;margin-top:10px"></div>';
  const i5 = document.getElementById('i5panel');
  if (i5) i5.before(panel); else document.body.append(panel);
  const $p = id => panel.querySelector('#' + id);
  const status = $p('i5midi13-status');
  const styles = GTS3.Midi13Generators.STYLES;
  const styleInput = $p('i5m13-style'), bpmInput = $p('i5m13-bpm'), seedInput = $p('i5m13-seed');
  const roleNames = {kick:'KICK',bass:'BASS',snare:'SNARE',clap:'CLAP',closed_hat:'CLOSED HAT',open_hat:'OPEN HAT',shaker:'SHAKER',cymbals:'CYMBALS',percussion:'PERCUSSION',acid_1:'ACID 1',acid_2:'ACID 2',lead_1:'LEAD 1',lead_2:'LEAD 2'};
  const currentStyle = () => Object.prototype.hasOwnProperty.call(styles, styleInput.value) ? styleInput.value : 'acid';
  const bpmRange = () => styles[currentStyle()];
  const clampBpm = n => Math.max(bpmRange().minBpm, Math.min(bpmRange().maxBpm, Math.round(Number(n) || bpmRange().bpm)));
  const readOptions = () => ({styleId:currentStyle(),bpm:clampBpm(bpmInput.value),seed:Math.max(0,Math.min(4294967295,Math.round(Number(seedInput.value)||0))),length:32});
  const ensure = () => {
    if (!Array.isArray(S.v3tracks) || !GTS3.TrackModel.CANONICAL_ROLES.every(r => S.v3tracks.some(t => t.roleId === r))) {
      const result = GTS3.Midi13Project.apply(S, readOptions());
      return result;
    }
    return null;
  };
  const isMidi13 = () => !!(S.midi13 && S.midi13.mode==='midi13');
  const flush = () => { if(typeof flushProjectSave==='function') flushProjectSave(); else if(typeof changed==='function') changed(); };
  const persist = () => { if(typeof changed==='function') changed(); if(typeof syncAll==='function') syncAll(); flush(); };
  const setMode = mode => {
    if(playing) { stopPlay(); clearPlayhead(); }
    if(mode==='midi13') { if(!Array.isArray(S.v3tracks)||!GTS3.TrackModel.CANONICAL_ROLES.every(r=>S.v3tracks.some(t=>t.roleId===r))) GTS3.Midi13Project.apply(S,readOptions()); S.midi13=GTS3.sanitizeMidi13Mode({mode:'midi13',styleId:currentStyle()}); S.genVersion=3; }
    else { S.midi13=GTS3.sanitizeMidi13Mode({mode:'v2',styleId:currentStyle()}); S.genVersion=2; }
    if(typeof v3DualOnModeChange==='function') v3DualOnModeChange(); // runtime Dual Acid canonique : neutralisé en V2, reconstruit en MIDI13
    persist(); render();
  };
  const render = () => {
    const tracks = Array.isArray(S.v3tracks) ? S.v3tracks.filter(t => GTS3.TrackModel.CANONICAL_ROLES.includes(t.roleId)) : [];
    $p('i5m13-tracks').hidden = !isMidi13();
    $p('i5m13-mode-v2').setAttribute('aria-pressed',String(!isMidi13()));
    $p('i5m13-mode-midi13').setAttribute('aria-pressed',String(isMidi13()));
    $p('i5m13-tracks').textContent = '';
    GTS3.TrackModel.CANONICAL_ROLES.forEach((role,index) => {
      const t = tracks.find(x => x.roleId === role);
      const row = document.createElement('div');
      row.className = 'row';
      row.style.cssText = 'align-items:center;border-top:1px solid var(--line);padding:5px 0';
      const label = document.createElement('strong'); label.textContent = roleNames[role] + (t ? ' · ' + t.pattern.steps.filter(s=>s.on).length + ' notes' : ' · absent');
      label.style.cssText = 'min-width:125px;font:600 13px var(--display)';
      const regen = document.createElement('button'); regen.className='btn sm'; regen.type='button'; regen.textContent='Régénérer cette piste'; regen.disabled=!t;
      regen.addEventListener('click', () => {
        try { const o=readOptions(); GTS3.Midi13Project.regenerateTrack(S,role,o); persist(); render(); status.textContent=roleNames[role]+' régénérée · '+o.styleId+' · '+o.bpm+' BPM · seed '+o.seed; }
        catch(e){status.textContent='Erreur '+roleNames[role]+' : '+String(e);}
      });
      const enabled=document.createElement('input'); enabled.type='checkbox'; enabled.checked=!!(t&&t.midi.enabled); enabled.disabled=!t; enabled.title='Activer la sortie MIDI de cette piste';
      enabled.addEventListener('change',()=>{t.midi.enabled=enabled.checked;persist();});
      const ch=document.createElement('select'); ch.title='Canal MIDI'; ch.disabled=!t;
      for(let n=1;n<=16;n++){const op=document.createElement('option');op.value=String(n);op.textContent='CH '+n;ch.append(op);}
      if(t) ch.value=String(t.midi.channel);
      ch.addEventListener('change',()=>{t.midi.channel=Number(ch.value);persist();});
      const port=document.createElement('input'); port.type='text'; port.placeholder='Nom exact du port MIDI'; port.value=t?t.midi.port:''; port.disabled=!t; port.style.width='190px';
      port.addEventListener('change',()=>{t.midi.port=port.value.trim();persist();});
      row.append(label,regen,enabled,document.createTextNode('MIDI'),ch,port);
      $p('i5m13-tracks').append(row);
    });
    status.textContent=isMidi13()?tracks.length+'/13 pistes MIDI13 actives · '+(playing?'transport actif':'transport arrêté'):'Mode V2 actif · '+tracks.length+' pistes MIDI13 conservées mais non jouées';
  };
  styleInput.value=S.midi13&&styles[S.midi13.styleId]?S.midi13.styleId:'acid';
  bpmInput.value=String(styles[styleInput.value].bpm);
  seedInput.value=String(Number(S.seed)||0);
  $p('i5m13-mode-v2').addEventListener('click',()=>setMode('v2'));
  $p('i5m13-mode-midi13').addEventListener('click',()=>setMode('midi13'));
  styleInput.addEventListener('change',()=>{bpmInput.value=String(clampBpm(styles[currentStyle()].bpm));});
  bpmInput.addEventListener('change',()=>{bpmInput.value=String(clampBpm(bpmInput.value));});
  $p('i5midi13-init').addEventListener('click',()=>{try{const r=GTS3.Midi13Project.apply(S,readOptions());persist();render();status.textContent='Initialisation : '+r.created+' créée(s), '+r.preserved+' conservée(s).';}catch(e){status.textContent='Erreur initialisation : '+String(e);}});
  $p('i5m13-generate').addEventListener('click',()=>{
    try {
      const o=readOptions(), built=GTS3.Midi13Project.build(S,Object.assign({},o,{preserveExisting:false}));
      S.v3tracks=built.tracks; S.genVersion=3; S.midi13=GTS3.sanitizeMidi13Mode({mode:'midi13',styleId:o.styleId}); S.bpm=o.bpm; S.seed=o.seed; S.style=o.styleId;
      persist(); render();
      status.textContent='13 patterns régénérés · '+o.styleId+' · '+o.bpm+' BPM · seed '+o.seed+' · '+built.report.created+' créées / '+built.report.preserved+' conservées.';
    } catch(e){status.textContent='Erreur génération : '+String(e);}
  });
  $p('i5midi13-start').addEventListener('click',()=>{if(!isMidi13()){status.textContent='Active le mode MIDI13 avant la lecture.';return;}if(!Array.isArray(S.v3tracks)||!GTS3.TrackModel.CANONICAL_ROLES.every(r=>S.v3tracks.some(t=>t.roleId===r))){status.textContent='Initialise les 13 pistes avant la lecture.';return;}I5.snd='gts';startPlay();render();});
  $p('i5midi13-stop').addEventListener('click',()=>{stopPlay();render();});
  render();
  setInterval(render,1000);
}
