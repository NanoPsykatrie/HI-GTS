#!/usr/bin/env node
'use strict';
/* `node tools-render-demo.js <projet.json> <sortie.wav> [mesures]` — rend un projet GTS en WAV avec les synthés « améliorés » (src/v3/synth5-core.js).
   Mêmes événements que l'écoute et l'export MIDI (tickEvents). Sans navigateur : PAS de compresseur du bus V2, seulement la saturation tanh(1,8·x) du bus V2
   et une normalisation à -1 dBFS. Outil d'écoute et de contrôle, pas une validation. */
const fs = require('fs'), E = require('./src/engine.js'), F = require('./src/v3/synth5-core.js')();
const [,, projet, out, bars = '4'] = process.argv, SR = 44100;
const S = E.newState(); Object.assign(S, JSON.parse(fs.readFileSync(projet, 'utf8')));
const sd = E.stepSec(S.bpm), PS = E.playState(S), steps = (+bars) * 16, eng = new F.Engine(SR, 1);
const fx = { cut: .5, res: .55 };
eng.setParams({ envMod: 55, decay: 200 * Math.pow(10, .35) });
let id = 0;
for (let tk = 0; tk < steps; tk++) {
  const t0 = tk * sd, when = t0 + E.swingOff(S, tk) * sd, evs = E.tickEvents(S, PS.P, PS.B, tk);
  for (const e of evs) {
    const at = Math.round(when * SR), v = Math.max(.01, Math.min(1, e.vel / 127));
    if (e.id === 'kick') eng.push({ at, k: 'kick', vel: v }); else if (e.id === 'clap') eng.push({ at, k: 'clap', vel: v });
    else if (e.id === 'hat') eng.push({ at, k: 'hat', vel: v, open: e.n === 1 }); else if (e.id === 'perc') eng.push({ at, k: 'perc', vel: v, n: e.n | 0 });
    else if (e.id === 'acid') { id++; eng.push({ at, k: 'acidOn', note: e.note, acc: !!e.acc, slide: !!e.slideIn, id, vel: e.vel, p: { cutoff: 314 * Math.pow(2394 / 314, fx.cut), res: fx.res * 100, envMod: 55, decay: 200 * Math.pow(10, .35) } });
      eng.push({ at: Math.round((when + e.dur * sd) * SR), k: 'acidOff', id }); }
    else eng.push({ at, k: 'lead', note: e.note, vel: v, dur: e.dur * sd });
  }
}
const n = Math.round((steps * sd + 1.5) * SR), a = new Float64Array(n), b = new Float64Array(n); eng.render(a, b, n);
let pk = 0; const y = new Float64Array(n); for (let i = 0; i < n; i++) { y[i] = Math.tanh(1.8 * 0.8 * a[i]); pk = Math.max(pk, Math.abs(y[i])); }
const g = pk > 0 ? Math.pow(10, -1 / 20) / pk : 1, buf = Buffer.alloc(44 + n * 2);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, y[i] * g)) * 32767), 44 + i * 2);
fs.writeFileSync(out, buf); console.log(out, (n / SR).toFixed(1) + ' s,', S.bpm, 'BPM, style', S.style, ', graine', S.seed);
