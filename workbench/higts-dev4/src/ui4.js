/* ---------- GTS V3 : MIDI — synchro maître / esclave, routage multi-ports, CC configurables (interface + branchements) ----------
   Fichier NOUVEAU (V3). Le moteur V2 (audio.js) n'est PAS modifié : ce fichier ENVELOPPE des fonctions globales de lecture
   (scheduleTick, sched, startPlay, stopPlay, midiPump, midiSend). Tant que S.v3midi est vide (mode « Interne », aucune route,
   aucun CC actif), chaque enveloppe appelle simplement la fonction V2 : comportement V2 inchangé (vérifié par les tests navigateur V2).
   STATUT : testé en SIMULATION (faux Web MIDI, Chromium headless). AUCUNE validation sur matériel réel (docs/20, liste H).
   dev.3 : reprise à la position (SPP F2 + Continue FB, sinon dernière position), réalignement de la grille après perte d'horloge, horloge à l'arrêt
   (clockWhenStopped), durées et swing calculés sur le tempo MESURÉ en esclave (S.bpm n'est plus la base de temps de la lecture esclave).
   Limites connues : Web MIDI n'expose pas les capacités des ports : toutes sont supposées présentes ; le choix des sorties d'horloge fait office de filtre. */
const V4 = { access: null, outs: new Map(), ins: new Map(), q: null, master: null, ctrl: null, conf: null, ccLast: new Map(), log: [], clockOut: 0, clockIn: 0,
  armed: false, freerun: false, lastStepAc: 0, learn: null, tempo: null, state: '', fromClock: false, idleNext: null };
const V4_LEAD = .03;                                       // avance (s) donnée à l'audio quand un pas est cadencé par l'horloge externe
const v4_scheduleTick = scheduleTick, v4_sched = sched, v4_startPlay = startPlay, v4_stopPlay = stopPlay, v4_midiPump = midiPump, v4_midiSend = midiSend;
const v4Drives = () => !!(V4.ctrl && V4.ctrl.mode === 'slave' && V4.conf && V4.conf.sync.followTransport && !V4.freerun);
/* Conversion temps audio <-> temps MIDI/perf. `ac.currentTime` n'avance que par paliers (mesuré : jusqu'à ~10 ms dans Chromium headless) et RETARDE sur
   l'heure réelle : (performance.now() − ac.currentTime) est donc toujours TROP GRAND, d'une quantité qui varie d'un appel à l'autre. Une conversion à
   chaque message (V2) ajoute cette gigue ; un décalage fixé une fois est stable mais fixé sur un échantillon bruité et ne suit pas la dérive des deux horloges.
   Ici : minimum glissant des échantillons sur 20 s (le minimum est le moins retardé), suivi avec une pente limitée à 200 ppm — aucun saut : l'écart entre deux
   pas consécutifs reste ≤ ~20 µs (200 ppm × 93 ms), et la dérive jusqu'à 200 ppm est suivie. Hypothèse (non mesurée sur matériel audio réel). */
let v4Off = null; const v4Win = []; let v4LastSample = -1e9, v4LastUpd = 0;
function v4OffNow() {
  const now = performance.now();
  if (now - v4LastSample >= 40) {
    v4LastSample = now; v4Win.push([now, now - ac.currentTime * 1000]);
    while (v4Win.length && now - v4Win[0][0] > 20000) v4Win.shift();
  }
  let target = Infinity; for (const x of v4Win) if (x[1] < target) target = x[1];
  if (v4Off === null) { v4Off = target; v4LastUpd = now; return v4Off; }
  const dt = Math.max(0, now - v4LastUpd); v4LastUpd = now;
  const lim = dt * 200e-6; v4Off += Math.max(-lim, Math.min(lim, target - v4Off)); return v4Off;
}
const v4Ms = t => t * 1000 + v4OffNow();
/* dev.3 (décision 4) : base de temps des durées, du swing et du freerun = tempo MESURÉ en esclave (jamais écrit dans S.bpm par cette voie) ; sinon S.bpm. */
const v4Bpm = () => (V4.ctrl && V4.ctrl.mode === 'slave' && V4.tempo ? clamp(V4.tempo, 30, 400) : S.bpm);
const v4WithBpm = fn => { const b = v4Bpm(); if (b === S.bpm) return fn(); const sv = S.bpm; S.bpm = b; try { return fn(); } finally { S.bpm = sv; } };
scheduleTick = function (tk, t0) { v4WithBpm(() => v4_scheduleTick(tk, t0)); v4Tick(tk, t0); };   // V3 : enveloppe (comportement V2 inchangé si V3 MIDI inactif)
sched = function () { if (v4Drives()) return; v4WithBpm(v4_sched); };                          // V3 : en esclave, l'horloge externe cadence les pas
/* dev.3 (décisions 1 et 5) : démarrage à une position (en pas). L'évolution est rejouée de la mesure 1 à la mesure précédente : evoBar est pure et incrémentale,
   l'état obtenu est celui d'une lecture continue (mêmes graines). La mesure `pos/16` est appliquée par tickEvents lui-même au premier pas. */
function v4Seek(pos) { PS = playState(S); if (PS.P) for (let b = 1; b <= Math.floor((pos - 1) / 16); b++) evoBar(S, PS.P, PS.B, b); tick = pos; pq.length = 0; }
midiPump = function () { v4_midiPump(); if (V4.q) V4.q.pump(); };
midiSend = function (e, when, sd) {
  const r = V4.conf && V4.conf.routes[e.id];
  if (!r) { v4_midiSend(e, when, sd); return; }                                                 // pas de route pour cette piste : chemin V2
  if (!ac) return;
  const ms = v4Ms(when), off = ms + e.dur * sd * 1000, ch = clamp(e.ch | 0, 1, 16) - 1, nt = clamp(e.note | 0, 0, 127), vl = clamp(e.vel | 0, 1, 127);
  V4.q.push(r.port, [0x90 | ch, nt, vl], ms); V4.q.push(r.port, [0x80 | ch, nt, 0], off);      // port absent : message abandonné, JAMAIS envoyé ailleurs
};
startPlay = function () {
  if (V4.ctrl && V4.ctrl.mode === 'slave' && V4.conf.sync.followTransport && !V4.fromClock) {
    if (V4.armed) { V4.armed = false; msg('Esclave : attente du Start MIDI annulée.'); } else { V4.armed = true; msg('Esclave : en attente du Start MIDI externe (entrée « ' + (V4.conf.sync.input || 'non choisie') + ' »). Relance Lecture pour annuler.'); }
    v4Sync(); return;
  }
  if (V4.q) V4.q.cancel(m => m.meta && m.meta.idle);                                              // dev.3 : l'horloge d'attente laisse la place à celle de la lecture
  v4_startPlay(); V4.ccLast.clear(); v4SendInit();
};
/* Le Stop V3 ne doit pas laisser le panic V2 (clear + CC123/16 canaux) toucher une sortie partagée.
   On conserve le Note-Off V2 ciblé, mais on masque temporairement clear() et les CC123 globaux.
   audio.js reste strictement inchangé (manifeste V2). */
function v4StopLegacyWithoutGlobalPanic() {
  const q = V4.q;
  const midi13RouteActive = !!(q && Array.isArray(S.v3tracks) && S.v3tracks.some(t =>
    t && t.midi && t.midi.enabled === true && typeof t.midi.port === 'string' &&
    t.midi.port && q.ports.has(t.midi.port)));
  const v3OwnsOutput = midi13RouteActive ||
    !!(q && ((q.ledger && q.ledger.length) || (typeof q.pending === 'function' && q.pending() > 0) ||
      (V4.conf && V4.conf.routes && Object.values(V4.conf.routes).some(r => r && r.port))));
  // Mode V2 seul : conserver strictement le Stop historique, clear()/CC123 compris.
  if (!v3OwnsOutput) { v4_stopPlay(); return; }
  // Une sortie peut être partagée avec V3 : ne jamais lui appliquer un panic global V2.
  const out = midiOut;
  if (!out) { v4_stopPlay(); return; }
  midiOut = {
    send(bytes, ts) {
      if (bytes && (bytes[0] & 0xF0) === 0xB0 && bytes[1] === 123) return;
      if (ts === undefined) return out.send(bytes);
      return out.send(bytes, ts);
    }
  };
  try { v4_stopPlay(); } finally { midiOut = out; }
}
stopPlay = function () {
  v4StopLegacyWithoutGlobalPanic();
  if (!V4.q) return;
  if (V4.ctrl.mode === 'master' && V4.master.running) V4.master.stop(performance.now());
  V4.q.pump(m => m.meta && m.meta.k === 'transport'); V4.q.stopAll(); V4.ccLast.clear(); V4.armed = false;
};
function v4Tick(tk, t0) {
  if (!V4.q || !ac) return;
  const ms0 = v4Ms(t0), conf = V4.conf;
  if (V4.ctrl.mode === 'master') { if (!V4.master.running) { if (tk % 16 !== 0) return v4Cc(tk, ms0, conf); V4.master.start(ms0); } V4.clockOut += V4.master.step(ms0, stepSec(S.bpm) * 1000); }
  v4Cc(tk, ms0, conf);
}
/* dev.3 (décision 3) : horloge à l'arrêt, minuteur indépendant de la lecture ; seulement en mode maître avec l'option, jamais pendant la lecture. */
function v4Idle() {
  if (!V4.q || !V4.master) return;
  const on = !playing && V4.ctrl.mode === 'master' && V4.conf && V4.conf.sync.clockWhenStopped;
  V4.master.setClockWhenStopped(V4.conf ? V4.conf.sync.clockWhenStopped : false);
  if (!on) { if (V4.idleNext !== null) { V4.q.cancel(m => m.meta && m.meta.idle); V4.idleNext = null; } return; }
  const now = performance.now(), iv = 60000 / (S.bpm * 24);
  if (V4.idleNext === null || V4.idleNext < now - 100) V4.idleNext = now + 10;
  while (V4.idleNext < now + 120) { V4.clockOut += V4.master.idle(V4.idleNext); V4.idleNext += iv; }
  V4.q.pump(m => m.meta && m.meta.idle);
}
function v4Cc(tk, ms0, conf) {
  if (conf && conf.ccMaps.some(m => m.enabled && m.source.kind !== 'manual'))
    GTS3.cc.eventsForTick(conf.ccMaps, S, conf, tk, V4.ccLast).forEach(g => V4.q.push(g.port || '__default__', g.bytes, ms0));
}
function v4SendInit() { if (!V4.q || !V4.conf) return; const now = performance.now(); GTS3.cc.initMessages(V4.conf.ccMaps, S, V4.conf).forEach(g => V4.q.push(g.port || '__default__', g.bytes, now)); V4.q.pump(); }
function v4SendCC(m, x) { const g = GTS3.cc.message(m, x, S, V4.conf); V4.q.push(g.port || '__default__', g.bytes, performance.now()); V4.q.pump(); return g; }
function v4Log(dir, port, b) { if (b[0] === 0xF8) return; V4.log.push(dir + ' ' + port + ' : ' + b.map(x => x.toString(16).toUpperCase().padStart(2, '0')).join(' ')); if (V4.log.length > 40) V4.log.shift(); }

function v4SlaveEvent(e) {
  const st = () => { $('play').setAttribute('aria-pressed', String(playing)); $('capEvo').disabled = !(playing && PS.P); syncStructLock(); };
  if (e.type === 'start' || e.type === 'continue') {
    if (!V4.conf.sync.followTransport) return;
    V4.armed = false; V4.fromClock = true; V4.freerun = false;
    try { if (playing) { v4_stopPlay(); } v4_startPlay(); if (e.type === 'continue' && e.pos > 0) v4Seek(e.pos); V4.ccLast.clear(); v4SendInit(); } finally { V4.fromClock = false; } st();
    V4.state = e.type === 'start' ? 'Start reçu : lecture cadencée par l\'horloge externe.' : 'Continue reçu : reprise au pas ' + (e.pos || 0) + ' (mesure ' + (Math.floor((e.pos || 0) / 16) + 1) + ', pas ' + ((e.pos || 0) % 16 + 1) + ').';
  } else if (e.type === 'spp') {
    V4.state = 'Song Position Pointer reçu : pas ' + e.pos + ' (mesure ' + (Math.floor(e.pos / 16) + 1) + ', pas ' + (e.pos % 16 + 1) + ').';
  } else if (e.type === 'step') {
    if (!playing || !v4Drives()) return;
    if (e.index !== tick) v4Seek(e.index);                                                  // dev.3 : la position de la machine fait foi (SPP en lecture, perte d'horloge, dérive du compteur interne)
    const tAc = (e.t - v4OffNow()) / 1000 + (V4.conf.sync.leadMs !== undefined ? V4.conf.sync.leadMs : V4_LEAD * 1000) / 1000; scheduleTick(tick, tAc); pq.push({ t: tAc, tick }); tick++; V4.lastStepAc = tAc;
  } else if (e.type === 'stop') {
    if (playing) { stopPlay(); clearPlayhead(); } st(); V4.armed = false; V4.state = e.reason ? 'Horloge externe perdue : arrêt de la lecture.' : 'Stop reçu.';
  } else if (e.type === 'tempo') {
    V4.tempo = e.bpm;                                                                        // dev.3 : toujours mesuré ; durées et swing s'y calent (v4Bpm)
    if (V4.conf.sync.followTempo) { const b = clamp(Math.round(e.bpm), 100, 220); if (S.bpm !== b) { S.bpm = b; $('bpm').value = b; $('bpmv').textContent = b; } V4.state = 'Tempo externe ' + e.bpm + ' BPM' + (b !== Math.round(e.bpm) ? ' (tempo du projet limité à ' + b + ' ; durées et swing sur le tempo mesuré)' : '') + '.'; }
    else V4.state = 'Tempo externe ' + e.bpm + ' BPM (tempo du projet inchangé ; durées et swing sur le tempo mesuré).';
  } else if (e.type === 'lost') {
    V4.state = 'Horloge externe perdue' + (e.policy === 'freerun' ? ' : le séquenceur interne continue au dernier tempo mesuré.' : ' : arrêt.');
    if (e.policy === 'freerun' && playing && ac) { V4.freerun = true; nextT = Math.max(ac.currentTime + .02, V4.lastStepAc + stepSec(v4Bpm())); }
  } else if (e.type === 'recovered') { V4.freerun = false; V4.state = 'Horloge externe retrouvée' + (e.missed ? ' : ' + e.missed + ' impulsion(s) manquante(s) estimée(s), grille réalignée.' : '.'); }
  v4Sync();
}
function v4Conf() { return GTS3.midi.sanitizeConf(S.v3midi, []); }
function v4Set(fn) { const c = v4Conf(); fn(c); S.v3midi = GTS3.midi.sanitizeConf(c, []); changed(); v4Apply(); v4Sync(); }
function v4Apply() {
  if (!V4.q) return; const c = V4.conf = v4Conf();
  if (c.sync.mode !== V4.ctrl.mode) { V4.armed = false; V4.freerun = false; V4.tempo = null; V4.ctrl.setMode(c.sync.mode, c.sync); }
  else if (c.sync.mode === 'master') V4.master.setPorts(c.sync.outputs);
  else if (V4.ctrl.slave) { const s = V4.ctrl.slave; s.lossMs = c.sync.lossMs; s.policy = c.sync.lossPolicy; s.followTempo = c.sync.followTempo; s.followTransport = c.sync.followTransport; s.autoStart = c.sync.autoStartOnClock; }
}
function v4Ports() {
  if (!V4.access) return;
  V4.outs.clear(); V4.ins.clear();
  const uniq = (m, n) => { let k = n, i = 2; while (m.has(k)) k = n + ' #' + i++; return k; };
  V4.access.outputs.forEach(o => { const k = uniq(V4.outs, o.name); V4.outs.set(k, o); });
  V4.access.inputs.forEach(o => { const k = uniq(V4.ins, o.name); V4.ins.set(k, o); });
  [...V4.q.ports.keys()].forEach(k => { if (k !== '__default__' && !V4.outs.has(k)) V4.q.removePort(k); });
  V4.outs.forEach((o, k) => V4.q.setPort(k, { id: o.id, name: k, caps: { clock: true, transport: true, cc: true, note: true }, send(b, ts) { v4Log('→', k, b); o.send(b, ts); } }));
  V4.ins.forEach((inp, k) => { inp.onmidimessage = ev => {
    const b = Array.from(ev.data); if (b[0] === 0xF8) V4.clockIn++; else v4Log('←', k, b);
    if (V4.learn) { const l = GTS3.cc.learn(b); if (l) { const f = V4.learn; V4.learn = null; f(l); } }
    if (V4.conf && k === V4.conf.sync.input) V4.ctrl.onInput(b, ev.timeStamp);
    if (typeof i5OnMidi === 'function') i5OnMidi(k, b);                                          // dev.3 : mode instrument (ui5.js) : notes / CC / pitch bend d'un DAW
  }; });
}
async function v4Connect() {
  try {
    V4.access = await navigator.requestMIDIAccess(); V4.access.onstatechange = () => { v4Ports(); v4Sync(); };
    v4Ports(); v4Apply(); V4.state = 'MIDI activé : ' + V4.outs.size + ' sortie(s), ' + V4.ins.size + ' entrée(s).';
  } catch (e) { V4.state = 'Web MIDI indisponible dans cette vue (' + (e && e.message ? e.message : e) + ').'; }
  v4Sync();
}
function v4Init() {
  const root = $('v3panel'); if (!root) return;
  V4.q = new GTS3.midi.SendQueue({ now: () => performance.now(), horizonMs: 60 });
  V4.q.setPort('__default__', { id: 'default', name: 'Port MIDI par défaut (V2)', caps: { clock: true, transport: true, cc: true, note: true }, send(b, ts) { if (midiOut) { v4Log('→', 'défaut', b); midiOut.send(b, ts); } } });
  V4.master = new GTS3.transport.Master({ queue: V4.q });
  V4.ctrl = new GTS3.transport.Controller({ master: V4.master, makeSlave: c => new GTS3.transport.Slave({ onEvent: v4SlaveEvent, lossMs: c.lossMs, policy: c.lossPolicy, followTempo: c.followTempo, followTransport: c.followTransport, autoStartOnClock: c.autoStartOnClock }) });
  const st = h('style', { id: 'v4css' }); st.textContent = '#v4panel .v4cc{display:grid;grid-template-columns:repeat(auto-fit,minmax(88px,1fr));gap:6px 8px;align-items:end;padding:8px 0;border-top:1px solid var(--line)}#v4panel input[type=number]{width:100%;min-width:0}#v4panel .v4w{color:var(--accent);font-size:12px;margin:2px 0}#v4panel pre{white-space:pre-wrap;font-size:11px;margin:6px 0 0;color:var(--mute);max-height:140px;overflow:auto}#v4panel .chk{white-space:nowrap}';
  document.head.append(st);
  const sec = h('section', { class: 'panel', id: 'v4panel' }); root.after(sec);
  setInterval(() => { if (V4.ctrl && V4.ctrl.slave) V4.ctrl.slave.check(performance.now()); if (ac) v4OffNow(); }, 100);
  setInterval(v4Idle, 25);      // l'échantillonnage tourne aussi à l'arrêt : l'estimateur est déjà convergé au premier Play
  setInterval(() => { const p = $('v4mon'); if (p && p.offsetParent !== null) { p.textContent = 'horloge envoyée : ' + V4.clockOut + ' impulsions · reçue : ' + V4.clockIn + ' · file : ' + V4.q.pending() + ' · stats ' + JSON.stringify(V4.q.stats) + '\n' + V4.log.slice(-14).join('\n'); } }, 500);
  v4Apply(); v4Sync();
}
const v4Opt = (v, t, sel) => h('option', { value: v, text: t, selected: sel ? '' : null });
function v4Sync() {
  const sec = $('v4panel'); if (!sec || !V4.q) return;
  const c = V4.conf = v4Conf(), sy = c.sync, outs = [...V4.outs.keys()], ins = [...V4.ins.keys()];
  const fld = (label, el) => h('div', { class: 'f' }, h('span', { class: 'lbl', text: label }), el);
  const sel = (opts, val, fn, aria) => { const s = h('select', { 'aria-label': aria, onchange: e => fn(e.target.value) }, opts.map(([v, t]) => v4Opt(v, t, v === val))); return s; };
  const num = (val, min, max, fn, aria, step) => h('input', { type: 'number', min, max, step: step || 1, value: val, 'aria-label': aria, onchange: e => fn(e.target.value) });
  const chk = (label, val, fn) => h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: val ? '' : null, onchange: e => fn(e.target.checked) }), ' ' + label);
  sec.textContent = '';
  const warn = GTS3.midi.warnings(c, { outputs: outs, inputs: ins }, S);
  sec.append(...[
    h('h2', {}, 'MIDI ', h('span', { class: 'v3tag', text: 'V3 · synchro · routage · CC · testé en simulation, pas sur matériel' })),
    h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', text: V4.access ? 'MIDI activé (rafraîchir)' : 'Activer MIDI (V3)', onclick: v4Connect, id: 'v4on' }),
      h('span', { class: 'hint', id: 'v4state', text: V4.state || 'MIDI non activé : le navigateur demandera l\'autorisation.' })),
    h('h2', { style: 'margin-top:14px', text: 'Synchronisation' }),
    h('div', { class: 'row' },
      fld('Mode', sel([['internal', 'Interne (GTS ne synchronise rien)'], ['master', 'Maître (GTS envoie Start/Stop + horloge)'], ['slave', 'Esclave (GTS suit une horloge externe)']], sy.mode, v => v4Set(x => { x.sync.mode = v; }), 'Mode de synchronisation')),
      sy.mode === 'slave' ? fld('Entrée d\'horloge', sel([['', '— choisir —']].concat(ins.concat(sy.input && !ins.includes(sy.input) ? [sy.input] : []).map(n => [n, n])), sy.input, v => v4Set(x => { x.sync.input = v; }), 'Entrée d\'horloge')) : null,
      sy.mode === 'slave' ? fld('Si l\'horloge disparaît', sel([['stop', 'Arrêter la lecture'], ['freerun', 'Continuer sur l\'horloge interne']], sy.lossPolicy, v => v4Set(x => { x.sync.lossPolicy = v; }), 'Politique de perte d\'horloge')) : null,
      sy.mode === 'slave' ? fld('Délai de perte (ms)', num(sy.lossMs, 100, 5000, v => v4Set(x => { x.sync.lossMs = v; }), 'Délai de perte d\'horloge')) : null,
      sy.mode === 'slave' ? fld('Avance (ms)', num(sy.leadMs, 0, 100, v => v4Set(x => { x.sync.leadMs = v; }), 'Avance de l\'esclave en millisecondes')) : null,
      sy.mode === 'slave' ? chk('Suivre le tempo', sy.followTempo, v => v4Set(x => { x.sync.followTempo = v; })) : null,
      sy.mode === 'slave' ? chk('Suivre Start/Stop', sy.followTransport, v => v4Set(x => { x.sync.followTransport = v; })) : null,
      sy.mode === 'slave' ? chk('Démarrer sur la 1re horloge (sans Start)', sy.autoStartOnClock, v => v4Set(x => { x.sync.autoStartOnClock = v; })) : null,
      sy.mode === 'master' ? chk('Horloge continue à l\'arrêt', sy.clockWhenStopped, v => v4Set(x => { x.sync.clockWhenStopped = v; })) : null),
    sy.mode === 'master' ? h('div', { class: 'row', style: 'margin-top:8px' }, h('span', { class: 'lbl', text: 'Sorties qui reçoivent horloge + Start/Stop' }),
      (outs.concat(sy.outputs.filter(o => !outs.includes(o)))).map(n => chk(n + (outs.includes(n) ? '' : ' (absente)'), sy.outputs.includes(n), v => v4Set(x => { x.sync.outputs = v ? [...new Set(x.sync.outputs.concat(n))] : x.sync.outputs.filter(o => o !== n); })))) : null,
    h('p', { class: 'hint', id: 'v4sync', text: (sy.mode === 'slave' ? (V4.armed ? 'En attente du Start externe. ' : '') + (V4.tempo ? 'Tempo mesuré : ' + V4.tempo + ' BPM. ' : '') : '') + (V4.state && sy.mode !== 'internal' ? V4.state : '') }),
    warn.length ? h('div', {}, warn.map(w => h('p', { class: 'v4w', text: '⚠ ' + w }))) : null,
    h('p', { class: 'hint', text: 'Un seul mode à la fois : en Maître l\'horloge entrante est ignorée, en Esclave aucune horloge n\'est renvoyée (pas de boucle). L\'horloge est régulière (elle ne suit pas le swing).' }),
    h('h2', { style: 'margin-top:14px', text: 'Routage par piste (port)' }),
    h('div', { class: 'row' }, S.tracks.map(t => fld(t.name + ' · canal ' + t.ch, sel([['', 'Port par défaut (V2)']].concat(outs.map(n => [n, n])).concat(c.routes[t.id] && !outs.includes(c.routes[t.id].port) ? [[c.routes[t.id].port, c.routes[t.id].port + ' (absent)']] : []), (c.routes[t.id] || {}).port || '', v => v4Set(x => { if (v) x.routes[t.id] = { port: v }; else delete x.routes[t.id]; }), 'Port de ' + t.name)))),
    h('p', { class: 'hint', text: 'Le canal se règle dans « Routage MIDI ». Une piste routée vers un port absent ne joue sur AUCUN autre port.' }),
    h('h2', { style: 'margin-top:14px', text: 'Control Change' }), v4CcUi(c, outs, fld, sel, num, chk),
    h('details', {}, h('summary', { text: 'Moniteur MIDI (messages envoyés / reçus hors horloge)' }), h('pre', { id: 'v4mon', text: '…' }))].filter(x => x != null));
}
function v4CcUi(c, outs, fld, sel, num, chk) {
  const box = h('div', {});
  const tgt = [['track:acid', 'Piste ACID']].concat(S.tracks.filter(t => t.id !== 'acid').map(t => ['track:' + t.id, 'Piste ' + t.name])).concat(c.devices.map(d => ['device:' + d.id, 'Appareil ' + d.name]));
  c.ccMaps.forEach((m, i) => {
    const upd = fn => v4Set(x => fn(x.ccMaps[i], x));
    const src = m.source.kind === 'lane' ? 'lane:' + m.source.lane.type : m.source.kind === 'dna' ? 'dna:' + m.source.param : 'manual';
    const lane = m.source.kind === 'lane' ? m.source.lane : null;
    const test = h('input', { type: 'range', min: 0, max: 100, 'aria-label': 'Envoyer ' + m.label, oninput: e => { const g = v4SendCC(m, +e.target.value / 100); e.target.title = g.bytes.map(b => b.toString(16)).join(' '); } });
    box.append(h('div', { class: 'v4cc', 'data-i': i },
      chk('actif', m.enabled, v => upd(x => { x.enabled = v; })), fld('Nom', h('input', { type: 'text', value: m.label, 'aria-label': 'Nom du CC', onchange: e => upd(x => { x.label = e.target.value; }) })),
      fld('Cible', sel(tgt, m.target.type + ':' + m.target.id, v => upd(x => { const [a, b] = v.split(':'); x.target = { type: a, id: b }; }), 'Cible du CC')),
      fld('Canal', sel([['', 'cible']].concat(Array.from({ length: 16 }, (_, k) => [String(k + 1), String(k + 1)])), m.channel ? String(m.channel) : '', v => upd(x => { x.channel = v ? +v : null; }), 'Canal du CC')),
      fld('Port', sel([['', 'route de la cible']].concat(outs.map(n => [n, n])).concat(m.port && !outs.includes(m.port) ? [[m.port, m.port + ' (absent)']] : []), m.port || '', v => upd(x => { x.port = v || null; }), 'Port du CC')),
      fld('CC n°', num(m.cc, 0, 127, v => upd(x => { x.cc = v; }), 'Numéro de CC')), fld('Min', num(m.min, 0, 127, v => upd(x => { x.min = v; }), 'Valeur minimale')), fld('Max', num(m.max, 0, 127, v => upd(x => { x.max = v; }), 'Valeur maximale')),
      chk('inversé', m.invert, v => upd(x => { x.invert = v; })), fld('Valeur initiale', h('input', { type: 'number', min: 0, max: 127, value: m.init === null ? '' : m.init, placeholder: '—', 'aria-label': 'Valeur initiale', onchange: e => upd(x => { x.init = e.target.value === '' ? null : +e.target.value; }) })),
      fld('Source', sel([['manual', 'Manuel'], ['dna:energy', 'DNA · énergie'], ['dna:sync', 'DNA · syncope'], ['dna:fill', 'DNA · remplissage'], ['lane:ramp', 'Automation · rampe'], ['lane:random', 'Automation · aléatoire'], ['lane:steps', 'Automation · pas']], src, v => upd(x => { const [k, p] = v.split(':'); x.source = k === 'manual' ? { kind: 'manual' } : k === 'dna' ? { kind: 'dna', param: p } : { kind: 'lane', lane: { type: p } }; }), 'Source du CC')),
      lane && lane.type === 'ramp' ? [fld('De (0–1)', num(lane.from, 0, 1, v => upd(x => { x.source.lane.from = +v; }), 'Rampe de', .05)), fld('À (0–1)', num(lane.to, 0, 1, v => upd(x => { x.source.lane.to = +v; }), 'Rampe à', .05)), fld('Mesures', num(lane.bars, 1, 256, v => upd(x => { x.source.lane.bars = +v; }), 'Durée de la rampe'))] : null,
      lane && lane.type === 'random' ? [fld('Centre (0–1)', num(lane.base, 0, 1, v => upd(x => { x.source.lane.base = +v; }), 'Centre', .05)), fld('Amplitude', num(lane.amp, 0, 1, v => upd(x => { x.source.lane.amp = +v; }), 'Amplitude', .05)), fld('Toutes les (mes.)', num(lane.every, 1, 64, v => upd(x => { x.source.lane.every = +v; }), 'Période'))] : null,
      lane && lane.type === 'steps' ? [fld('Valeurs 0–1 (virgules)', h('input', { type: 'text', value: lane.values.join(','), 'aria-label': 'Valeurs de la lane', onchange: e => upd(x => { x.source.lane.values = e.target.value.split(/[,;\s]+/).filter(Boolean).map(Number); }) })), fld('Pas par', sel([['step', 'pas'], ['bar', 'mesure']], lane.every, v => upd(x => { x.source.lane.every = v; }), 'Unité'))] : null,
      fld('Test (envoi direct)', test),
      h('button', { class: 'btn sm', type: 'button', text: 'Learn', title: 'Bouge un potard sur une entrée MIDI : le n° de CC et le canal sont repris', onclick: () => { V4.state = 'MIDI learn : bouge un contrôleur…'; V4.learn = l => { v4Set(x => { x.ccMaps[i].cc = l.cc; x.ccMaps[i].channel = l.channel; }); V4.state = 'Learn : CC ' + l.cc + ', canal ' + l.channel + '.'; v4Sync(); }; v4Sync(); } }),
      h('button', { class: 'btn sm', type: 'button', text: 'Supprimer', onclick: () => v4Set(x => { x.ccMaps.splice(i, 1); }) })));
  });
  const addBtn = h('button', { class: 'btn', type: 'button', id: 'v4addcc', text: 'Ajouter un CC', onclick: () => v4Set(x => { x.ccMaps.push({ id: 'cc' + (x.ccMaps.length + 1) + '-' + Date.now().toString(36), label: 'CC ' + (x.ccMaps.length + 1), cc: 74, target: { type: 'track', id: 'acid' }, source: { kind: 'manual' } }); }) });
  const devRow = h('div', { class: 'row', style: 'margin-top:10px' }, addBtn,
    h('button', { class: 'btn', type: 'button', id: 'v4adddev', text: 'Nouveau profil d\'appareil', onclick: () => v4Set(x => { const d = GTS3.cc.template(); d.id = 'dev' + (x.devices.length + 1); d.name = 'Appareil ' + (x.devices.length + 1); x.devices.push(d); }) }),
    h('div', { class: 'f' }, h('span', { class: 'lbl', text: 'Importer un profil (.json)' }), h('input', { type: 'file', accept: '.json,application/json', id: 'v4impdev', onchange: e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const o = GTS3.cc.importDevice(r.result); if (!o.ok) { V4.state = 'Profil refusé : ' + o.error + '.'; v4Sync(); return; } v4Set(x => { o.device.id += '-' + (x.devices.length + 1); x.devices.push(o.device); }); }; r.readAsText(f); e.target.value = ''; } })));
  const devs = c.devices.map((d, i) => h('div', { class: 'v4cc', 'data-dev': i },
    h('div', { class: 'f' }, h('span', { class: 'lbl', text: 'Appareil' }), h('input', { type: 'text', value: d.name, 'aria-label': 'Nom de l\'appareil', onchange: e => v4Set(x => { x.devices[i].name = e.target.value; }) })),
    h('div', { class: 'f' }, h('span', { class: 'lbl', text: 'Port' }), sel([['', '—']].concat(outs.map(n => [n, n])).concat(d.port && !outs.includes(d.port) ? [[d.port, d.port + ' (absent)']] : []), d.port, v => v4Set(x => { x.devices[i].port = v; }), 'Port de l\'appareil')),
    h('div', { class: 'f' }, h('span', { class: 'lbl', text: 'Canal' }), num(d.channel, 1, 16, v => v4Set(x => { x.devices[i].channel = +v; }), 'Canal de l\'appareil')),
    h('span', { class: 'hint', text: d.ccs.length + ' CC déclaré(s). Liste des CC : fichier JSON (export / import).' }),
    h('button', { class: 'btn sm', type: 'button', text: 'Créer les CC du profil', onclick: () => v4Set(x => { GTS3.cc.mapsFromDevice(x.devices[i]).forEach(m => { if (!x.ccMaps.some(y => y.id === m.id)) x.ccMaps.push(m); }); }) }),
    h('button', { class: 'btn sm', type: 'button', text: 'Exporter', onclick: () => saveFile('profil-' + d.id + '.json', GTS3.cc.exportDevice(d), 'profil d\'appareil') }),
    h('button', { class: 'btn sm', type: 'button', text: 'Supprimer', onclick: () => v4Set(x => { x.devices.splice(i, 1); }) })));
  return h('div', {}, box, devRow, devs, h('p', { class: 'hint', text: 'Aucun profil de machine n\'est fourni : les numéros de CC de tes machines (Sub Phatty, K-2, MB33, Shruti-1, MPC X, RS-7000) sont à saisir d\'après leur documentation, ou avec « Learn ». Les CC actifs avec valeur initiale sont envoyés au démarrage ; les sources non manuelles sont envoyées pendant la lecture (seulement quand la valeur change).' }));
}
