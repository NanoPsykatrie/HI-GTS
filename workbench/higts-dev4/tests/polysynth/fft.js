'use strict';
/* FFT radix-2 et mesure d'énergie non harmonique pour les tests d'aliasing (aucune dépendance externe). */

function fft(re, im) {
  const n = re.length;
  if (n !== im.length || (n & (n - 1)) !== 0) throw new Error('FFT length must be a power of two');
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { const tr = re[i]; re[i] = re[j]; re[j] = tr; const ti = im[i]; im[i] = im[j]; im[j] = ti; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k];
        const vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci;
        const vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

/* Énergie non harmonique (dB relatifs à l'énergie totale fenêtrée) d'un signal périodique de fréquence f0.
   Fenêtre de Hann ; les lobes principaux autour de k*f0 (et autour de la composante continue) sont exclus. */
function nonHarmonicDb(samples, sr, f0, opts) {
  opts = opts || {};
  const n = samples.length;
  if ((n & (n - 1)) !== 0) throw new Error('sample count must be a power of two');
  const re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1));
    re[i] = samples[i] * w;
  }
  fft(re, im);
  const binHz = sr / n;
  const lobe = opts.lobeBins === undefined ? 5 : opts.lobeBins;
  const half = n / 2;
  const isHarmonicBin = k => {
    const f = k * binHz;
    if (k <= lobe) return true;                       /* DC + lobe */
    const h = Math.round(f / f0);
    if (h < 1) return false;
    return Math.abs(f - h * f0) <= lobe * binHz;
  };
  let total = 0, harmonic = 0;
  for (let k = 1; k < half; k++) {
    const p = re[k] * re[k] + im[k] * im[k];
    total += p;
    if (isHarmonicBin(k)) harmonic += p;
  }
  const alias = total - harmonic;
  return 10 * Math.log10((alias + 1e-30) / (total + 1e-30));
}

module.exports = { fft, nonHarmonicDb };
