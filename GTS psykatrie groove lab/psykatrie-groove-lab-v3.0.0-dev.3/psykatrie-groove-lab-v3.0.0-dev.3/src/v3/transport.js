/* GTS V3 — transport et synchronisation MIDI : MAÎTRE, ESCLAVE, contrôleur (anti-boucle).
   Octets temps réel : F8 horloge (24 par noire = 6 par pas de double-croche), FA Start, FB Continue, FC Stop.
   Portable (aucun DOM). Testé en SIMULATION : aucune garantie de comportement sur un appareil réel tant que les tests matériels
   (docs/20, liste H : H-SYNC-1…) ne sont pas faits. Les attentes de timing d'un appareil donné (premier F8 après Start, etc.) sont des hypothèses. */
GTS3.transport = (function (V, U) {
  const CLOCK = 0xF8, START = 0xFA, CONTINUE = 0xFB, STOP = 0xFC, SPP = 0xF2, PPQN = 24, PPS = 6;      // 6 impulsions par pas (16ᵉ)

  /* ---------- MAÎTRE : produit des messages horodatés dans une SendQueue, sur les ports choisis ---------- */
  function Master(o) { this.q = o.queue; this.ports = (o.ports || []).slice(); this.clockWhenStopped = !!o.clockWhenStopped; this.running = false; this.pulses = 0; this.lastStepEnd = null; }
  Master.prototype.setPorts = function (p) { this.ports = p.slice(); };
  Master.prototype._all = function (bytes, ts, meta) { this.ports.forEach(p => this.q.push(p, bytes, ts, meta)); };
  Master.prototype.start = function (ts) { this.running = true; this.pulses = 0; this._all([START], ts, { k: 'transport' }); };
  Master.prototype.continue = function (ts) { this.running = true; this._all([CONTINUE], ts, { k: 'transport' }); };
  Master.prototype.stop = function (ts) {
    this.running = false;
    this.q.cancel(m => m.meta && m.meta.k === 'clock' && this.ports.includes(m.port));          // les impulsions programmées mais non parties ne partiront pas
    this._all([STOP], ts, { k: 'transport' });
  };
  /* dev.3 (décision 3) : impulsion d'horloge émise À L'ARRÊT quand l'option clockWhenStopped est active (certaines boîtes à rythmes / arpégiateurs
     ont besoin d'une horloge permanente). Une seule impulsion par appel : l'interface cadence les appels (minuteur indépendant de la lecture). */
  Master.prototype.idle = function (tMs) { if (this.running || !this.clockWhenStopped) return 0; this._all([CLOCK], tMs, { k: 'clock', idle: true }); return 1; };
  Master.prototype.setClockWhenStopped = function (v) { this.clockWhenStopped = !!v; };
  /* Un pas démarre à tMs et dure stepMs : 6 impulsions réparties régulièrement (l'horloge ne suit PAS le swing : elle reste régulière). */
  Master.prototype.step = function (tMs, stepMs) {
    if (!this.running && !this.clockWhenStopped) return 0;
    for (let k = 0; k < PPS; k++) this._all([CLOCK], tMs + (k * stepMs) / PPS, { k: 'clock' });
    this.pulses += PPS; return PPS;
  };

  /* ---------- ESCLAVE : transforme des octets reçus (avec leur heure d'arrivée) en événements ----------
     Le transport (Start/Continue/Stop) et l'horloge (F8) sont deux flux indépendants :
       followTransport=false : on ignore Start/Stop/Continue (on peut suivre le tempo seul) ;
       followTempo (dev.3) : le tempo est TOUJOURS mesuré et annoncé (événement 'tempo') ; followTempo ne décide plus que de l'écriture du tempo du projet
                           par l'interface. Les durées et le swing se calculent sur le tempo mesuré (décision 4).
     Position (dev.3, décisions 1 et 5) : le compteur d'impulsions (pulse) et l'index de pas sont la POSITION. Start → 0 ; Song Position Pointer (F2, 14 bits,
     en « MIDI beats » = 6 impulsions = 1 pas) → position*6 ; Continue reprend à la position courante (celle du SPP reçu, sinon la dernière jouée).
     Retour d'horloge après perte (décision 2) : les impulsions manquantes sont estimées (round(durée de la coupure / intervalle) − 1) et ajoutées au
     compteur, la grille des pas reste alignée sur celle du maître.
     Événements : {type:'start'|'continue'|'stop'|'step'|'tempo'|'lost'|'recovered'|'spp', t, …}                                              */
  function Slave(o) {
    this.on = o.onEvent; this.lossMs = o.lossMs || 500; this.policy = o.policy || 'stop';
    this.followTempo = o.followTempo !== false; this.followTransport = o.followTransport !== false; this.autoStart = !!o.autoStartOnClock;
    this.running = false; this.pulse = 0; this.stepIndex = 0; this.last = null; this.iv = []; this.bpm = null; this.lost = false; this.clockCount = 0; this.ignored = 0;
    this.ivMs = null; this.lostLast = null; this.malformed = 0; this.missedTotal = 0;
  }
  Slave.prototype._emit = function (e) { this.on(e); };
  Slave.prototype.feed = function (bytes, t) {
    const s = bytes[0];
    if (s === CLOCK) {
      if (this.lost) {
        let missed = 0;
        if (this.running && this.ivMs && this.lostLast !== null) {                          // dev.3 : réaligne la grille sur celle du maître
          missed = Math.max(0, Math.round((t - this.lostLast) / this.ivMs) - 1);
          this.pulse += missed; this.stepIndex = Math.ceil(this.pulse / PPS); this.missedTotal += missed;
        }
        this.lost = false; this.last = null; this.iv = []; this.lostLast = null; this._emit({ type: 'recovered', t, missed });
      }
      this.clockCount++;
      if (this.last !== null) {
        const d = t - this.last;
        if (d > 0 && d < 1000) { this.iv.push(d); if (this.iv.length > PPQN) this.iv.shift(); }
        if (this.iv.length >= 4) { const sorted = this.iv.slice().sort((a, b) => a - b); this.ivMs = sorted[sorted.length >> 1]; }
        if (this.iv.length >= 12) {
          const sorted = this.iv.slice().sort((a, b) => a - b), med = sorted[sorted.length >> 1];
          const good = this.iv.filter(x => Math.abs(x - med) <= .3 * med);                   // rejette les intervalles aberrants (gigue de l'événement MIDI)
          const bpm = 60000 / ((good.reduce((a, b) => a + b, 0) / good.length) * PPQN);
          if (this.bpm === null || Math.abs(bpm - this.bpm) >= .5) { this.bpm = bpm; this._emit({ type: 'tempo', bpm: +bpm.toFixed(2), t }); }
        }
      }
      this.last = t;
      if (!this.running && this.autoStart && this.followTransport) { this.running = true; this.pulse = 0; this.stepIndex = 0; this._emit({ type: 'start', t, auto: true }); }
      if (this.running) {
        if (this.pulse % PPS === 0) { this._emit({ type: 'step', index: this.stepIndex, t }); this.stepIndex++; }
        this.pulse++;
      }
      return;
    }
    if (s === SPP) {                                                                           // Song Position Pointer : 3 octets, LSB puis MSB (7 bits chacun)
      if (bytes.length !== 3 || bytes[1] > 127 || bytes[2] > 127) { this.malformed++; return; }
      if (!this.followTransport) { this.ignored++; return; }
      const pos = (bytes[2] << 7) | bytes[1];
      this.pulse = pos * PPS; this.stepIndex = pos; this._emit({ type: 'spp', pos, t });
      return;
    }
    if (s === START || s === CONTINUE || s === STOP) {
      if (!this.followTransport) { this.ignored++; return; }
      if (s !== STOP) { this.last = null; this.iv = []; }                                  // dev.3 : l'horloge a pu s'arrêter pendant le Stop : l'ancienne dernière impulsion ne doit pas déclencher une « perte » dès le Continue/Start
      if (s === START) { this.running = true; this.pulse = 0; this.stepIndex = 0; this._emit({ type: 'start', t }); }
      else if (s === CONTINUE) { this.running = true; this._emit({ type: 'continue', t, pos: this.stepIndex }); }
      else { if (this.running) { this.running = false; this._emit({ type: 'stop', t }); } }
    }
  };
  /* À appeler régulièrement (ex. 100 ms) : détecte la perte d'horloge. Ne se déclenche que si l'horloge a déjà été reçue ET que le transport tourne. */
  Slave.prototype.check = function (now) {
    if (this.last === null || this.lost || !this.running) return;
    if (now - this.last > this.lossMs) { this.lost = true; this.lostLast = this.last; this._emit({ type: 'lost', t: now, policy: this.policy }); if (this.policy === 'stop') { this.running = false; this._emit({ type: 'stop', t: now, reason: 'perte d\'horloge' }); } }
  };

  /* ---------- CONTRÔLEUR : un seul mode à la fois (interne / maître / esclave) = pas de conflit de maître ni de boucle ---------- */
  function Controller(o) { this.mode = 'internal'; this.master = o.master; this.makeSlave = o.makeSlave; this.slave = null; this.log = []; this.ignoredRealtime = 0; }
  Controller.prototype.setMode = function (mode, conf) {
    if (!GTS3.midi.MODES.includes(mode)) throw new Error('mode de synchro inconnu : ' + mode);
    if (this.mode === 'master' && mode !== 'master' && this.master.running) this.master.stop(this.master.q.now());   // quitter le mode maître arrête proprement le transport émis
    this.mode = mode;
    this.slave = mode === 'slave' ? this.makeSlave(conf) : null;
    if (mode === 'master') this.master.setPorts(conf.outputs);
    if (mode !== 'master') this.master.setPorts([]);                                  // en interne ou esclave : AUCUN message temps réel émis
  };
  /* Octets reçus : seul le mode esclave les traite. En mode maître ou interne, l'horloge entrante est comptée et IGNORÉE (anti-boucle). */
  Controller.prototype.onInput = function (bytes, t) {
    if (!GTS3.midi.isRealtime(bytes) && !GTS3.midi.isSPP(bytes)) return;                       // dev.3 : le Song Position Pointer (F2) est transmis à l'esclave
    if (this.mode !== 'slave') { this.ignoredRealtime++; return; }
    this.slave.feed(bytes, t);
  };
  return { Master, Slave, Controller, CLOCK, START, CONTINUE, STOP, SPP, PPQN, PPS };
})(GTS3.v2, GTS3.util);
