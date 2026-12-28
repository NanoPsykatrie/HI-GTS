/* HI-GTS M2 — scheduler MIDI live pour le projet canonique à 13 parties.
   Horloge indépendante du transport V2.2. L'output est un adaptateur Web MIDI (send(bytes, timestamp)).
   Les tests fake-output ne prouvent pas la réception Ableton/matériel. */
GTS3.Midi13Live = (() => {
  const LEADS = new Set(['lead_1', 'lead_2']);
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  function notesFor(track, step) {
    if (LEADS.has(track.roleId) && Array.isArray(step.notes) && step.notes.length)
      return [...new Set(step.notes.map(n => Math.round(clamp(Number(n) || 0, 0, 127))) )].slice(0, 8);
    return [Math.round(clamp(Number(step.note) || 0, 0, 127))];
  }
  function Player(options) {
    options = options || {};
    this.now = typeof options.now === 'function' ? options.now : () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    this.random = typeof options.random === 'function' ? options.random : Math.random;
    this.lookaheadMs = clamp(Number(options.lookaheadMs) || 100, 20, 250);
    this.maxStepsPerPump = clamp(Math.round(Number(options.maxStepsPerPump) || 64), 1, 512);
    this.output = null; this.project = null; this.running = false; this.nextStep = 0;
    this.nextAt = 0; this.stepMs = 0; this.scheduledUntil = 0; this.lastNoteOnAt = 0; this.sent = 0;
    this.errors = []; this.activeChannels = new Set(); this.knownNotes = new Set();
  }
  Player.prototype._send = function (bytes, ts) {
    try {
      this.output.send(bytes, ts); this.sent++;
      this.scheduledUntil = Math.max(this.scheduledUntil, ts);
      const kind = bytes[0] & 0xF0, channel = bytes[0] & 15, key = channel + ':' + bytes[1];
      if (kind === 0x90 && bytes[2] > 0) { this.activeChannels.add(channel); this.knownNotes.add(key); this.lastNoteOnAt = Math.max(this.lastNoteOnAt, ts); }
      return true;
    } catch (error) { this.errors.push(String(error && error.message || error)); return false; }
  };
  Player.prototype.start = function (project, output, startAt) {
    if (this.running) this.stop();
    if (!GTS3.ProjectModel.isCanonicalProject(project)) throw new TypeError('projet MIDI 13 non canonique');
    if (!output || typeof output.send !== 'function') throw new TypeError('sortie MIDI invalide');
    const bpm = clamp(Number(project.bpm) || 147, 100, 220);
    this.project = project; this.output = output; this.stepMs = 60000 / bpm / 4;
    this.nextAt = Number.isFinite(startAt) ? startAt : this.now() + 30;
    this.scheduledUntil = this.nextAt; this.lastNoteOnAt = this.nextAt; this.nextStep = 0; this.sent = 0;
    this.errors = []; this.activeChannels = new Set(); this.knownNotes = new Set(); this.running = true;
    return { bpm, stepMs: this.stepMs, startAt: this.nextAt, tracks: project.v3tracks.length };
  };
  Player.prototype.pump = function (now) {
    if (!this.running) return 0;
    now = Number.isFinite(now) ? now : this.now();
    const limit = now + this.lookaheadMs; let count = 0;
    while (this.nextAt <= limit && count < this.maxStepsPerPump) {
      const globalStep = this.nextStep;
      for (const track of this.project.v3tracks) {
        if (!track.enabled || !track.midi.enabled || track.mixer.mute) continue;
        const len = track.pattern.length, step = track.pattern.steps[globalStep % len];
        if (!step || !step.on || Number(step.probability) <= 0) continue;
        if (Number(step.probability) < 100 && this.random() * 100 >= Number(step.probability)) continue;
        const notes = notesFor(track, step), channel = track.midi.channel - 1;
        const baseVelocity = Number(step.velocity) || 100;
        const velocity = Math.round(clamp(baseVelocity + (step.accent ? 20 : 0), 1, 127));
        const offset = clamp(Number(step.offset) || 0, -0.5, 0.5) * this.stepMs;
        const baseAt = this.nextAt + offset;
        const ratchets = Math.round(clamp(Number(step.ratchet) || 1, 1, 16));
        const duration = clamp(Number(step.duration) || 1, 0.01, 4096) * this.stepMs / ratchets;
        for (let r = 0; r < ratchets; r++) {
          const at = baseAt + r * this.stepMs / ratchets;
          // Ne pas rabattre les événements en retard sur now+1 : cela ferait jouer
          // plusieurs pas simultanément après un blocage du thread principal.
          if (at <= now + 1) continue;
          for (const note of notes) {
            this._send([0x90 | channel, note, velocity], at);
            this._send([0x80 | channel, note, 0], at + Math.max(1, duration));
          }
        }
      }
      this.nextAt += this.stepMs; this.nextStep++; count++;
    }
    return count;
  };
  Player.prototype.stop = function () {
    if (!this.output) { this.running = false; return { noteOffs: 0, panic: 0, errors: this.errors.slice() }; }
    let cleared = false;
    if (typeof this.output.clear === 'function') {
      try { this.output.clear(); cleared = true; }
      catch (error) { this.errors.push('output.clear: ' + String(error && error.message || error)); }
    }
    // clear() annule les messages horodatés encore en attente. Sans clear(), attendre le
    // dernier Note-On déjà confié au port (pas le dernier Note-Off, qui peut être très loin).
    // Les Note-Off futurs déjà en file restent inoffensifs après le flush/panic.
    const flushAt = cleared ? this.now() + 2 : Math.max(this.now() + 2, this.lastNoteOnAt + 2);
    let noteOffs = 0, panic = 0;
    const notes = Array.from(this.knownNotes);
    for (const item of notes) {
      const split = item.split(':'), channel = Number(split[0]), note = Number(split[1]);
      if (this._send([0x80 | channel, note, 0], flushAt)) noteOffs++;
    }
    for (const channel of this.activeChannels) {
      if (this._send([0xB0 | channel, 123, 0], flushAt + 1)) panic++;
    }
    this.activeChannels.clear(); this.knownNotes.clear();
    this.running = false; this.project = null; this.output = null;
    return { noteOffs, panic, errors: this.errors.slice(), flushAt, pendingQueueCleared: cleared };
  };
  return Object.freeze({ Player, notesFor });
})();
