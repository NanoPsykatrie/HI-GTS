#!/usr/bin/env node
'use strict';
/* `node tests/synth5/test-synth5-core.js` — synthés « améliorés » : cœur DSP (src/v3/synth5-core.js), sous Node, SANS navigateur ni audio réel.
   NIVEAU DE PREUVE : U (unitaire) + comparaison numérique au VRAI Open303 compilé (rendus de référence fournis : tests/synth5/ref-open303-scen*.f32,
   pilote C++ : open303-driver.cpp). Cela démontre que le PORTAGE du 303 reproduit Open303 ; cela ne démontre PAS que le son « plaît » (aucune écoute). */
const fs = require('fs'), path = require('path');
const { ok, fin } = require('../v3/h.js');
const F = require('../../src/v3/synth5-core.js')(), SR = 44100, stepN = Math.floor(SR * 0.125);
const peak = a => { let p = 0; for (const v of a) p = Math.max(p, Math.abs(v)); return p; };
const rms = (a, i0, i1) => { let s = 0; for (let i = i0; i < i1; i++) s += a[i] * a[i]; return Math.sqrt(s / (i1 - i0)); };
const render = (eng, n) => { const a = new Float64Array(n), b = new Float64Array(n); eng.render(a, b, n); return [a, b]; };

console.log('== 303 : comparaison au vrai Open303 (C++ MIT, rendus de référence)');
function scen(sc) { const ev = [], on = (s, n, v) => ev.push({ s, n, v });
  if (sc < 2) { [36, 36, 48, 36, 39, 36, 43, 36].forEach((x, i) => { on(i * 2, x, sc === 1 && i % 2 ? 127 : 64); on(i * 2 + 1, x, 0); }); }
  else { on(0, 36, 64); on(2, 43, 64); on(3, 36, 0); on(4, 43, 0); on(4, 48, 64); on(6, 48, 0); on(8, 36, 127); on(10, 36, 0); } return ev; }
function renderAcid(sc, p) {
  const eng = new F.Engine(SR, 1); eng.setParams(p); const total = 20 * stepN, a = new Float64Array(total), b = new Float64Array(total);
  let held = [], id = 0, cur = null, k = 0; const ev = scen(sc);
  for (let s = 0; s < total; s++) {
    while (k < ev.length && ev[k].s * stepN === s) { const e = ev[k++];       // même logique de « liste de notes tenues » qu'Open303 : note-on sur note tenue = slide
      if (e.v === 0) { held = held.filter(h => h.n !== e.n); const was = cur; if (!held.length) { eng.acid.noteOff(was && was.id); cur = null; } else { cur = held[0]; eng.acid.oscFreq = F.hzOf(cur.n); } }
      else { const slide = held.length > 0; id++; eng.acid.noteOn(e.n, e.v >= 100, slide, id, 127); cur = { n: e.n, id }; held.unshift(cur); } }
    eng.render(a.subarray(s, s + 1), b.subarray(s, s + 1), 1); }
  return a; }
for (const sc of [0, 1, 2]) {
  const buf = fs.readFileSync(path.join(__dirname, 'ref-open303-scen' + sc + '.f32')), r = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
  const j = renderAcid(sc, { cutoff: 800, res: 60, envMod: 50, decay: 400, accent: 70, slideMs: 60, vol: -6 });
  let best = -1, lag = 0; for (let L = 0; L < 40; L++) { let c = 0, e1 = 0, e2 = 0; for (let i = 0; i < r.length - 60; i++) { c += r[i] * j[i + L]; e1 += r[i] * r[i]; e2 += j[i + L] * j[i + L]; } const n = c / Math.sqrt(e1 * e2); if (n > best) { best = n; lag = L; } }
  let sum = 0, cnt = 0, mx = 0; for (let i = 0; i + 441 < r.length - 60; i += 441) { const A = rms(r, i, i + 441), B = rms(j, i + lag, i + lag + 441); if (A > 0.01) { const d = Math.abs(20 * Math.log10((B + 1e-9) / A)); sum += d; cnt++; mx = Math.max(mx, d); } }
  ok(best > 0.998, `scénario ${sc} (${['notes', 'accents', 'slides'][sc]}) : corrélation avec Open303 = ${best.toFixed(4)} (> 0,998), retard ${lag} éch. = latence du filtre de décimation`);
  ok(sum / cnt < 0.3 && mx < 2.5, `scénario ${sc} : enveloppe RMS à ≤ 0,3 dB en moyenne (${(sum / cnt).toFixed(2)}) et ≤ 2,5 dB au pire (${mx.toFixed(2)})`);
  ok(Math.abs(peak(j) / peak(r) - 1) < 0.06, `scénario ${sc} : pic à ±6 % d'Open303 (${peak(j).toFixed(3)} vs ${peak(r).toFixed(3)})`);
}

console.log('== Robustesse : valeurs finies et bornées, toutes voix, paramètres extrêmes');
{
  let allFinite = true, maxPk = 0; const cases = [{ cutoff: 200, res: 0, envMod: 0, decay: 20 }, { cutoff: 20000, res: 100, envMod: 100, decay: 4000 }, { cutoff: 314, res: 92, envMod: 100, decay: 200 }, { cutoff: 2394, res: 92, envMod: 100, decay: 2000 }];
  for (const p of cases.concat(cases.map(c => Object.assign({ bright: true }, c)))) {
    const eng = new F.Engine(SR, 7); eng.setParams(Object.assign({ accent: 100, vol: -13 }, p)); let id = 0;
    for (let s = 0; s < 64; s++) { const at = s * 3000, n = 24 + (s * 7) % 30;
      eng.push({ at, k: 'acidOn', note: n, acc: s % 3 === 0, slide: s % 4 === 1, id: ++id, vel: 100 }); eng.push({ at: at + 2500 + (s % 5) * 600, k: 'acidOff', id });
      eng.push({ at, k: 'kick', vel: 1 }); if (s % 2) eng.push({ at: at + 1500, k: 'clap', vel: 1 }); eng.push({ at: at + 700, k: 'hat', vel: 1, open: s % 4 === 0 });
      eng.push({ at: at + 300, k: 'perc', vel: 1, n: s % 4 }); eng.push({ at, k: 'lead', note: 60 + s % 12, vel: 1, dur: 0.3 }); }
    const [a, b] = render(eng, 64 * 3000 + 20000);
    for (const v of a) if (!Number.isFinite(v)) allFinite = false; for (const v of b) if (!Number.isFinite(v)) allFinite = false;
    maxPk = Math.max(maxPk, peak(a));
  }
  ok(allFinite, '4 jeux de paramètres extrêmes × 64 pas de toutes les voix : aucune valeur NaN / infinie');
  ok(maxPk < 8, `pic maximal avant le bus (compresseur + saturation V2 en aval) : ${maxPk.toFixed(2)} < 8`);
}
{ const eng = new F.Engine(SR, 1); eng.setParams({ cutoff: 20000, res: 100, envMod: 100, decay: 4000, accent: 100, vol: -13 });
  eng.push({ at: 0, k: 'acidOn', note: 36, acc: true, slide: false, id: 1, vel: 127 }); const [a] = render(eng, SR * 3);
  ok(peak(a) < 20, `résonance 100 % (auto-oscillation), accent 100 % : pic ${peak(a).toFixed(2)} — l'interface borne la résonance à 92 % (voir ui5.js)`); }

console.log('== Horodatage à l\'échantillon et déterminisme');
{
  for (const k of ['kick', 'clap', 'hat', 'perc', 'lead']) {
    const eng = new F.Engine(SR, 1); eng.push({ at: 1234, k, vel: 1, note: 60, dur: 0.2, n: 1 }); const [a] = render(eng, 4000);
    let first = -1; for (let i = 0; i < a.length; i++) if (Math.abs(a[i]) > 1e-9) { first = i; break; }
    ok(first >= 1234 && first <= 1234 + (k === 'lead' ? 40 : 12), `${k} : silence exact avant l'événement, début à l'échantillon ${first} (demandé 1234)`);
  }
  const mk = () => { const e = new F.Engine(SR, 5); e.push({ at: 10, k: 'kick', vel: 1 }); e.push({ at: 3000, k: 'hat', vel: 1, open: true }); e.push({ at: 100, k: 'acidOn', note: 40, acc: true, slide: false, id: 1, vel: 127 }); e.push({ at: 9000, k: 'acidOff', id: 1 }); return render(e, 20000)[0]; };
  const x = mk(), y = mk(); let same = true; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) same = false;
  ok(same, 'deux rendus identiques sont identiques bit à bit (bruit déterministe)');
}

console.log('== 303 : comportement de jeu');
{ // note-off périmé (slide) : la note suivante ne doit PAS être coupée par le note-off de la précédente
  const eng = new F.Engine(SR, 1); eng.setParams({ cutoff: 1500, res: 40, envMod: 40, decay: 800, vol: -10 });
  eng.push({ at: 0, k: 'acidOn', note: 36, acc: false, slide: false, id: 1, vel: 127 });
  eng.push({ at: 5000, k: 'acidOn', note: 43, acc: false, slide: true, id: 2, vel: 127 });
  eng.push({ at: 5600, k: 'acidOff', id: 1 });                         // note-off de la 1re, APRÈS le début de la 2e
  eng.push({ at: 12000, k: 'acidOff', id: 2 });
  const [a] = render(eng, 16000); const e1 = rms(a, 6000, 7000), e2 = rms(a, 11000, 11500), e3 = rms(a, 14500, 15500);
  ok(e1 > 0.005 && e2 > 0.005, `slide : la note suivante continue de sonner après le note-off périmé (RMS ${e1.toFixed(3)} / ${e2.toFixed(3)})`);
  ok(e3 < e2 * 0.2, `slide : la note s'arrête à son propre note-off (RMS ${e3.toFixed(4)} < 20 % de ${e2.toFixed(3)})`);
}
{ const eng = new F.Engine(SR, 1); eng.push({ at: 0, k: 'acidOn', note: 36, acc: false, slide: false, id: 1, vel: 127 }); eng.push({ at: 1000, k: 'stop' });
  const [a] = render(eng, 30000); ok(rms(a, 29000, 30000) < 1e-3, 'stop : le 303 retombe au silence peu après l\'arrêt');
  const e2 = new F.Engine(SR, 1); e2.push({ at: 0, k: 'kick', vel: 1 }); e2.push({ at: 5, k: 'hat', vel: 1, open: true }); e2.push({ at: 100, k: 'stop' }); const [b] = render(e2, 3000);
  ok(rms(b, 500, 3000) === 0, 'stop : kick et hat coupés net'); }
{ const eng = new F.Engine(SR, 1); eng.setParams({ accent: 70 });
  const dur = acc => { const e = new F.Engine(SR, 1); e.setParams({ cutoff: 600, res: 50, envMod: 60, decay: 800, accent: 70, vol: -10 }); e.push({ at: 0, k: 'acidOn', note: 36, acc, slide: false, id: 1, vel: 127 }); e.push({ at: 6000, k: 'acidOff', id: 1 }); return render(e, 12000)[0]; };
  const n = dur(false), c = dur(true);
  ok(peak(c) > peak(n) * 1.3, `accent : plus fort que la note normale (${peak(c).toFixed(2)} vs ${peak(n).toFixed(2)})`); }

console.log('== Batterie : caractéristiques attendues (hypothèses de timbre : à ÉCOUTER)');
{ const one = (k, extra) => { const e = new F.Engine(SR, 3); e.push(Object.assign({ at: 0, k, vel: 1 }, extra)); return render(e, SR)[0]; };
  const kick = one('kick'); ok(peak(kick) > 0.5 && peak(kick) < 1.3, `kick : pic ${peak(kick).toFixed(2)} dans [0,5 ; 1,3]`);
  // fréquence dominante du corps (entre 80 et 200 ms) par comptage de passages par zéro
  let zc = 0; const i0 = Math.floor(0.08 * SR), i1 = Math.floor(0.2 * SR); for (let i = i0 + 1; i < i1; i++) if (kick[i - 1] < 0 && kick[i] >= 0) zc++; const f = zc / ((i1 - i0) / SR);
  ok(f > 40 && f < 110, `kick : le corps tombe vers ${f.toFixed(0)} Hz entre 80 et 200 ms (plage 40–110 Hz)`);
  const hc = one('hat', { open: false }), ho = one('hat', { open: true });
  ok(rms(ho, 4410, 8820) > 3 * rms(hc, 4410, 8820), 'hat ouvert : nettement plus long que le fermé');
  ok(rms(hc, 0, 2000) > 0.01, 'hat fermé : audible'); const cl = one('clap'); ok(peak(cl) > 0.2, `clap : pic ${peak(cl).toFixed(2)}`);
  for (const n of [0, 1, 2, 3]) { const p = one('perc', { n }); ok(peak(p) > 0.15 && peak(p) < 1.3, `perc ${n} : pic ${peak(p).toFixed(2)} dans [0,15 ; 1,3]`); }
  const ld = one('lead', { note: 60, dur: 0.25 }); ok(peak(ld) > 0.05 && peak(ld) < 1.3, `lead : pic ${peak(ld).toFixed(2)} dans [0,05 ; 1,3]`);
  let dc = 0; for (const v of kick) dc += v; ok(Math.abs(dc / kick.length) < 0.02, 'kick : pas de décalage continu notable'); }
console.log('== Leads (3 presets) et efficacité du filtre acid');
{ const lead = (preset, cut) => { const e = new F.Engine(SR, 3); e.push({ at: 0, k: 'lead', note: 60, vel: 1, dur: 0.3, cut, preset }); return render(e, SR)[0]; };
  const cen = a => { let n = 0, d = 0, N = 2048; for (let k = 1; k < 400; k++) { let re = 0, im = 0; for (let i = 0; i < N; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N), v = a[3000 + i] * w; re += v * Math.cos(2 * Math.PI * k * i / N); im -= v * Math.sin(2 * Math.PI * k * i / N); } const m = Math.hypot(re, im); n += k * m; d += m; } return n / d * SR / N; };
  for (const pr of Object.keys(F.LEAD_PRESETS)) { const a = lead(pr, 3200); let nan = 0; for (const v of a) if (!Number.isFinite(v)) nan++; ok(nan === 0 && peak(a) > 0.04 && peak(a) < 1.3, `lead « ${pr} » : fini, pic ${peak(a).toFixed(2)} dans [0,04 ; 1,3]`); }
  ok(cen(lead('supersaw', 8000)) > cen(lead('supersaw', 800)) * 1.5, 'lead : le curseur de cutoff change réellement le spectre (centroïde plus haut à 8 kHz qu\'à 800 Hz)');
  /* résonance 0 : on isole l'effet du cutoff (un pic de résonance ajoute de l'énergie autour de la fréquence de coupure) */
  const acid = cut => { const e = new F.Engine(SR, 1); e.setParams({ cutoff: cut, res: 0, envMod: 0, decay: 800, vol: -9, bright: true }); e.push({ at: 0, k: 'acidOn', note: 36, acc: false, slide: false, id: 1, vel: 100 }); e.push({ at: 20000, k: 'acidOff', id: 1 }); return render(e, 24000)[0]; };
  const cs = [150, 400, 1200, 3500, 9000].map(c => { const a = acid(c); let hi = 0, tot = 0; const N = 2048; for (let k = 1; k < 900; k++) { let re = 0, im = 0; for (let i = 0; i < N; i++) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N), v = a[8000 + i] * w; re += v * Math.cos(2 * Math.PI * k * i / N); im -= v * Math.sin(2 * Math.PI * k * i / N); } const m = re * re + im * im; tot += m; if (k * SR / N > 1500) hi += m; } return hi / tot; });
  ok(cs.every((c, i) => i === 0 || c >= cs[i - 1] - 0.0005) && cs[3] > cs[1] * 3, `acid : la part d'énergie au-dessus de 1,5 kHz croît de façon monotone avec le cutoff 150→9000 Hz (${cs.map(c => (100 * c).toFixed(1) + ' %').join(' < ')})`);
  ok(cs[4] > 0.02 && cs[0] < 0.001, 'acid : filtre fermé (150 Hz) quasi sans aigus (< 0,1 %) ; ouvert (9 kHz) = spectre de la scie ouverte (≈ 2,6 % au-dessus de 1,5 kHz pour un do grave)'); }
fin();
