'use strict';
/* Tests unitaires des primitives DSP POLYSYNTH (aucun DOM, aucun Web Audio, aucune dépendance externe). */
const { loadPoly, createSuite } = require('./harness');
const { fft, nonHarmonicDb } = require('./fft');
const { PolySynthParams: P, PolySynthDSP: D } = loadPoly();
const s = createSuite('POLYSYNTH primitives DSP');
const TAU = 2 * Math.PI;
const DT48 = 1 / 48000;

/* ---------- 0. API ---------- */
for (const fn of ['Rng', 'seedMix', 'polyBlep', 'Env', 'Lfo', 'svfReset', 'svfTick', 'svfCoeffs', 'driveInput', 'saturateOutput', 'softLimit', 'hzFromMidi', 'clamp']) {
  s.eq(typeof D[fn], 'function', 'API : PolySynthDSP.' + fn + ' est une fonction');
}
s.ok(Object.isFrozen(D), 'PolySynthDSP est figé');

/* ============================================================
   1. PRNG xorshift32
   ============================================================ */
{
  const a = new D.Rng(1), b = new D.Rng(1);
  const sa = Array.from({ length: 20 }, () => a.next());
  const sb = Array.from({ length: 20 }, () => b.next());
  s.deepEq(sa, sb, 'Rng : deux générateurs de même graine produisent la même séquence');
  s.ok(sa.every(v => Number.isFinite(v) && v >= -1 && v < 1), 'Rng : sorties finies dans [-1, 1)');
  const expected1 = [
    -0.9998740996234119, -0.9685051436536014, 0.23280820483341813, -0.856762730050832,
    0.11697671608999372, -0.6528516039252281
  ];
  for (let i = 0; i < expected1.length; i++) s.near(sa[i], expected1[i], 1e-15, 'Rng : valeur de référence graine 1, index ' + i);
  const c = new D.Rng(123456789);
  const rc = [c.next(), c.next(), c.next(), c.next()];
  const expected123 = [0.26425543846562505, 0.042528728023171425, -0.41788732958957553, 0.7788728401064873];
  for (let i = 0; i < expected123.length; i++) s.near(rc[i], expected123[i], 1e-15, 'Rng : valeur de référence graine 123456789, index ' + i);

  const r = new D.Rng(42);
  const first = Array.from({ length: 8 }, () => r.next());
  for (let i = 0; i < 5; i++) r.next();
  s.eq(r.reseed(42), r, 'Rng.reseed retourne le générateur');
  const again = Array.from({ length: 8 }, () => r.next());
  s.deepEq(again, first, 'Rng : reseed(même graine) rejoue exactement la séquence');
  r.reseed(43);
  s.ok(r.next() !== first[0], 'Rng : graine différente → séquence différente');

  const z0 = new D.Rng(0), zm = new D.Rng(2463534242);
  s.deepEq(Array.from({ length: 10 }, () => z0.next()), Array.from({ length: 10 }, () => zm.next()), 'Rng : graine 0 utilise la graine de secours 2463534242');
  s.eq(new D.Rng(0).s, 2463534242, 'Rng : état initial pour graine 0');
  const rz = new D.Rng(7); rz.reseed(0);
  s.eq(rz.s, 2463534242, 'Rng : reseed(0) utilise la graine de secours');
  s.deepEq(Array.from({ length: 6 }, () => new D.Rng(-1).next()), Array.from({ length: 6 }, () => new D.Rng(4294967295).next()), 'Rng : graine négative équivalente à sa conversion 32 bits non signée');
  s.deepEq(Array.from({ length: 6 }, () => new D.Rng(4294967297).next()), Array.from({ length: 6 }, () => new D.Rng(1).next()), 'Rng : graine > 2^32 réduite modulo 2^32');
  s.deepEq(Array.from({ length: 6 }, () => new D.Rng(NaN).next()), Array.from({ length: 6 }, () => new D.Rng(0).next()), 'Rng : graine NaN traitée comme 0 (→ secours)');
  s.ok(new D.Rng(0).s !== 0 && new D.Rng(1).s !== 0, 'Rng : état jamais nul au départ (xorshift32 ne se bloque pas)');

  const dist = new D.Rng(305419896);
  const N = 200000, bins = new Array(16).fill(0);
  let sum = 0, sum2 = 0, neg = 0, min = 1, max = -1, allFinite = true;
  for (let i = 0; i < N; i++) {
    const v = dist.next();
    if (!Number.isFinite(v) || v < -1 || v >= 1) allFinite = false;
    if (v < min) min = v; if (v > max) max = v;
    sum += v; sum2 += v * v; if (v < 0) neg++;
    bins[Math.min(15, Math.max(0, Math.floor((v + 1) * 8)))]++;
  }
  const mean = sum / N, variance = sum2 / N - mean * mean;
  let maxBinDev = 0; for (const c of bins) maxBinDev = Math.max(maxBinDev, Math.abs(c - N / 16));
  s.ok(allFinite, 'Rng : 200 000 sorties finies et dans [-1, 1)');
  s.ok(min >= -1 && max < 1 && min < -0.999 && max > 0.999, 'Rng : couvre presque toute la plage [-1, 1) sur 200 000 tirages');
  s.near(mean, 0, 0.01, 'Rng : moyenne ≈ 0 sur 200 000 tirages');
  s.near(variance, 1 / 3, 0.01, 'Rng : variance ≈ 1/3 sur 200 000 tirages (loi uniforme)');
  s.near(neg / N, 0.5, 0.01, 'Rng : proportion de valeurs négatives ≈ 50 %');
  s.ok(maxBinDev < 2000, 'Rng : répartition en 16 classes compatible avec une loi uniforme (écart max ' + maxBinDev.toFixed(1) + ' / attendu ' + (N / 16) + ')');
  s.ok(dist.s !== 0 && Number.isInteger(dist.s) && dist.s >= 0 && dist.s <= 0xffffffff, 'Rng : état 32 bits non nul après 200 000 tirages');

  s.eq(D.seedMix(0, 0, 0, 0), 3515524430, 'seedMix(0,0,0,0) valeur de référence');
  s.eq(D.seedMix(1, 2, 3, 4), 2149408128, 'seedMix(1,2,3,4) valeur de référence');
  s.eq(D.seedMix(42, 7, 3, 1), 2498537869, 'seedMix(42,7,3,1) valeur de référence');
  s.eq(D.seedMix(42, 7, 3, 1), D.seedMix(42, 7, 3, 1), 'seedMix est déterministe');
  s.ok(D.seedMix(1, 2, 3, 4) !== D.seedMix(1, 2, 3, 5) && D.seedMix(2, 1, 3, 4) !== D.seedMix(1, 2, 3, 4), 'seedMix : des entrées différentes donnent des graines différentes');
  let mixOk = true;
  for (let i = 0; i < 500; i++) {
    const v = D.seedMix(i, i * 7, -i, 0x9e3779b9 ^ i);
    if (!Number.isInteger(v) || v <= 0 || v > 0xffffffff) mixOk = false;
  }
  s.ok(mixOk, 'seedMix : 500 mélanges → entiers 32 bits non nuls');
  s.eq(D.seedMix(NaN, 1, 2, 3), D.seedMix(0, 1, 2, 3), 'seedMix : entrées non numériques cohérentes avec 0');
}

/* ============================================================
   2. PolyBLEP (primitive seule + oscillateur de test, pas un oscillateur complet)
   ============================================================ */
{
  for (const t of [-0.1, -1e-12, 1, 1.0001, 2, 100, NaN, Infinity, -Infinity]) {
    s.eq(D.polyBlep(t, 0.1), 0, 'polyBlep : phase hors [0,1) ou invalide → 0 (t=' + String(t) + ')');
  }
  for (const dt of [0, -0.1, -1, NaN, Infinity, -Infinity, 0.5, 0.500001, 0.75, 1]) {
    for (const t of [0, 0.25, 0.5, 0.999]) s.eq(D.polyBlep(t, dt), 0, 'polyBlep : dt invalide ou ≥ 0,5 → 0 (dt=' + String(dt) + ', t=' + t + ')');
  }
  for (const dt of [0.01, 0.05, 0.1, 0.25]) {
    for (const t of [0, dt / 2, dt, 0.5, 1 - dt, 1 - dt / 2]) {
      let expected;
      if (t < dt) { const x = t / dt; expected = x + x - x * x - 1; }
      else if (t > 1 - dt) { const x = (t - 1) / dt; expected = x * x + x + x + 1; }
      else expected = 0;
      s.near(D.polyBlep(t, dt), expected, 1e-15, 'polyBlep : formule exacte (dt=' + dt + ', t=' + t + ')');
    }
    s.eq(D.polyBlep(0, dt), -1, 'polyBlep(0, dt) = -1 (dt=' + dt + ')');
    for (const u of [0.1 * dt, 0.5 * dt, 0.9 * dt]) s.near(D.polyBlep(1 - u, dt), -D.polyBlep(u, dt), 1e-14, 'polyBlep : antisymétrie autour du saut (u=' + u + ')');
    s.near(D.polyBlep(dt - 1e-9, dt), D.polyBlep(dt + 1e-9, dt), 1e-6, 'polyBlep : continuité à t=dt (dt=' + dt + ')');
    s.near(D.polyBlep(1 - dt - 1e-9, dt), D.polyBlep(1 - dt + 1e-9, dt), 1e-6, 'polyBlep : continuité à t=1-dt (dt=' + dt + ')');
    s.ok(Math.abs(D.polyBlep(1 - 1e-9, dt) - 1) < 1e-6, 'polyBlep : limite à t→1⁻ égale à +1 (dt=' + dt + ')');
  }

  function renderSaw(freq, sr, n, useBlep) {
    const dt = freq / sr; let p = 0; const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      let v = 2 * p - 1;
      if (useBlep) v -= D.polyBlep(p, dt);
      out[i] = v;
      p += dt; if (p >= 1) p -= Math.floor(p);
    }
    return out;
  }
  const sr = 48000, N = 32768, pre = 4096;
  for (const freq of [1046.502, 2093.005, 4186.009]) {
    const naive = renderSaw(freq, sr, N + pre, false).slice(pre);
    const blep = renderSaw(freq, sr, N + pre, true).slice(pre);
    const naiveDb = nonHarmonicDb(naive, sr, freq);
    const blepDb = nonHarmonicDb(blep, sr, freq);
    s.ok(blep.every(Number.isFinite), 'oscillateur de test saw+polyBLEP : sorties finies à ' + freq + ' Hz');
    s.ok(blepDb < naiveDb - 10, 'oscillateur de test saw ' + freq + ' Hz : énergie non harmonique réduite de >10 dB par polyBLEP (' + naiveDb.toFixed(2) + ' → ' + blepDb.toFixed(2) + ' dB)');
  }
}

/* ============================================================
   3. Enveloppe ADSR
   ============================================================ */
{
  const e = new D.Env();
  s.eq(e.stage, 0, 'Env : état initial idle');
  s.eq(e.value, 0, 'Env : valeur initiale 0');
  s.eq(e.isActive(), false, 'Env : inactive au départ');
  s.eq(e.isReleasing(), false, 'Env : pas en release au départ');
  s.eq(e.tick(DT48, 0.01, 0.1, 0.5, 0.1), 0, 'Env : tick en idle retourne 0');
  s.eq(e.release(), e, 'Env.release retourne this');
  s.eq(e.stage, 0, 'Env : release en idle reste idle');
  s.eq(e.trigger(), e, 'Env.trigger retourne this');
  s.ok(e.stage === 1 && e.isActive() && !e.isReleasing(), 'Env : trigger → attaque active');
  s.eq(e.reset(), e, 'Env.reset retourne this');
  s.eq(e.kill(), e, 'Env.kill retourne this');
  s.ok(e.stage === 0 && e.value === 0 && !e.isActive(), 'Env : reset/kill → idle, valeur 0');

  const sr = 48000, dt = 1 / sr, a = 0.01, d = 0.05, sus = 0.5, r = 0.1;
  const env = new D.Env(); env.trigger();
  let attackTicks = 0, prev = 0, peak = 0, attackMono = true, attackFinite = true, attackBounds = true;
  while (env.stage === 1 && attackTicks < 2000) {
    const v = env.tick(dt, a, d, sus, r); attackTicks++;
    if (v < prev - 1e-12) attackMono = false;
    if (!Number.isFinite(v)) attackFinite = false;
    if (v < 0 || v > 1) attackBounds = false;
    if (v > peak) peak = v; prev = v;
  }
  s.near(attackTicks, Math.round(a * sr), 1, 'Env : durée d\'attaque ≈ 480 échantillons pour 10 ms à 48 kHz');
  s.near(peak, 1, 1e-12, 'Env : pic d\'attaque = 1');
  s.ok(env.stage === 2 && attackMono && attackFinite && attackBounds, 'Env : attaque monotone, bornée [0,1], puis passage en decay');

  let decayTicks = 0, decayPrev = 1, decayMono = true, decayFinite = true, decayBounds = true, valAtD = null;
  while (env.stage === 2 && decayTicks < 20000) {
    const v = env.tick(dt, a, d, sus, r); decayTicks++;
    if (decayTicks === Math.round(d * sr)) valAtD = v;
    if (v > decayPrev + 1e-12) decayMono = false;
    if (!Number.isFinite(v)) decayFinite = false;
    if (v < 0 || v > 1) decayBounds = false;
    decayPrev = v;
  }
  s.near(valAtD, sus + (1 - sus) * 0.01, 5e-4, 'Env : à t=decay, la valeur est à ~1 % de l\'écart au sustain');
  s.near(decayTicks, Math.round(1.5 * d * sr), 2, 'Env : decay atteint le sustain en ~1,5×decay (seuil 0,0005)');
  s.ok(env.stage === 3 && Math.abs(env.value - sus) < 1e-15, 'Env : état sustain, valeur = sustain');
  s.ok(decayMono && decayFinite && decayBounds, 'Env : decay monotone, borné [0,1]');
  s.ok(env.isActive() && !env.isReleasing(), 'Env : sustain reste actif');
  let sustainOk = true;
  for (let i = 0; i < 100; i++) { const v = env.tick(dt, a, d, sus, r); if (v !== sus || env.stage !== 3) sustainOk = false; }
  s.ok(sustainOk, 'Env : maintien constant au sustain sur 100 échantillons');

  s.eq(env.release(), env, 'Env.release retourne this');
  s.ok(env.stage === 4 && env.isActive() && env.isReleasing() && !env.hold, 'Env : release → état release');
  let relTicks = 0, relPrev = sus, relMono = true, relFinite = true, relBounds = true, valAtR = null;
  while (env.stage === 4 && relTicks < 30000) {
    const v = env.tick(dt, a, d, sus, r); relTicks++;
    if (relTicks === Math.round(r * sr)) valAtR = v;
    if (v > relPrev + 1e-12) relMono = false;
    if (!Number.isFinite(v)) relFinite = false;
    if (v < 0 || v > 1) relBounds = false;
    relPrev = v;
  }
  s.ok(valAtR !== null && Math.abs(valAtR - sus * 0.001) < 5e-5, 'Env : à t=release, la valeur vaut ~0,1 % de la valeur de départ (-60 dB)');
  s.near(relTicks, Math.round((Math.log(sus / 0.00005) / Math.log(1000)) * r * sr), 2, 'Env : release s\'arrête au seuil 0,00005 (~1,33×release pour sustain 0,5)');
  s.ok(env.stage === 0 && env.value === 0 && !env.isActive() && !env.isReleasing(), 'Env : fin de release → idle, valeur 0');
  s.ok(relMono && relFinite && relBounds, 'Env : release monotone, borné [0,1]');

  /* Attack nul / très court → borne minimale 0,5 ms */
  for (const az of [0, 1e-9, -1]) {
    const ez = new D.Env(); ez.trigger();
    const v1 = ez.tick(dt, az, 0.1, 1, 0.1);
    s.near(v1, 1 / 24, 1e-12, 'Env : attack=' + az + ' borné à 0,5 ms (premier incrément 1/24)');
    let n = 1; while (ez.stage === 1 && n < 100) { ez.tick(dt, az, 0.1, 1, 0.1); n++; }
    s.near(n, 24, 1, 'Env : attack=' + az + ' → pic après ~24 échantillons (0,5 ms à 48 kHz)');
    s.ok(ez.stage === 2 && Number.isFinite(ez.value), 'Env : attack=' + az + ' → passage en decay sans NaN');
  }

  /* Decay nul → borne minimale 1 ms */
  {
    const ez = new D.Env(); ez.trigger();
    let n = 0, sawPeak = false;
    while (ez.stage !== 2 && n < 1000) { const v = ez.tick(dt, 0, 0, 0.2, 0); if (v >= 1) sawPeak = true; n++; }
    s.ok(sawPeak && ez.stage === 2, 'Env : decay nul → passage par le pic puis decay');
    let dc = 0, prevD = ez.value, mono = true, fin = true;
    while (ez.stage === 2 && dc < 500) {
      const v = ez.tick(dt, 0, 0, 0.2, 0); dc++;
      if (v > prevD + 1e-12) mono = false; if (!Number.isFinite(v)) fin = false; prevD = v;
    }
    s.ok(ez.stage === 3 && Math.abs(ez.value - 0.2) < 1e-12 && dc > 0 && dc < 200, 'Env : decay nul → decay rapide et fini vers sustain 0,2');
    s.ok(mono && fin, 'Env : decay nul → monotone et fini');
  }

  /* Release nul → borne minimale 1 ms */
  {
    const ez = new D.Env(); ez.trigger();
    let n = 0;
    while (ez.stage !== 3 && n < 3000) { ez.tick(dt, 0.0005, 0.005, 0.5, 0); n++; }
    s.ok(ez.stage === 3 && Math.abs(ez.value - 0.5) < 1e-12, 'Env : préparation sustain 0,5 pour release nul');
    ez.release();
    let rc = 0, fin = true;
    while (ez.stage === 4 && rc < 500) { const v = ez.tick(dt, 0.0005, 0.005, 0.5, 0); if (!Number.isFinite(v)) fin = false; rc++; }
    s.ok(ez.stage === 0 && ez.value === 0 && rc > 0 && rc < 200 && fin, 'Env : release nul → extinction rapide, finie, sans NaN');
  }

  /* Sustain 0 */
  {
    const ez = new D.Env(); ez.trigger();
    let n = 0, sawPositive = false, fin = true;
    while (ez.stage !== 3 && n < 2000) {
      const v = ez.tick(dt, 0.001, 0.005, 0, 0.01); n++;
      if (v > 0) sawPositive = true; if (!Number.isFinite(v) || v < 0 || v > 1) fin = false;
    }
    s.ok(ez.stage === 3 && ez.value === 0 && sawPositive && fin, 'Env : sustain 0 → valeur 0 exacte, reste actif');
    s.ok(ez.isActive(), 'Env : sustain 0 reste actif tant que la note est tenue');
    s.eq(ez.tick(dt, 0.001, 0.005, 0, 0.01), 0, 'Env : tick en sustain 0 retourne 0');
    ez.release();
    let rc = 0; while (ez.stage === 4 && rc < 10) { ez.tick(dt, 0.001, 0.005, 0, 0.01); rc++; }
    s.ok(ez.stage === 0 && ez.value === 0, 'Env : release depuis sustain 0 → idle sans NaN');
  }

  /* Sustain 1 */
  {
    const ez = new D.Env(); ez.trigger();
    let n = 0;
    while (ez.stage === 1 && n < 2000) { ez.tick(dt, 0.001, 0.01, 1, 0.01); n++; }
    s.ok(ez.stage === 2, 'Env : préparation decay avec sustain 1');
    const v = ez.tick(dt, 0.001, 0.01, 1, 0.01);
    s.ok(ez.stage === 3 && Math.abs(v - 1) < 1e-15, 'Env : sustain 1 → reste exactement à 1');
    let ok = true;
    for (let i = 0; i < 20; i++) if (ez.tick(dt, 0.001, 0.01, 1, 0.01) !== 1) ok = false;
    s.ok(ok, 'Env : sustain 1 constant');
    ez.release();
    let rc = 0, fin = true;
    while (ez.stage === 4 && rc < 20000) { const v = ez.tick(dt, 0.001, 0.01, 1, 0.01); if (!Number.isFinite(v)) fin = false; rc++; }
    s.ok(ez.stage === 0 && ez.value === 0 && fin, 'Env : release depuis sustain 1 → idle fini');
  }

  /* Release pendant l'attaque */
  {
    const ez = new D.Env(); ez.trigger();
    let prevV = 0, okAtt = true;
    for (let i = 0; i < 10; i++) { const v = ez.tick(dt, 0.1, 0.1, 0.5, 0.1); if (v < prevV) okAtt = false; prevV = v; }
    s.ok(okAtt && ez.stage === 1 && ez.value > 0 && ez.value < 0.01, 'Env : attaque partielle avant release');
    ez.release();
    s.ok(ez.stage === 4 && Math.abs(ez.value - prevV) < 1e-18, 'Env : release pendant attaque conserve la valeur courante, sans saut au pic');
    let last = ez.value, relOk = true, fin = true, n = 0;
    while (ez.stage === 4 && n < 5000) {
      const v = ez.tick(dt, 0.1, 0.1, 0.5, 0.01); n++;
      if (v > last + 1e-15) relOk = false; if (!Number.isFinite(v)) fin = false; last = v;
    }
    s.ok(ez.stage === 0 && ez.value === 0 && relOk && fin, 'Env : release pendant attaque → décroissance monotone jusqu\'à idle');
  }

  /* Retrigger pendant le release */
  {
    const ez = new D.Env(); ez.trigger();
    let n = 0;
    while (ez.stage !== 3 && n < 50000) { ez.tick(dt, 0.01, 0.01, 0.5, 0.1); n++; }
    s.ok(ez.stage === 3 && Math.abs(ez.value - 0.5) < 1e-12, 'Env : préparation retrigger (sustain 0,5)');
    ez.release();
    for (let i = 0; i < 100; i++) ez.tick(dt, 0.01, 0.01, 0.5, 0.1);
    const vr = ez.value;
    s.ok(ez.stage === 4 && vr > 0 && vr < 0.5, 'Env : release partielle avant retrigger');
    ez.trigger();
    s.ok(ez.stage === 1 && ez.hold === true && Math.abs(ez.value - vr) < 1e-18, 'Env : retrigger pendant release → attaque depuis la valeur courante');
    let ticks = 0;
    while (ez.stage === 1 && ticks < 2000) { ez.tick(dt, 0.01, 0.01, 0.5, 0.1); ticks++; }
    s.ok(ticks < Math.round(0.01 * sr) - 20 && ticks > 0 && ez.stage === 2, 'Env : retrigger depuis une valeur non nulle atteint 1 plus vite qu\'une attaque complète (' + ticks + ' < 480)');
  }

  /* Durées très longues et très courtes */
  {
    const ez = new D.Env(); ez.trigger();
    let ok = true;
    for (let i = 0; i < 48000; i++) {
      const v = ez.tick(dt, 1e6, 1e6, 0.5, 1e6);
      if (!Number.isFinite(v) || v < 0 || v > 1) { ok = false; break; }
    }
    s.ok(ok && ez.stage === 1, 'Env : durées très longues (1e6 s) → pas de NaN, reste en attaque');
    s.ok(Math.abs(ez.value - 1e-6) < 1e-9, 'Env : attaque très lente progresse linéairement (~1e-6 après 1 s)');
    ez.release();
    let okRel = true;
    for (let i = 0; i < 48000; i++) { const v = ez.tick(dt, 1e6, 1e6, 0.5, 1e6); if (!Number.isFinite(v) || v < 0 || v > 1) okRel = false; }
    s.ok(okRel, 'Env : release très long → fini et borné');
  }

  /* dt invalides */
  {
    const ez = new D.Env(); ez.trigger();
    for (let i = 0; i < 5; i++) ez.tick(dt, 0.01, 0.1, 0.5, 0.1);
    const beforeV = ez.value, beforeStage = ez.stage;
    for (const badDt of [NaN, -dt, 0, Infinity, -Infinity]) {
      let threw = false, v;
      try { v = ez.tick(badDt, 0.01, 0.1, 0.5, 0.1); } catch (err) { threw = true; }
      s.ok(!threw && Number.isFinite(v) && Math.abs(v - beforeV) < 1e-18, 'Env : dt invalide (' + String(badDt) + ') → valeur inchangée, pas de NaN');
      s.ok(ez.stage === beforeStage && Math.abs(ez.value - beforeV) < 1e-18, 'Env : dt invalide (' + String(badDt) + ') → état inchangé');
    }
  }

  /* dt très petit / très grand */
  {
    const ez = new D.Env(); ez.trigger();
    let ok = true;
    for (let i = 0; i < 1000; i++) { const v = ez.tick(1e-9, 0.001, 0.1, 0.5, 0.1); if (!Number.isFinite(v) || v < 0 || v > 1) ok = false; }
    s.ok(ok && Math.abs(ez.value - 0.001) < 1e-9 && ez.stage === 1, 'Env : dt très petit → progression cohérente (~0,001) sans NaN');
    const big = new D.Env(); big.trigger();
    const vb = big.tick(1, 0.01, 0.1, 0.5, 0.1);
    s.ok(Number.isFinite(vb) && vb === 1 && big.stage === 2, 'Env : dt fini très grand → pic atteint sans NaN');
  }

  /* Paramètres non finis */
  for (const [label, A, Dd, S, R] of [
    ['attack NaN', NaN, 0.1, 0.5, 0.1], ['attack ∞', Infinity, 0.1, 0.5, 0.1],
    ['decay NaN', 0.01, NaN, 0.5, 0.1], ['sustain NaN', 0.01, 0.1, NaN, 0.1],
    ['sustain ∞', 0.01, 0.1, Infinity, 0.1], ['release NaN', 0.01, 0.1, 0.5, NaN]
  ]) {
    const ez = new D.Env(); ez.trigger();
    let ok = true;
    for (let i = 0; i < 600; i++) {
      const v = ez.tick(dt, A, Dd, S, R);
      if (!Number.isFinite(v) || v < 0 || v > 1) { ok = false; break; }
      if (ez.stage === 3) { ez.release(); }
    }
    ez.release();
    for (let i = 0; i < 1000; i++) { const v = ez.tick(dt, A, Dd, S, R); if (!Number.isFinite(v) || v < 0 || v > 1) ok = false; }
    s.ok(ok, 'Env : paramètre non fini (' + label + ') → sorties finies dans [0,1], pas de NaN');
  }
}

/* ============================================================
   4. LFO
   ============================================================ */
{
  const l = new D.Lfo(7);
  s.eq(l.reset(0, 7), l, 'Lfo.reset retourne this');
  for (let k = 1; k <= 25; k++) {
    const v = l.step(0.01, 0, 1);
    s.near(v, Math.sin(TAU * k * 0.01), 1e-12, 'Lfo sine : valeur à l\'étape ' + k);
    s.near(l.phase, (k * 0.01) % 1, 1e-12, 'Lfo : phase après ' + k + ' incréments de 0,01');
  }
  let lastV = 0;
  for (let k = 26; k <= 101; k++) lastV = l.step(0.01, 0, 1);
  s.near(l.phase, 0.01, 1e-8, 'Lfo : phase rebouclée après 101 incréments de 0,01');
  s.near(lastV, Math.sin(TAU * 0.01), 1e-8, 'Lfo sine : valeur correcte après rebouclage');

  const l440 = new D.Lfo(3); l440.reset(0, 3);
  const inc440 = 440 / 48000; let v440 = 0;
  for (let k = 1; k <= 480; k++) v440 = l440.step(inc440, 0, 1);
  s.near(l440.phase, 0.4, 1e-9, 'Lfo : 440 Hz à 48 kHz → phase 0,4 après 10 ms');
  s.near(v440, Math.sin(TAU * 0.4), 1e-9, 'Lfo sine : 440 Hz → valeur cohérente après 10 ms');

  function expectedWave(wave, p) {
    switch (wave) {
      case 0: return Math.sin(TAU * p);
      case 1: return 1 - 4 * Math.abs(p - 0.5);
      case 2: return p < 0.5 ? 1 : -1;
      case 3: return p * 2 - 1;
      default: return 0;
    }
  }
  const waveNames = ['sine', 'triangle', 'square', 'saw'];
  for (let wave = 0; wave <= 3; wave++) {
    for (const p of [0, 0.125, 0.25, 0.5, 0.625, 0.75, 0.875]) {
      const lw = new D.Lfo(1); lw.reset(p, 1);
      s.near(lw.step(0, wave, 1), expectedWave(wave, p), 1e-12, 'Lfo ' + waveNames[wave] + ' : forme à phase ' + p);
    }
  }
  for (const p of [0, 0.125, 0.25, 0.5, 0.75, 0.99]) {
    const lw = new D.Lfo(1); lw.reset(p, 1);
    const v = lw.step(0, 2, 1);
    s.ok(v === 1 || v === -1, 'Lfo square : valeur binaire à phase ' + p);
  }

  /* inc = 0, inc extrêmes, inc négatif, inc invalide */
  {
    const lz = new D.Lfo(4); lz.reset(0.3, 4);
    const first = lz.step(0, 1, 1);
    let same = true;
    for (let i = 0; i < 100; i++) { const v = lz.step(0, 1, 1); if (v !== first || lz.phase !== 0.3) same = false; }
    s.ok(same, 'Lfo : fréquence nulle → phase et valeur constantes');
  }
  {
    const lx = new D.Lfo(4); lx.reset(0.25, 4);
    s.near(lx.step(5.25, 0, 1), Math.sin(TAU * 0.5), 1e-12, 'Lfo : inc 5,25 → phase 0,5');
    s.near(lx.phase, 0.5, 1e-12, 'Lfo : inc 5,25 → phase normalisée');
    const lh = new D.Lfo(4); lh.reset(0.3, 4);
    const vh = lh.step(1e9 + 0.3, 0, 1), vh2 = lh.step(0.499999, 0, 1);
    s.ok(Number.isFinite(lh.phase) && lh.phase >= 0 && lh.phase < 1 && Number.isFinite(vh) && Number.isFinite(vh2), 'Lfo : inc extrême → phase normalisée et sortie finie');
    let ok = true;
    const le = new D.Lfo(4); le.reset(0.123, 4);
    for (let i = 0; i < 500; i++) { const v = le.step(0.499999, 0, 1); if (!Number.isFinite(v) || !Number.isFinite(le.phase) || le.phase < 0 || le.phase >= 1) ok = false; }
    s.ok(ok, 'Lfo : inc proche de Nyquist sur 500 étapes → phase et sortie finies');
  }
  {
    const ln = new D.Lfo(9); ln.reset(0.05, 9);
    const v = ln.step(-0.1, 0, 1);
    s.near(ln.phase, 0.95, 1e-12, 'Lfo : inc négatif → phase normalisée (0,05 - 0,1 → 0,95)');
    s.near(v, Math.sin(TAU * 0.95), 1e-12, 'Lfo : inc négatif → forme d\'onde cohérente');
    const ref = new D.Lfo(9); ref.reset(0, 9);
    const first = ref.sh, second = ref.rng.next();
    const lneg = new D.Lfo(9); lneg.reset(0.05, 9);
    s.eq(lneg.sh, first, 'Lfo S&H : état initial après reset');
    const sneg = lneg.step(-0.1, 4, 1);
    s.eq(lneg.sh, second, 'Lfo S&H : un passage de front négatif échantillonne une nouvelle valeur');
    s.eq(sneg, second, 'Lfo S&H : sortie = nouvelle valeur après front négatif');
    const lsq = new D.Lfo(4); lsq.reset(0.05, 4);
    s.eq(lsq.step(-0.1, 2, 1), -1, 'Lfo square : inc négatif traversant 0 → phase 0,95 → -1');
  }
  for (const badInc of [NaN, Infinity, -Infinity]) {
    const li = new D.Lfo(5); li.reset(0.3, 5);
    const sh0 = li.sh;
    const v = li.step(badInc, 0, 1);
    s.near(v, Math.sin(TAU * 0.3), 1e-12, 'Lfo : inc invalide (' + String(badInc) + ') ignoré (sortie inchangée)');
    s.near(li.phase, 0.3, 1e-12, 'Lfo : inc invalide (' + String(badInc) + ') → phase inchangée');
    s.eq(li.step(badInc, 4, 1), sh0, 'Lfo S&H : inc invalide (' + String(badInc) + ') → pas de nouveau tirage');
    s.eq(li.sh, sh0, 'Lfo S&H : état aléatoire inchangé après inc invalide');
  }

  /* profondeur */
  for (const [depth, expected] of [[0.5, 0.5], [-2, -2], [2, 2], [0, 0], [NaN, 0], [Infinity, 0], [-Infinity, 0], [undefined, 0]]) {
    const ld = new D.Lfo(1); ld.reset(0.25, 1);
    const label = Number.isNaN(depth) ? 'NaN' : String(depth);
    s.near(ld.step(0, 0, depth), expected, 1e-12, 'Lfo : profondeur ' + label + ' → sortie ' + expected);
  }

  /* waveId invalide */
  for (const badWave of [-1, 5, 99, '0', null]) {
    const lw = new D.Lfo(1); lw.reset(0.25, 1);
    s.eq(lw.step(0, badWave, 1), 0, 'Lfo : waveId invalide (' + String(badWave) + ') → sortie 0');
  }

  /* S&H : maintien entre fronts, reproductibilité, graines */
  {
    const h = new D.Lfo(123); h.reset(0.9, 123);
    const ref = new D.Rng(123), sh0 = ref.next(), sh1 = ref.next();
    s.eq(h.step(0, 4, 1), sh0, 'Lfo S&H : valeur initiale = premier tirage du PRNG');
    s.eq(h.step(0.05, 4, 1), sh0, 'Lfo S&H : valeur maintenue tant que la phase ne reboucle pas (0,95)');
    s.eq(h.step(0.06, 4, 1), sh1, 'Lfo S&H : nouvelle valeur après rebouclage (1,01 → 0,01)');
    s.near(h.phase, 0.01, 1e-12, 'Lfo S&H : phase rebouclée à 0,01');

    const a = new D.Lfo(1), b = new D.Lfo(1); a.reset(0.9, 123); b.reset(0.9, 123);
    const sa = [], sb = [];
    for (let i = 0; i < 240; i++) { sa.push(a.step(0.07, 4, 1)); sb.push(b.step(0.07, 4, 1)); }
    s.deepEq(sa, sb, 'Lfo S&H : même graine/phase/inc → séquence identique');
    s.ok(sa.every(v => Number.isFinite(v) && v >= -1 && v < 1), 'Lfo S&H : sorties finies dans [-1, 1)');
    s.ok(new Set(sa).size >= 5, 'Lfo S&H : la valeur change bien au fil des rebouclages (' + new Set(sa).size + ' valeurs distinctes)');
    const c = new D.Lfo(1); c.reset(0.9, 124);
    const sc = []; for (let i = 0; i < 240; i++) sc.push(c.step(0.07, 4, 1));
    s.ok(sc.some((v, i) => v !== sa[i]), 'Lfo S&H : graine différente → séquence différente');
    const ra = new D.Lfo(1); ra.reset(0.3, 42);
    const rb = new D.Lfo(999); rb.reset(0.3, 42);
    const seqA = [], seqB = [];
    for (let i = 0; i < 100; i++) { seqA.push(ra.step(0.11, 4, 1)); seqB.push(rb.step(0.11, 4, 1)); }
    s.deepEq(seqA, seqB, 'Lfo : reset(phase, graine) rend la séquence indépendante de la graine de construction');
    const single = new D.Lfo(1); single.reset(0.9, 123);
    s.near(single.step(0, 0, 0.375), Math.sin(TAU * 0.9) * 0.375, 1e-12, 'Lfo : profondeur non unitaire sur sine');
  }

  /* normalisation de phase */
  for (const [phase, expected] of [[0, 0], [0.25, 0.25], [1.25, 0.25], [0.75, 0.75], [-0.25, 0.75], [-1.25, 0.75], [NaN, 0], [Infinity, 0], [-Infinity, 0]]) {
    const lp = new D.Lfo(1); lp.reset(phase, 1);
    s.near(lp.phase, expected, 1e-12, 'Lfo.reset : phase ' + String(phase) + ' normalisée en ' + expected);
  }

  /* constructeur cohérent avec reset(seed) */
  {
    const r5 = new D.Rng(5), first5 = r5.next();
    s.near(new D.Lfo(5).step(0, 4, 1), first5, 1e-15, 'Lfo(seed) : S&H initialisé au premier tirage du PRNG');
    const r0 = new D.Rng(0), first0 = r0.next();
    s.near(new D.Lfo(0).step(0, 4, 1), first0, 1e-15, 'Lfo(0) : graine 0 cohérente avec Rng(0)');
    s.near(new D.Lfo(1).reset(0, 0).step(0, 4, 1), first0, 1e-15, 'Lfo(0) ≡ reset(phase, 0)');
    s.ok(new D.Lfo(5).sh === first5, 'Lfo(seed) : état S&H initialisé dès la construction');
  }

  /* synchronisation musicale : formule testée avec params + LFO */
  {
    const bpm = 120;
    const cyclesPerBeat = P.divisionCyclesPerBeat('1/8');
    const hz = cyclesPerBeat * bpm / 60;
    s.near(hz, 4, 1e-12, 'LFO sync : 1/8 à 120 BPM = 4 Hz');
    const ls = new D.Lfo(2); ls.reset(0, 2);
    const inc = hz / 48000;
    for (let i = 0; i < 6000; i++) ls.step(inc, 0, 1);
    s.near(ls.phase, 0.5, 1e-9, 'LFO sync : 1/8 à 120 BPM → demi-cycle après 0,125 s');
    for (let i = 0; i < 6000; i++) ls.step(inc, 0, 1);
    const wrapDist = Math.min(ls.phase, 1 - ls.phase);
    s.ok(wrapDist < 1e-9, 'LFO sync : 1/8 à 120 BPM → cycle complet après 0,25 s (12000 échantillons)');
  }
}

/* ============================================================
   5. Filtre TPT SVF
   ============================================================ */
{
  const modeNames = ['LP', 'HP', 'BP', 'Notch'];
  const coeffFinite = c => ['a1', 'a2', 'a3', 'k'].every(key => typeof c[key] === 'number' && Number.isFinite(c[key]) && c[key] > 0);
  s.ok(coeffFinite(D.svfCoeffs(1000, 0.5, 48000)), 'SVF : coefficients finis et positifs (1000 Hz, res 0,5, 48 kHz)');
  for (const sr of [22050, 44100, 48000, 96000, 192000]) {
    for (const fc of [10, 100, 1000, sr * 0.25, sr * 0.49, sr * 10]) {
      for (const res of [0, 0.25, 0.5, 0.75, 1]) {
        const c = D.svfCoeffs(fc, res, sr);
        if (!coeffFinite(c)) s.ok(false, 'SVF : coefficients finis/positifs pour sr=' + sr + ' fc=' + fc + ' res=' + res, JSON.stringify(c));
        const q = 1 / c.k, expectedQ = 0.5 + 24.5 * res * res;
        if (Math.abs(q - expectedQ) > 1e-12 * expectedQ) s.ok(false, 'SVF : k = 1/Q pour sr=' + sr + ' fc=' + fc + ' res=' + res, 'Q obtenu ' + q + ' ≠ ' + expectedQ);
      }
    }
  }
  s.ok(true, 'SVF : balayage 5 fréquences d\'échantillonnage × 6 coupures × 5 résonances → coefficients finis, k=1/Q');

  for (const badSr of [0, -48000, NaN, Infinity, -Infinity, '48000', null, undefined]) {
    const c = D.svfCoeffs(1000, 0.25, badSr);
    s.ok(coeffFinite(c), 'SVF : fréquence d\'échantillonnage invalide (' + String(badSr) + ') → coefficients finis');
    s.deepEq(c, D.svfCoeffs(1000, 0.25, 48000), 'SVF : fréquence d\'échantillonnage invalide (' + String(badSr) + ') → repli 48 kHz');
  }
  for (const badFc of [NaN, undefined, null, '1000', {}, []]) {
    const c = D.svfCoeffs(badFc, 0.25, 48000);
    s.ok(coeffFinite(c), 'SVF : coupure invalide (' + String(badFc) + ') → coefficients finis');
    s.deepEq(c, D.svfCoeffs(1000, 0.25, 48000), 'SVF : coupure invalide (' + String(badFc) + ') → repli 1000 Hz');
  }
  for (const badRes of [NaN, Infinity, -Infinity, '0.5', null, undefined, {}]) {
    const c = D.svfCoeffs(1000, badRes, 48000);
    s.ok(coeffFinite(c), 'SVF : résonance invalide (' + String(badRes) + ') → coefficients finis');
    s.near(c.k, 2, 1e-15, 'SVF : résonance invalide (' + String(badRes) + ') → repli résonance 0 (k=2)');
  }
  const cAllBad = D.svfCoeffs(NaN, NaN, NaN);
  s.ok(coeffFinite(cAllBad), 'SVF : (NaN, NaN, NaN) → coefficients finis');
  s.deepEq(D.svfCoeffs(0, 0.5, 48000), D.svfCoeffs(10, 0.5, 48000), 'SVF : coupure nulle bornée à 10 Hz');
  s.deepEq(D.svfCoeffs(1e9, 0.5, 48000), D.svfCoeffs(48000 * 0.49, 0.5, 48000), 'SVF : coupure > Nyquist bornée à 0,49×sr');
  s.deepEq(D.svfCoeffs(Infinity, 0.5, 48000), D.svfCoeffs(48000 * 0.49, 0.5, 48000), 'SVF : coupure +∞ bornée à 0,49×sr');
  s.deepEq(D.svfCoeffs(-Infinity, 0.5, 48000), D.svfCoeffs(10, 0.5, 48000), 'SVF : coupure -∞ bornée à 10 Hz');
  s.deepEq(D.svfCoeffs(1000, -5, 48000), D.svfCoeffs(1000, 0, 48000), 'SVF : résonance < 0 bornée à 0');
  s.deepEq(D.svfCoeffs(1000, 5, 48000), D.svfCoeffs(1000, 1, 48000), 'SVF : résonance > 1 bornée à 1');

  function runImpulse(mode, fc, res, sr, N) {
    const c = D.svfCoeffs(fc, res, sr);
    const ic = [0, 0]; D.svfReset(ic);
    const h = new Float64Array(N);
    for (let n = 0; n < N; n++) h[n] = D.svfTick(ic, n === 0 ? 1 : 0, mode, c.a1, c.a2, c.a3, c.k);
    return { h, c, ic };
  }
  function spectrumMag(h) {
    const re = new Float64Array(h), im = new Float64Array(h.length);
    fft(re, im);
    const mag = new Float64Array(h.length / 2);
    for (let k = 1; k < h.length / 2; k++) mag[k] = Math.hypot(re[k], im[k]);
    return mag;
  }
  function expectedMag(mode, f, fc, res, sr) {
    const c = D.svfCoeffs(fc, res, sr);
    const fcEff = Math.min(Math.max(fc, 10), sr * 0.49);
    const om = Math.tan(Math.PI * f / sr) / Math.tan(Math.PI * fcEff / sr);
    const re = 1 - om * om, im = c.k * om, den = Math.hypot(re, im);
    if (mode === 0) return 1 / den;
    if (mode === 1) return om * om / den;
    if (mode === 2) return c.k * om / den;
    return Math.abs(re) / den;
  }
  function checkResponse(sr, N, fc, res, bins) {
    let allOk = true, maxAbsErr = 0, worst = '';
    for (let mode = 0; mode < 4; mode++) {
      const { h, c } = runImpulse(mode, fc, res, sr, N);
      const mag = spectrumMag(h);
      let finite = true, modeOk = true, modeMaxErr = 0, modeWorstF = 0;
      for (const k of bins) {
        const f = k * sr / N;
        const exp = expectedMag(mode, f, fc, res, sr);
        const err = Math.abs(mag[k] - exp);
        if (!Number.isFinite(mag[k])) finite = false;
        if (err > 5e-4 + 5e-3 * exp) { modeOk = false; if (err > modeMaxErr) { modeMaxErr = err; modeWorstF = f; } }
        if (err > maxAbsErr) maxAbsErr = err;
      }
      let sum = 0; for (let n = 0; n < N; n++) sum += h[n];
      const expSum = (mode === 0 || mode === 3) ? 1 : 0;
      const dcOk = Math.abs(sum - expSum) <= 2e-3;
      if (!finite || !modeOk || !dcOk) {
        allOk = false;
        worst += ' ' + modeNames[mode] + '(err=' + modeMaxErr.toExponential(2) + '@' + modeWorstF.toFixed(1) + 'Hz, dc=' + sum.toFixed(5) + ')';
      }
      if (mode === 0) s.eq(c.k > 0, true, 'SVF ' + modeNames[mode] + ' sr=' + sr + ' : stabilité structurelle (k>0)');
    }
    s.ok(allOk, 'SVF : réponse fréquentielle LP/HP/BP/Notch conforme au modèle TPT (sr=' + sr + ', N=' + N + ', fc=' + fc.toFixed(2) + ' Hz, res=' + res + ', erreur abs max ' + maxAbsErr.toExponential(2) + ')', worst);
  }
  const sr48 = 48000, N48 = 32768, fc48 = 683 * sr48 / N48;
  const bins48 = [1, 34, 68, 171, 341, 683, 1365, 2731, 5461, 8192, 12000];
  checkResponse(sr48, N48, fc48, 0.3, bins48);
  checkResponse(sr48, N48, fc48, 0.9, bins48);
  const sr22 = 22050, N22 = 16384, fc22 = 683 * sr22 / N22;
  checkResponse(sr22, N22, fc22, 0.5, [1, 68, 341, 683, 1365, 2731, 5461, 7000]);
  const sr96 = 96000, N96 = 16384, fc96 = 683 * sr96 / N96;
  checkResponse(sr96, N96, fc96, 0.5, [1, 68, 341, 683, 1365, 2731, 5461, 7000]);

  {
    const hLP = runImpulse(0, fc48, 0.9, sr48, N48), hHP = runImpulse(1, fc48, 0.9, sr48, N48);
    const hBP = runImpulse(2, fc48, 0.9, sr48, N48), hN = runImpulse(3, fc48, 0.9, sr48, N48);
    const lp = spectrumMag(hLP.h), hp = spectrumMag(hHP.h), bp = spectrumMag(hBP.h), nh = spectrumMag(hN.h);
    const Q = 1 / hLP.c.k;
    s.near(lp[683], Q, Q * 0.01, 'SVF : LP au cutoff = Q (res 0,9)');
    s.near(hp[683], Q, Q * 0.01, 'SVF : HP au cutoff = Q (res 0,9)');
    s.near(bp[683], 1, 0.01, 'SVF : BP normalisé → gain 1 au cutoff');
    s.ok(nh[683] < 1e-3, 'SVF : Notch → zéro au cutoff (' + nh[683].toExponential(2) + ')');
  }

  /* Stabilité temporelle : 48 configurations extrêmes, bruit déterministe */
  {
    const unstable = [];
    let configs = 0;
    for (const sr of [22050, 48000, 96000]) {
      for (const fc of [10, sr * 0.49]) {
        for (const res of [0, 1]) {
          for (let mode = 0; mode < 4; mode++) {
            configs++;
            const c = D.svfCoeffs(fc, res, sr), ic = [0, 0];
            const rng = new D.Rng(7);
            let ok = true, peak = 0;
            for (let n = 0; n < 3000; n++) {
              const x = rng.next() * 0.8;
              const y = D.svfTick(ic, x, mode, c.a1, c.a2, c.a3, c.k);
              if (!Number.isFinite(y) || Math.abs(y) > 200 || !Number.isFinite(ic[0]) || !Number.isFinite(ic[1]) || Math.abs(ic[0]) > 1e5 || Math.abs(ic[1]) > 1e5) { ok = false; break; }
              if (Math.abs(y) > peak) peak = Math.abs(y);
            }
            if (!ok) unstable.push('sr=' + sr + ' fc=' + fc + ' res=' + res + ' mode=' + mode + ' peak=' + peak);
          }
        }
      }
    }
    s.ok(unstable.length === 0, 'SVF : stable sur ' + configs + ' configurations extrêmes × 3000 échantillons de bruit (pas de NaN/explosion)', unstable.join(' ; '));
  }

  /* Résonance réelle : sinus au cutoff, Q=25 (res=1) */
  {
    const sr = 48000, fc = 1000, res = 1, c = D.svfCoeffs(fc, res, sr);
    const Q = 1 / c.k;
    const ics = [[0, 0], [0, 0], [0, 0], [0, 0]];
    const sums = [0, 0, 0, 0], peaks = [0, 0, 0, 0];
    const N = 24000, start = 14400, win = N - start;
    let finite = true;
    for (let n = 0; n < N; n++) {
      const x = Math.sin(TAU * fc * n / sr);
      for (let mode = 0; mode < 4; mode++) {
        const y = D.svfTick(ics[mode], x, mode, c.a1, c.a2, c.a3, c.k);
        if (!Number.isFinite(y)) finite = false;
        if (n >= start) sums[mode] += y * y;
        if (Math.abs(y) > peaks[mode]) peaks[mode] = Math.abs(y);
      }
    }
    const amp = m => Math.sqrt(2 * sums[m] / win);
    s.near(amp(0), Q, 1, 'SVF : sinus au cutoff, res=1 → gain LP ≈ Q=25 en régime établi');
    s.near(amp(1), Q, 1, 'SVF : sinus au cutoff, res=1 → gain HP ≈ Q=25 en régime établi');
    s.near(amp(2), 1, 0.02, 'SVF : sinus au cutoff, res=1 → gain BP ≈ 1');
    s.ok(amp(3) < 0.01, 'SVF : sinus au cutoff, res=1 → Notch s\'annule en régime établi (' + amp(3).toExponential(2) + ')');
    s.ok(finite && peaks.every(p => p < 30), 'SVF : fortes résonances → sorties finies bornées (pic max ' + Math.max(...peaks).toFixed(2) + ')');
    s.near(Q, 25, 1e-12, 'SVF : res=1 → Q=25');
  }

  /* Entrées et états invalides : récupération propre */
  {
    const c = D.svfCoeffs(1000, 0.7, 48000);
    const fresh = runImpulse(0, 1000, 0.7, 48000, 8).h[0];
    for (const bad of [NaN, Infinity, -Infinity, 1e308, -1e308]) {
      const ic = [5, -3];
      let threw = false, y;
      try { y = D.svfTick(ic, bad, 0, c.a1, c.a2, c.a3, c.k); } catch (e) { threw = true; }
      s.ok(!threw && y === 0 && ic[0] === 0 && ic[1] === 0, 'SVF : entrée non finie (' + String(bad) + ') → sortie 0, état réinitialisé');
      const next = D.svfTick(ic, 1, 0, c.a1, c.a2, c.a3, c.k);
      s.near(next, fresh, 1e-15, 'SVF : après entrée non finie, réponse suivante identique à un état neuf');
    }
    for (const dirty of [[NaN, 5], [5, NaN], [Infinity, 0], [1e200, 1e200]]) {
      const ic = dirty.slice();
      let y;
      try { y = D.svfTick(ic, 1, 0, c.a1, c.a2, c.a3, c.k); } catch (e) { y = NaN; }
      s.ok(Number.isFinite(y) && Number.isFinite(ic[0]) && Number.isFinite(ic[1]), 'SVF : état interne corrompu (' + dirty.join(',') + ') → sortie et état finis');
      const next = D.svfTick(ic, 1, 0, c.a1, c.a2, c.a3, c.k);
      s.ok(Number.isFinite(next), 'SVF : après état corrompu, le filtre continue sans NaN');
    }
    const badCoeffs = { a1: NaN, a2: NaN, a3: NaN, k: NaN };
    const icBad = [0, 0];
    let yBad, threwBad = false;
    try { yBad = D.svfTick(icBad, 1, 0, badCoeffs.a1, badCoeffs.a2, badCoeffs.a3, badCoeffs.k); } catch (e) { threwBad = true; }
    s.ok(!threwBad && yBad === 0 && icBad[0] === 0 && icBad[1] === 0, 'SVF : coefficients NaN → sortie 0 et état réinitialisé');
  }
}

/* ============================================================
   6. Drive / saturation / limiteur doux
   ============================================================ */
{
  for (const x of [-10, -1, -0.5, 0, 0.5, 1, 10]) s.eq(D.driveInput(x, 0), x, 'driveInput : drive=0 → identité (' + x + ')');
  for (const [x, d] of [[0.1, 1e-9], [1, 1e-9], [5, 1e-9], [-1, 1e-9], [1, -1e-9], [2, 2], [2, 100], [2, 1e9]]) {
    const ref = D.driveInput(x, d > 0 && d < 1 ? 0 : (d > 1 ? 1 : 0));
    const out = D.driveInput(x, d);
    const expected = d > 1 ? D.driveInput(x, 1) : ref;
    s.near(out, expected, 1e-6 * Math.max(1, Math.abs(expected)), 'driveInput : continuité/borne pour x=' + x + ', drive=' + d);
  }
  for (const x of [0.1, 1, 5, -1]) {
    s.near(D.driveInput(x, 1e-9), D.driveInput(x, 0), 1e-6, 'driveInput : continuité en drive=0⁺ pour x=' + x);
    s.near(D.driveInput(x, 0.5 - 1e-9), D.driveInput(x, 0.5 + 1e-9), 1e-6, 'driveInput : continuité en drive=0,5 pour x=' + x);
  }
  for (const d of [0, 0.25, 0.5, 0.75, 1]) {
    for (const x of [0.01, 0.1, 0.5, 1, 3, 100]) {
      s.near(D.driveInput(-x, d), -D.driveInput(x, d), 1e-12 * Math.max(1, Math.abs(D.driveInput(x, d))), 'driveInput : symétrie impaire (x=' + x + ', drive=' + d + ')');
    }
  }
  for (const [d, expected] of [[0, 1], [1, 4]]) {
    const eps = 1e-5;
    s.near(D.driveInput(eps, d) / eps, expected, 0.01, 'driveInput : gain petit signal ≈ ' + expected + ' pour drive=' + d);
  }
  for (const x of [1, 10, 1e6, 1e308, -1e6, -1e308]) {
    const y = D.driveInput(x, 1);
    s.ok(Number.isFinite(y) && Math.abs(y) <= 0.25 + 1e-12, 'driveInput : drive=1 borne la sortie à ±0,25 (x=' + x + ')');
  }
  for (const d of [0, 0.5, 1]) {
    let threw = false, y;
    try { y = D.driveInput(NaN, d); } catch (e) { threw = true; }
    s.ok(!threw && y === 0, 'driveInput : x=NaN → 0 sans exception (drive=' + d + ')');
    const yp = D.driveInput(Infinity, d), yn = D.driveInput(-Infinity, d);
    s.ok(Number.isFinite(yp) && Number.isFinite(yn) && yp === 1 && yn === -1, 'driveInput : x=±∞ → ±1 finis (drive=' + d + ')');
  }
  for (const x of [0.5, 2]) {
    s.eq(D.driveInput(x, NaN), x, 'driveInput : drive NaN → identité (x=' + x + ')');
    s.eq(D.driveInput(x, Infinity), x, 'driveInput : drive ∞ → identité (x=' + x + ')');
    s.eq(D.driveInput(x, -Infinity), x, 'driveInput : drive -∞ → identité (x=' + x + ')');
    s.eq(D.driveInput(x, -2), x, 'driveInput : drive < 0 → identité');
    s.eq(D.driveInput(x, 2), D.driveInput(x, 1), 'driveInput : drive > 1 borné à 1');
  }
  {
    const xs = [-2, -1, -0.5, 0, 0.5, 1, 2];
    for (const d of [0, 0.5, 1]) {
      let mono = true, prev = -Infinity;
      for (const x of xs) { const v = D.driveInput(x, d); if (v < prev - 1e-12) mono = false; prev = v; }
      s.ok(mono, 'driveInput : monotone en x pour drive=' + d);
      s.eq(D.driveInput(0, d), 0, 'driveInput : x=0 → 0 (drive=' + d + ')');
    }
  }

  /* saturation */
  for (const y of [-10, -1, -0.2, 0, 0.2, 1, 10]) s.eq(D.saturateOutput(y, 0), y, 'saturateOutput : sat=0 → identité (' + y + ')');
  for (const x of [-2, -1, -0.5, 0.5, 1, 2]) {
    s.near(D.saturateOutput(x, 1e-9), x, 1e-6 * Math.max(1, Math.abs(x)), 'saturateOutput : continuité en sat=0⁺ (x=' + x + ')');
    s.near(D.saturateOutput(x, 1 - 1e-9), D.saturateOutput(x, 1), 1e-6 * Math.max(1, Math.abs(x)), 'saturateOutput : continuité en sat=1 (x=' + x + ')');
  }
  const tanh3 = Math.tanh(3);
  for (const sat of [0, 0.25, 0.5, 0.75, 1]) {
    for (const y of [0.01, 0.1, 0.5, 1, 3, 100, -1, -100]) {
      s.near(D.saturateOutput(-y, sat), -D.saturateOutput(y, sat), 1e-12 * Math.max(1, Math.abs(D.saturateOutput(y, sat))), 'saturateOutput : symétrie impaire (y=' + y + ', sat=' + sat + ')');
    }
  }
  for (const y of [0, 0.25, 0.5, 1, 2, 10, -1]) {
    const exp = Math.tanh(3 * y) / tanh3;
    s.near(D.saturateOutput(y, 1), exp, 1e-12, 'saturateOutput : sat=1 → tanh(3y)/tanh(3) (y=' + y + ')');
    s.near(D.saturateOutput(y, 2), exp, 1e-12, 'saturateOutput : sat > 1 borné à 1 (y=' + y + ')');
    s.near(D.saturateOutput(y, Infinity), y, 1e-12, 'saturateOutput : sat ∞ → identité (y=' + y + ')');
    s.near(D.saturateOutput(y, NaN), y, 1e-12, 'saturateOutput : sat NaN → identité (y=' + y + ')');
    s.near(D.saturateOutput(y, -Infinity), y, 1e-12, 'saturateOutput : sat -∞ → identité (y=' + y + ')');
  }
  const satLimit = 1 / Math.tanh(3);
  for (const y of [1, 2, 10, 1e6, -1, -10, -1e6]) {
    const v = D.saturateOutput(y, 1);
    s.ok(Number.isFinite(v) && Math.abs(v) <= satLimit + 1e-12, 'saturateOutput : sat=1 borne |sortie| ≤ 1/tanh(3) ≈ 1,005 (y=' + y + ')');
  }
  {
    let mono = true, prev = -Infinity;
    for (const y of [-3, -2, -1, -0.5, 0, 0.5, 1, 2, 3]) { const v = D.saturateOutput(y, 0.5); if (v < prev - 1e-12) mono = false; prev = v; }
    s.ok(mono, 'saturateOutput : monotone en y (sat=0,5)');
  }
  for (const sat of [0, 0.5, 1]) {
    const yn = D.saturateOutput(NaN, sat), yp = D.saturateOutput(Infinity, sat), ym = D.saturateOutput(-Infinity, sat);
    s.ok(Number.isFinite(yn) && yn === 0, 'saturateOutput : y=NaN → 0 (sat=' + sat + ')');
    s.ok(Number.isFinite(yp) && Number.isFinite(ym) && yp === 1 && ym === -1, 'saturateOutput : y=±∞ → ±1 finis (sat=' + sat + ')');
  }
  for (const sat of [0.25, 1]) {
    const a = D.saturateOutput(1e308, sat), b = D.saturateOutput(-1e308, sat);
    s.ok(Number.isFinite(a) && Number.isFinite(b) && a === -b, 'saturateOutput : valeur extrême finie et symétrique (sat=' + sat + ')');
  }

  /* limiteur doux */
  for (const x of [-0.9, -0.5, -1e-6, 0, 1e-6, 0.5, 0.9]) s.eq(D.softLimit(x), x, 'softLimit : transparent pour |x|≤0,9 (' + x + ')');
  s.near(D.softLimit(0.9 + 1e-12), 0.9, 1e-9, 'softLimit : continuité en 0,9⁺');
  s.near(D.softLimit(0.9 - 1e-12), 0.9, 1e-9, 'softLimit : continuité en 0,9⁻');
  for (const x of [-1e6, -10, -2, -0.91, -0.9, -0.5, 0, 0.5, 0.9, 0.91, 2, 10, 1e6]) {
    s.near(D.softLimit(-x), -D.softLimit(x), 1e-12, 'softLimit : symétrie impaire (x=' + x + ')');
  }
  {
    const vals = [0.91, 1, 2, 10, 100, 1e6, Number.MAX_VALUE];
    let prev = -Infinity, ok = true;
    for (const x of vals) {
      const y = D.softLimit(x);
      if (!Number.isFinite(y) || y <= 0.9 || y > 0.999 + 1e-12 || y < prev - 1e-15) ok = false;
      prev = y;
    }
    s.ok(ok, 'softLimit : |x|>0,9 → sortie croissante, bornée ≤0,999');
    s.near(D.softLimit(1e6), 0.999, 1e-9, 'softLimit : approche 0,999 pour x=1e6');
    s.near(D.softLimit(Number.MAX_VALUE), 0.999, 1e-9, 'softLimit : approche 0,999 pour x=Number.MAX_VALUE');
  }
  for (const bad of [NaN, Infinity, -Infinity]) s.eq(D.softLimit(bad), 0, 'softLimit : entrée non finie (' + String(bad) + ') → 0');
  let limFinite = true;
  for (let i = -1000; i <= 1000; i += 7) { const y = D.softLimit(i * 1e6); if (!Number.isFinite(y) || Math.abs(y) > 0.999 + 1e-12) limFinite = false; }
  s.ok(limFinite, 'softLimit : sortie finie et bornée sur toute la plage testée');

  /* hzFromMidi */
  s.near(D.hzFromMidi(69), 440, 1e-12, 'hzFromMidi : A4 (69) = 440 Hz');
  s.near(D.hzFromMidi(57), 220, 1e-12, 'hzFromMidi : A3 (57) = 220 Hz');
  s.near(D.hzFromMidi(81), 880, 1e-12, 'hzFromMidi : A5 (81) = 880 Hz');
  s.near(D.hzFromMidi(60), 261.6255653005986, 1e-12, 'hzFromMidi : C4 (60) = 261,625565 Hz');
  s.near(D.hzFromMidi(0), 8.175798915643707, 1e-12, 'hzFromMidi : note 0 = 8,175799 Hz');
  s.near(D.hzFromMidi(127), 12543.853951415975, 1e-9, 'hzFromMidi : note 127 = 12543,853951 Hz');
  s.ok(Number.isNaN(D.hzFromMidi(NaN)), 'hzFromMidi : limite documentée — NaN propage NaN (non sanitisé par la primitive)');
  /* clamp */
  s.eq(D.clamp(-2, 0, 1), 0, 'clamp : borne basse'); s.eq(D.clamp(2, 0, 1), 1, 'clamp : borne haute'); s.eq(D.clamp(0.5, 0, 1), 0.5, 'clamp : valeur interne');
}

s.finish();
