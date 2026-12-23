/* GTS V3 — grammaire HARDTEK, tranche 1 : section rythmique coordonnée KICK / CLAP / HAT.
   Toutes les hypothèses musicales ci-dessous sont des POINTS DE DÉPART à corriger à l'oreille (voir docs/20) :
   - kick : 4 temps toujours présents (ancres 0,4,8,12) + cellules de « roll » hors ancre devant le temps suivant, budget borné par l'énergie ;
   - clap : contretemps 4 et 12 (backbeat) + remplissage de fin de phrase (4 derniers pas) + fantômes rares ;
   - hat  : croches en contretemps (2,6,10,14, hat ouvert n:1) + double-croches fermées qui ÉVITENT le kick.
   Phrase = 32 pas (2 mesures). Perc / acid / lead restent générés par V2 (polymétrie et phasing de V2 conservés).
   Tirages aléatoires : un tirage est TOUJOURS consommé à la même place, que la pondération des relations soit nulle ou non
   (la force des relations change le résultat de façon continue, et force 0 ≡ génération indépendante). */
(function (V, U) {
  const { blank, clamp, rint } = V;
  const BAR = 16;
  const step = (s, i, v, x) => { Object.assign(s[i], { on: 1, v: clamp(Math.round(v), 30, 127) }, x || {}); };

  /* Cellules de roll : décalages (en pas) après un temps, dans la fenêtre 1..3. */
  const CELLS = [
    { id: 'pickup', at: [3], v: [92], w: 3 },
    { id: 'off8', at: [2], v: [84], w: 1.5 },
    { id: 'pair', at: [2, 3], v: [86, 94], w: 1.5 },
    { id: 'roll3', at: [1, 2, 3], v: [78, 86, 96], w: 0.6 },
    { id: 'skip', at: [1, 3], v: [76, 92], w: 0.6 },
  ];

  function kick(dna, P, r, w) {
    const n = P.len, s = blank(n), e = dna.energy, sy = dna.sync, d = P.dens;
    const bars = n / BAR, phraseEnd = n - 4;
    const budget = Math.round(n * .22 * (.5 + e));
    let used = 0;
    for (let b = 0; b < bars; b++) for (let k = 0; k < 4; k++) {
      const pos = b * BAR + k * 4;
      step(s, pos, (k === 0 ? 118 : 110) + rint(r, -3, 4));
      const lastBeat = pos + 4 >= phraseEnd && b === bars - 1 && k === 3;
      const pCell = clamp((.12 + .5 * d) * (.4 + .9 * e) * (lastBeat ? 1.8 : 1), 0, .9);
      const u = r(), uc = r(), ucs = r(), vj = r();                      // quatre tirages consommés dans tous les cas
      if (u >= pCell || used >= budget) continue;
      const ws = CELLS.map(c => c.w * (c.at.length > 1 ? .6 + sy : 1));
      let tot = ws.reduce((a, x) => a + x, 0), acc = 0, ci = 0;
      for (; ci < ws.length - 1; ci++) { acc += ws[ci]; if (uc * tot < acc) break; }
      const c = CELLS[ci];
      c.at.forEach((o, j) => {
        const i = pos + o; if (i >= n || s[i].on) return;
        const wi = w ? w[i] : 1;
        if (ucs < clamp(wi, 0, 1)) { step(s, i, c.v[j] + Math.round((vj - .5) * 8)); used++; }
      });
    }
    return s;
  }
  function clap(dna, P, r, w) {
    const n = P.len, s = blank(n), e = dna.energy, d = P.dens, bars = n / BAR;
    for (let b = 0; b < bars; b++) for (const q of [4, 12]) step(s, b * BAR + q, 106 + rint(r, 0, 8));
    for (let i = 0; i < n; i++) {
      const u = r(), vv = r();
      if (s[i].on) continue;
      const inFill = i >= n - 4;
      const p = (inFill ? dna.fill * (.25 + .5 * e) : d * .05 * (.5 + e)) * (w ? w[i] : 1);
      if (u < clamp(p, 0, 1)) step(s, i, inFill ? 70 + Math.floor(vv * 26) : 58 + Math.floor(vv * 10));
    }
    return s;
  }
  function hat(dna, P, r, w) {
    const n = P.len, s = blank(n), sy = dna.sync, e = dna.energy, d = P.dens;
    for (let i = 0; i < n; i++) {
      const b = i % 4, u = r(), vv = r(), wi = w ? w[i] : 1;
      if (b === 2) { if (u < clamp(.92 * wi, 0, 1)) step(s, i, 96 + Math.floor(vv * 9), { n: 1 }); }
      else if (b % 2) { if (u < clamp(d * (.5 + .8 * sy) * wi, 0, 1)) step(s, i, 66 + Math.floor(vv * 25)); }
      else if (u < clamp(d * .12 * (1.2 - e) * wi, 0, 1)) step(s, i, 52 + Math.floor(vv * 9));
    }
    return s;
  }

  GTS3.registerGrammar({
    id: 'hardtek', label: 'Hardtek (V3, tranche rythmique)', bar: BAR, phrase: 32,
    roles: ['kick', 'clap', 'hat'],
    len: { kick: 32, clap: 32, hat: 32 },
    positions: {
      beat: [0, 4, 8, 12], backbeat: [4, 12], offbeat8: [2, 6, 10, 14],
      offbeat: [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15], pickup: [3, 7, 11, 15],
    },
    anchors: { kick: [0, 4, 8, 12], clap: [4, 12] },
    relations: [
      { from: 'kick', to: 'clap', type: 'follow', scope: 'backbeat', strength: .9 },
      { from: 'kick', to: 'clap', type: 'avoid', scope: 'offbeat', strength: .8 },
      { from: 'kick', to: 'hat', type: 'avoid', scope: 'all', strength: .7 },
      { from: 'clap', to: 'hat', type: 'avoid', scope: 'all', strength: .4 },
    ],
    preset: { energy: .6, sync: .5, fill: .5 },
    generate: { kick, clap, hat },
  });
})(GTS3.v2, GTS3.util);
