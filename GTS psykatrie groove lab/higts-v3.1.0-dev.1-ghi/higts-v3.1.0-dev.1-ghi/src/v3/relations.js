/* GTS V3 — relations entre rôles : évaluation, pondération de génération, réparation bornée et traçable.
   Une relation {from,to,type,scope,strength} relie une SOURCE (déjà fixée) à une CIBLE (seul rôle modifiable).
   Positions : `scope` désigne un ensemble de positions nommé par la grammaire (mod 16) ; 'all' = tous les pas.
   Sémantique (P = positions du scope, p parcourt le cycle ppcm des deux longueurs) :
     avoid     événements = pas de P où la source attaque ; violation = la cible attaque aussi
     follow    événements = pas de P où la source attaque ; violation = la cible n'attaque pas
     complete  événements = pas de P ; violation = ni la source ni la cible n'attaque
     respond   fenêtres de 8 pas : si la source attaque dans la fenêtre w, la cible doit attaquer dans la fenêtre w+1
   strength ∈ [0,1] : 0 = libre (aucune contrainte, aucune réparation) ; 1 = aucune violation tolérée.
   Violations tolérées = floor((1−strength) × événements). Seules les violations AU-DELÀ de la tolérance sont réparées. */
GTS3.relations = (function (V, U) {
  const BAR = 16, WIN = 8, EPS = 1e-9;
  const attacks = steps => steps.reduce((n, s) => n + (s.on ? 1 : 0), 0);
  const inScope = (G, scope, p) => scope === 'all' || !Object.prototype.hasOwnProperty.call(G.positions, scope) || G.positions[scope].includes(U.mod(p, BAR));
  const at = (T, p) => !!T.steps[U.mod(p, T.len)].on;
  const tol = (strength, n) => Math.floor((1 - strength) * n + EPS);

  /* evaluate(rel, from, to, G) avec from/to = {len, steps}. -> {n, viol:[p…], allowed} ; viol = positions absolues du cycle */
  function evaluate(rel, F, T, G) {
    const L = U.lcm(F.len, T.len), viol = [];
    let n = 0;
    if (rel.type === 'respond') {
      const W = Math.floor(L / WIN);
      for (let w = 0; w < W; w++) {
        let src = false;
        for (let p = w * WIN; p < (w + 1) * WIN; p++) if (at(F, p) && inScope(G, rel.scope, p)) { src = true; break; }
        if (!src) continue;
        n++;
        const nx = (w + 1) % W;
        let ok = false;
        for (let p = nx * WIN; p < (nx + 1) * WIN; p++) if (at(T, p)) { ok = true; break; }
        if (!ok) viol.push(nx * WIN);
      }
    } else {
      for (let p = 0; p < L; p++) {
        if (!inScope(G, rel.scope, p)) continue;
        const f = at(F, p), t = at(T, p);
        if (rel.type === 'avoid') { if (f) { n++; if (t) viol.push(p); } }
        else if (rel.type === 'follow') { if (f) { n++; if (!t) viol.push(p); } }
        else if (rel.type === 'complete') { n++; if (!f && !t) viol.push(p); }
      }
    }
    return { n, viol, allowed: tol(rel.strength, n) };
  }

  /* weights(role, rels, tracks, len, G) -> tableau de multiplicateurs de probabilité (≥0) par pas de la cible.
     avoid : × (1 − 0,9·strength) là où la source attaque ; follow/complete : × (1 + 3·strength) là où la relation demande une attaque. */
  function weights(role, rels, tracks, len, G) {
    const w = new Array(len).fill(1);
    rels.forEach(rel => {
      if (rel.to !== role || rel.strength <= 0) return;
      const F = tracks[rel.from]; if (!F) return;
      const L = U.lcm(F.len, len);
      for (let p = 0; p < L; p++) {
        if (!inScope(G, rel.scope, p)) continue;
        const i = U.mod(p, len), f = at(F, p);
        if (rel.type === 'avoid' && f) w[i] *= (1 - .9 * rel.strength);
        else if (rel.type === 'follow' && f) w[i] *= (1 + 3 * rel.strength);
        else if (rel.type === 'complete' && !f) w[i] *= (1 + 3 * rel.strength);
      }
    });
    return w;
  }

  /* Réparation. T = {len, steps} (copie modifiée), others = {role:{len,steps}} (lecture seule).
     opts : protect = Set d'indices intouchables ; budget = nb max de modifications ; vel = vélocité d'un pas ajouté. */
  function repair(role, T, rels, others, G, opts) {
    const mine = rels.filter(r => r.to === role && r.strength > 0 && others[r.from]);
    const log = [];
    let budget = opts.budget;
    const protect = opts.protect || new Set();
    const avoids = mine.filter(r => r.type === 'avoid');
    const clashes = i => avoids.some(r => { const F = others[r.from], L = U.lcm(F.len, T.len);
      for (let p = U.mod(i, T.len); p < L; p += T.len) if (inScope(G, r.scope, p) && at(F, p)) return true; return false; });
    const required = i => mine.some(r => { if (r.type !== 'follow') return false; const F = others[r.from], L = U.lcm(F.len, T.len);
      for (let p = U.mod(i, T.len); p < L; p += T.len) if (inScope(G, r.scope, p) && at(F, p)) return true; return false; });
    const addAt = (i, why, rel) => {
      const s = T.steps[i]; if (s.on || clashes(i)) return false;
      s.on = 1; s.v = opts.vel; log.push({ rel: key(rel), role, op: 'add', at: i, why }); budget--; return true;
    };
    function fixAvoid(rel, i) {
      const s = T.steps[i];
      if (protect.has(i) || required(i)) return false;
      for (const d of [1, -1, 2, -2]) {
        const j = U.mod(i + d, T.len);
        if (T.steps[j].on || protect.has(j) || clashes(j)) continue;
        Object.assign(T.steps[j], { ...s, on: 1 }); s.on = 0;
        log.push({ rel: key(rel), role, op: 'shift', at: i, to: j }); budget--; return true;
      }
      if (s.v < 70) { s.on = 0; log.push({ rel: key(rel), role, op: 'drop', at: i }); budget--; return true; }
      return false;
    }
    for (let pass = 0; pass < 2 && budget > 0; pass++) {
      for (const rel of mine) {
        const F = others[rel.from];
        const tried = new Set();
        for (;;) {
          if (budget <= 0) break;
          const ev = evaluate(rel, F, T, G);
          if (ev.viol.length <= ev.allowed) break;
          const p = ev.viol.find(x => !tried.has(U.mod(x, T.len)));
          if (p === undefined) break;
          const i = U.mod(p, T.len); tried.add(i);
          if (rel.type === 'avoid') fixAvoid(rel, i);
          else if (rel.type === 'follow' || rel.type === 'complete') addAt(i, rel.type, rel);
          else if (rel.type === 'respond') { for (const d of [2, 6, 3, 5, 0, 1, 4, 7]) if (addAt(U.mod(p + d, T.len), 'respond', rel)) break; }
        }
      }
    }
    return { steps: T.steps, log, budgetLeft: budget };
  }
  const key = r => r.from + '>' + r.to + ':' + r.type + (r.scope !== 'all' ? '@' + r.scope : '');

  /* report(rels, tracks, G, repairedCount) : une ligne par relation dont les deux rôles sont présents. */
  function report(rels, tracks, G, repairs) {
    return rels.filter(r => tracks[r.from] && tracks[r.to]).map(rel => {
      const ev = evaluate(rel, tracks[rel.from], tracks[rel.to], G);
      const rep = (repairs || []).filter(x => x.rel === key(rel)).length;
      return { key: key(rel), from: rel.from, to: rel.to, type: rel.type, scope: rel.scope, strength: rel.strength,
        scopeEvents: ev.n, violations: ev.viol.length, allowed: ev.allowed, repaired: rep,
        remaining: Math.max(0, ev.viol.length - ev.allowed), score: ev.n ? +(1 - ev.viol.length / ev.n).toFixed(3) : 1 };
    });
  }
  return { evaluate, weights, repair, report, key, attacks, inScope, BAR, WIN };
})(GTS3.v2, GTS3.util);
