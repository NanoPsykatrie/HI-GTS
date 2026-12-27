/* GTS V3 — file d'envoi MIDI portable (multi-ports) et configuration MIDI du projet.
   AUCUNE dépendance au navigateur : les ports sont des ADAPTATEURS (voir ports.js) ; l'heure vient de `now()` fourni par l'environnement.
   Reprend le principe validé en v2.2 (B2) : messages gardés dans une file logicielle, envoyés seulement s'ils tombent dans l'horizon,
   avec leur horodatage exact ; registre des Note-On partis pour pouvoir fermer proprement à l'arrêt.
   STATUT : logique testée en SIMULATION (ports factices). Aucune validation sur matériel réel (voir docs/20, liste H). */
GTS3.midi = (function (V, U) {
  const PRIO = b => { const s = b[0]; if (s === 0xFC) return 0; if ((s & 0xF0) === 0x80 || ((s & 0xF0) === 0x90 && b[2] === 0)) return 1; if ((s & 0xF0) === 0xB0) return 2; if (s === 0xFA || s === 0xFB) return 3; if (s === 0xF8) return 4; return 5; };
  const isRealtime = b => b[0] >= 0xF8;
  const isSPP = b => b[0] === 0xF2;                         // dev.3 : Song Position Pointer (3 octets, système commun, pas temps réel)
  const isNoteOn = b => (b[0] & 0xF0) === 0x90 && b[2] > 0;
  const isNoteOff = b => (b[0] & 0xF0) === 0x80 || ((b[0] & 0xF0) === 0x90 && b[2] === 0);
  const validBytes = b => Array.isArray(b) && b.length >= 1 && b.length <= 3 && b.every(x => Number.isInteger(x) && x >= 0 && x <= 255) &&
    (b[0] >= 0xF8 ? b.length === 1 : (b[0] & 0x80) !== 0 && b.slice(1).every(x => x <= 127));

  function SendQueue(o) {
    this.now = o.now; this.horizon = o.horizonMs === undefined ? 60 : o.horizonMs;
    this.ports = new Map(); this.q = []; this.ledger = []; this.seq = 0;
    this.stats = { sent: 0, blocked: 0, deduped: 0, missing: 0, invalid: 0 };
  }
  SendQueue.prototype.setPort = function (name, out) { const bad = GTS3.ports.validate('midiOut', out); if (bad.length) throw new Error('port « ' + name + ' » invalide : ' + bad.join(', ')); this.ports.set(name, out); };
  /* Hot removal: make a best-effort panic while the old adapter is still reachable, then
     discard its queued messages AND ledger. A later reconnect under the same name must not
     inherit stale note identities. A failed send is reported; Web MIDI cannot confirm delivery. */
  SendQueue.prototype.removePort = function (name) {
    const p = this.ports.get(name), queuedBefore = this.q.length;
    const active = this.ledger.filter(l => l.port === name && !l.off);
    const errors = [];
    let noteOffAttempts = 0, panicAttempts = 0;
    if (p) {
      active.forEach(l => {
        noteOffAttempts++;
        try { p.send([0x80 | l.ch, l.note, 0]); }
        catch (error) { errors.push({ phase: 'note-off', channel: l.ch, note: l.note, message: error && error.message ? error.message : String(error) }); }
      });
      if (active.length && (p.caps || {}).cc !== false) {
        for (let ch = 0; ch < 16; ch++) {
          panicAttempts++;
          try { p.send([0xB0 | ch, 123, 0]); }
          catch (error) { errors.push({ phase: 'all-notes-off', channel: ch, message: error && error.message ? error.message : String(error) }); }
        }
      }
    }
    this.ports.delete(name);
    this.q = this.q.filter(m => m.port !== name);
    this.ledger = this.ledger.filter(l => l.port !== name);
    return {
      port: name, removed: !!p, activeNotes: active.length,
      queuedRemoved: queuedBefore - this.q.length,
      noteOffAttempts, panicAttempts, errors
    };
  };
  SendQueue.prototype.push = function (port, bytes, ts, meta) {
    if (!validBytes(bytes)) { this.stats.invalid++; return false; }
    this.q.push({ port, bytes: bytes.slice(), ts, seq: this.seq++, meta: meta || null }); return true;
  };
  SendQueue.prototype.cancel = function (pred) { const n = this.q.length; this.q = this.q.filter(m => !pred(m)); return n - this.q.length; };
  SendQueue.prototype.pending = function () { return this.q.length; };
  /* pred (facultatif) : n'envoie que les messages qui le satisfont (ex. seulement le transport) ; les autres restent en file. */
  SendQueue.prototype.pump = function (pred) {
    const now = this.now(), lim = now + this.horizon, due = [], rest = [];
    for (const m of this.q) ((!pred || pred(m)) && m.ts <= lim ? due : rest).push(m);
    this.q = rest;
    due.sort((a, b) => a.ts - b.ts || PRIO(a.bytes) - PRIO(b.bytes) || a.seq - b.seq);
    const seen = new Set();
    for (const m of due) {
      const key = m.port + '|' + m.bytes.join(',') + '|' + m.ts;
      if (!isRealtime(m.bytes) && seen.has(key)) { this.stats.deduped++; continue; }      // même message, même port, même instant : envoi en double évité
      seen.add(key);
      const p = this.ports.get(m.port);
      if (!p) { this.stats.missing++; continue; }                                         // port absent : on n'envoie PAS ailleurs
      const c = p.caps || {};
      if (isRealtime(m.bytes) && !((m.bytes[0] === 0xF8 && c.clock) || (m.bytes[0] !== 0xF8 && c.transport))) { this.stats.blocked++; continue; }
      if ((m.bytes[0] & 0xF0) === 0xB0 && c.cc === false) { this.stats.blocked++; continue; }
      if (((m.bytes[0] & 0xF0) === 0x90 || (m.bytes[0] & 0xF0) === 0x80) && c.note === false) { this.stats.blocked++; continue; }
      p.send(m.bytes, m.ts); this.stats.sent++;
      if (isNoteOn(m.bytes)) this.ledger.push({ port: m.port, ch: m.bytes[0] & 15, note: m.bytes[1], on: m.ts, off: false });
      else if (isNoteOff(m.bytes)) { const l = this.ledger.find(x => !x.off && x.port === m.port && x.ch === (m.bytes[0] & 15) && x.note === m.bytes[1]); if (l) l.off = true; }
    }
    if (this.ledger.length > 512) this.ledger = this.ledger.filter(l => !l.off);
    return due.length;
  };
  /* Arrêt propre : file abandonnée ; Note-Off pour toute note sans Note-Off envoyé ; CC123 sur les 16 canaux des ports qui ont reçu des notes.
     Un Note-On déjà CONFIÉ au port avec un horodatage futur (≤ horizon) jouera quand même : son Note-Off est donc horodaté sur le même instant
     (note de durée nulle, comme la v2.2) ; un Note-Off immédiat partirait AVANT lui et la note resterait bloquée. CC123 : après la dernière de ces notes. */
  SendQueue.prototype.stopAll = function () {
    this.q = [];
    const now = this.now(), usedPorts = new Map();
    const send = (p, b, ts) => { if (ts !== undefined && ts > now) p.send(b, ts); else p.send(b); };
    this.ledger.forEach(l => {
      const p = this.ports.get(l.port), fut = l.on > now ? l.on : undefined;
      if (!usedPorts.has(l.port)) usedPorts.set(l.port, undefined);
      if (fut !== undefined && (usedPorts.get(l.port) === undefined || fut > usedPorts.get(l.port))) usedPorts.set(l.port, fut);
      if (!l.off) { if (p) send(p, [0x80 | l.ch, l.note, 0], fut); l.off = true; }
    });
    usedPorts.forEach((lastTs, n) => { const p = this.ports.get(n); if (p && (p.caps || {}).cc !== false) for (let c = 0; c < 16; c++) send(p, [0xB0 | c, 123, 0], lastTs); });
    this.ledger = [];
  };

  /* ---- Configuration MIDI du projet (S.v3midi), assainie ---- */
  const MODES = ['internal', 'master', 'slave'], LOSS = ['stop', 'freerun'];
  const str = (x, d) => (typeof x === 'string' && x.length && x.length <= 120 ? x : d);
  function sanitizeConf(raw, notes) {
    notes = notes || []; const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const sy = o.sync && typeof o.sync === 'object' ? o.sync : {};
    const sync = {
      mode: MODES.includes(sy.mode) ? sy.mode : 'internal',
      outputs: Array.isArray(sy.outputs) ? [...new Set(sy.outputs.filter(x => typeof x === 'string' && x.length && x.length <= 120))].slice(0, 16) : [],
      input: typeof sy.input === 'string' && sy.input.length <= 120 ? sy.input : '',
      lossPolicy: LOSS.includes(sy.lossPolicy) ? sy.lossPolicy : 'stop',
      lossMs: V.clamp(Math.round(+sy.lossMs) || 500, 100, 5000),
      leadMs: sy.leadMs === null || sy.leadMs === '' || sy.leadMs === undefined || !Number.isFinite(+sy.leadMs) ? 30 : V.clamp(Math.round(+sy.leadMs), 0, 100),   // avance (ms) donnée à l'audio pour un pas cadencé par l'horloge externe
      followTempo: sy.followTempo !== false, followTransport: sy.followTransport !== false,
      clockWhenStopped: !!sy.clockWhenStopped, autoStartOnClock: !!sy.autoStartOnClock,
    };
    if (sy.mode !== undefined && !MODES.includes(sy.mode)) notes.push('MIDI : mode de synchro « ' + String(sy.mode) + ' » inconnu, remplacé par « internal ».');
    const routes = {};
    if (o.routes && typeof o.routes === 'object') Object.keys(o.routes).forEach(id => { if (V.trackIds().includes(id) && o.routes[id] && typeof o.routes[id].port === 'string' && o.routes[id].port.length <= 120) routes[id] = { port: o.routes[id].port }; else notes.push('MIDI : route « ' + id + ' » ignorée.'); });
    return { v: 1, sync, routes, ccMaps: GTS3.cc ? GTS3.cc.sanitizeMaps(o.ccMaps, notes) : [], devices: GTS3.cc ? GTS3.cc.sanitizeDevices(o.devices, notes) : [] };
  }
  /* Avertissements de configuration (jamais bloquants) : boucle de synchro, ports absents, canaux partagés. */
  function warnings(conf, avail, S) {
    const w = [], sy = conf.sync, outs = (avail && avail.outputs) || [], ins = (avail && avail.inputs) || [];
    if (sy.mode === 'master' && !sy.outputs.length) w.push('Mode maître sans sortie choisie : aucune horloge ne sera envoyée.');
    if (sy.mode === 'slave' && !sy.input) w.push('Mode esclave sans entrée choisie : GTS ne suivra aucune horloge.');
    if (sy.mode === 'master' && sy.input) w.push('Mode maître : l\'entrée « ' + sy.input + ' » est ignorée pour l\'horloge (aucune boucle de synchro).');
    if (sy.mode === 'slave' && sy.outputs.length) w.push('Mode esclave : aucune horloge n\'est renvoyée sur les sorties (pas de MIDI Thru d\'horloge).');
    if (sy.mode === 'slave' && sy.input && sy.outputs.some(o => o === sy.input)) w.push('Une sortie porte le même nom que l\'entrée d\'horloge (« ' + sy.input + ' ») : risque de boucle si l\'appareil renvoie l\'horloge.');
    sy.outputs.forEach(o => { if (outs.length && !outs.includes(o)) w.push('Sortie de synchro « ' + o + ' » absente.'); });
    if (sy.mode === 'slave' && sy.input && ins.length && !ins.includes(sy.input)) w.push('Entrée d\'horloge « ' + sy.input + ' » absente.');
    Object.keys(conf.routes).forEach(id => { if (outs.length && !outs.includes(conf.routes[id].port)) w.push('Piste ' + id.toUpperCase() + ' : port « ' + conf.routes[id].port + ' » absent — ses notes ne sont envoyées nulle part.'); });
    if (S) { const g = {}; S.tracks.forEach(t => { const k = ((conf.routes[t.id] || {}).port || '(défaut)') + ' · canal ' + t.ch; (g[k] = g[k] || []).push(t); });
      Object.keys(g).forEach(k => { if (g[k].length > 1 && !g[k].every(t => t.type === 'drum')) w.push('Conflit : ' + g[k].map(t => t.name).join(' + ') + ' sur ' + k + ' (pistes mélodiques sur le même port et canal).'); }); }
    return w;
  }
  return { SendQueue, sanitizeConf, warnings, validBytes, isRealtime, isSPP, isNoteOn, isNoteOff, PRIO, MODES, LOSS };
})(GTS3.v2, GTS3.util);
