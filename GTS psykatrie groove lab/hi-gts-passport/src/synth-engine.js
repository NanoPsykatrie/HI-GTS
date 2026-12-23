/* =====================================================================
   HI-GTS — Synth Engine (Étape 1 de la proposition)
   Moteur de synthèse polyphonique indépendant du GHI.
   Encodage : UTF-8 sans BOM
   ===================================================================== */

'use strict';

/* =====================================================================
   CONSTANTES & UTILITAIRES
   ===================================================================== */

const PI = Math.PI;
const TAU = 2 * PI;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const hzOf = m => 440 * Math.pow(2, (m - 69) / 12);
const midiOf = h => 69 + 12 * Math.log2(h / 440);

const clamp01 = x => clamp(x, 0, 1);

/* Générateur de bruit déterministe (xorshift32) */
class Noise {
  constructor(seed) {
    this.s = (seed >>> 0) || 2463534242;
  }
  next() {
    let x = this.s;
    x ^= x << 13;
    x >>>= 0;
    x ^= x >>> 17;
    x ^= x << 5;
    x >>>= 0;
    this.s = x;
    return x / 2147483648 - 1;
  }
}

/* =====================================================================
   OSCILLATEURS
   ===================================================================== */

/* Oscillateur à bande limitée (polyBLEP pour saw/square) */
class Oscillator {
  constructor(sampleRate, type = 'saw') {
    this.sampleRate = sampleRate;
    this.type = type; // 'sine', 'triangle', 'saw', 'square', 'pulse'
    this.phase = 0;
    this.freq = 440;
    this.detune = 0;
    this.pulseWidth = 0.5;
  }

  setFreq(freq) {
    this.freq = freq;
  }

  setDetune(cents) {
    this.detune = cents;
  }

  setPulseWidth(pw) {
    this.pulseWidth = clamp(pw, 0.01, 0.99);
  }

  /* polyBLEP pour discontinuités */
  pblep(t, dt) {
    if (t < dt) {
      t /= dt;
      return t + t - t * t - 1;
    }
    if (t > 1 - dt) {
      t = (t - 1) / dt;
      return t * t + t + t + 1;
    }
    return 0;
  }

  process() {
    const sr = this.sampleRate;
    const dt = (this.freq * Math.pow(2, this.detune / 1200)) / sr;
    let out = 0;

    this.phase += dt;
    if (this.phase >= 1) this.phase -= 1;

    const p = this.phase;

    switch (this.type) {
      case 'sine':
        out = Math.sin(TAU * p);
        break;

      case 'triangle':
        out = 2 * Math.abs(2 * (p < 0.5 ? p : 1 - p) - 0.5) - 1;
        break;

      case 'saw':
        out = 2 * p - 1 - this.pblep(p, dt);
        break;

      case 'square':
        out = p < 0.5 ? 1 : -1;
        out += this.pblep(p, dt);
        out -= this.pblep((p + 0.5) % 1, dt);
        break;

      case 'pulse':
        out = p < this.pulseWidth ? 1 : -1;
        out += this.pblep(p, dt);
        out -= this.pblep((p + this.pulseWidth) % 1, dt);
        break;

      default:
        out = 0;
    }

    return out;
  }
}

/* =====================================================================
   FILTRE SVF (State Variable Filter) 12 dB/oct par voix
   ===================================================================== */

class SVF {
  constructor() {
    this.ic1 = 0;
    this.ic2 = 0;
    this.lp = 0;
    this.bp = 0;
    this.hp = 0;
    this.a1 = 1;
    this.a2 = 0;
    this.a3 = 0;
    this.k = 1;
  }

  set(sr, f, q) {
    const g = Math.tan(PI * clamp(f, 10, sr * 0.45) / sr);
    this.k = 1 / q;
    this.a1 = 1 / (1 + g * (g + this.k));
    this.a2 = g * this.a1;
    this.a3 = g * this.a2;
  }

  reset() {
    this.ic1 = this.ic2 = 0;
    this.lp = this.bp = this.hp = 0;
  }

  process(v) {
    const v3 = v - this.ic2;
    const v1 = this.a1 * this.ic1 + this.a2 * v3;
    const v2 = this.ic2 + this.a2 * this.ic1 + this.a3 * v3;
    this.ic1 = 2 * v1 - this.ic1;
    this.ic2 = 2 * v2 - this.ic2;
    this.bp = v1;
    this.lp = v2;
    this.hp = v - this.k * v1 - v2;
    return v2; // retour low-pass par défaut
  }
}

/* =====================================================================
   ENVELOPPE ADSR
   ===================================================================== */

class ADSR {
  constructor(sampleRate) {
    this.sampleRate = sampleRate;
    this.attack = 0.01;
    this.decay = 0.1;
    this.sustain = 0.7;
    this.release = 0.1;
    this.state = 'idle'; // idle, attack, decay, sustain, release
    this.val = 0;
    this.startTime = 0;
    this.peak = 1;
  }

  set(attack, decay, sustain, release) {
    this.attack = Math.max(0, attack);
    this.decay = Math.max(0, decay);
    this.sustain = clamp(sustain, 0, 1);
    this.release = Math.max(0, release);
  }

  noteOn() {
    this.state = 'attack';
    this.startTime = 0;
    this.val = 0;
    this.peak = 1;
  }

  noteOff() {
    if (this.state === 'idle') return;
    this.state = 'release';
    this.startTime = 0;
    this.peak = this.val;
  }

  allOff() {
    this.state = 'idle';
    this.val = 0;
  }

  process(dt) {
    if (this.state === 'idle') return 0;

    this.startTime += dt;

    if (this.state === 'attack') {
      if (this.startTime >= this.attack) {
        this.state = 'decay';
        this.startTime = 0;
        this.val = 1;
      } else {
        this.val = this.startTime / Math.max(this.attack, 0.001);
      }
    } else if (this.state === 'decay') {
      const t = this.startTime / Math.max(this.decay, 0.001);
      if (t >= 1) {
        this.state = 'sustain';
        this.startTime = 0;
        this.val = this.sustain;
      } else {
        this.val = 1 + (this.sustain - 1) * t;
      }
    } else if (this.state === 'sustain') {
      this.val = this.sustain;
    } else if (this.state === 'release') {
      const t = this.startTime / Math.max(this.release, 0.001);
      if (t >= 1) {
        this.state = 'idle';
        this.val = 0;
      } else {
        this.val = this.peak * (1 - t);
      }
    }

    return clamp01(this.val);
  }

  get isActive() {
    return this.state !== 'idle';
  }
}

/* =====================================================================
   LFO
   ===================================================================== */

class LFO {
  constructor(sampleRate, type = 'sine') {
    this.sampleRate = sampleRate;
    this.type = type;
    this.freq = 1;
    this.phase = 0;
    this.amp = 0;
  }

  set(freq, amp) {
    this.freq = Math.max(0, freq);
    this.amp = clamp01(amp);
  }

  process() {
    const dt = this.freq / this.sampleRate;
    this.phase += dt;
    if (this.phase >= 1) this.phase -= 1;

    const p = this.phase;
    let out = 0;

    switch (this.type) {
      case 'sine':
        out = Math.sin(TAU * p);
        break;
      case 'triangle':
        out = 2 * Math.abs(2 * (p < 0.5 ? p : 1 - p) - 0.5) - 1;
        break;
      case 'saw':
        out = 2 * p - 1;
        break;
      case 'square':
        out = p < 0.5 ? 1 : -1;
        break;
      case 'random':
        out = Math.random() * 2 - 1;
        break;
      default:
        out = 0;
    }

    return out * this.amp;
  }
}

/* =====================================================================
   VOIX DE SYNTHÈSE
   ===================================================================== */

class Voice {
  constructor(sampleRate) {
    this.sampleRate = sampleRate;
    this.osc1 = new Oscillator(sampleRate, 'saw');
    this.osc2 = new Oscillator(sampleRate, 'saw');
    this.filter = new SVF();
    this.envAmp = new ADSR(sampleRate);
    this.envFilt = new ADSR(sampleRate);
    this.envMod = new ADSR(sampleRate);
    this.lfo1 = new LFO(sampleRate, 'sine');
    this.lfo2 = new LFO(sampleRate, 'triangle');

    this.isActive = false;
    this.note = 0;
    this.vel = 0;
    this.freq = 440;

    /* Paramètres par défaut */
    this.filterCutoff = 1000;
    this.filterResonance = 0.5;
    this.filterEnvAmount = 1000;
    this.lfo1Freq = 0;
    this.lfo1Amp = 0;
    this.lfo1Dest = 'pitch'; // 'pitch', 'cutoff', 'amp'
    this.lfo2Freq = 0;
    this.lfo2Amp = 0;
    this.lfo2Dest = 'cutoff';
  }

  noteOn(note, vel) {
    this.note = note;
    this.vel = vel;
    this.freq = hzOf(note);

    this.osc1.setFreq(this.freq);
    this.osc2.setFreq(this.freq * 1.005); /* léger détune pour épaisseur */

    this.envAmp.noteOn();
    this.envFilt.noteOn();
    this.envMod.noteOn();

    this.isActive = true;
  }

  noteOff() {
    this.envAmp.noteOff();
    this.envFilt.noteOff();
    this.envMod.noteOff();
  }

  allOff() {
    this.envAmp.allOff();
    this.envFilt.allOff();
    this.envMod.allOff();
    this.isActive = false;
  }

  process() {
    const dt = 1 / this.sampleRate;

    /* Enveloppes */
    const envA = this.envAmp.process(dt);
    const envF = this.envFilt.process(dt);
    const envM = this.envMod.process(dt);

    /* LFOs */
    const lfo1 = this.lfo1.process();
    const lfo2 = this.lfo2.process();

    /* Fréquence oscillateurs avec LFO1 sur pitch */
    const pitchMod = this.lfo1Dest === 'pitch' ? lfo1 * 0.02 : 0;
    const freq1 = this.freq * Math.pow(2, pitchMod);
    const freq2 = freq1 * 1.005;

    this.osc1.setFreq(freq1);
    this.osc2.setFreq(freq2);

    /* Génération */
    let sample = (this.osc1.process() + this.osc2.process()) * 0.5;

    /* Filtre avec modulation */
    let filterCutoff = this.filterCutoff;
    if (this.lfo1Dest === 'cutoff') filterCutoff += lfo1 * this.filterCutoff * 0.5;
    if (this.lfo2Dest === 'cutoff') filterCutoff += lfo2 * this.filterCutoff * 0.5;
    filterCutoff += envF * this.filterEnvAmount * 0.5;
    filterCutoff = clamp(filterCutoff, 20, this.sampleRate * 0.45);

    this.filter.set(this.sampleRate, filterCutoff, this.filterResonance);
    sample = this.filter.process(sample);

    /* Enveloppe amplitude avec LFO2 sur amp */
    let amp = envA;
    if (this.lfo1Dest === 'amp') amp += lfo1 * 0.5;
    amp *= this.vel / 127;

    return sample * amp;
  }

  get isFinished() {
    return !this.isActive && !this.envAmp.isActive && !this.envFilt.isActive && !this.envMod.isActive;
  }
}

/* =====================================================================
   MOTEUR DE SYNTHÈSE (polyphonie)
   ===================================================================== */

class SynthEngine {
  constructor(sampleRate, numVoices = 8) {
    this.sampleRate = sampleRate;
    this.numVoices = numVoices;
    this.voices = Array.from({ length: numVoices }, () => new Voice(sampleRate));
    this.noteToVoice = new Map(); /* note MIDI -> index de voix */

    /* Paramètres globaux */
    this.filterCutoff = 1000;
    this.filterResonance = 0.5;
    this.filterEnvAmount = 1000;
    this.lfo1Freq = 0;
    this.lfo1Amp = 0;
    this.lfo1Dest = 'pitch';
    this.lfo2Freq = 0;
    this.lfo2Amp = 0;
    this.lfo2Dest = 'cutoff';

    /* File d'événements pour rendu hors-ligne */
    this.eventQueue = [];
    this.frame = 0;
  }

  /* Allouer une voix pour une note */
  _allocVoice(note, vel) {
    /* Chercher une voix libre */
    for (let i = 0; i < this.numVoices; i++) {
      if (!this.voices[i].isActive) {
        this.voices[i].noteOn(note, vel);
        this.noteToVoice.set(note, i);
        return i;
      }
    }

    /* Voler la voix la plus vieille (la plus basse fréquence) */
    let stealIdx = 0;
    let minFreq = Infinity;
    for (let i = 0; i < this.numVoices; i++) {
      if (this.voices[i].freq < minFreq) {
        minFreq = this.voices[i].freq;
        stealIdx = i;
      }
    }
    this.voices[stealIdx].noteOn(note, vel);
    this.noteToVoice.set(note, stealIdx);
    return stealIdx;
  }

  /* Libérer une voix */
  _releaseVoice(note) {
    const idx = this.noteToVoice.get(note);
    if (idx !== undefined) {
      this.voices[idx].noteOff();
      this.noteToVoice.delete(note);
    }
  }

  /* MIDI Note On */
  noteOn(note, vel, channel = 0) {
    this._allocVoice(note, vel);
  }

  /* MIDI Note Off */
  noteOff(note, channel = 0) {
    this._releaseVoice(note);
  }

  /* Tout couper */
  allOff() {
    for (const v of this.voices) v.allOff();
    this.noteToVoice.clear();
  }

  /* Setter de paramètres */
  setFilter(cutoff, resonance, envAmount) {
    this.filterCutoff = clamp(cutoff, 20, 20000);
    this.filterResonance = clamp(resonance, 0, 10);
    this.filterEnvAmount = envAmount;
    for (const v of this.voices) {
      v.filterCutoff = this.filterCutoff;
      v.filterResonance = this.filterResonance;
      v.filterEnvAmount = this.filterEnvAmount;
    }
  }

  setLFO1(freq, amp, dest) {
    this.lfo1Freq = freq;
    this.lfo1Amp = amp;
    this.lfo1Dest = dest;
    for (const v of this.voices) {
      v.lfo1.set(freq, amp);
      v.lfo1Dest = dest;
    }
  }

  setLFO2(freq, amp, dest) {
    this.lfo2Freq = freq;
    this.lfo2Amp = amp;
    this.lfo2Dest = dest;
    for (const v of this.voices) {
      v.lfo2.set(freq, amp);
      v.lfo2Dest = dest;
    }
  }

  /* Rendu : n échantillons vers les buffers de sortie */
  render(main, send, n) {
    const sr = this.sampleRate;

    for (let i = 0; i < n; i++) {
      this.frame++;

      /* Traiter les événements en attente (pour rendu hors-ligne) */
      while (this.eventQueue.length && this.eventQueue[0].at <= this.frame) {
        const ev = this.eventQueue.shift();
        if (ev.k === 'noteOn') this.noteOn(ev.note, ev.vel);
        else if (ev.k === 'noteOff') this.noteOff(ev.note);
        else if (ev.k === 'allOff') this.allOff();
      }

      let sum = 0;
      let active = 0;

      for (const v of this.voices) {
        if (v.isActive || v.envAmp.isActive || v.envFilt.isActive || v.envMod.isActive) {
          sum += v.process();
          active++;
        }
      }

      /* Compression douce pour éviter le clipping */
      if (active > 0) {
        sum = Math.tanh(sum * 0.5) / Math.tanh(0.5);
      }

      main[i] = sum;
      send[i] = 0; /* pas d'envoi dédié pour l'instant */
    }
  }

  /* Ajouter un événement à la file (pour rendu hors-ligne synchronisé) */
  push(ev) {
    this.eventQueue.push(ev);
    this.eventQueue.sort((a, b) => a.at - b.at);
  }

  /* Vider la file */
  clearQueue() {
    this.eventQueue = [];
  }
}

/* =====================================================================
   EXPORT
   ===================================================================== */

if (typeof module !== 'undefined') {
  module.exports = { SynthEngine, Voice, Oscillator, SVF, ADSR, LFO, Noise, hzOf, midiOf };
}
