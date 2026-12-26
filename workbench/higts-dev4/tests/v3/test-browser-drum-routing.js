#!/usr/bin/env node
'use strict';
/* Routage multi-pistes de la batterie : preuves AUDIO dans Chromium.
   1. OfflineAudioContext : rendu déterministe des sources RÉELLES (voix 808, canal de piste, registre, kit).
      Cross-talk, gain/pan/mute/solo indépendants, isolation d'état des voix, linéarité, cycle de vie, deux kits,
      non-régression contre le moteur d'origine (baseline figée), accent/vélocité.
   2. AudioContext temps réel : construction du graphe, lecture des taps par piste (AnalyserNode), cycle de vie.
   Limites : mesures de niveaux et d'identité d'échantillons, PAS de jugement de qualité sonore ni de fidélité TR-808 (aucune écoute). */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { FILES, ROOT } = require('./load.js');
let pass = 0, fail = 0;
const ok = (v, label) => { if (v) { pass++; console.log('ok     ' + label); } else { fail++; console.error('ÉCHEC  ' + label); } };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

const bundle = FILES.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('') + '\n;window.GTS3 = GTS3;';
const baseline = fs.readFileSync(path.join(__dirname, 'baseline/drum-engine-808-pre-voices.js'), 'utf8');

const PAGE_CODE = `
window.T = (() => {
  const SR = 44100, store = {};
  const ROLE = { k: 'kick', c: 'clap', h: 'hat', p: 'perc' };
  const roleOf = id => ROLE[id[0].toLowerCase()];
  const peak = (b, t0, t1) => { let m = 0; for (let i = Math.floor((t0 || 0) * SR); i < Math.min(b.length, Math.floor((t1 === undefined ? b.length / SR : t1) * SR)); i++) m = Math.max(m, Math.abs(b[i])); return m; };
  const maxDiff = (a, b) => { let m = 0; const n = Math.min(a.length, b.length); for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
  async function render(spec) {
    const oac = new OfflineAudioContext(2, Math.ceil(SR * (spec.secs || 1.2)), SR);
    const registry = GTS3.createInstrumentRegistry();
    const kit = GTS3.createDrumKitFactory({ ac: oac, registry, kitId: spec.kitId || 'k', output: oac.destination });
    spec.tracks.forEach(t => kit.bindTrack({ trackId: t.id, instrumentId: 'i-' + t.id, roleId: t.role || roleOf(t.id), mixer: t.mixer, params: t.params }));
    const fire = h => registry.dispatchAudio(Object.assign({ id: roleOf(h.track), roleId: roleOf(h.track), trackId: h.track, instrumentId: 'i-' + h.track, vel: 100, acc: false }, h.ev || {}), h.t, .125);
    (spec.hits || []).forEach(fire);
    const errors = [];
    (spec.steps || []).forEach(s => oac.suspend(s.t).then(() => { try { s.do && s.do(kit, registry, oac); (s.hits || []).forEach(fire); } catch (e) { errors.push(String(e)); } oac.resume(); }));
    const buf = await oac.startRendering();
    const res = { L: buf.getChannelData(0).slice(), R: buf.getChannelData(1).slice(), errors, kit, registry };
    if (spec.name) store[spec.name] = res;
    return res;
  }
  const hard = (id, side, gain) => ({ id, mixer: { pan: side, gain: gain === undefined ? 1 : gain } });
  const m = (r, w) => ({ peakL: peak(r.L, w && w[0], w && w[1]), peakR: peak(r.R, w && w[0], w && w[1]) });

  async function crosstalk() {
    const A = hard('kA', -1), B = hard('kB', 1, .5), B1 = hard('kB', 1, 1);
    const a = await render({ tracks: [A, B], hits: [{ track: 'kA', t: .1 }] });
    const b = await render({ tracks: [A, B], hits: [{ track: 'kB', t: .1 }] });
    const both = await render({ tracks: [A, B], hits: [{ track: 'kA', t: .1 }, { track: 'kB', t: .1 }] });
    const b1 = await render({ tracks: [A, B1], hits: [{ track: 'kB', t: .1 }] });
    return { aL: peak(a.L), aR: peak(a.R), bL: peak(b.L), bR: peak(b.R),
      bothLvsA: maxDiff(both.L, a.L), bothRvsB: maxDiff(both.R, b.R), gainRatio: peak(b1.R) / peak(b.R), errors: [].concat(a.errors, b.errors, both.errors) };
  }
  async function pan() {
    const hardL = await render({ tracks: [hard('kA', -1)], hits: [{ track: 'kA', t: .1 }] });
    const center = await render({ tracks: [hard('kA', 0)], hits: [{ track: 'kA', t: .1 }] });
    const half = await render({ tracks: [hard('kA', .5)], hits: [{ track: 'kA', t: .1 }] });
    return { hardL: peak(hardL.L), hardR: peak(hardL.R), cL: peak(center.L), cR: peak(center.R), halfL: peak(half.L), halfR: peak(half.R) };
  }
  async function mute() {
    const base = await render({ tracks: [hard('kA', -1)], hits: [{ track: 'kA', t: .1 }] });
    const pre = await render({ tracks: [hard('kA', -1), { id: 'kB', mixer: { pan: 1, mute: true } }], hits: [{ track: 'kA', t: .1 }, { track: 'kB', t: .1 }] });
    const dyn = await render({ secs: 1.4, tracks: [hard('kA', -1), hard('kB', 1)], hits: [{ track: 'kA', t: .1 }, { track: 'kB', t: .1 }],
      steps: [{ t: .39, do: k => k.setTrackMute('kB', true), hits: [{ track: 'kA', t: .6 }, { track: 'kB', t: .6 }] }, { t: .79, do: k => k.setTrackMute('kB', false), hits: [{ track: 'kB', t: 1 }] }] });
    return { preR: peak(pre.R), preLvsBase: maxDiff(pre.L, base.L), dynR_during: peak(dyn.R, .55, .95), dynR_first: peak(dyn.R, .05, .35), dynR_after: peak(dyn.R, .98, 1.4),
      dynL_second: peak(dyn.L, .55, .95), dynL_first: peak(dyn.L, .05, .35), errors: dyn.errors };
  }
  async function solo() {
    const r = await render({ secs: 1.4, tracks: [hard('kA', -1), hard('kB', 1)], hits: [{ track: 'kA', t: .1 }, { track: 'kB', t: .1 }],
      steps: [{ t: .39, do: k => k.setTrackSolo('kA', true), hits: [{ track: 'kA', t: .6 }, { track: 'kB', t: .6 }] }, { t: .79, do: k => k.setTrackSolo('kA', false), hits: [{ track: 'kB', t: 1 }] }] });
    return { Rfirst: peak(r.R, .05, .35), Rsolo: peak(r.R, .55, .95), Rafter: peak(r.R, .98, 1.4), Lsolo: peak(r.L, .55, .95), errors: r.errors };
  }
  async function hatState() {
    const A = hard('hA', -1), B = hard('hB', 1);
    const open = { track: 'hA', t: .1, ev: { open: true } };
    const aOnly = await render({ secs: 1.2, tracks: [A, B], hits: [open] });
    const withB = await render({ secs: 1.2, tracks: [A, B], hits: [open, { track: 'hB', t: .15 }, { track: 'hB', t: .3 }] });
    /* contrôle négatif : UN moteur partagé (architecture du prototype) → le charleston fermé de la « piste B » étrangle l'ouvert de la « piste A » */
    async function shared(withClosed) {
      const oac = new OfflineAudioContext(2, SR * 1.2, SR), eng = GTS3.createDrumEngine808(oac); eng.out.connect(oac.destination);
      eng.trigger({ voiceId: 'hat', open: true, velocity: 100 }, .1);
      if (withClosed) eng.trigger({ voiceId: 'hat', velocity: 100 }, .15);
      const b = await oac.startRendering(); return b.getChannelData(0).slice();
    }
    const sA = await shared(false), sB = await shared(true);
    return { isoDiff: maxDiff(withB.L, aOnly.L), aPeak: peak(aOnly.L, .15, .8), bPeakR: peak(withB.R), sharedDiff: maxDiff(sA, sB), errors: withB.errors };
  }
  async function paramIso() {
    const A = hard('kA', -1), B = hard('kB', 1);
    const base = await render({ tracks: [A, B], hits: [{ track: 'kA', t: .1 }, { track: 'kB', t: .1 }] });
    const bTuned = await render({ tracks: [A, { id: 'kB', mixer: { pan: 1 }, params: { 'kick.tune': 80, 'kick.cut': 600 } }], hits: [{ track: 'kA', t: .1 }, { track: 'kB', t: .1 }] });
    const live = await render({ tracks: [A, B], hits: [{ track: 'kA', t: .1 }], steps: [{ t: .39, do: k => k.setTrackParam('kA', 'kick.tune', 70), hits: [{ track: 'kA', t: .6 }, { track: 'kB', t: .6 }] }] });
    const liveBase = await render({ tracks: [A, B], hits: [{ track: 'kA', t: .1 }], steps: [{ t: .39, do: null, hits: [{ track: 'kA', t: .6 }, { track: 'kB', t: .6 }] }] });
    return { aUnchanged: maxDiff(bTuned.L, base.L), bChanged: maxDiff(bTuned.R, base.R), liveBunchanged: maxDiff(live.R, liveBase.R), liveAchanged: maxDiff(live.L, liveBase.L) };
  }
  async function accent() {
    const one = ev => render({ tracks: [hard('kA', -1)], hits: [{ track: 'kA', t: .1, ev }] }).then(r => peak(r.L));
    const plain = await one({ vel: 100, acc: false }), acc = await one({ vel: 100, acc: true });
    const v127 = await one({ vel: 127 }), v64 = await one({ vel: 63.5 });
    const eng = await one({ velocity: 100, accent: true });
    return { accRatio: acc / plain, velRatio: v127 / v64, engineForm: eng / acc };
  }
  async function linearity() {
    const T = [hard('kA', -.8), hard('cB', -.2), hard('hC', .3), hard('pD', .8)];
    const ev = { vel: 110 };
    const H = [{ track: 'kA', t: .1, ev }, { track: 'cB', t: .1, ev }, { track: 'hC', t: .1, ev }, { track: 'pD', t: .1, ev }, { track: 'hC', t: .25, ev: { open: true } }];
    const mix = await render({ tracks: T, hits: H });
    const solos = []; for (const t of T) solos.push(await render({ tracks: T, hits: H.filter(h => h.track === t.id) }));
    let dL = 0, dR = 0;
    for (let i = 0; i < mix.L.length; i++) { let sL = 0, sR = 0; solos.forEach(s => { sL += s.L[i]; sR += s.R[i]; }); dL = Math.max(dL, Math.abs(mix.L[i] - sL)); dR = Math.max(dR, Math.abs(mix.R[i] - sR)); }
    return { dL, dR, mixPeak: Math.max(peak(mix.L), peak(mix.R)), soloPeaks: solos.map(s => Math.max(peak(s.L), peak(s.R))) };
  }
  async function lifecycle() {
    const r = await render({ secs: 1.4, tracks: [hard('kA', -1), hard('kB', 1)], hits: [{ track: 'kA', t: .1 }, { track: 'kB', t: .1 }],
      steps: [{ t: .39, do: k => { k.unbindTrack('kB', k.out.context.currentTime); }, hits: [{ track: 'kA', t: .6 }] },
              { t: .79, do: (k, reg) => { r2 = [k.disposed, k.trackCount]; }, hits: [] }] });
    return { Lsecond: peak(r.L, .55, .95), Rsecond: peak(r.R, .55, .95), kitAlive: r.kit.trackCount === 1 && !r.kit.disposed, errors: r.errors };
  }
  let r2 = null;
  async function lastUnbind() {
    const r = await render({ secs: 1.0, tracks: [hard('kA', -1)], hits: [{ track: 'kA', t: .1 }],
      steps: [{ t: .39, do: k => { k.unbindTrack('kA', k.out.context.currentTime); } }] });
    return { disposed: r.kit.disposed, registry: r.registry.size, errors: r.errors, finite: r.L.every(Number.isFinite) };
  }
  async function twoKits() {
    async function run(withKit1) {
      const oac = new OfflineAudioContext(2, SR * 1.2, SR), registry = GTS3.createInstrumentRegistry(), errors = [];
      const k2 = GTS3.createDrumKitFactory({ ac: oac, registry, kitId: 'k2', output: oac.destination });
      k2.bindTrack({ trackId: 'z', instrumentId: 'iz', roleId: 'kick', mixer: { pan: 1 } });
      const fire = (t, track, inst, role) => registry.dispatchAudio({ id: role, roleId: role, trackId: track, instrumentId: inst, vel: 100 }, t, .125);
      let k1 = null;
      if (withKit1) { k1 = GTS3.createDrumKitFactory({ ac: oac, registry, kitId: 'k1', output: oac.destination }); k1.bindTrack({ trackId: 'y', instrumentId: 'iy', roleId: 'kick', mixer: { pan: -1 } }); fire(.1, 'y', 'iy', 'kick'); }
      fire(.1, 'z', 'iz', 'kick');
      oac.suspend(.3).then(() => { try { if (k1) { k1.panic(oac.currentTime); k1.dispose(oac.currentTime); } fire(.6, 'z', 'iz', 'kick'); } catch (e) { errors.push(String(e)); } oac.resume(); });
      const b = await oac.startRendering(); return { L: b.getChannelData(0).slice(), R: b.getChannelData(1).slice(), errors, k1 };
    }
    const alone = await run(false), both = await run(true);
    return { rDiff: maxDiff(alone.R, both.R), lPeak: peak(both.L, 0, .3), lAfter: peak(both.L, .5, 1.2), k1disposed: both.k1.disposed, errors: both.errors };
  }
  async function regression() {
    const Old = new Function('GTS3', ${JSON.stringify('')} + window.__BASELINE__ + '; return GTS3;')({});
    const params = { 'kick.tune': 52, 'kick.punch': .5, 'snare.decay': .3, 'hat.tone': 1.2, 'hat.noise': .5, 'tom.tune': 120, 'kick.cut': 4000, 'hat.cut': 9000 };
    const hits = [['kick', .05, { accent: true }], ['snare', .15, {}], ['hat', .25, {}], ['hat', .3, { open: true }], ['hat', .45, {}], ['tom', .5, {}], ['kick', .6, { velocity: 60 }], ['clap', .7, {}], ['perc', .8, {}]];
    async function go(factory) {
      const oac = new OfflineAudioContext(2, SR * 1.6, SR), eng = factory(oac);
      Object.keys(params).forEach(k => eng.setParam(k, params[k], 0)); eng.out.connect(oac.destination);
      hits.forEach(h => eng.trigger(Object.assign({ voiceId: h[0], velocity: 100 }, h[2]), h[1]));
      const b = await oac.startRendering(); return b.getChannelData(0).slice();
    }
    const o = await go(ac => Old.createDrumEngine808(ac)), n = await go(ac => GTS3.createDrumEngine808(ac));
    return { diff: maxDiff(o, n), peakOld: peak(o), peakNew: peak(n), samples: o.length };
  }
  async function realtime() {
    const out = { state: null, errors: [] };
    const ac = new AudioContext({ latencyHint: 'interactive' });
    try { await ac.resume(); } catch (e) { out.errors.push('resume:' + e); }
    out.state = ac.state;
    const registry = GTS3.createInstrumentRegistry(), kit = GTS3.createDrumKitFactory({ ac, registry, kitId: 'rt', output: ac.destination });
    kit.bindTrack({ trackId: 'kA', instrumentId: 'iA', roleId: 'kick', mixer: { pan: -1 } });
    kit.bindTrack({ trackId: 'kB', instrumentId: 'iB', roleId: 'kick', mixer: { pan: 1, gain: .5 } });
    const mk = id => { const a = ac.createAnalyser(); a.fftSize = 2048; kit.getTrackTaps(id).gainNode.connect(a); return a; };
    const aA = mk('kA'), aB = mk('kB');
    kit.setTrackMute('kB', true);
    const t0 = ac.currentTime + .05; let maxA = 0, maxB = 0; const buf = new Float32Array(2048);
    const sample = () => { aA.getFloatTimeDomainData(buf); maxA = Math.max(maxA, ...buf.map(Math.abs)); aB.getFloatTimeDomainData(buf); maxB = Math.max(maxB, ...buf.map(Math.abs)); };
    const fire = (id, t) => registry.dispatchAudio({ id: 'kick', roleId: 'kick', trackId: id, instrumentId: 'i' + id.slice(1), vel: 110 }, t, .125);
    fire('kA', t0); fire('kB', t0);
    for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 25)); sample(); }
    out.advanced = ac.currentTime > t0; out.maxA = maxA; out.maxB = maxB;
    kit.unbindTrack('kB', ac.currentTime); kit.unbindTrack('kA', ac.currentTime);
    out.disposed = kit.disposed; out.registry = registry.size;
    await ac.close(); out.closed = ac.state === 'closed';
    return out;
  }
  return { crosstalk, pan, mute, solo, hatState, paramIso, accent, linearity, lifecycle, lastUnbind, twoKits, regression, realtime };
})();`;

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('about:blank');
  await page.addScriptTag({ content: bundle });
  await page.evaluate(src => { window.__BASELINE__ = src; }, baseline);
  await page.addScriptTag({ content: PAGE_CODE });
  const run = name => page.evaluate(n => window.T[n](), name);
  const noErr = r => !r.errors || r.errors.length === 0;

  const web = await page.evaluate(() => [typeof OfflineAudioContext, typeof StereoPannerNode, typeof AudioContext].join(','));
  ok(web === 'function,function,function', 'Chromium : OfflineAudioContext, StereoPannerNode et AudioContext disponibles');

  let r = await run('crosstalk');
  ok(r.aL > .05 && r.aR < 1e-9 && r.bR > .02 && r.bL < 1e-9, `pistes kick A (pan -1) et B (pan +1, gain 0,5) : A seule → R silencieux (${r.aR.toExponential(1)}), B seule → L silencieux (${r.bL.toExponential(1)}) (fuite cos(π/2) du panoramique, < −180 dBFS)`);
  ok(r.bothLvsA < 1e-9 && r.bothRvsB < 1e-9, `A+B simultanées : canal L identique échantillon pour échantillon à A seule (écart ${r.bothLvsA}), R identique à B seule (écart ${r.bothRvsB}) : zéro cross-talk`);
  ok(near(r.gainRatio, 2, .01) && noErr(r), `gain indépendant : B à 1,0 / B à 0,5 = ${r.gainRatio.toFixed(4)} (attendu 2)`);

  r = await run('pan');
  ok(r.hardR < 1e-9 && near(r.cL, r.cR, 1e-6) && near(r.cL / r.hardL, Math.SQRT1_2, .005), `pan (StereoPanner, loi à puissance constante) : dur gauche R=0 ; centre L=R, rapport ${(r.cL / r.hardL).toFixed(4)} (attendu 0,7071)`);
  ok(r.halfR > r.halfL && r.halfL > 0, 'pan +0,5 : plus de signal à droite qu’à gauche, les deux non nuls');

  r = await run('mute');
  ok(r.preR === 0 && r.preLvsBase < 1e-9, `mute à la création : piste B silencieuse (R=${r.preR}) et piste A identique à A seule (écart ${r.preLvsBase})`);
  ok(r.dynR_first > .02 && r.dynR_during < 1e-5 && r.dynR_after > .02, `mute/unmute en cours de rendu : B audible (${r.dynR_first.toFixed(3)}) → coupée (${r.dynR_during.toExponential(1)}) → rétablie (${r.dynR_after.toFixed(3)})`);
  ok(r.dynL_second > .02 && near(r.dynL_second, r.dynL_first, r.dynL_first * .1) && noErr(r), `la piste A garde le même niveau pendant la sourdine de B (${r.dynL_first.toFixed(3)} → ${r.dynL_second.toFixed(3)})`);

  r = await run('solo');
  ok(r.Rfirst > .02 && r.Rsolo < 1e-5 && r.Lsolo > .02 && r.Rafter > .02 && noErr(r), `solo de A : B coupée (${r.Rsolo.toExponential(1)}), A audible (${r.Lsolo.toFixed(3)}) ; fin de solo : B revient (${r.Rafter.toFixed(3)})`);

  r = await run('hatState');
  ok(r.isoDiff < 1e-6 && r.aPeak > .005 && r.bPeakR > .005 && noErr(r), `deux pistes hat : le charleston ouvert de A n’est PAS étranglé par les frappes fermées de B (écart ${r.isoDiff.toExponential(1)} ≤ 1e-6 (bruit float32), queue de A ${r.aPeak.toFixed(4)})`);
  ok(r.sharedDiff > 1e-4, `contrôle négatif : avec UN moteur partagé (architecture du prototype), le charleston fermé étrangle bien l’ouvert (écart ${r.sharedDiff.toExponential(2)}) : le test détecte réellement le partage d’état`);

  r = await run('paramIso');
  ok(r.aUnchanged < 1e-9 && r.bChanged > 1e-3, `paramètres de voix : modifier tune/cut de B change B (écart ${r.bChanged.toExponential(2)}) et laisse A intacte (écart ${r.aUnchanged})`);
  ok(r.liveBunchanged < 1e-9 && r.liveAchanged > 1e-3, `paramètre modifié en cours de rendu sur A : A change (${r.liveAchanged.toExponential(2)}), B reste identique (${r.liveBunchanged})`);

  r = await run('accent');
  ok(near(r.accRatio, 1.18, .02) && near(r.velRatio, 2, .05) && near(r.engineForm, 1, 1e-6), `accent (acc) ×${r.accRatio.toFixed(3)} (attendu ≈1,18), vélocité 127/63,5 ×${r.velRatio.toFixed(3)} (≈2), formes {vel,acc} et {velocity,accent} identiques (${r.engineForm})`);

  r = await run('linearity');
  ok(r.dL < 1e-5 && r.dR < 1e-5 && r.mixPeak > .05, `4 pistes (kick/clap/hat/perc) : mix = somme des rendus individuels (écart max L ${r.dL.toExponential(1)}, R ${r.dR.toExponential(1)}) : aucune interaction entre voix`);
  ok(r.soloPeaks.every(p => p > .01), 'chaque piste produit un signal propre (crêtes : ' + r.soloPeaks.map(p => p.toFixed(3)).join(', ') + ')');

  r = await run('lifecycle');
  ok(r.kitAlive && r.Lsecond > .02 && r.Rsecond < 1e-5 && noErr(r), `retrait de la piste B en cours de rendu : le kit et la piste A continuent (L ${r.Lsecond.toFixed(3)}), B silencieuse (R ${r.Rsecond.toExponential(1)})`);
  r = await run('lastUnbind');
  ok(r.disposed && r.registry === 0 && r.finite && noErr(r), 'dernier retrait en cours de rendu : kit détruit, registre vide, signal fini, aucune exception');

  r = await run('twoKits');
  ok(r.rDiff < 1e-9 && r.lPeak > .02 && r.k1disposed && noErr(r), `deux kits dans un même contexte : panic + dispose du kit 1 en cours de rendu laissent le kit 2 identique (écart ${r.rDiff})`);

  r = await run('regression');
  ok(r.samples > 0 && r.peakOld > .1 && r.diff < 1e-6, `non-régression : moteur composé de voix vs moteur d’origine (PR #52, baseline figée) : écart max ${r.diff.toExponential(2)} sur ${r.samples} échantillons (crêtes ${r.peakOld.toFixed(3)} / ${r.peakNew.toFixed(3)})`);

  r = await run('realtime');
  console.log('       AudioContext temps réel : état = ' + r.state + (r.errors.length ? ' (' + r.errors.join(';') + ')' : ''));
  if (r.state === 'running') {
    ok(r.advanced && r.maxA > .01 && r.maxB === 0, `AudioContext temps réel : tap de la piste A actif (crête ${r.maxA.toFixed(3)}), tap de la piste B muette à 0 (${r.maxB})`);
  } else {
    console.log('SKIP   AudioContext temps réel : contexte non « running » dans ce Chromium (' + r.state + ') : niveaux par tap NON mesurés');
  }
  ok(r.disposed && r.registry === 0 && r.closed && r.errors.filter(e => !/^resume/.test(e)).length === 0, 'AudioContext temps réel : construction, retrait des pistes, dispose du kit et fermeture du contexte sans erreur');

  ok(errors.length === 0, 'erreurs JS : ' + (errors.length ? errors.slice(0, 3).join(' | ') : 'aucune'));
  await browser.close();
  console.log('Résumé routage batterie navigateur : ' + pass + ' réussite(s), ' + fail + ' échec(s)');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ÉCHEC test : ' + (e && e.stack || e)); process.exit(1); });
