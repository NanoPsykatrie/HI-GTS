/* =====================================================================
   HI-GTS — Interface Utilisateur (structure de base)
   À compléter avec le code du fichier monolithe HIGTS-V3.1.0-dev.1-ghi.html
   Encodage : UTF-8 sans BOM
   ===================================================================== */

'use strict';

/* =====================================================================
   VARIABLES GLOBALES DE L'INTERFACE
   ===================================================================== */

let ac = null, bus = null, noiseBuf = null, dlySend = null, dlNode = null, ana = null;
const fx = { cut: 0.5, res: 0.55, dly: 0.25, vol: 0.8 };
let midiOut = null, internal = true, playing = false, tick = 0, nextT = 0, timer = null, uiDirty = false;
const pq = [];
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

/* État du projet */
let S = null;
let sel = null;
let dl = null;
let saveT = null;

/* Sélecteurs DOM */
const $ = id => document.getElementById(id);

/* =====================================================================
   AUDIO (Web Audio) — Section "Son de l'écoute"
   ===================================================================== */

function initAudio() {
  if (ac) return ac;
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 6;
  comp.attack.value = 0.003;
  comp.release.value = 0.12;
  const sh = ac.createWaveShaper();
  const c = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) c[i] = Math.tanh((i / 512 - 1) * 1.8);
  sh.curve = c;
  bus = ac.createGain();
  bus.gain.value = fx.vol;
  const anaNode = ac.createAnalyser();
  anaNode.fftSize = 256;
  anaNode.smoothingTimeConstant = 0.3;
  bus.connect(anaNode);
  anaNode.connect(sh);
  sh.connect(comp);
  comp.connect(ac.destination);
  return ac;
}

function syncFx() {
  if (!ac) return;
  bus.gain.value = fx.vol;
  dlySend.gain.value = fx.dly;
}

/* =====================================================================
   VOIX DE SYNTHÈSE (appelées par le scheduler)
   ===================================================================== */

function voice(e, when, sd) {
  if (!internal || !ac) return;
  const v = e.vel / 127;
  // TODO : implémenter vKick, vClap, vHat, vPerc, vAcid, vLead
  // voir le fichier monolithe HIGTS-V3.1.0-dev.1-ghi.html (lignes 2455-2503)
}

/* =====================================================================
   SCHEDULER DE LECTURE
   ===================================================================== */

let PS = { P: null, B: null };

function scheduleTick(tk, t0) {
  const sd = stepSec(S.bpm);
  const when = t0 + swingOff(S, tk) * sd;
  // TODO : appeler tickEvents(S, PS.P, PS.B, tk) et envoyer aux voix + MIDI
}

function sched() {
  // TODO : boucle de scheduling basée sur ac.currentTime
}

function startPlay() {
  initAudio();
  ac.resume();
  PS = { P: null, B: null };
  tick = 0;
  nextT = ac.currentTime + 0.06;
  playing = true;
  timer = setInterval(() => { sched(); }, 25);
}

function stopPlay() {
  playing = false;
  clearInterval(timer);
  PS = { P: null, B: null };
}

/* =====================================================================
   MIDI OUT (Web MIDI)
   Nécessite HTTPS. Bloqué en file://.
   ===================================================================== */

function midiInit() {
  if (!midiOut) return 0;
  let n = 0;
  S.tracks.forEach(t => {
    // TODO : envoyer Program Change et CC via midiOut.send()
    n++;
  });
  return n;
}

function midiSend(e, when, sd) {
  if (!midiOut) return;
  // TODO : envoyer Note-On/Note-Off avec horodatage
}

function midiStopAll() {
  if (!midiOut) return;
  // TODO : couper toutes les notes, envoyer CC123
}

/* =====================================================================
   INTERFACE — Construction des pistes, pas, inspecteur
   ===================================================================== */

function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  kids.flat().forEach(c => { if (c != null) e.append(c); });
  return e;
}

function buildTracks() {
  // TODO : construire la grille de pas pour chaque piste
  // voir le fichier monolithe (fonction buildTracks)
}

function syncAll() {
  // TODO : synchroniser l'affichage avec l'état S
}

function renderInsp() {
  // TODO : inspecteur de pas sélectionné
}

function tapStep(t, i) {
  // TODO : activer/désactiver un pas
}

function changed() {
  // TODO : marquer le projet comme modifié (autosave localStorage)
}

function pushUndo() {
  // TODO : sauvegarder l'état dans la pile d'undo
}

function undo() { /* TODO */ }
function redo() { /* TODO */ }

/* =====================================================================
   MODE V3 (Composition coordonnée)
   ===================================================================== */

let V3LAST = null;

function v3Toggle() {
  // TODO : basculer V2/V3
}

function v3Compose(mode) {
  // TODO : Recomposer / Recoordonner
}

function v3Init() {
  // TODO : initialiser le panneau V3
}

/* =====================================================================
   GHI — Intelligence harmonique géométrique
   ===================================================================== */

function ghiInit() {
  // TODO : initialiser la section GHI (voir le fichier monolithe, lignes 2811-2858)
}

/* =====================================================================
   EXPORT
   ===================================================================== */

function saveFile(name, data, note) {
  // TODO : utiliser window.claude.use('downloads') ou l'API de téléchargement navigateur
}

function exportMIDI() {
  // TODO : utiliser exportFiles() depuis engine.js
}

function exportAudio() {
  // TODO : utiliser OfflineAudioContext + synth5-core ou SynthEngine
}

/* =====================================================================
   INITIALISATION
   ===================================================================== */

function initApp() {
  // TODO : charger le projet sauvegardé, construire les pistes, lier les événements
  console.log('HI-GTS initialisé');
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', initApp);
}

if (typeof module !== 'undefined') {
  module.exports = { initApp, startPlay, stopPlay, midiInit, midiSend, midiStopAll };
}
