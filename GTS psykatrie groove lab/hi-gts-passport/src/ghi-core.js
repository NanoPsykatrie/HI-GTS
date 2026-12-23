/* =====================================================================
   HI-GTS — GHI Noyau Pur (Géométrie Harmonique Intelligente)
   Extrait et nettoyé depuis HIGTS-V3.1.0-dev.1-ghi.html
   Aucun DOM, aucun audio, aucun MIDI. Fonction pure.
   Encodage : UTF-8 sans BOM
   ===================================================================== */

'use strict';

/* =====================================================================
   GÉOMÉTRIE HARMONIQUE (Tonnetz, P/L/R, Tore)
   ===================================================================== */

const mod = (x, n = 12) => ((x % n) + n) % n;
const NAMES = ['do', 'do♯', 'ré', 'ré♯', 'mi', 'fa', 'fa♯', 'sol', 'sol♯', 'la', 'la♯', 'si'];
const clock = p => p === 0 ? 12 : p;
const gcd = (a, b) => b ? gcd(b, a % b) : a;

/* Gammes supportées par le GHI */
const GHI_SCALES = {
  majeure: [0, 2, 4, 5, 7, 9, 11],
  mineure: [0, 2, 3, 5, 7, 8, 10],
  dorien: [0, 2, 3, 5, 7, 9, 10],
  phrygien: [0, 1, 3, 5, 7, 8, 10],
  lydien: [0, 2, 4, 6, 7, 9, 11],
  mixolydien: [0, 2, 4, 5, 7, 9, 10],
  locrien: [0, 1, 3, 5, 6, 8, 10],
  'mineure harm.': [0, 2, 3, 5, 7, 8, 11],
  'phrygien dom.': [0, 1, 4, 5, 7, 8, 10],
  'tons entiers': [0, 2, 4, 6, 8, 10],
  diminuée: [0, 2, 3, 5, 6, 8, 9, 11],
  'pentat. mineure': [0, 3, 5, 7, 10],
  chromatique: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  acidcore: [0, 1, 3, 5, 6, 7, 8, 10]
};

const cycle = k => {
  const n = 12 / gcd(12, mod(k) || 12);
  const o = [];
  for (let i = 0; i < n; i++) o.push(mod(i * k));
  return o;
};

const triad = (r, q) => q === 'M' ? [mod(r), mod(r + 4), mod(r + 7)] : [mod(r), mod(r + 3), mod(r + 7)];

const PLR = {
  P: (r, q) => [r, q === 'M' ? 'm' : 'M'],
  L: (r, q) => q === 'M' ? [mod(r + 4), 'm'] : [mod(r + 8), 'M'],
  R: (r, q) => q === 'M' ? [mod(r + 9), 'm'] : [mod(r + 3), 'M']
};

const mirrorSet = (s, n) => s.map(p => mod(n - p));
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const scaleSet = (r, name) => GHI_SCALES[own(GHI_SCALES, name) ? name : 'majeure'].map(i => mod(r + i));
const relative = (r, name) => name === 'majeure' ? [mod(r + 9), 'mineure'] : name === 'mineure' ? [mod(r + 3), 'majeure'] : [r, name];

const f5 = p => mod(7 * p);
const fdist = (a, b) => {
  const d = mod(f5(b) - f5(a));
  return Math.min(d, 12 - d);
};

const tkey = (r, q) => q + r;
function tdist(a, b) {
  const A = tkey(...a);
  const B = tkey(...b);
  if (A === B) return 0;
  const seen = { [A]: 0 };
  let fr = [a];
  while (fr.length) {
    const nx = [];
    for (const t of fr) {
      for (const m of 'PLR') {
        const u = PLR[m](...t);
        const k = tkey(...u);
        if (!(k in seen)) {
          seen[k] = seen[tkey(...t)] + 1;
          if (k === B) return seen[k];
          nx.push(u);
        }
      }
    }
    fr = nx;
  }
  return -1;
}

const torus = p => {
  const a = f5(p);
  return { u: (a / 4) % 1, v: a / 12 };
}

/* Générateur déterministe (Mulberry32) */
const rng = s => () => {
  s = (s + 0x6D2B79F5) | 0;
  let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

const pick = (r, items) => {
  let tot = 0;
  for (const i of items) tot += i[1];
  let x = r() * tot;
  for (const i of items) {
    x -= i[1];
    if (x <= 0) return i[0];
  }
  return items[0][0];
};

/* =====================================================================
   PROGRESSION HARMONIQUE (mémoïsée, pure)
   ===================================================================== */

const MEMO = new Map();
const MINQ = /mineure|phrygien|dorien|locrien|harm|acidcore/;

function prog(P, seed, bar) {
  const key = JSON.stringify([P, seed]);
  let a = MEMO.get(key);
  const an = P.anchor;
  if (!a) {
    if (MEMO.size > 24) MEMO.clear();
    const c0 = an ? an.chord : [P.root, MINQ.test(P.scale) ? 'm' : 'M'];
    a = [{ root: an ? an.root : P.root, scale: an ? an.scale : P.scale, chord: c0, home: an ? an.home : c0, ev: an ? 'ancré' : 'init' }];
    MEMO.set(key, a);
  }
  const bpc = P.bpc || 1;
  const b0 = an ? an.bar : 0;
  while (a.length <= bar) {
    const i = a.length;
    const prev = a[i - 1];
    if (i <= b0 || (i - b0) % bpc) {
      a.push(prev);
      continue;
    }
    const n = nextRegion(prev, P.beh, rng(seed * 7919 + i * 104729), P.en);
    n.home = prev.home;
    a.push(n);
  }
  return a;
}

function context(P, seed, bar) {
  const a = prog(P, seed, bar + 1);
  const c = a[bar];
  const n = a[bar + 1];
  return {
    root: c.root,
    scale: c.scale,
    chord: c.chord,
    ev: c.ev,
    home: c.home,
    scaleSet: scaleSet(c.root, c.scale),
    chordSet: triad(...c.chord),
    next: triad(...n.chord),
    nextChord: n.chord,
    beh: P.beh,
    en: P.en,
    dist: tdist(c.home, c.chord),
    fifths: fdist(c.home[0], c.root)
  };
}

/* =====================================================================
   RESOLVE — Re-harmonisation d'une note individuelle
   ===================================================================== */

function resolve(ctx, q) {
  let best = q.pitch;
  let bc = 1e9;
  const pos = q.tick % 16;
  const strong = q.strong || q.accent;
  const beh = ctx.beh;
  const en = ctx.en;
  const col = beh === 'TENSION' || beh === 'EXPLORE';

  for (let m = q.pitch - 6; m <= q.pitch + 6; m++) {
    if (m < 0 || m > 127) continue;
    const pc = mod(m);
    const inC = ctx.chordSet.includes(pc);
    const inS = ctx.scaleSet.includes(pc);
    let c = Math.abs(m - q.pitch) * 0.9;

    if (strong) c += inC ? -0.8 : 2.2;
    if (!inS) c += col ? 3.4 - 2.6 * en * q.rnd('t', m) : 6;
    if (pos >= 13) {
      if (ctx.next.includes(pc)) c -= 1.1;
      if (beh === 'TENSION' && pc === mod(ctx.nextChord[0] - 1)) c -= 0.9;
    }
    if (pos <= 1 && inC) c -= 0.5;
    c += 0.35 * q.rnd('j', m);
    if (c < bc) {
      bc = c;
      best = m;
    }
  }

  return best;
}

/* =====================================================================
   nextRegion — Choix de l'accord suivant selon le comportement
   ===================================================================== */

function nextRegion(st, beh, r, en) {
  let { root, scale, chord } = st;
  let ev = '';
  const home = st.home || st.chord;

  if (beh === 'STABLE') {
    const deg = pick(r, [[0, 4], [5, 2], [7, 2], [9, 1]]);
    chord = [mod(root + deg), (MINQ.test(scale) || (scale === 'majeure' && deg === 9)) ? 'm' : 'M'];
    ev = 'degré ' + deg;
  } else if (beh === 'TENSION') {
    const cs = [
      [root, MINQ.test(scale) ? 'm' : 'M'],
      [mod(root + 7), 'M'],
      [mod(root + 6), 'm'],
      [mod(root + 1), 'M']
    ];
    chord = pick(r, near(cs, c => tdist(home, c), 0.5 + 3 * en));
    ev = 'tension d=' + tdist(home, chord);
  } else if (beh === 'TRANSFORM') {
    const m = pick(r, near(['P', 'L', 'R'], m => tdist(home, PLR[m](...chord)), 1 + 3 * en));
    chord = PLR[m](...chord);
    ev = m + ' d=' + tdist(home, chord);
    root = chord[0];
    scale = chord[1] === 'M' ? 'majeure' : 'mineure';
  } else {
    /* EXPLORE */
    const mv = pick(r,
      near(
        [['f+', mod(root + 7)], ['f-', mod(root + 5)], ['f2', mod(root + 2)], ['mir', root], ['exo', root]],
        c => fdist(home[0], c[1]),
        1 + 4 * en
      ).map(([c, w]) => [c[0], w * (c[0] === 'mir' ? 1 + en : c[0] === 'exo' ? 0.05 + 0.8 * en : 1)])
    );
    ev = mv;
    if (mv === 'f+') root = mod(root + 7);
    else if (mv === 'f-') root = mod(root + 5);
    else if (mv === 'f2') root = mod(root + 2);
    else if (mv === 'mir') {
      [root, scale] = relative(root, scale === 'majeure' || scale === 'mineure' ? scale : 'majeure');
    } else {
      scale = pick(r, [['phrygien dom.', 1], ['tons entiers', 1], ['diminuée', 1], ['lydien', 1], ['dorien', 1]]);
    }
    chord = [root, MINQ.test(scale) ? 'm' : 'M'];
    ev += ' qd=' + fdist(home[0], root);
  }

  return { root, scale, chord, ev, home };
}

/* Pondération par distance */
const near = (cs, f, tgt) => cs.map(c => [c, 1 / (1 + Math.pow(f(c) - tgt, 2))]);

/* bar() — Génération d'une mesure complète (16 pas) */
function bar(st, beh, r, en, steps = 16) {
  const nx = nextRegion(st, beh, r, en);
  const sc = scaleSet(nx.root, nx.scale);
  const ch = triad(...nx.chord);
  const out = [];
  const tens = [mod(nx.root + 6), mod(nx.root + 1), mod(nx.root + 11)];
  let last = 40 + nx.root % 12;
  if (last > 52) last -= 12;

  for (let i = 0; i < steps; i++) {
    const strong = i % 4 === 0;
    const on = strong || r() < 0.35 + 0.55 * en;
    if (!on) {
      out.push({ on: false });
      continue;
    }
    const items = [];
    for (let m = 34; m <= 55; m++) {
      const p = mod(m);
      let w = 0;
      if (ch.includes(p)) w = 3;
      else if (sc.includes(p)) w = 1.5;
      else if (beh === 'TENSION' || beh === 'EXPLORE') w = (tens.includes(p) ? 0.9 : 0.3) * (0.3 + en);
      if (!w) continue;
      w *= 1 / (1 + Math.abs(m - last) / 4);
      items.push([m, w]);
    }
    const m = pick(r, items);
    out.push({
      on: true,
      note: m,
      pc: mod(m),
      acc: strong ? r() < 0.55 : r() < 0.15,
      slide: Math.abs(m - last) <= 2 && r() < 0.35,
      out: !sc.includes(mod(m)) && !ch.includes(mod(m))
    });
    last = m;
  }

  return { ...nx, steps: out, scaleSet: sc, chordSet: ch };
}

function selfTest() {
  const T = [];
  const t = (n, c) => T.push([n, !!c]);

  t('12 classes → 12 positions de tore distinctes', new Set([...Array(12).keys()].map(p => { const q = torus(p); return q.u.toFixed(3) + ',' + q.v.toFixed(3); })).size === 12);
  t('cycle 5 (quartes) = cycle 7 (quintes) parcouru à l\'envers', JSON.stringify(cycle(5)) === JSON.stringify([0, ...cycle(7).slice(1).reverse()]));
  t('cycles : 1→12 notes, 2→6, 3→4, 4→3, 6→2', [1, 2, 3, 4, 6].map(k => cycle(k).length).join() === '12,6,4,3,2');
  t('mi majeur (4,8,11) et do♯ mineur (1,4,8) liés par R', (() => { const r = PLR.R(4, 'M'); return r[0] === 1 && r[1] === 'm'; })());
  t('mi majeur et do♯ mineur : mêmes 7 notes (relative)', (() => { const a = scaleSet(4, 'majeure').sort((x, y) => x - y); const [r, n] = relative(4, 'majeure'); const b = scaleSet(r, n).sort((x, y) => x - y); return a.join() === b.join(); })());
  t('P, L, R sont des involutions (24 triades)', [...Array(12).keys()].every(r => ['M', 'm'].every(q => 'PLR'.split('').every(m => { const u = PLR[m](r, q); const v = PLR[m](...u); return v[0] === r && v[1] === q; }))));
  t('miroir d\'ensemble : involution et do majeur → do mineur (axe 7)', mirrorSet(mirrorSet([0, 4, 7], 7), 7).join() === '0,4,7' && mirrorSet([0, 4, 7], 7).sort((a, b) => a - b).join() === '0,3,7');
  t('Tonnetz : diamètre du graphe des 24 triades = 5, do M→do m = 1', (() => { let mx = 0; for (let r = 0; r < 12; r++) for (const q of 'Mm') for (let r2 = 0; r2 < 12; r2++) for (const q2 of 'Mm') mx = Math.max(mx, tdist([r, q], [r2, q2])); return mx === 5 && tdist([0, 'M'], [0, 'm']) === 1; })());
  t('distance de quintes do→sol = 1, do→fa♯ = 6', fdist(0, 7) === 1 && fdist(0, 6) === 6);
  t('tierce majeure = déplacement pur le long du tube (u constant)', [...Array(12).keys()].every(p => Math.abs(torus(p).u - torus(mod(p + 4)).u) < 1e-9));

  const r = rng(1);
  let okS = true, okT = true;
  for (let k = 0; k < 200; k++) {
    const b = bar({ root: mod(k), scale: 'mineure', chord: [0, 'm'] }, 'STABLE', r, 0.6);
    for (const s of b.steps) if (s.on && s.out) okS = false;
  }
  t('STABLE : 100 % des notes dans la gamme ou l\'accord (200 mesures)', okS);

  let outT = 0, tot = 0;
  const r2 = rng(2);
  for (let k = 0; k < 200; k++) {
    const b = bar({ root: 0, scale: 'mineure', chord: [0, 'm'] }, 'TENSION', r2, 0.9);
    for (const s of b.steps) if (s.on) { tot++; if (s.out) outT++; }
  }
  t('TENSION : des notes hors gamme apparaissent (' + (100 * outT / tot).toFixed(1) + ' %)', outT / tot > 0.02 && outT / tot < 0.5);

  const a1 = bar({ root: 0, scale: 'majeure', chord: [0, 'M'] }, 'EXPLORE', rng(9), 0.7);
  const a2 = bar({ root: 0, scale: 'majeure', chord: [0, 'M'] }, 'EXPLORE', rng(9), 0.7);
  t('déterminisme : même graine → même mesure', JSON.stringify(a1) === JSON.stringify(a2));

  t('EXPLORE s\'éloigne de la tonique initiale en 64 mesures', (() => { let st = { root: 0, scale: 'majeure', chord: [0, 'M'] }, r = rng(5), mx = 0; for (let i = 0; i < 64; i++) { const b = bar(st, 'EXPLORE', r, 0.8); st = { root: b.root, scale: b.scale, chord: b.chord }; mx = Math.max(mx, fdist(0, b.root)); } return mx >= 2; })());

  return T;
}

/* =====================================================================
   EXPORT
   ===================================================================== */

if (typeof module !== 'undefined') {
  module.exports = {
    mod, NAMES, clock, gcd, cycle, triad, PLR, mirrorSet, scaleSet, relative,
    fdist, tdist, torus, rng, pick, near, bar, resolve, context, prog, nextRegion,
    GHI_SCALES, selfTest
  };
}
