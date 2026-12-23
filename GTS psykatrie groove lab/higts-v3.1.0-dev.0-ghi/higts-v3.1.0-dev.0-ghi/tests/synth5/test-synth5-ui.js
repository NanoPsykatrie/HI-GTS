#!/usr/bin/env node
'use strict';
/* `node tests/synth5/test-synth5-ui.js` — branchement de src/ui5.js, SANS navigateur : le fichier est exécuté dans un contexte Node avec de FAUX objets
   (document, AudioContext, AudioWorkletNode). NIVEAU : S (simulé). Cela vérifie la logique (mode classique = V2 inchangé, repli, messages, arrêt) ;
   le chargement réel du worklet par Chromium est vérifié à part (test-browser-synth5.js, Chromium headless). */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { ok, eq, fin } = require('../v3/h.js');
const core = fs.readFileSync(path.join(__dirname, '../../src/v3/synth5-core.js'), 'utf8'), ui5 = fs.readFileSync(path.join(__dirname, '../../src/ui5.js'), 'utf8');

function makeCtx() {
  const calls = { v2: [], stopV2: 0, posted: [], added: [], connects: [] };
  const els = {}; const mkEl = id => (els[id] = { id, value: '', textContent: '', closest: () => ({ parentNode: { insertBefore() { } }, nextSibling: null }), onchange: null, oninput: null });
  ['vol', 's5mode', 's5env', 's5dec', 's5msg', 's5lead', 's5test'].forEach(mkEl);
  const ctx = { console, Math, JSON, Promise, setTimeout, clearTimeout, URL: { createObjectURL: () => 'blob:x', revokeObjectURL() { } }, Blob: class { constructor(p) { this.p = p; } },
    document: { body: { appendChild() { } }, createElement: () => ({ style: {}, set innerHTML(h) { this._h = h; }, get innerHTML() { return this._h; }, parentNode: null }) },
    localStorage: { getItem: () => null, setItem() { } },
    $: id => els[id] || null, fx: { cut: .5, res: .55, dly: .25, vol: .8 }, internal: true,
    voice: (e, w, sd) => calls.v2.push(['voice', e.id]), stopPlay: () => { calls.stopV2++; }, startPlay() { },
    initAudio() { }, bus: { n: 'bus' }, dlySend: { n: 'dly' } };
  ctx.ac = { audioWorklet: { addModule: async u => { calls.added.push(u); } } };
  ctx.AudioWorkletNode = class { constructor(ac, name, o) { this.name = name; this.o = o; this.port = { postMessage: m => calls.posted.push(m) }; } connect(d, i) { calls.connects.push([d.n, i]); } };
  vm.createContext(ctx); vm.runInContext(core + '\n' + ui5 + '\nthis.__S5=S5;this.__msgs=s5Messages;this.__src=s5WorkletSource;', ctx);
  return { ctx, calls, els };
}
const ev = (id, o) => Object.assign({ id, vel: 100, note: 40, dur: 1, n: 0, acc: false, slideIn: false }, o);

console.log('== Mode classique (défaut) : V2 strictement inchangé');
{ const { ctx, calls } = makeCtx(); ctx.voice(ev('kick'), 1, .1); ctx.voice(ev('acid'), 1, .1);
  eq(calls.v2.map(x => x[1]), ['kick', 'acid'], 'chaque événement passe par la voix V2'); ok(calls.posted.length === 0, 'rien n\'est envoyé au worklet');
  ctx.stopPlay(); ok(calls.stopV2 === 1 && calls.posted.length === 0, 'stopPlay : appelle V2, n\'envoie rien'); }

console.log('== Mode amélioré : chargement, repli, messages');
(async () => {
  const { ctx, calls, els } = makeCtx(); ctx.__S5.mode = 'enh';
  ctx.voice(ev('kick'), 1, .1);
  ok(calls.v2.length === 1, 'pendant le chargement : repli sur la voix V2 (jamais de silence)');
  await new Promise(r => setTimeout(r, 10));
  ok(ctx.__S5.state === 'ready' && calls.added.length === 1, 'le module worklet est chargé une seule fois'); ok(calls.connects.length === 2 && calls.connects[0][0] === 'bus' && calls.connects[1][0] === 'dly' && calls.connects[1][1] === 1, 'sortie 0 → bus V2, sortie 1 → delay V2');
  ok(/outputChannelCount/.test(JSON.stringify(Object.keys(ctx.__S5.node.o))) && ctx.__S5.node.o.numberOfOutputs === 2, 'nœud : 2 sorties mono');
  calls.v2.length = 0; ctx.voice(ev('kick'), 2, .1); ctx.voice(ev('hat', { n: 1 }), 2, .1); ctx.voice(ev('lead', { dur: 2 }), 2, .1);
  ok(calls.v2.length === 0 && calls.posted.length === 3, 'prêt : plus aucun appel V2, 3 messages envoyés');
  eq(calls.posted.map(m => m.k), ['kick', 'hat', 'lead'], 'types de message');
  ok(calls.posted[1].open === true && Math.abs(calls.posted[2].dur - 0.2) < 1e-9, 'hat ouvert (n=1) ; durée du lead = dur × durée d\'un pas');
  calls.posted.length = 0; ctx.voice(ev('acid', { note: 36, acc: true, slideIn: true, dur: 1.12 }), 5, .125);
  const m = calls.posted; ok(m.length === 2 && m[0].k === 'acidOn' && m[1].k === 'acidOff' && m[0].id === m[1].id, 'acid : un acidOn + un acidOff de même identifiant');
  ok(m[0].acc === true && m[0].slide === true && m[0].note === 36, 'acid : accent et slide transmis'); ok(Math.abs(m[1].t - (5 + 1.12 * .125)) < 1e-9, 'acidOff à t + dur × pas');
  ok(Math.abs(m[0].p.cutoff - 120 * Math.pow(9000 / 120, .5)) < 1e-6 && Math.abs(m[0].p.res - 55) < 1e-9, 'cutoff 120…9000 Hz (exp.) et résonance dérivés des curseurs existants');
  ctx.fx.res = 1; calls.posted.length = 0; ctx.voice(ev('acid'), 6, .125); ok(calls.posted[0].p.res === 96, 'résonance bornée à 96 %');
  const id1 = calls.posted[0].id; calls.posted.length = 0; ctx.voice(ev('acid'), 7, .125); ok(calls.posted[0].id === id1 + 1, 'identifiants de note croissants');
  ctx.internal = false; calls.v2.length = 0; calls.posted.length = 0; ctx.voice(ev('kick'), 8, .1); ok(calls.v2.length === 1 && calls.posted.length === 0, '« Son interne » décoché : chemin V2 (qui ne joue rien), rien n\'est envoyé'); ctx.internal = true;
  ctx.stopPlay(); ok(calls.stopV2 === 1 && calls.posted.some(x => x.k === 'stop'), 'stopPlay : V2 + message stop au worklet');
  const src = ctx.__src(); ok(/registerProcessor\("gts-synth5"/.test(src) && /GTS_Synth5Factory|class Engine/.test(src), 'source du worklet : contient le cœur DSP et enregistre « gts-synth5 »');
  let syntax = true; try { new Function('AudioWorkletProcessor', 'registerProcessor', 'sampleRate', 'currentFrame', src); } catch (e) { syntax = false; console.log(e.message); } ok(syntax, 'source du worklet : syntaxe JavaScript valide');
  // exécution du worklet dans un faux environnement AudioWorklet (sampleRate et currentFrame globaux, comme dans un vrai worklet) :
  // un kick demandé à 256 échantillons doit démarrer exactement à l'échantillon 256, même découpé en blocs de 128
  { let Proc, name, frame = 0; const reg = (n, c) => { name = n; Proc = c; };
    class APB { constructor() { this.port = {}; } }
    Object.defineProperty(globalThis, 'sampleRate', { value: 48000, configurable: true }); Object.defineProperty(globalThis, 'currentFrame', { get: () => frame, configurable: true });
    new Function('AudioWorkletProcessor', 'registerProcessor', src)(APB, reg);
    const p = new Proc(); const out = [[new Float32Array(128)], [new Float32Array(128)]];
    p.port.onmessage({ data: { k: 'kick', t: 256 / 48000, vel: 1 } });
    let first = -1; for (let b = 0; b < 8; b++) { p.process([], out); for (let i = 0; i < 128; i++) if (first < 0 && Math.abs(out[0][0][i]) > 1e-7) first = frame + i; frame += 128; }
    ok(name === 'gts-synth5' && first === 256, `worklet simulé (48 kHz, blocs de 128) : le kick demandé à 256 échantillons démarre à ${first}`);
    p.port.onmessage({ data: { k: 'acidOn', t: frame / 48000, note: 36, acc: false, slide: false, id: 1, vel: 127, p: { cutoff: 800, res: 55, envMod: 55, decay: 400 } } });
    let pk = 0; for (let b = 0; b < 40; b++) { p.process([], out); for (let i = 0; i < 128; i++) pk = Math.max(pk, Math.abs(out[0][0][i])); frame += 128; }
    ok(pk > 0.05 && Number.isFinite(pk), `worklet simulé : l'acid sort du son (pic ${pk.toFixed(3)})`);
    p.port.onmessage({ data: { k: 'lead', t: frame / 48000, note: 60, vel: .8, dur: .1 } }); let ps = 0; for (let b = 0; b < 20; b++) { p.process([], out); for (let i = 0; i < 128; i++) ps = Math.max(ps, Math.abs(out[1][0][i])); frame += 128; }
    ok(ps > 0.01, 'worklet simulé : le lead alimente la 2e sortie (envoi vers le delay)'); }
  // état d'échec : AudioWorklet absent → retour classique, sans exception
  { const { ctx, calls } = makeCtx(); ctx.ac.audioWorklet = null; ctx.__S5.mode = 'enh'; ctx.voice(ev('kick'), 1, .1); await new Promise(r => setTimeout(r, 10));
    ok(ctx.__S5.state === 'failed' && ctx.__S5.mode === 'classic', 'AudioWorklet absent : retour au mode classique'); ctx.voice(ev('kick'), 2, .1); ok(calls.v2.length === 2, 'après échec : voix V2'); }
  fin();
})();
