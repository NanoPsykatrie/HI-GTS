/* HI-GTS M2 — scheduler MIDI live pour le projet canonique à 13 parties.
   Horloge indépendante du transport V2.2. L'output est un adaptateur Web MIDI (send(bytes, timestamp)).
   Tests avec port factice uniquement ; la réception Ableton/matériel doit être validée séparément. */
GTS3.Midi13Live = (() => {
  const LEADS = new Set(['lead_1', 'lead_2']);
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  function notesFor(track, step) {
    if (LEADS.has(track.roleId) && Array.isArray(step.notes) && step.notes.length)
      return [...new Set(step.notes.map(n => Math.round(clamp(Number(n) || 0, 0, 127)))].slice(0, 8));
    return [Math.round(clamp(Number(step.note) || 0, 0, 127))];
  }
  function Player(options) {
    options = options || {};
    this.now = typeof options.now === 'function' ? options.now : () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    this.lookaheadMs = clamp(Number(options.lookaheadMs) || 100, 20, 250);
    this.maxStepsPerPump = clamp(Math.round(Number(options.maxStepsPerPump) || 64), 1, 512);
    this.output = null; this.project = null; this.running = false; this.nextStep = 0;
    this.nextAt = 0; this.stepMs = 0; this.scheduledUntil = 0; this.sent = 0; this.errors = []; this.activeChannels = new Set();
  }
  Player.prototype.start = function (project, output, startAt) {
    if (this.running) this.stop();
    if (!GTS3.ProjectModel.isCanonicalProject(project)) throw new TypeError('projet MIDI 13 non canonique');
    if (!output || typeof output.send !== 'function') throw new TypeError('sortie MIDI invalide');
    const bpm = clamp(Number(project.bpm) || 147, 100, 220);
    this.project = project; this.output = output; this.stepMs = 60000 / bpm / 4;
    this.nextAt = Number.isFinite(startAt) ? startAt : this.now() + 30;
    this.scheduledUntil = this.nextAt; this.nextStep = 0; this.sent = 0; this.errors = []; this.activeChannels = new Set(); this.running = true;
    return { bpm, stepMs: this.stepMs, startAt: this.nextAt, tracks: project.v3tracks.length };
  };
  Player.prototype._send = function (bytes, ts) {
    try { this.output.send(bytes, ts); this.sent++; this.scheduledUntil = Math.max(this.scheduledUntil, ts); if ((bytes[0] & 0xF0) === 0x90 && bytes[2] > 0) this.activeChannels.add(bytes[0] & 15); return true; }
    catch (error) { this.errors.push(String(error && error.message || error)); return false; }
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
        const notes = notesFor(track, step), channel = track.midi.channel - 1;
        const velocity = Math.round(clamp(Number(step.velocity) || 100, 1, 127));
        const offset = clamp(Number(step.offset) || 0, -0.5, 0.5) * this.stepMs;
        const at = Math.max(this.nextAt, this.nextAt + offset);
        const duration = clamp(Number(step.duration) || 1, 0.01, 4096) * this.stepMs;
        for (const note of notes) {
          this._send([0x90 | channel, note, velocity], at);
          this._send([0x80 | channel, note, 0], at + Math.max(1, duration));
        }
      }
      this.nextAt += this.stepMs; this.nextStep++; count++;
    }
    return count;
  };
  Player.prototype.stop = function () {
    if (!this.output) { this.running = false; return { noteOffs: 0, panic: 0, errors: this.errors.slice() }; }
    const flushAt = Math.max(this.now() + 2, this.scheduledUntil + 2);
    let noteOffs = 0, panic = 0;
    // Les Note-Off programmés après leur Note-On (y compris les Note-On futurs déjà confiés au port)
    // garantissent que l'arrêt n'envoie pas un Off avant un On horodaté.
    for (const track of (this.project && this.project.v3tracks) || []) {
      const channel = track.midi.channel - 1;
      const pattern = track.pattern;
      const notes = new Set();
      pattern.steps.forEach(step => { if (step.on) notesFor(track, step).forEach(n => notes.add(n)); });
      notes.forEach(note => { if (this._send([0x80 | channel, note, 0], flushAt)) noteOffs++; });
    }
    // CC123 uniquement sur les canaux effectivement utilisés par cette instance : ne pas couper 14–16 ni des canaux inutilisés.
    for (const channel of this.activeChannels) {
      if (this._send([0xB0 | channel, 123, 0], flushAt + 1)) panic++;
    }
    this.activeChannels.clear();
    this.running = false; this.project = null; this.output = null;
    return { noteOffs, panic, errors: this.errors.slice(), flushAt };
  };
  return Object.freeze({ Player, notesFor });
})();
