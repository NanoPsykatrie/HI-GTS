/* ---------- GTS : synthés internes « améliorés » — cœur DSP (JS pur, sans DOM, sans Web Audio) ----------
   Fichier NOUVEAU. Le moteur V2 (audio.js) n'est PAS modifié : les synthés V2 restent le réglage par défaut.
   Ce fichier ne dépend de rien : il est chargé tel quel par les tests Node ET converti en texte pour un AudioWorklet (ui5.js).
   Il doit donc rester UNE SEULE fonction autonome (GTS_Synth5Factory) : pas de référence à l'extérieur.

   ORIGINES ET LICENCES
   - 303 (classe Acid303) : portage JavaScript de l'algorithme d'OPEN303, Copyright (c) 2009 Robin Schmidt (www.rs-met.com), licence MIT.
     Source de référence lue : github.com/RobinSchmidt/Open303 (rosic_Open303, rosic_TeeBeeFilter, rosic_AnalogEnvelope, rosic_DecayEnvelope,
     rosic_LeakyIntegrator, rosic_OnePoleFilter, rosic_BiquadFilter, rosic_MipMappedWaveTable, rosic_BlendOscillator) ; les constantes du filtre
     (polynômes), du mapping env-mod mesuré et des filtres de sortie sont celles d'Open303. Le texte de la licence MIT est reproduit dans
     docs/26-SYNTHES-AMELIORES.md. Le firmware FM-1 « X0X » (GPL-3.0) a servi de GUIDE DE LECTURE (il porte lui-même Open303) : AUCUN code GPL n'est copié ici.
   - Batterie (kick, clap, hat, perc) et lead : écrits pour GTS à partir de principes de synthèse publics (enveloppe de hauteur, six oscillateurs
     carrés « métalliques » aux fréquences de circuit de la TR-808, rafales de bruit filtré, désaccord de scies). Aucun code tiers.

   AVIS DE LICENCE OPEN303 (texte complet, à conserver dans toute copie) :
   | The Open303 source code is released under the terms of the MIT license:
   | 
   | The MIT License
   | 
   | Copyright (c) 2009 Robin Schmidt (www.rs-met.com)
   | 
   | Permission is hereby granted, free of charge, to any person obtaining a copy
   | of this software and associated documentation files (the "Software"), to deal
   | in the Software without restriction, including without limitation the rights
   | to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   | copies of the Software, and to permit persons to whom the Software is
   | furnished to do so, subject to the following conditions:
   | 
   | The above copyright notice and this permission notice shall be included in
   | all copies or substantial portions of the Software.
   | 
   | THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   | IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   | FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   | AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   | LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   | OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
   | THE SOFTWARE.

   DIFFÉRENCES ASSUMÉES AVEC OPEN303 (voir docs/26) :
   - oscillateur : scie polyBLEP et « carré 303 » calculé directement (-tanh(F*(2u-1)+O) + polyBLEP sur son front dur) au lieu des tables mip-map ;
   - suréchantillonnage ×4 comme Open303, mais décimation par un filtre FIR à fenêtre de Kaiser (161 coefficients) au lieu de l'elliptique ;
   - comme Open303, le 303 ne s'éteint plus après la première note (rendu nul tant qu'aucune note n'a été jouée, puis calcul permanent) : coût CPU négligeable en JS. */
function GTS_Synth5Factory() {
  'use strict';
  const PI = Math.PI, TAU = 2 * Math.PI;
  const dB2amp = d => Math.pow(10, d / 20);
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  const hzOf = m => 440 * Math.pow(2, (m - 69) / 12);
  /* résidu polyBLEP (saut unitaire de hauteur 2) : t = phase [0,1), dt = incrément de phase */
  const pblep = (t, dt) => { if (t < dt) { t /= dt; return t + t - t * t - 1; } if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; } return 0; };

  /* générateur de bruit déterministe (xorshift32) : mêmes sorties à chaque rendu → tests reproductibles */
  class Noise { constructor(seed) { this.s = (seed >>> 0) || 2463534242; } next() { let x = this.s; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; this.s = x; return x / 2147483648 - 1; } }

  /* filtre à variables d'état (TPT, Zavalishin) : lp / bp / hp */
  class Svf {
    constructor() { this.ic1 = 0; this.ic2 = 0; this.lp = 0; this.bp = 0; this.hp = 0; this.a1 = 1; this.a2 = 0; this.a3 = 0; this.k = 1; }
    set(sr, f, q) { const g = Math.tan(PI * clamp(f, 10, sr * 0.45) / sr); this.k = 1 / q; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2; }
    reset() { this.ic1 = this.ic2 = 0; }
    proc(v) {
      const v3 = v - this.ic2, v1 = this.a1 * this.ic1 + this.a2 * v3, v2 = this.ic2 + this.a2 * this.ic1 + this.a3 * v3;
      this.ic1 = 2 * v1 - this.ic1; this.ic2 = 2 * v2 - this.ic2;
      this.bp = v1; this.lp = v2; this.hp = v - this.k * v1 - v2; return v2;
    }
  }

  /* ======================================================================================================
     ACID 303 — portage d'Open303 (MIT, Robin Schmidt)
     ====================================================================================================== */
  const OS = 4, FIR_LEN = 161;
  const FIR = (() => {            // passe-bas à fenêtre de Kaiser, fc = 0,4 fs_sortie (= 0,1 fs_sur-échantillonné), gain DC = 1
    const h = new Float64Array(FIR_LEN), M = (FIR_LEN - 1) / 2, fc = 0.1, beta = 7.0;
    const i0 = x => { let s = 1, t = 1; for (let k = 1; k < 40; k++) { t *= (x / (2 * k)) * (x / (2 * k)); s += t; } return s; };
    let sum = 0;
    for (let n = 0; n < FIR_LEN; n++) {
      const m = n - M, sinc = m === 0 ? 2 * fc : Math.sin(2 * PI * fc * m) / (PI * m);
      const r = m / M, w = i0(beta * Math.sqrt(Math.max(0, 1 - r * r))) / i0(beta);
      h[n] = sinc * w; sum += h[n];
    }
    for (let n = 0; n < FIR_LEN; n++) h[n] /= sum; return h;
  })();

  /* constantes de la table « carré 303 » d'Open303 */
  const SQ_F = dB2amp(36.9), SQ_O = 4.37;
  const SQ_MEAN = (() => { let s = 0; const N = 4096; for (let n = 0; n < N; n++) s += -Math.tanh(SQ_F * (2 * (n + 0.5) / N - 1) + SQ_O); return s / N; })();

  class Acid303 {
    constructor(sr) {
      this.sr = sr; this.fso = sr * OS;
      /* paramètres (unités d'Open303) */
      this.cutoff = 800; this.res = 55; this.envMod = 50; this.normalDecay = 400; this.accentDecay = 200; this.accent = 70;
      this.slideMs = 60; this.vol = -9; this.blend = 0; this.bright = false;
      this.normalRel = 1; this.accentRel = 50; this.ampDecay = 1230;
      this.accentGain = 0; this.oscFreq = 440; this.inst = 440;
      this.mainEnvY = 0; this.mainEnvC = 0; this.rc2y = 0; this.ampY = 0; this.noteOn_ = false; this.idle = true; this.curId = -1;
      this.phase = 0;
      /* filtres */
      this.hp1 = { b0: 0, b1: 0, a1: 0, x1: 0, y1: 0 }; this.hp2 = { b0: 0, b1: 0, a1: 0, x1: 0, y1: 0 }; this.ap = { b0: 0, b1: 0, a1: 0, x1: 0, y1: 0 };
      this.fbhp = { b0: 0, b1: 0, a1: 0, x1: 0, y1: 0 };
      this.y1 = this.y2 = this.y3 = this.y4 = 0;
      this.dc = { b0: 0, b1: 0, b2: 0, a1: 0, a2: 0, x1: 0, x2: 0, y1: 0, y2: 0 }; this.nt = { b0: 0, b1: 0, b2: 0, a1: 0, a2: 0, x1: 0, x2: 0, y1: 0, y2: 0 };
      this.ring = new Float64Array(256); this.rpos = 0;
      this.slewCoeff = 0; this.velGain = 1;
      this._setupFixed(); this._calcSlew(); this._calcDecayCoeffs(); this._calcEnvMap();
    }
    _hp(f, fs, o) { const x = Math.exp(-2 * PI * f / fs); o.b0 = 0.5 * (1 + x); o.b1 = -o.b0; o.a1 = x; }
    _setupFixed() {
      const sr = this.sr, fso = this.fso;
      this._hp(44.486, fso, this.hp1);                                   // pré-filtre passe-haut (au débit sur-échantillonné)
      this._hp(24.167, sr, this.hp2);                                    // passe-haut de sortie
      this._hp(150.0, fso, this.fbhp);                                   // passe-haut dans la boucle de rétroaction du filtre
      { const t = Math.tan(PI * 14.008 / sr), x = (t - 1) / (t + 1); this.ap.b0 = x; this.ap.b1 = 1; this.ap.a1 = -x; }   // passe-tout
      { const w = 2 * PI * 200 / sr, s = Math.sin(w), c = Math.cos(w), al = s / (2 * Math.SQRT1_2), sc = 1 / (1 + al), o = this.dc;   // dé-clicker : passe-bas 12 dB/oct à 200 Hz, Q = √½ (Open303 : gain -3 dB utilisé comme Q)
        o.a1 = 2 * c * sc; o.a2 = (al - 1) * sc; o.b1 = (1 - c) * sc; o.b0 = 0.5 * o.b1; o.b2 = o.b0; }
      { const w = 2 * PI * 7.5164 / sr, s = Math.sin(w), c = Math.cos(w), al = s * Math.sinh(0.5 * Math.log(2) * 4.7 * w / s), sc = 1 / (1 + al), o = this.nt;   // coupe-bande très grave
        o.a1 = 2 * c * sc; o.a2 = (al - 1) * sc; o.b0 = sc; o.b1 = -2 * c * sc; o.b2 = sc; }
    }
    _calcSlew() { const tau = 0.2 * this.slideMs; this.slewCoeff = tau > 0 ? Math.exp(-1 / (this.sr * 0.001 * tau)) : 0; }
    _calcDecayCoeffs() {
      this.ampDecayC = 1 - Math.exp(-1 / (this.sr * 0.001 * this.ampDecay));
      this.rc2C = Math.exp(-1 / (this.sr * 0.001 * 15));            // rc2 : constante de temps 15 ms ; rc1 : 0 ms (transparent)
    }
    _setMainDecay(ms) { this.mainEnvC = Math.exp(-1 / (0.001 * ms * this.sr)); this.mainEnvInit = 1 / this.mainEnvC; }
    _calcEnvMap() {                                                   // mapping mesuré d'Open303
      const c0 = 3.138152786059267e+002, c1 = 2.394411986817546e+003, oF = 0.048292930943553, oC = 0.294391201442418,
        sLoF = 3.773996325111173, sLoC = 0.736965594166206, sHiF = 4.194548788411135, sHiC = 0.864344900642434;
      const e = this.envMod / 100, c = Math.log(this.cutoff / c0) / Math.log(c1 / c0), sLo = sLoF * e + sLoC, sHi = sHiF * e + sHiC;
      this.envScaler = (1 - c) * sLo + c * sHi; this.envOffset = oF * c + oC;
    }
    setParams(p) {
      if (p.cutoff != null) this.cutoff = clamp(p.cutoff, 200, 20000);
      if (p.res != null) this.res = clamp(p.res, 0, 100);
      if (p.envMod != null) this.envMod = clamp(p.envMod, 0, 100);
      if (p.decay != null) this.normalDecay = clamp(p.decay, 20, 4000);
      if (p.accent != null) this.accent = clamp(p.accent, 0, 100);
      if (p.slideMs != null) { this.slideMs = clamp(p.slideMs, 0, 500); this._calcSlew(); }
      if (p.vol != null) this.vol = p.vol;
      if (p.blend != null) this.blend = clamp(p.blend, 0, 1);
      if (p.bright != null) this.bright = !!p.bright;
      this._calcEnvMap();
    }
    _resetStates() {
      for (const o of [this.hp1, this.hp2, this.ap, this.fbhp]) o.x1 = o.y1 = 0;
      for (const o of [this.dc, this.nt]) o.x1 = o.x2 = o.y1 = o.y2 = 0;
      this.y1 = this.y2 = this.y3 = this.y4 = 0; this.ring.fill(0); this.phase = 0;
    }
    /* événements ; id identifie la note pour ignorer un note-off périmé (une note « slide » prolonge la précédente au-delà du début de la suivante) */
    noteOn(note, accent, slide, id, vel) {
      this.velGain = 0.75 + 0.25 * clamp((vel == null ? 127 : vel) / 127, 0, 1);
      if (accent) { this.accentGain = this.accent * 0.01; this._setMainDecay(this.accentDecay); this.relMs = this.accentRel; }
      else { this.accentGain = 0; this._setMainDecay(this.normalDecay); this.relMs = this.normalRel; }
      this.oscFreq = hzOf(note); this.curId = id;
      if (slide && this.noteOn_) { this.idle = false; return; }       // slideToNote : ni retrig d'enveloppe ni retrig d'amplitude
      if (this.idle) this._resetStates();                             // triggerNote() après idle : états remis à zéro
      this.inst = this.oscFreq;                                       // pitchSlewLimiter.setState(oscFreq)
      this.mainEnvY = this.mainEnvInit; this._ampTrig = true; this.noteOn_ = true; this.idle = false;
    }
    noteOff(id) { if (id === this.curId || id == null) this.noteOn_ = false; }
    allOff() { this.noteOn_ = false; }
    /* un échantillon (débit de sortie) */
    sample() {
      if (this.idle) return 0;
      const sr = this.sr, fso = this.fso;
      /* hauteur : intégrateur à fuite (glissando) */
      this.inst = this.oscFreq + this.slewCoeff * (this.inst - this.oscFreq);
      const dt = this.inst / fso;
      /* enveloppe principale + coupure */
      this.mainEnvY *= this.mainEnvC; const me = this.mainEnvY;
      const t2in = this.accentGain > 0 ? me : 0;
      this.rc2y = t2in + this.rc2C * (this.rc2y - t2in);
      const e1 = this.envScaler * (me - this.envOffset), e2 = this.accentGain * this.rc2y;
      const fc = clamp(this.cutoff * Math.pow(2, e1 + e2), 200, 20000);
      /* coefficients du filtre « TeeBee » (mode TB_303 d'Open303) */
      const r = (1 - Math.exp(-3 * this.res * 0.01)) / (1 - Math.exp(-3));
      const wc = 2 * PI * fc / fso, fx = wc * 0.7071067811865476 / (2 * PI), fxN = 0.7071067811865476 * 2400 / fso, ext = this.bright && fx > fxN, fk = ext ? fxN : fx;
      const bf = x => (0.00045522346 + 6.1922189 * x) / (1.0 + 12.358354 * x + 4.4156345 * (x * x));
      let b0 = bf(fk); if (ext) b0 = Math.min(0.8, b0 * Math.pow(fx / fxN, 1.6));      /* mode « brillant » (extension GTS, hors Open303) : au-dessus de 2,4 kHz le polynôme d'Open303 sature et le filtre ne s'ouvre plus ; on prolonge la croissance du coefficient, la résonance/gain restant ceux de la limite haute */
      let k = fk * (fk * (fk * (fk * (fk * (fk + 7198.6997) - 5837.7917) - 476.47308) + 614.95611) + 213.87126) + 16.998792;
      let g = k * 0.058823529411764705882352941176471; g = (g - 1.0) * r + 1.0; g = g * (1.0 + r); k = k * r; if (ext) k *= Math.min(1, 0.12 / b0);      /* stabilité : la rétroaction est réduite quand le coefficient grandit (mesuré : sinon divergence à forte résonance) */
      /* enveloppe d'amplitude (AnalogEnvelope : attaque 0, décroissance 1230 ms, sustain 0) */
      let amp;
      if (this.noteOn_) {
        if (this._ampTrig) { this.ampY = 1; this._ampTrig = false; } else this.ampY += this.ampDecayC * (0 - this.ampY);
        amp = this.ampY; amp += 0.45 * me + this.accentGain * 4.0 * me;
      } else { const rc = 1 - Math.exp(-1 / (sr * 0.001 * this.relMs)); this.ampY += rc * (0 - this.ampY); amp = this.ampY; }
      /* dé-clicker */
      { const o = this.dc, y = o.b0 * amp + o.b1 * o.x1 + o.b2 * o.x2 + o.a1 * o.y1 + o.a2 * o.y2; o.x2 = o.x1; o.x1 = amp; o.y2 = o.y1; o.y1 = y; amp = y; }
      /* partie sur-échantillonnée */
      const bl = this.blend; let ph = this.phase;
      const ring = this.ring; let rp = this.rpos;
      for (let i = 0; i < OS; i++) {
        /* oscillateur : scie 303 (saut à u=0,5) et carré 303 (front dur à u=0) */
        let o1 = 0, o2 = 0;
        { const u = (ph + 0.5) % 1; o1 = 2 * u - 1 - pblep(u, dt); }
        if (bl > 0) { o2 = -Math.tanh(SQ_F * (2 * ph - 1) + SQ_O) - SQ_MEAN + pblep(ph, dt); }
        let x = -((1 - bl) * o1 + 0.5 * bl * o2);
        ph += dt; if (ph >= 1) ph -= 1;
        { const o = this.hp1, y = o.b0 * x + o.b1 * o.x1 + o.a1 * o.y1; o.x1 = x; o.y1 = y; x = y; }
        /* filtre 4 pôles avec rétroaction filtrée (TB_303) */
        { const o = this.fbhp, v = k * this.y4, y = o.b0 * v + o.b1 * o.x1 + o.a1 * o.y1; o.x1 = v; o.y1 = y;
          let y0 = x - y; if (ext) y0 = y0 > 6 ? 6 : y0 < -6 ? -6 : y0;
          this.y1 += 2 * b0 * (y0 - this.y1 + this.y2); this.y2 += b0 * (this.y1 - 2 * this.y2 + this.y3);
          this.y3 += b0 * (this.y2 - 2 * this.y3 + this.y4); this.y4 += b0 * (this.y3 - 2 * this.y4); x = 2 * g * this.y4; }
        ring[rp & 255] = x; rp++;
      }
      this.phase = ph; this.rpos = rp;
      /* décimation (FIR) */
      let out = 0; for (let n = 0; n < FIR_LEN; n++) out += FIR[n] * ring[(rp - 1 - n) & 255];
      { const o = this.ap, y = o.b0 * out + o.b1 * o.x1 + o.a1 * o.y1; o.x1 = out; o.y1 = y; out = y; }
      { const o = this.hp2, y = o.b0 * out + o.b1 * o.x1 + o.a1 * o.y1; o.x1 = out; o.y1 = y; out = y; }
      { const o = this.nt, y = o.b0 * out + o.b1 * o.x1 + o.b2 * o.x2 + o.a1 * o.y1 + o.a2 * o.y2; o.x2 = o.x1; o.x1 = out; o.y2 = o.y1; o.y1 = y; out = y; }
      out *= amp * dB2amp(this.vol) * this.velGain;
      /* comme Open303 : une fois la première note jouée, le moteur ne s'éteint plus (états de filtre « chauds » : pas de premier attaque assourdi) */
      return out;
    }
  }
  /* ======================================================================================================
     BATTERIE ET LEAD — écrits pour GTS (aucun code tiers)
     ====================================================================================================== */
  class Kick {
    constructor(sr, noise) { this.sr = sr; this.n = noise; this.on = false; this.hp = new Svf(); this.hp.set(sr, 2500, 0.7); }
    trigger(vel) { this.t = 0; this.ph = 0; this.v = vel; this.on = true; this.f0 = 46; }
    sample() {
      const t = this.t / this.sr; this.t++;
      const f = this.f0 + 170 * Math.exp(-t / 0.034) + 120 * Math.exp(-t / 0.0035);
      this.ph += TAU * f / this.sr; if (this.ph > TAU) this.ph -= TAU;
      const att = Math.min(1, t / 0.0007), env = att * Math.exp(-t / 0.085);
      let y = Math.sin(this.ph) * env;
      y = Math.tanh(2.4 * y) / Math.tanh(2.4);                          // saturation douce : harmoniques de « punch »
      this.hp.proc(this.n.next()); const click = this.hp.hp * Math.exp(-t / 0.0022) * 0.28;
      if (t > 0.6) this.on = false;
      return (y * 0.98 + click) * this.v;
    }
  }
  class Clap {
    constructor(sr, noise) { this.sr = sr; this.n = noise; this.on = false; this.bp = new Svf(); this.bp.set(sr, 1250, 1.6); this.hp = new Svf(); this.hp.set(sr, 600, 0.7); }
    trigger(vel) { this.t = 0; this.v = vel; this.on = true; this.bp.reset(); this.hp.reset(); }
    sample() {
      const t = this.t / this.sr; this.t++;
      let env; if (t < 0.033) env = Math.exp(-(t % 0.0105) / 0.0028); else env = 0.85 * Math.exp(-(t - 0.033) / 0.075);
      this.bp.proc(this.n.next()); this.hp.proc(this.bp.bp);
      if (t > 0.45) this.on = false;
      return this.hp.hp * env * 1.9 * this.v;
    }
  }
  const HAT_F = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0];            // fréquences des six oscillateurs carrés de la TR-808 (valeurs de circuit publiées)
  class Hat {
    constructor(sr, noise) { this.sr = sr; this.n = noise; this.on = false; this.ph = new Float64Array(6); this.h1 = new Svf(); this.h2 = new Svf(); this.h1.set(sr, 7200, 0.75); this.h2.set(sr, 7200, 0.75); this.bp = new Svf(); this.bp.set(sr, 9500, 0.6); }
    trigger(vel, open) { this.t = 0; this.v = vel; this.open = !!open; this.on = true; this.ph.fill(0); this.h1.reset(); this.h2.reset(); this.bp.reset(); }
    sample() {
      const t = this.t / this.sr; this.t++;
      let s = 0;
      for (let i = 0; i < 6; i++) { let p = this.ph[i]; p += HAT_F[i] / this.sr; if (p >= 1) p -= 1; this.ph[i] = p;
        s += (p < 0.5 ? 1 : -1) + pblep(p, HAT_F[i] / this.sr) - pblep((p + 0.5) % 1, HAT_F[i] / this.sr); }
      s = s / 6 * 0.7 + this.n.next() * 0.35;
      this.bp.proc(s); this.h1.proc(this.bp.bp * 1.4 + s * 0.3); this.h2.proc(this.h1.hp);
      const env = this.open ? Math.exp(-t / 0.075) : (0.55 * Math.exp(-t / 0.011) + 0.45 * Math.exp(-t / 0.024));
      if (t > (this.open ? 0.6 : 0.2)) this.on = false;
      return this.h2.hp * env * 0.55 * this.v;
    }
  }
  const PERC_F = [0, 150, 210, 320];
  class Perc {
    constructor(sr, noise) { this.sr = sr; this.n = noise; this.on = false; this.bp = new Svf(); this.bp.set(sr, 2800, 2.2); }
    trigger(vel, k) { this.t = 0; this.v = vel; this.k = k | 0; this.p1 = 0; this.p2 = 0; this.on = true; this.bp.reset(); }
    sample() {
      const t = this.t / this.sr; this.t++; let y;
      if (this.k === 0) {                                                // rim / clave : deux modes + claquement
        this.p1 += TAU * 1090 / this.sr; this.p2 += TAU * 1730 / this.sr;
        y = (Math.sin(this.p1) * 0.6 + Math.sin(this.p2) * 0.45) * Math.exp(-t / 0.011) + this.bp.proc(this.n.next()) * 0.5 * Math.exp(-t / 0.004);
        if (t > 0.12) this.on = false; return y * 0.55 * this.v;
      }
      const f = PERC_F[this.k & 3] * (1 + 0.75 * Math.exp(-t / 0.035));
      this.p1 += TAU * f / this.sr; this.p2 += TAU * f * 2.01 / this.sr;
      y = (Math.sin(this.p1) + 0.22 * Math.sin(this.p2) * Math.exp(-t / 0.03)) * Math.exp(-t / 0.075) + this.bp.proc(this.n.next()) * 0.18 * Math.exp(-t / 0.006);
      if (t > 0.5) this.on = false; return y * 0.62 * this.v;
    }
  }
  /* Lead : trois presets sélectionnables (HYPOTHÈSES de timbre, jamais écoutées par le développeur) ; cutoff = ouverture maximale du filtre, en Hz */
  const LEAD_PRESETS = { supersaw: [-19, -11, -5, 0, 6, 12, 20], hoover: [-27, 0, 27], pluck: [-8, 8] };
  const LEAD_CF = { supersaw: 0.28, hoover: 0.22, pluck: 0.12 }, LEAD_Q = { supersaw: [1.6, 0.9], hoover: [2.6, 1.2], pluck: [2.2, 1.0] };
  const sawb = (p, dt) => 2 * p - 1 - pblep(p, dt);
  class Lead {
    constructor(sr) { this.sr = sr; this.on = false; this.f1 = new Svf(); this.f2 = new Svf(); this.ph = new Float64Array(10); }
    trigger(midi, vel, durSec, cut, preset) { this.t = 0; this.v = vel * 0.16; this.dur = durSec; this.fr = hzOf(midi); this.lc = cut > 0 ? Math.min(cut, 16000) : 3200; this.pr = LEAD_PRESETS[preset] ? preset : 'supersaw';
      this.on = true; this.f1.reset(); this.f2.reset(); for (let i = 0; i < 10; i++) this.ph[i] = (i * 0.173) % 1; }
    sample() {
      const t = this.t / this.sr; this.t++; const pr = this.pr, cents = LEAD_PRESETS[pr], n = cents.length, pit = pr === 'hoover' ? 1 + 0.10 * Math.exp(-t / 0.07) : 1; let s = 0;
      for (let i = 0; i < n; i++) { const f = this.fr * pit * Math.pow(2, cents[i] / 1200), dt = f / this.sr; let p = this.ph[i] + dt; if (p >= 1) p -= 1; this.ph[i] = p; s += sawb(p, dt); }
      s *= 0.67 / Math.sqrt(n);
      { const f = this.fr * 0.5, dt = f / this.sr; let p = this.ph[8] + dt; if (p >= 1) p -= 1; this.ph[8] = p; s += (pr === 'pluck' ? 0.4 : 0.55) * ((p < 0.5 ? 1 : -1) + pblep(p, dt) - pblep((p + 0.5) % 1, dt)); }
      if (pr === 'hoover') { const dt = this.fr / this.sr, d = 0.5 + 0.35 * Math.sin(TAU * 0.6 * t); let p = this.ph[9] + dt; if (p >= 1) p -= 1; this.ph[9] = p; s += 0.5 * (sawb(p, dt) - sawb((p + d) % 1, dt)); }
      const cf = LEAD_CF[pr], tau = pr === 'pluck' ? 0.06 : Math.max(0.05, this.dur * (pr === 'hoover' ? 0.6 : 0.45)), fc = this.lc * (cf + (1 - cf) * Math.exp(-t / tau));
      this.f1.set(this.sr, fc, LEAD_Q[pr][0]); this.f2.set(this.sr, fc, LEAD_Q[pr][1]); s = this.f2.proc(this.f1.proc(s));
      const a = Math.min(1, t / 0.008), rel = t > this.dur ? Math.exp(-(t - this.dur) / 0.04) : 1, pe = pr === 'pluck' ? Math.exp(-t / 0.16) : 1;
      if (t > this.dur + 0.3) this.on = false;
      return s * a * rel * pe * this.v * 1.2;
    }
  }

  /* ======================================================================================================
     MOTEUR : pool de voix + file d'événements horodatés en échantillons
     ====================================================================================================== */
  class Engine {
    constructor(sr, seed) {
      this.sr = sr; this.noise = new Noise(seed || 1); this.q = []; this.frame = 0;
      this.acid = new Acid303(sr);
      const mk = (C, n) => Array.from({ length: n }, () => new C(sr, this.noise));
      this.kick = mk(Kick, 3); this.clap = mk(Clap, 2); this.hat = mk(Hat, 3); this.perc = mk(Perc, 3);
      this.lead = Array.from({ length: 4 }, () => new Lead(sr));
      /* équilibre de départ (mesuré sur 2 exemples du projet : la v1 de ces gains laissait acid ≈ -15 dB et hats ≈ -26 dB sous le kick en RMS). HYPOTHÈSE à régler à l'oreille. */
      this.gain = { kick: 1, clap: 1, hat: 2.2, perc: 1, acid: 1, lead: 1.7 };
    }
    setParams(p) { this.acid.setParams(p); }
    push(ev) { this.q.push(ev); this.q.sort((a, b) => a.at - b.at); }
    _pick(pool) { for (const v of pool) if (!v.on) return v; let o = pool[0]; for (const v of pool) if (v.t > o.t) o = v; return o; }
    _apply(e) {
      switch (e.k) {
        case 'kick': this._pick(this.kick).trigger(e.vel); break;
        case 'clap': this._pick(this.clap).trigger(e.vel); break;
        case 'hat': this._pick(this.hat).trigger(e.vel, e.open); break;
        case 'perc': this._pick(this.perc).trigger(e.vel, e.n); break;
        case 'lead': this._pick(this.lead).trigger(e.note, e.vel, e.dur, e.cut, e.preset); break;
        case 'acidOn': this.acid.noteOn(e.note, e.acc, e.slide, e.id, e.vel); break;
        case 'acidOff': this.acid.noteOff(e.id); break;
        case 'stop': this.allOff(); break;
      }
    }
    allOff() { this.acid.allOff(); for (const p of [this.kick, this.clap, this.hat, this.perc, this.lead]) for (const v of p) v.on = false; }
    /* rend n échantillons : main = tout, send = lead seul (envoi vers le delay existant) */
    render(main, send, n) {
      const g = this.gain;
      for (let i = 0; i < n; i++) {
        while (this.q.length && this.q[0].at <= this.frame) this._apply(this.q.shift());
        let m = 0, s = 0;
        for (const v of this.kick) if (v.on) m += v.sample() * g.kick;
        for (const v of this.clap) if (v.on) m += v.sample() * g.clap;
        for (const v of this.hat) if (v.on) m += v.sample() * g.hat;
        for (const v of this.perc) if (v.on) m += v.sample() * g.perc;
        m += this.acid.sample() * g.acid;
        for (const v of this.lead) if (v.on) { const y = v.sample() * g.lead; m += y; s += y; }
        main[i] = m; send[i] = s; this.frame++;
      }
    }
  }
  return { Engine, Acid303, Kick, Clap, Hat, Perc, Lead, LEAD_PRESETS, Noise, Svf, FIR, hzOf };
}
if (typeof module !== 'undefined' && module.exports) module.exports = GTS_Synth5Factory;
