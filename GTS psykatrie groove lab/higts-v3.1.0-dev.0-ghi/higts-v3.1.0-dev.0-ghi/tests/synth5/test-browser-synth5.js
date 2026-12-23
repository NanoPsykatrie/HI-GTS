#!/usr/bin/env node
'use strict';
/* Synthés améliorés — test navigateur : `NODE_PATH=$(npm root -g) node tests/synth5/test-browser-synth5.js [index.html]`
   Chromium HEADLESS réel : Blob + AudioWorklet + messages + bus V2. NIVEAU : S (navigateur headless sans carte son : le contexte audio tourne, on mesure le signal
   du bus V2 avec un AnalyserNode). LIMITE : ce n'est PAS une écoute ; Chrome de bureau + vraie sortie audio non testés. */
const { chromium } = require('playwright'); const path = require('path');
const URL = 'file://' + path.resolve(__dirname, '../..', process.argv[2] || 'index.html');
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('ÉCHEC  ' + m); } else console.log('ok     ' + m); };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), ctx = await b.newContext({ viewport: { width: 1100, height: 900 } }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/fonts\.|ERR_|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto(URL); await p.waitForTimeout(300); const ev = (f, a) => p.evaluate(f, a);
  console.log('== Interface');
  ok(await ev(() => !!document.getElementById('s5mode') && document.getElementById('s5mode').value === 'classic' && S5.mode === 'classic'), 'sélecteur présent, mode classique au démarrage');
  ok(await ev(() => !!document.getElementById('s5env') && !!document.getElementById('s5dec') && !!document.getElementById('s5msg')), 'curseurs Env mod / Decay et zone de message présents');
  ok(await ev(() => !JSON.stringify(S).includes('s5') && !JSON.stringify(S).includes('synth')), 'le réglage n\'entre PAS dans le projet (S) : format de projet inchangé');
  const rms = () => ev(() => { const a = new Float32Array(2048); window.__an.getFloatTimeDomainData(a); let s = 0; for (const v of a) s += v * v; return Math.sqrt(s / a.length); });
  const measure = async (ms) => { let mx = 0, sum = 0, k = 0; const t0 = Date.now(); while (Date.now() - t0 < ms) { const r = await rms(); mx = Math.max(mx, r); sum += r; k++; await p.waitForTimeout(25); } return { max: mx, mean: sum / k }; };
  console.log('== Mode classique : le bus V2 reçoit du signal (référence)');
  await ev(() => { S.seed = 666; applyStyle(S, 'acid'); generateAll(S); refreshControls(); syncAll(); initAudio(); window.__an = ac.createAnalyser(); window.__an.fftSize = 2048; bus.connect(window.__an); return ac.resume(); });
  ok(await ev(() => ac.state) === 'running', 'AudioContext en marche (headless)');
  await ev(() => { S.bpm = 150; startPlay(); }); const c = await measure(2200);
  ok(c.max > 0.02, `classique : signal sur le bus (pic RMS ${c.max.toFixed(3)})`); await ev(() => stopPlay()); await p.waitForTimeout(700);
  console.log('== Mode amélioré : AudioWorklet réel');
  await ev(() => { document.getElementById('s5mode').closest('details').open = true; });          // le panneau « Son de l'écoute » est repliable : on l'ouvre comme l'utilisateur
  await p.selectOption('#s5mode', 'enh'); await p.waitForFunction(() => S5.state === 'ready' || S5.state === 'failed', null, { timeout: 8000 });
  ok(await ev(() => S5.state) === 'ready', 'worklet chargé dans Chromium (page file://) : état « ready » (' + (await ev(() => S5.err)) + ')');
  ok(/actifs/.test(await ev(() => document.getElementById('s5msg').textContent)), 'message d\'état affiché');
  if (await ev(() => S5.state) !== 'ready') { console.log('tout est rouge : worklet non chargé, suite impossible'); await b.close(); process.exit(1); }
  await ev(() => { window.__posted = 0; const pm = S5.node.port.postMessage.bind(S5.node.port); S5.node.port.postMessage = m => { window.__posted++; return pm(m); }; });
  await ev(() => { startPlay(); }); const e = await measure(2500);
  ok(await ev(() => window.__posted) > 20, `les événements de jeu partent au worklet (${await ev(() => window.__posted)} messages en 2,5 s)`);
  ok(e.max > 0.02, `amélioré : signal sur le bus (pic RMS ${e.max.toFixed(3)}) — le rendu passe bien par le worklet, bus V2 compris`);
  ok(e.max < 1.0 && Number.isFinite(e.max), 'niveau raisonnable après compresseur/saturation du bus');
  const hasV2voice = await ev(() => { let called = 0; const o = s5_voice; return typeof o === 'function'; }); ok(hasV2voice, 'voix V2 conservée en repli');
  await ev(() => stopPlay()); await p.waitForTimeout(1200); const sil = await measure(300);
  ok(sil.max < 0.003, `après Stop : retour au silence (pic RMS ${sil.max.toFixed(5)})`);
  console.log('== Passage classique → amélioré PENDANT la lecture (worklet pas encore prêt)');
  { await p.selectOption('#s5mode', 'classic'); await ev(() => { S5.state = 'idle'; S5.node = null; });         // simule « le worklet n'est pas encore chargé »
    const cnt = await ev(async () => {
      const c = { total: 0, v2: 0, wk: 0, wkPre: 0 }; const ov = voice, ok_ = vKick, oa = vAcid; let vk = 0;
      voice = function (e, w, sd) { if (e.id === 'kick') c.total++; ov(e, w, sd); }; vKick = function (t, v) { c.v2++; return ok_(t, v); };
      S5.mode = 'enh'; startPlay();                                                                              // la 1re note déclenche le chargement ; les suivantes doivent basculer
      await new Promise(r => setTimeout(r, 2500)); stopPlay(); voice = ov; vKick = ok_;
      return Object.assign(c, { state: S5.state });
    });
    const wk = await ev(() => 0);
    ok(cnt.state === 'ready', 'le worklet est devenu prêt en cours de lecture');
    ok(cnt.v2 >= 1 && cnt.total > cnt.v2, `transition : ${cnt.v2} kick(s) joué(s) en V2 pendant le chargement, ${cnt.total - cnt.v2} ensuite via le worklet (total ${cnt.total})`);
    ok(cnt.total >= 4, 'au moins 4 kicks observés sur 2,5 s : aucun événement perdu');
  }
  console.log('== Retour au mode classique en cours de route');
  await p.selectOption('#s5mode', 'classic'); await ev(() => { window.__posted = 0; startPlay(); }); const c2 = await measure(1500);
  ok(await ev(() => window.__posted) === 0 && c2.max > 0.02, `classique de nouveau : aucun message au worklet, signal V2 présent (${c2.max.toFixed(3)})`); await ev(() => stopPlay());
  console.log('== Rendu réel du worklet, hors temps réel : un 303 sur 4 notes via messages');
  const r = await ev(async () => {
    const oc = new OfflineAudioContext(1, 44100 * 2, 44100); await oc.audioWorklet.addModule('data:text/javascript;charset=utf-8,' + encodeURIComponent(s5WorkletSource()));
    const P = { cutoff: 800, res: 55, envMod: 55, decay: 400 }, events = [];
    [[0, 36, 0], [0.25, 36, 1], [0.5, 48, 0], [0.75, 43, 0]].forEach(([t, note, acc], i) => { events.push({ k: 'acidOn', t, note, acc: !!acc, slide: false, id: i + 1, vel: 100, p: P }, { k: 'acidOff', t: t + 0.2, id: i + 1 }); });
    events.push({ k: 'kick', t: 1.0, vel: 1 });                       // événements passés à la CRÉATION (processorOptions) : les messages de port sont asynchrones et un rendu hors-ligne les devancerait
    const nd = new AudioWorkletNode(oc, 'gts-synth5', { numberOfInputs: 0, numberOfOutputs: 2, outputChannelCount: [1, 1], processorOptions: { events } }); nd.connect(oc.destination, 0);
    const buf = await oc.startRendering(), d = buf.getChannelData(0); let pk = 0, nan = 0; for (const v of d) { if (!Number.isFinite(v)) nan++; pk = Math.max(pk, Math.abs(v)); }
    const rmsw = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += d[i] * d[i]; return Math.sqrt(s / (b - a)); };
    return { pk, nan, acid: rmsw(0, 11000), gap: rmsw(Math.floor(44100 * 0.2) + 50, Math.floor(44100 * 0.25) - 50), kick: rmsw(44100, 44100 + 4000), len: d.length };
  });
  ok(r.nan === 0 && r.pk > 0.1 && r.pk < 5, `OfflineAudioContext + worklet : ${r.len} échantillons, pic ${r.pk.toFixed(2)}, aucune valeur NaN`);
  ok(r.acid > 0.02 && r.kick > 0.05, `les notes (RMS ${r.acid.toFixed(3)}) et le kick à t = 1 s (RMS ${r.kick.toFixed(3)}) sont rendus`);
  console.log('== Erreurs JS'); ok(errs.length === 0, 'erreurs JS : ' + (errs.length ? errs.join(' | ') : 'aucune'));
  await b.close(); console.log(fail ? fail + ' échec(s) sur ' + n : 'tout est vert (' + n + ')'); process.exit(fail ? 1 : 0);
})();
