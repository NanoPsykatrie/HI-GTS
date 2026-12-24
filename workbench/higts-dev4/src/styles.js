/* ---------- Moteurs de style v2 : ACIDCORE et TRIBE (modules séparés) ----------
   Chaque moteur est un objet enregistré avec registerEngine(clé, moteur) :
     layout : longueurs de pistes imposées au changement de style (sauf pistes verrouillées)
     char   : valeurs initiales des macros  S.char = { stab, vari, cplx, chaos }  (0..1)
     evo    : réglages d'évolution initiaux (bars, amt, ret, layers)
     <id>   : générateur d'une piste (S, t, r) -> steps[] ; une piste non définie retombe sur genLegacy (v1)
   Les moteurs « acid » et « hardtek » ne sont pas encore séparés : ils utilisent toujours genLegacy.
   Toute hypothèse musicale ci-dessous est un POINT DE DÉPART à corriger par l'utilisateur (voir docs/12). */
/* L'objet X est évalué HORS de la fonction (sinon les noms déstructurés ci-dessous masqueraient les globaux : TDZ). */
(function (X) {
  const { blank, rint, pick, clamp, registerEngine } = X;

  const mk = n => blank(n);
  const put = (s, i, v, x) => { if (i >= 0 && i < s.length) Object.assign(s[i], { on: 1, v: clamp(Math.round(v), 30, 127) }, x || {}); };
  /* Composition additive : découpe n pas en groupes de tailles tirées dans `sizes` (rythmes « 3+3+2 »). */
  function comp(r, n, sizes) {
    const out = []; let left = n;
    while (left > 0) {
      const ok = sizes.filter(z => z <= left);
      if (!ok.length) { out[out.length - 1] += left; break; }
      const z = pick(r, ok); out.push(z); left -= z;
    }
    return out;
  }
  const starts = c => { let p = 0; return c.map(z => { const s = p; p += z; return s; }); };
  const T332 = [3, 3, 2, 3, 3, 2];                       // tresillo doublé : 16 pas
  const S332 = starts(T332);                              // [0,3,6,8,11,14]

  /* =========================== ACIDCORE ===========================
     Hypothèses : 4/4 martelé, hat ouvert sur les contretemps, ligne 303 quasi continue sur 2 mesures
     (appel / réponse), répétition obsessionnelle d'une cellule de 4 ou 8 pas, accents sur un gabarit
     syncopé, quelques notes de TENSION (b2, b5) et une RÉSOLUTION vers la tonique en fin de phrase. */
  const ACC = [[0, 3, 6, 10, 12], [0, 4, 8, 12], [0, 3, 7, 10, 13], [0, 2, 6, 8, 11, 14]];
  const TENSION = [1, 4, 6], STABLE = [2, 3, 5, 7];       // degrés de « Acidcore (phrygien + b5) »
  const ACIDCORE = {
    char: { stab: .8, vari: .35, cplx: .55, chaos: .15 },
    layout: { acid: 32, lead: 32, perc: 16 },
    evo: { bars: 2, amt: .12, ret: 8, layers: 0 },
    kick(S, t, r) {
      const c = S.char, n = t.len, s = mk(n);
      for (let i = 0; i < n; i++) {
        const q = i % 16;
        if (q % 4 === 0) put(s, i, 118);
        else if (q >= 14 && r() < .1 + .35 * c.vari) put(s, i, 92);               // double-kick de fin de mesure
        else if (q === 10 && r() < c.chaos * .4) put(s, i, 84);
      }
      return s;
    },
    clap(S, t, r) {
      const c = S.char, n = t.len, s = mk(n);
      for (let i = 0; i < n; i++) {
        const q = i % 16;
        if (q % 8 === 4) put(s, i, 106);
        else if (q >= 13 && r() < c.cplx * .5) put(s, i, 66 + (q - 12) * 10);     // roulement de clap vers la mesure suivante
        else if (q === 7 && r() < c.chaos * .3) put(s, i, 60, { p: 80 });
      }
      return s;
    },
    hat(S, t, r) {
      const d = t.dens / 100, n = t.len, s = mk(n);
      for (let i = 0; i < n; i++) {
        const q = i % 16;
        if (q % 4 === 2) put(s, i, 100, { n: 1 });                                  // hat ouvert sur chaque contretemps de croche
        else if (q % 2 === 1 && r() < .55 + .4 * d) put(s, i, q % 4 === 1 ? 64 : 78);
      }
      return s;
    },
    acid(S, t, r) {
      const c = S.char, n = t.len, d = t.dens / 100, s = mk(n), bars = Math.max(1, Math.ceil(n / 16));
      const pool = () => r() < .5 ? 0 : (r() < .15 + .5 * c.cplx ? pick(r, TENSION) : pick(r, STABLE));
      const cl = r() < .3 + .4 * c.cplx ? 8 : 4;                                   // cellule obsessionnelle
      const cell = Array.from({ length: cl }, (_, j) => j === 0 ? 0 : pool());
      const accT = ACC[Math.floor(r() * ACC.length)];
      const bar0 = mk(16);
      for (let i = 0; i < 16; i++) {
        const isAcc = accT.includes(i), pRest = (1 - d) * (i % 2 ? 1 : .3);
        if (i === 0 || isAcc || r() >= pRest)
          Object.assign(bar0[i], { on: 1, n: cell[i % cl], o: (i % 4 === 3 && r() < .1 + .25 * c.vari) ? 1 : 0, a: isAcc ? 1 : 0, v: isAcc ? 100 : 92 + rint(r, -4, 4) });
      }
      const nSl = 1 + Math.round(c.cplx * 2), cand = [2, 5, 7, 9, 11, 13];
      for (let k = 0; k < nSl; k++) { const i = pick(r, cand); if (bar0[i].on && bar0[i - 1].on && bar0[i].n !== bar0[i - 1].n) bar0[i].s = 1; }
      const core = [];
      for (let b = 0; b < bars; b++) {
        const bar = bar0.map(x => ({ ...x }));
        if (b > 0) for (let i = 1; i < 12; i++) {                                  // appel : mesure 1 recopiée, plus ou moins fidèlement
          if (r() >= c.stab && bar[i].on) { if (r() < .6) bar[i].n = pool(); else if (i + 1 < 12 && bar[i].a && !bar[i + 1].a && bar[i + 1].on) { bar[i].a = 0; bar[i + 1].a = 1; } }
        }
        if (b === bars - 1) {                                                      // RÉSOLUTION : tension, approche par b2, tonique accentuée en slide
          Object.assign(bar[12], { on: 1, n: pick(r, TENSION), a: 1, s: 0, o: 0, v: 100 });
          Object.assign(bar[13], { on: 1, n: pick(r, TENSION), a: 0, s: 0, o: 0, v: 94 });
          Object.assign(bar[14], { on: 1, n: 1, a: 0, s: 0, o: 0, v: 94 });
          Object.assign(bar[15], { on: 1, n: 0, a: 1, s: 1, o: 0, v: 104 });
        } else {                                                                   // phrase ouverte : la tension reste suspendue
          Object.assign(bar[12], { on: 1, n: 0, a: 0, s: 0, o: 0, v: 94 });
          Object.assign(bar[13], { on: 1, n: pick(r, STABLE), a: 0, s: 0, o: 0, v: 92 });
          Object.assign(bar[14], { on: 1, n: 4, a: 1, s: 0, o: 0, v: 100 });
          Object.assign(bar[15], { on: 1, n: pick(r, [1, 4, 7]), a: 0, s: 1, o: 0, v: 96 });
        }
        for (let i = 0; i < 16 && b * 16 + i < n; i++) s[b * 16 + i] = bar[i];
        for (let j = 0; j < cl; j++) if (b * 16 + j < n) core.push(b * 16 + j);
        accT.forEach(i => { if (b * 16 + i < n) core.push(b * 16 + i); });
      }
      t.core = [...new Set(core)];
      return s;
    }
  };

  /* ============================ TRIBE ============================
     Hypothèses : le groove naît des percussions en rythmes additifs asymétriques (3+3+2…) joués sur des
     cycles de longueurs différentes (16 / 24 / 20 pas : le motif complet ne revient qu'au bout de 15 mesures),
     kick brisé, shaker continu accentué par groupes, basse profonde et rare, stabs hypnotiques ;
     l'évolution passe par l'entrée et la sortie de COUCHES plus que par la modification des notes. */
  const TRIBE = {
    char: { stab: .7, vari: .4, cplx: .6, chaos: .2 },
    layout: { perc: 24, lead: 20, acid: 16 },
    evo: { bars: 4, amt: .2, ret: 16, layers: 1 },
    kick(S, t, r) {
      const c = S.char, n = t.len, s = mk(n);
      for (let i = 0; i < n; i++) {
        const q = i % 16;
        if (q === 0 || q === 8) put(s, i, 118);
        else if ([3, 6, 11, 14].includes(q) && r() < .25 + .45 * c.cplx) put(s, i, 96 + rint(r, -6, 6));
        else if ((q === 7 || q === 15) && r() < c.chaos * .4) put(s, i, 80, { p: 85 });
      }
      t.core = [0, 8].filter(i => i < n);
      return s;
    },
    clap(S, t, r) {
      const c = S.char, n = t.len, s = mk(n), on4 = r() < .55;
      for (let i = 0; i < n; i++) {
        const q = i % 16;
        if (q === 12) put(s, i, 100);
        else if (q === 4 && on4) put(s, i, 92);
        else if ((q === 6 || q === 11) && r() < c.cplx * .2) put(s, i, 70, { p: 70 });
      }
      return s;
    },
    hat(S, t, r) {
      const d = t.dens / 100, n = t.len, s = mk(n), acc = new Set(S332);
      for (let i = 0; i < n; i++) {
        const q = i % 16;
        if (q === 14 && r() < .6) put(s, i, 92, { n: 1 });                         // hat ouvert juste avant la mesure suivante
        else if (acc.has(q)) put(s, i, 92);                                         // accent sur chaque début de groupe 3+3+2
        else if (r() < .5 + .45 * d) put(s, i, 58 + rint(r, 0, 12));
      }
      t.core = S332.filter(i => i < n);
      return s;
    },
    perc(S, t, r) {
      const c = S.char, n = t.len, s = mk(n);
      const A = comp(r, n, [3, 3, 3, 2, 4]), sA = starts(A);
      sA.forEach((p, k) => put(s, p, 100 + rint(r, -6, 6), { n: 2 }));             // tom grave sur chaque début de groupe
      sA.forEach((p, k) => { if (A[k] >= 3 && r() < .35 + .4 * c.cplx) { const q = p + A[k] - 1; if (!s[q].on) put(s, q, 76 + rint(r, -6, 6), { n: 3 }); } });   // levée vers le groupe suivant
      const C = comp(r, n, [2, 3, 5]), rot = rint(r, 0, n - 1);                     // 2e cycle indépendant, décalé : contre-rythme
      starts(C).forEach(p => { const q = (p + rot) % n; if (!s[q].on) put(s, q, 64 + rint(r, 0, 10), { n: 0, p: c.chaos > .4 ? 80 : 100 }); });
      for (let i = 0; i < n; i++) if (!s[i].on && r() < c.chaos * .12) put(s, i, 54, { n: 1, p: 70 });
      t.core = sA;
      return s;
    },
    acid(S, t, r) {                                                                 // basse profonde, rare, calée sur les groupes 3+3+2
      const c = S.char, d = t.dens / 100, n = t.len, s = mk(n), core = [];
      S332.forEach((p, k) => {
        if (p >= n) return;
        if (p === 0 || r() < .5 + .5 * d) {
          const deg = p === 0 ? 0 : (r() < .6 ? 0 : pick(r, [2, 3, 4]));
          put(s, p, 98 + rint(r, -4, 4), { n: deg, o: deg === 0 && r() < .35 ? -1 : 0, l: T332[k], a: p === 0 || r() < .2 * c.vari ? 1 : 0, s: (p > 0 && r() < .1 + .15 * c.vari) ? 1 : 0 });
          core.push(p);
        }
      });
      t.core = core;
      return s;
    },
    lead(S, t, r) {                                                                 // stabs hypnotiques sur un cycle de 20 pas
      const c = S.char, d = t.dens / 100, n = t.len, s = mk(n), core = [];
      const G = comp(r, n, [3, 4, 5]);
      starts(G).forEach((p, k) => {
        if (k === 0 || r() < .3 + d) {
          put(s, p, 86 + rint(r, -6, 8), { n: pick(r, [0, 2, 4, 7]), o: r() < .5 ? 1 : 0, l: pick(r, [2, 3]), a: r() < .1 ? 1 : 0, p: c.chaos > .4 ? 80 : 100 });
          if (k === 0) core.push(p);
        }
      });
      t.core = core;
      return s;
    }
  };

  registerEngine('core', ACIDCORE);
  registerEngine('tribe', TRIBE);
})((typeof module !== 'undefined') ? require('./engine.js') : { blank, rint, pick, clamp, registerEngine });
