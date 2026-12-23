#!/usr/bin/env node
'use strict';
/* Statistiques empiriques du générateur : `node tools/stats.js [nombre_de_seeds=400]`
   Pour chaque style, génère N projets (seeds 1..N, réglages par défaut du style) et mesure ce que le code produit
   réellement (et pas seulement ce que les constantes laissent prévoir). Sert de base d'audit et de non-régression. */
const E = require('../src/engine.js');
const N = +process.argv[2] || 400, pct = (a, b) => b ? (100 * a / b).toFixed(1) + ' %' : '-';
const NN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], nm = m => NN[m % 12] + (Math.floor(m / 12) - 1);
const out = [];
for (const key of Object.keys(E.STYLES)) {
  const st = E.STYLES[key], on = {}, len = {};
  let acidOn = 0, acc = 0, sld = 0, lo = 999, hi = -1, llo = 999, lhi = -1, sl2 = 0, sameSl = 0, oct = { '-1': 0, 0: 0, 1: 0 }, rep = 0, pairs = 0;
  for (let seed = 1; seed <= N; seed++) {
    const S = E.newState(); S.seed = seed; E.applyStyle(S, key); E.generateAll(S);
    S.tracks.forEach(t => { on[t.id] = (on[t.id] || 0) + t.steps.filter(s => s.on).length; len[t.id] = t.len; });
    const a = E.tr(S, 'acid'); a.steps.forEach(s => { if (s.on) { acidOn++; acc += s.a; sld += s.s; oct[s.o]++; } });
    const ev = E.renderEvents(S, 1, false).filter(e => e.id === 'acid').sort((x, y) => x.t - y.t);
    ev.forEach((e, i) => { lo = Math.min(lo, e.note); hi = Math.max(hi, e.note);
      const nx = ev[i + 1]; if (nx && Math.abs(nx.t - e.t - 1) < .3) { pairs++; if (nx.note === e.note) rep++; if (e.dur > 1) { sl2++; if (nx.note === e.note) sameSl++; } } });
    E.renderEvents(S, 2, false).filter(e => e.id === 'lead').forEach(e => { llo = Math.min(llo, e.note); lhi = Math.max(lhi, e.note); });
  }
  out.push(`## ${st.label}  (${st.bpm} BPM, ${st.scale}, kick « ${st.kick} », motif ${st.motif}, accent ${st.acc}, slide ${st.sl})`,
    '| piste | longueur | frappes/notes par cycle (moyenne sur ' + N + ' seeds) |', '|---|---|---|',
    ...['kick', 'clap', 'hat', 'perc', 'acid', 'lead'].map(id => `| ${id} | ${len[id]} | ${(on[id] / N).toFixed(2)} (${pct(on[id], N * len[id])} des pas) |`),
    '', `- acid : accent sur ${pct(acc, acidOn)} des notes ; slide sur ${pct(sld, acidOn)} ; octave −1 : ${pct(oct['-1'], acidOn)}, 0 : ${pct(oct[0], acidOn)}, +1 : ${pct(oct[1], acidOn)}`,
    `- ambitus acid exporté : ${lo}..${hi} (${nm(lo)}..${nm(hi)}) ; ambitus lead : ${llo}..${lhi} (${nm(llo)}..${nm(lhi)})`,
    `- notes acid consécutives de même hauteur : ${pct(rep, pairs)} ; parmi les notes allongées pour un slide, suivies de la MÊME hauteur : ${pct(sameSl, sl2)} (risque de coupure du 2e note-on par le note-off du 1er)`, '');
}
console.log(out.join('\n'));
