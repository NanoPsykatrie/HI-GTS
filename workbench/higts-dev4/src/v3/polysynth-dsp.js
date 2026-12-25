/* GTS V3 — POLYSYNTH ENGINE V1 : primitives DSP pures, sans allocation pendant le rendu.
   Aucun DOM, aucun Web Audio, aucun global V2, aucune horloge/aléa système. */
GTS3.PolySynthDSP = (() => {
  const PI = Math.PI, TAU = 2 * Math.PI, LN1000 = Math.log(1000);
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

  /* PRNG xorshift32 déterministe, sortie [-1, 1). */
  function Rng(seed) { this.s = (seed >>> 0) || 2463534242; }
  Rng.prototype.reseed = function (seed) { this.s = (seed >>> 0) || 2463534242; return this; };
  Rng.prototype.next = function () {
    let x = this.s; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0;
    this.s = x; return x / 2147483648 - 1;
  };

  /* Mélange de graines 32 bits (déterministe, sans dépendance à l'ordre d'allocation). */
  function seedMix(base, a, b, c) {
    let h = ((base | 0) ^ 0x9e3779b9) >>> 0;
    h = Math.imul(h ^ ((a | 0) + 0x7f4a7c15), 0x85ebca6b) >>> 0;
    h = Math.imul(h ^ ((b | 0) + 0x165667b1), 0xc2b2ae35) >>> 0;
    h = Math.imul(h ^ ((c | 0) + 0x27d4eb2f), 0x27d4eb2f) >>> 0;
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12;
    return (h >>> 0) || 2463534242;
  }

  /* PolyBLEP : résidu de correction aux transitions (t dans [0,1), dt = fréquence / sampleRate). */
  function polyBlep(t, dt) {
    if (!(t >= 0 && t < 1) || !(dt > 0 && dt < 0.5)) return 0;
    if (t < dt) { t /= dt; return t + t - t * t - 1; }
    if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
    return 0;
  }

  /* Enveloppe ADSR : attack linéaire, decay/release exponentiels (constantes de temps calibrées). */
  function Env() { this.stage = 0; this.value = 0; this.hold = false; }
  Env.prototype.reset = function () { this.stage = 0; this.value = 0; this.hold = false; return this; };
  Env.prototype.kill = function () { this.stage = 0; this.value = 0; this.hold = false; return this; };
  Env.prototype.trigger = function () {
    this.hold = true;
    this.stage = 1;
    if (!Number.isFinite(this.value) || this.value < 0) this.value = 0;
    if (this.value > 1) this.value = 1;
    return this;
  };
  Env.prototype.release = function () {
    this.hold = false;
    if (this.stage !== 0 && this.stage !== 4) this.stage = 4;
    return this;
  };
  Env.prototype.isActive = function () { return this.stage !== 0; };
  Env.prototype.isReleasing = function () { return this.stage === 4; };
  /* dt : 1/sampleRate ; a,d,r en secondes ; s niveau 0..1. Retourne la valeur courante. */
  Env.prototype.tick = function (dt, a, d, s, r) {
    if (this.stage === 0) return 0;
    if (!(dt > 0) || !Number.isFinite(dt)) return this.value;
    a = Number.isFinite(a) && a >= 0.0005 ? a : 0.0005;
    d = Number.isFinite(d) && d >= 0.001 ? d : 0.001;
    r = Number.isFinite(r) && r >= 0.001 ? r : 0.001;
    if (!Number.isFinite(s)) s = 0;
    s = clamp(s, 0, 1);
    if (this.stage === 1) {
      this.value += dt / a;
      if (this.value >= 1) { this.value = 1; this.stage = 2; }
    } else if (this.stage === 2) {
      const tau = d / 4.605170186; /* à t=d : 1 % de l'écart à s */
      this.value = s + (this.value - s) * Math.exp(-dt / tau);
      if (Math.abs(this.value - s) < 0.0005) { this.value = s; this.stage = 3; }
    } else if (this.stage === 3) {
      this.value = s;
    } else if (this.stage === 4) {
      const tau = r / LN1000; /* release = temps pour -60 dB */
      this.value *= Math.exp(-dt / tau);
      if (this.value < 0.00005) { this.value = 0; this.stage = 0; }
      else if (!Number.isFinite(this.value)) { this.value = 0; this.stage = 0; }
    }
    return this.value;
  };

  /* LFO : sine=0, triangle=1, square=2, saw=3, random/S&H=4. */
  function Lfo(seed) {
    this.phase = 0; this.value = 0;
    this.rng = new Rng(seed === undefined ? 1 : seed);
    this.sh = this.rng.next();
  }
  Lfo.prototype.reset = function (phase, seed) {
    this.phase = phase - Math.floor(phase); if (!Number.isFinite(this.phase)) this.phase = 0;
    if (seed !== undefined) this.rng.reseed(seed);
    this.sh = this.rng.next();
    this.value = 0; return this;
  };
  Lfo.prototype.step = function (inc, waveId, depth) {
    if (!Number.isFinite(inc)) inc = 0;
    let p = this.phase + inc;
    if (p < 0 || p >= 1) { p -= Math.floor(p); this.sh = this.rng.next(); }
    this.phase = p;
    if (!Number.isFinite(depth)) depth = 0;
    let v;
    switch (waveId) {
      case 0: v = Math.sin(TAU * p); break;
      case 1: v = 1 - 4 * Math.abs(p - 0.5); break;
      case 2: v = p < 0.5 ? 1 : -1; break;
      case 3: v = p * 2 - 1; break;
      case 4: v = this.sh; break;
      default: v = 0; break;
    }
    this.value = v * depth;
    return this.value;
  };

  /* Filtre TPT SVF (Cytomic/Zavalishin) : stable aux fortes résonances, 4 sorties.
     ic = [ic1eq, ic2eq] préalloué par canal. mode : 0 LP, 1 HP, 2 BP (crête normalisée), 3 Notch. */
  function svfReset(ic) { ic[0] = 0; ic[1] = 0; }
  function svfTick(ic, x, mode, a1, a2, a3, k) {
    const ic1 = ic[0], ic2 = ic[1];
    const v3 = x - ic2;
    const v1 = a1 * ic1 + a2 * v3;
    const v2 = ic2 + a2 * ic1 + a3 * v3;
    const n1 = 2 * v1 - ic1, n2 = 2 * v2 - ic2;
    ic[0] = n1; ic[1] = n2;
    let y;
    if (mode === 0) y = v2;
    else if (mode === 1) y = x - k * v1 - v2;
    else if (mode === 2) y = k * v1;
    else y = x - k * v1;
    if (!Number.isFinite(y) || !Number.isFinite(n1) || !Number.isFinite(n2) || Math.abs(y) > 1e5) {
      ic[0] = 0; ic[1] = 0; return 0;
    }
    return y;
  }
  /* Coefficients SVF : cutoff en Hz, resonance 0..1. Q monte jusqu'à ~25 (k mini ~0.04), stable. */
  function svfCoeffs(cutoff, resonance, sr) {
    if (typeof sr !== 'number' || !Number.isFinite(sr) || sr <= 0) sr = 48000;
    if (typeof cutoff !== 'number' || Number.isNaN(cutoff)) cutoff = 1000;
    if (typeof resonance !== 'number' || !Number.isFinite(resonance)) resonance = 0;
    const fc = clamp(cutoff, 10, sr * 0.49);
    const r = clamp(resonance, 0, 1);
    const q = 0.5 + 24.5 * r * r;
    const k = 1 / q;
    const g = Math.tan(PI * fc / sr);
    const a1 = 1 / (1 + g * (g + k));
    const a2 = g * a1;
    const a3 = g * a2;
    return { a1, a2, a3, k };
  }
  function driveInput(x, drive) {
    if (typeof x !== 'number' || Number.isNaN(x)) return 0;
    if (x === Infinity) return 1;
    if (x === -Infinity) return -1;
    if (typeof drive !== 'number' || !Number.isFinite(drive) || drive <= 0) return x;
    if (drive > 1) drive = 1;
    const pre = 1 + drive * 15;
    const w = Math.tanh(x * pre) / Math.sqrt(pre);
    return x * (1 - drive) + w * drive;
  }
  function saturateOutput(y, sat) {
    if (typeof y !== 'number' || Number.isNaN(y)) return 0;
    if (y === Infinity) return 1;
    if (y === -Infinity) return -1;
    if (typeof sat !== 'number' || !Number.isFinite(sat) || sat <= 0) return y;
    if (sat > 1) sat = 1;
    const w = Math.tanh(y * 3) / Math.tanh(3);
    return y * (1 - sat) + w * sat;
  }

  /* Limiteur doux transparent sous 0,9 ; borne |y| < 0,999. */
  function softLimit(x) {
    if (!Number.isFinite(x)) return 0;
    const a = x < 0 ? -x : x;
    if (a <= 0.9) return x;
    const y = 0.9 + 0.099 * Math.tanh((a - 0.9) / 0.099);
    return x < 0 ? -y : y;
  }

  function hzFromMidi(note) { return 440 * Math.pow(2, (note - 69) / 12); }

  return Object.freeze({
    PI, TAU, clamp, Rng, seedMix, polyBlep, Env, Lfo, svfReset, svfTick, svfCoeffs,
    driveInput, saturateOutput, softLimit, hzFromMidi
  });
})();
