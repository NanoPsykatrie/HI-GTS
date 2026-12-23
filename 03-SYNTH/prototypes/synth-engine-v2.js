/* =====================================================================
   HI-GTS — Synth Engine, étape 1 (v2 : corrigé après audit du passeport)
   Moteur de synthèse polyphonique, PUR et AUTONOME : aucune dépendance (ni DOM, ni Web Audio, ni GHI, ni variable globale).
   Une seule fonction (HIGTS_SynthFactory) : chargée telle quelle par Node (tests) ET convertie en texte pour un AudioWorklet
   (même procédé que GTS_Synth5Factory). Aucun nom global ajouté → pas de collision avec engine.js / ghi-core.js.
   API : eng = new (HIGTS_SynthFactory().Synth)(sampleRate, seed) ; eng.noteOn(note, vel) ; eng.noteOff(note) ; eng.setPatch({...}) ;
         eng.push({at, k:'noteOn'|'noteOff'|'allOff'|'patch', ...}) ; eng.render(main, send, n)  (même signature que synth5 : les deux se remplacent)
   Corrections par rapport à la v1 : voix libérées après le release ; triangle -1..1 ; résonance 0 audible ; LFO aléatoire déterministe ; filtre LP/HP/BP réel ;
   wavetable (16 tables × 8 positions, bande limitée par niveaux) ; vol de voix = la plus ancienne ; retrig sans clic ; coefficients de filtre au pas de contrôle (16 éch.)
   avec lissage ; rendu par blocs indépendant de la taille des blocs ; aucune allocation dans le rendu.
   ===================================================================== */
function HIGTS_SynthFactory() {
  'use strict';
  const PI = Math.PI, TAU = 2 * PI, CTL = 16;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const hzOf = m => 440 * Math.pow(2, (m - 69) / 12);
  const pblep = (t, dt) => { if (t < dt) { t /= dt; return t + t - t * t - 1; } if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; } return 0; };

  class Rng { constructor(s) { this.s = (s >>> 0) || 2463534242; } next() { let x = this.s; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; this.s = x; return x / 2147483648 - 1; } }

  /* ---------- wavetable : 16 tables × 8 positions, 6 niveaux de bande limitée (512 échantillons) ---------- */
  const WT_N = 512, WT_FRAMES = 8, WT_MIPS = 6, WT_COUNT = 16, WT_KMAX = [128, 64, 32, 16, 8, 4];
  const WT_NAMES = ['Scie→Carré', 'Scie→Triangle', 'Impulsion PWM', 'Formant A→O', 'Formant I→U', 'Cloche', 'Orgue', 'Harmoniques impaires', 'Harmoniques paires', 'Peigne', 'Creux', 'Cordes', 'Cuivre', 'Verre', 'Métal', 'Voix'];
  function wtAmp(t, k, x) {
    const sawA = 1 / k, sqA = (k & 1) ? 1 / k : 0, triA = (k & 1) ? ((k >> 1) & 1 ? -1 : 1) / (k * k) : 0, fm = (c, w, g) => g * Math.exp(-Math.pow((k - c) / w, 2));
    switch (t) {
      case 0: return sawA * (1 - x) + sqA * x;
      case 1: return sawA * (1 - x) + triA * 3 * x;
      case 2: { const w = 0.5 - 0.45 * x; return Math.sin(PI * k * w) / (PI * k) * 2; }
      case 3: return fm(3 + 4 * x, 1.5, 1) + fm(9 + 2 * x, 2, 0.5) / k * 3;
      case 4: return fm(2 + 6 * x, 1.2, 1) + fm(14 - 4 * x, 2, .4);
      case 5: return fm(2 + 10 * x, 1, 1) / Math.sqrt(k);
      case 6: return (k <= 8 ? [1, .8, .5, .6, .3, .3, .2, .2][k - 1] : 0) * (k % 2 ? 1 : (0.2 + 0.8 * x));
      case 7: return (k & 1) ? (1 / k) * Math.pow(1 - x * .8, (k - 1) / 4) : 0;
      case 8: return (k & 1) ? (0.15 + .85 * x) / k : 1 / k;
      case 9: return (k % (2 + Math.floor(x * 4)) === 0) ? 1 / Math.sqrt(k) : 0;
      case 10: return sawA * (1 - 0.95 * Math.exp(-Math.pow((k - 2 - 12 * x) / 1.8, 2)));
      case 11: return sawA * (1 + 0.5 * Math.sin(k * (0.6 + 1.5 * x)));
      case 12: return (1 / Math.pow(k, 0.7)) * (k < 3 + 14 * x ? 1 : Math.exp(-(k - 3 - 14 * x) / 3));
      case 13: return (k & 1 ? 0.3 : 1) / Math.pow(k, 0.4) * Math.exp(-k * (0.25 - 0.2 * x) * 0.1) * (k > 3 ? 1 : 0.4);
      case 14: return Math.abs(Math.sin(k * k * (0.5 + x))) / Math.sqrt(k);
      default: return fm(2, 1.2, 1) + fm(5 + 3 * x, 1.5, .6) + fm(11 + 2 * x, 2, .3);
    }
  }
  const WT = new Array(WT_COUNT);
  function wtBuild(t) {
    const tab = new Float32Array(WT_MIPS * WT_FRAMES * WT_N);
    for (let m = 0; m < WT_MIPS; m++) for (let f = 0; f < WT_FRAMES; f++) {
      const base = (m * WT_FRAMES + f) * WT_N, x = f / (WT_FRAMES - 1); let pk = 1e-9;
      for (let k = 1; k <= WT_KMAX[m]; k++) { const a = wtAmp(t, k, x); if (!a) continue; for (let i = 0; i < WT_N; i++) tab[base + i] += a * Math.sin(TAU * k * i / WT_N); }
      for (let i = 0; i < WT_N; i++) pk = Math.max(pk, Math.abs(tab[base + i])); for (let i = 0; i < WT_N; i++) tab[base + i] /= pk;
    } return tab;
  }
  const wtGet = t => WT[t] || (WT[t] = wtBuild(t));

  const SHAPES = ['sine', 'triangle', 'saw', 'square', 'pulse', 'wavetable'];
  const defaultPatch = () => ({
    osc1: { shape: 'saw', oct: 0, semi: 0, detune: 0, level: 0.8, pw: 0.5, wt: 0, wtPos: 0 },
    osc2: { shape: 'saw', oct: 0, semi: 0, detune: 7, level: 0.6, pw: 0.5, wt: 0, wtPos: 0 },
    filter: { type: 'lp', cutoff: 1800, res: 0.3, envAmt: 0.5, keytrack: 0.3 },
    ampEnv: { a: 0.005, d: 0.2, s: 0.7, r: 0.15 }, fltEnv: { a: 0.002, d: 0.25, s: 0.2, r: 0.2 }, modEnv: { a: 0.01, d: 0.3, s: 0, r: 0.2, dest: 'wtpos', amt: 0 },
    lfo1: { shape: 'sine', rate: 5, depth: 0, dest: 'pitch', sync: 0 }, lfo2: { shape: 'triangle', rate: 0.5, depth: 0, dest: 'cutoff', sync: 0 },
    master: 0.7, bpm: 135
  });
  const merge = (dst, src) => { for (const k in src) { if (!Object.prototype.hasOwnProperty.call(dst, k)) continue; const v = src[k]; if (v && typeof v === 'object' && !Array.isArray(v)) merge(dst[k], v); else if (typeof v === typeof dst[k]) dst[k] = v; } return dst; };

  class Osc {
    constructor(sr) { this.ph = 0; this.sr = sr; this.nyq = sr * 0.45; }
    tick(shape, dt, pw, wtTab, wtPos) {
      let p = this.ph + dt; if (p >= 1) p -= 1; this.ph = p; let o = 0;
      switch (shape) {
        case 0: o = Math.sin(TAU * p); break;
        case 1: o = 4 * Math.abs(p - 0.5) - 1; break;
        case 2: o = 2 * p - 1 - pblep(p, dt); break;
        case 3: o = (p < 0.5 ? 1 : -1) + pblep(p, dt) - pblep((p + 0.5) % 1, dt); break;
        case 4: o = (p < pw ? 1 : -1) + pblep(p, dt) - pblep((p + 1 - pw) % 1, dt); break;
        default: {
          let m = 0; const f = dt * this.sr; while (m < WT_MIPS - 1 && WT_KMAX[m] * f > this.nyq) m++;
          const fp = clamp(wtPos, 0, 1) * (WT_FRAMES - 1), f0 = fp | 0, f1 = f0 < WT_FRAMES - 1 ? f0 + 1 : f0, fr = fp - f0, x = p * WT_N, i0 = x | 0, i1 = (i0 + 1) & (WT_N - 1), c = x - i0;
          const b0 = (m * WT_FRAMES + f0) * WT_N, b1 = (m * WT_FRAMES + f1) * WT_N;
          const a = wtTab[b0 + i0] * (1 - c) + wtTab[b0 + i1] * c, b = wtTab[b1 + i0] * (1 - c) + wtTab[b1 + i1] * c; o = a * (1 - fr) + b * fr;
        }
      } return o;
    }
  }
  const SHAPE_ID = { sine: 0, triangle: 1, saw: 2, square: 3, pulse: 4, wavetable: 5 };

  class Env {
    constructor() { this.st = 0; this.v = 0; }
    on() { this.st = 1; }
    off() { if (this.st) this.st = 3; }
    kill() { this.st = 0; this.v = 0; }
    step(dt, a, d, s, r) {
      switch (this.st) {
        case 1: this.v += dt / Math.max(a, 1e-4); if (this.v >= 1) { this.v = 1; this.st = 2; } break;
        case 2: this.v = s + (this.v - s) * Math.exp(-dt / Math.max(d * 0.25, 1e-4)); break;
        case 3: this.v *= Math.exp(-dt / Math.max(r * 0.25, 1e-4)); if (this.v < 1e-4) { this.v = 0; this.st = 0; } break;
      } return this.v;
    }
  }

  class Lfo {
    constructor(seed) { this.ph = 0; this.rng = new Rng(seed); this.sh = 0; this.val = 0; }
    step(shape, hz, dt) {
      let p = this.ph + hz * dt; if (p >= 1) { p -= 1; this.sh = this.rng.next(); } this.ph = p;
      switch (shape) { case 0: this.val = Math.sin(TAU * p); break; case 1: this.val = 4 * Math.abs(p - 0.5) - 1; break; case 2: this.val = 2 * p - 1; break; case 3: this.val = p < 0.5 ? 1 : -1; break; default: this.val = this.sh; }
      return this.val;
    }
  }
  const LFO_ID = { sine: 0, triangle: 1, saw: 2, square: 3, random: 4 };
  const DEST = { pitch: 0, cutoff: 1, res: 2, amp: 3, wtpos: 4 };

  class Voice {
    constructor(sr, seed) {
      this.sr = sr; this.o1 = new Osc(sr); this.o2 = new Osc(sr);
      this.ea = new Env(); this.ef = new Env(); this.em = new Env(); this.l1 = new Lfo(seed + 1); this.l2 = new Lfo(seed + 2);
      this.ic1 = 0; this.ic2 = 0; this.note = -1; this.vel = 0; this.age = 0; this.active = false; this.gate = false; this.f0 = 440; this.fc = 1000; this.fq = 0.5;
      this.cA = 1; this.cB = 0; this.cC = 0; this.k = 1; this.ampC = 0; this.ampT = 0; this.da = 0; this.d1 = 0; this.d2 = 0; this.w1 = 0; this.w2 = 0; this.rem = 0; this.pitchMod = 0; this.wtMod = 0; this.tab1 = null; this.tab2 = null;
    }
    start(note, vel, age, p, retrig) {
      this.note = note; this.vel = vel / 127; this.age = age; this.active = true; this.gate = true; this.f0 = hzOf(note);
      if (!retrig) { this.o1.ph = 0; this.o2.ph = 0; this.ic1 = this.ic2 = 0; this.ampC = 0; this.fc = 1000; }
      this.tab1 = p.osc1.shape === 'wavetable' ? wtGet(clamp(p.osc1.wt | 0, 0, WT_COUNT - 1)) : null; this.tab2 = p.osc2.shape === 'wavetable' ? wtGet(clamp(p.osc2.wt | 0, 0, WT_COUNT - 1)) : null;
      this.rem = 0; this.ea.on(); this.ef.on(); this.em.on();
    }
    release() { this.gate = false; this.ea.off(); this.ef.off(); this.em.off(); }
    kill() { this.ea.kill(); this.ef.kill(); this.em.kill(); this.active = false; this.gate = false; this.note = -1; }
  }

  class Synth {
    constructor(sampleRate, seed, voices) {
      this.sr = sampleRate; this.n = voices || 8; this.p = defaultPatch(); this.q = []; this.frame = 0; this.age = 0;
      this.voices = Array.from({ length: this.n }, (_, i) => new Voice(sampleRate, (seed >>> 0) + 7 * i)); this.mst = this.p.master;
    }
    setPatch(p) { merge(this.p, p); }
    getPatch() { return JSON.parse(JSON.stringify(this.p)); }
    noteOn(note, vel) {
      note = clamp(note | 0, 0, 127); vel = clamp(vel == null ? 100 : vel, 1, 127); this.age++;
      let v = this.voices.find(x => x.active && x.note === note && x.gate), retrig = !!v;
      if (!v) v = this.voices.find(x => !x.active);
      if (!v) { let best = null; for (const x of this.voices) if (!x.gate && (!best || x.age < best.age)) best = x; if (!best) for (const x of this.voices) if (!best || x.age < best.age) best = x; v = best; retrig = false; }
      v.start(note, vel, this.age, this.p, retrig);
    }
    noteOff(note) { for (const v of this.voices) if (v.active && v.gate && v.note === note) v.release(); }
    allOff() { for (const v of this.voices) v.kill(); }
    push(ev) { this.q.push(ev); this.q.sort((a, b) => a.at - b.at); }
    _apply(e) { if (e.k === 'noteOn') this.noteOn(e.note, e.vel); else if (e.k === 'noteOff') this.noteOff(e.note); else if (e.k === 'allOff') this.allOff(); else if (e.k === 'patch') this.setPatch(e.patch); }
    activeVoices() { let c = 0; for (const v of this.voices) if (v.active) c++; return c; }

    _ctl(v) {
      const p = this.p, dt = CTL / this.sr, f = p.filter, bpm = p.bpm || 120;
      const ea = v.ea.step(dt, p.ampEnv.a, p.ampEnv.d, p.ampEnv.s, p.ampEnv.r), ef = v.ef.step(dt, p.fltEnv.a, p.fltEnv.d, p.fltEnv.s, p.fltEnv.r), em = v.em.step(dt, p.modEnv.a, p.modEnv.d, p.modEnv.s, p.modEnv.r);
      const r1 = p.lfo1.sync > 0 ? bpm / 60 * p.lfo1.sync : p.lfo1.rate, r2 = p.lfo2.sync > 0 ? bpm / 60 * p.lfo2.sync : p.lfo2.rate;
      const l1 = v.l1.step(LFO_ID[p.lfo1.shape] | 0, clamp(r1, 0, 50), dt) * p.lfo1.depth, l2 = v.l2.step(LFO_ID[p.lfo2.shape] | 0, clamp(r2, 0, 50), dt) * p.lfo2.depth;
      let pitch = 0, cut = 0, res = 0, amp = 0, wtp = 0;
      const d1 = DEST[p.lfo1.dest], d2 = DEST[p.lfo2.dest], d3 = DEST[p.modEnv.dest], x3 = em * p.modEnv.amt;
      for (let i = 0; i < 3; i++) { const d = i === 0 ? d1 : i === 1 ? d2 : d3, x = i === 0 ? l1 : i === 1 ? l2 : x3; if (d === 0) pitch += x; else if (d === 1) cut += x; else if (d === 2) res += x; else if (d === 3) amp += x; else if (d === 4) wtp += x; }
      v.pitchMod = pitch * 12; v.wtMod = wtp;                              // profondeur 1 = 1 octave en hauteur
      const oct = Math.log2(Math.max(f.cutoff, 20) / 1000) + f.keytrack * (v.note - 60) / 12 + f.envAmt * 5 * ef + cut * 3;
      const rr = clamp(f.res + res * 0.5, 0, 1), fcT = clamp(1000 * Math.pow(2, oct), 20, this.sr * 0.45), qT = 0.5 + rr * rr * 14;
      v.fc += (fcT - v.fc) * 0.5; v.fq += (qT - v.fq) * 0.5;
      const g = Math.tan(PI * clamp(v.fc, 10, this.sr * 0.45) / this.sr), k = 1 / v.fq, a1 = 1 / (1 + g * (g + k)); v.cA = a1; v.cB = g * a1; v.cC = g * g * a1; v.k = k;
      v.ampT = clamp(ea * (1 + amp), 0, 2) * (0.25 + 0.75 * v.vel);
      if (!v.ea.st && !v.gate) v.active = false;
    }

    render(main, send, n) {
      const p = this.p, ft = p.filter.type === 'hp' ? 2 : p.filter.type === 'bp' ? 1 : 0, s1 = SHAPE_ID[p.osc1.shape] | 0, s2 = SHAPE_ID[p.osc2.shape] | 0, o1 = p.osc1, o2 = p.osc2;
      let i = 0;
      while (i < n) {
        while (this.q.length && this.q[0].at <= this.frame + i) this._apply(this.q.shift());
        let end = n; if (this.q.length) end = Math.min(end, Math.max(i + 1, this.q[0].at - this.frame));
        for (let j = i; j < end; j++) { main[j] = 0; send[j] = 0; }
        for (let vi = 0; vi < this.n; vi++) {
          const v = this.voices[vi]; if (!v.active) continue;
          const f1 = v.f0 * Math.pow(2, o1.oct + (o1.semi + o1.detune / 100) / 12), f2 = v.f0 * Math.pow(2, o2.oct + (o2.semi + o2.detune / 100) / 12);
          let j = i;
          while (j < end) {
            if (v.rem === 0) {                                              // pas de contrôle : calé sur la VOIX (pas sur le bloc) → résultat indépendant de la taille des blocs
              this._ctl(v); if (!v.active) break; const pm = Math.pow(2, v.pitchMod / 12);
              v.d1 = clamp(f1 * pm / this.sr, 1e-5, 0.45); v.d2 = clamp(f2 * pm / this.sr, 1e-5, 0.45); v.w1 = o1.wtPos + v.wtMod; v.w2 = o2.wtPos + v.wtMod; v.da = (v.ampT - v.ampC) / CTL; v.rem = CTL;
            }
            const m = Math.min(v.rem, end - j), A = v.cA, B = v.cB, C = v.cC, K = v.k, d1 = v.d1, d2 = v.d2, w1 = v.w1, w2 = v.w2, da = v.da; let ic1 = v.ic1, ic2 = v.ic2, amp = v.ampC;
            for (let t = 0; t < m; t++) {
              const x = v.o1.tick(s1, d1, o1.pw, v.tab1, w1) * o1.level + v.o2.tick(s2, d2, o2.pw, v.tab2, w2) * o2.level;
              const v3 = x - ic2, v1 = A * ic1 + B * v3, v2 = ic2 + B * ic1 + C * v3; ic1 = 2 * v1 - ic1; ic2 = 2 * v2 - ic2;
              const y = ft === 0 ? v2 : ft === 1 ? v1 : x - K * v1 - v2; amp += da;
              main[j + t] += y * amp;
            }
            v.ic1 = ic1; v.ic2 = ic2; v.ampC = amp; v.rem -= m; j += m;
          }
        }
        const tn = Math.tanh(0.7); let ms = this.mst;
        for (let j = i; j < end; j++) { ms += (p.master - ms) * 0.002; main[j] = Math.tanh(main[j] * ms * 0.7) / tn; }
        this.mst = ms;
        i = end;
      }
      this.frame += n;
    }
  }
  return { Synth, defaultPatch, WT_COUNT, WT_FRAMES, WT_NAMES, SHAPES, wtGet, hzOf };
}
if (typeof module !== 'undefined' && module.exports) module.exports = HIGTS_SynthFactory;
