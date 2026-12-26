'use strict';
/* Faux AudioContext à GRAPHE : chaque nœud connaît ses sorties ; permet de prouver une topologie (chemins, nœuds partagés,
   déconnexions). C'est une preuve de CONTRAT de routage uniquement : aucun signal, aucune qualité sonore. */
function createFakeAudio(opts) {
  opts = opts || {};
  let id = 0;
  const all = [];
  const param = v => ({ value: v, events: [], setValueAtTime(x, t) { this.value = x; this.events.push(['set', x, t]); }, linearRampToValueAtTime(x) { this.value = x; }, exponentialRampToValueAtTime(x) { this.value = x; }, setTargetAtTime(x, t) { this.value = x; this.events.push(['target', x, t]); }, cancelScheduledValues() {} });
  function node(kind, extra) {
    const n = Object.assign({ id: ++id, kind, out: new Set(), disconnected: 0, started: false, stopped: false,
      connect(d) { this.out.add(d); return d; },
      disconnect() { this.out.clear(); this.disconnected++; },
      start() { this.started = true; }, stop(t) { this.stopped = true; this.stopAt = t; } }, extra);
    all.push(n); return n;
  }
  const ac = { currentTime: 0, sampleRate: 44100, destination: node('destination'), nodes: all,
    count: k => all.filter(n => n.kind === k).length,
    createGain() { return node('gain', { gain: param(1) }); },
    createOscillator() { return node('osc', { frequency: param(440), type: '' }); },
    createBiquadFilter() { return node('filter', { frequency: param(350), Q: param(1), type: '' }); },
    createBufferSource() { return node('source', { loop: false, buffer: null }); },
    createBuffer(ch, len) { const d = new Float32Array(len); ac.buffers = (ac.buffers || 0) + 1; return { getChannelData() { return d; } }; }
  };
  if (!opts.noPanner) ac.createStereoPanner = function () { return node('panner', { pan: param(0) }); };
  /* nœuds atteignables depuis `from` sans traverser `stop` (stop exclu, non visité). */
  ac.reach = (from, stop) => {
    const seen = new Set(), q = [from];
    while (q.length) { const n = q.pop(); if (seen.has(n) || n === stop) continue; seen.add(n); n.out.forEach(x => q.push(x)); }
    return seen;
  };
  return ac;
}
module.exports = { createFakeAudio };
