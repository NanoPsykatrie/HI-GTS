/* GTS V3 — composition coordonnée.
   GTS3.compose(S, {mode, role, salt}) -> {tracks, report, notes, ctxHash}   FONCTION PURE : n'écrit JAMAIS dans S.
   GTS3.applyCompose(S, res)           applique le résultat (à appeler APRÈS pushUndo côté interface).
   GTS3.run(S, opts)                   compose + applique (Gen individuel : incrémente S.gen comme V2).
   Modes :
     'all'          composition globale : pistes verrouillées = contexte fixe ; rôles de la grammaire générés dans l'ordre de priorité,
                    chacun coordonné avec les précédents ; pistes hors grammaire = générateurs V2 aux graines V2 (identiques à V2).
     'one'          régénère UNE piste (rôle) ; toutes les autres sont du contexte fixe (Mute inclus : une piste muette reste dans le contexte).
     'recoordinate' ne régénère rien : répare (réparations bornées) les pistes non verrouillées de la grammaire par rapport aux autres.
   Garanties : seule la cible est modifiée ; une piste Lock n'est JAMAIS modifiée par la coordination ; force 0 = aucune contrainte. */
GTS3.compose = function (S, opts) {
  const V = GTS3.v2, U = GTS3.util, R = GTS3.relations;
  opts = opts || {};
  const mode = opts.mode || 'all';
  if (!['all', 'one', 'recoordinate'].includes(mode)) throw new Error('compose : mode inconnu « ' + mode + ' »');
  const notes = [];
  const dna = GTS3.dna.sanitize(S.dna, notes);
  const G = Object.prototype.hasOwnProperty.call(GTS3.grammars, dna.grammar) ? GTS3.grammars[dna.grammar] : null;
  if (!G) throw new Error('compose : aucune grammaire enregistrée');
  const salt = opts.salt !== undefined ? (opts.salt | 0) : (mode === 'all' ? 0 : (S.gen | 0));
  const byId = {}; S.tracks.forEach(t => { byId[t.id] = t; });
  const out = {}, info = {}, ctx = {}, repairs = [];
  const copy = t => ({ len: t.len, steps: U.deep(t.steps) });
  const anchorSet = (role, len) => new Set(GTS3.anchorIndices(G, role, len));
  const budgetFor = steps => Math.max(2, Math.ceil(.15 * R.attacks(steps)));
  const fixedFor = role => { const o = {}; Object.keys(ctx).forEach(k => { if (k !== role) o[k] = ctx[k]; }); return o; };
  const lenNote = (t, len) => { if (t.len !== len && t.len !== 16) notes.push(t.name + ' : longueur ' + t.len + ' → ' + len + ' pas (la phrase de la grammaire est fixe ; verrouille la piste pour garder sa longueur).'); };
  const v2gen = (t, tag) => { const steps = V.genTrack(S, t, V.trackRng(S, t, salt)); out[t.id] = { len: t.len, steps, core: [] }; info[t.id] = { action: tag, len: t.len, attacks: R.attacks(steps) }; };

  if (mode === 'one') {
    const role = opts.role;
    if (!byId[role]) throw new Error('compose : piste inconnue « ' + role + ' »');
    G.roles.forEach(k => { if (k !== role && byId[k]) ctx[k] = copy(byId[k]); });
    if (G.roles.includes(role)) {
      const t = byId[role], len = G.len[role];
      lenNote(t, len);
      const w = R.weights(role, dna.relations, ctx, len, G);
      let steps = G.generate[role](dna, { len, dens: t.dens / 100 }, V.rng(GTS3.seed3(S, role, salt)), w);
      const rp = R.repair(role, { len, steps }, dna.relations, ctx, G, { budget: budgetFor(steps), protect: anchorSet(role, len), vel: 84 });
      steps = rp.steps; repairs.push(...rp.log);
      out[role] = { len, steps, core: GTS3.anchorIndices(G, role, len) };
      info[role] = { action: 'generated', len, attacks: R.attacks(steps) };
    } else v2gen(byId[role], 'v2');
    G.roles.forEach(k => { if (k !== role && byId[k]) info[k] = { action: byId[k].lock ? 'locked' : 'context', len: byId[k].len, attacks: R.attacks(byId[k].steps) }; });
  } else if (mode === 'all') {
    G.roles.forEach(k => { if (byId[k] && byId[k].lock) { ctx[k] = copy(byId[k]); info[k] = { action: 'locked', len: byId[k].len, attacks: R.attacks(byId[k].steps) }; } });
    G.roles.forEach(role => {
      const t = byId[role]; if (!t || t.lock) return;
      const len = G.len[role]; lenNote(t, len);
      const w = R.weights(role, dna.relations, fixedFor(role), len, G);
      let steps = G.generate[role](dna, { len, dens: t.dens / 100 }, V.rng(GTS3.seed3(S, role, salt)), w);
      const rp = R.repair(role, { len, steps }, dna.relations, fixedFor(role), G, { budget: budgetFor(steps), protect: anchorSet(role, len), vel: 84 });
      steps = rp.steps; repairs.push(...rp.log);
      ctx[role] = { len, steps };
      out[role] = { len, steps, core: GTS3.anchorIndices(G, role, len) };
      info[role] = { action: 'generated', len, attacks: R.attacks(steps) };
    });
    S.tracks.forEach(t => { if (!G.roles.includes(t.id) && !t.lock) v2gen(t, 'v2'); else if (!G.roles.includes(t.id)) info[t.id] = { action: 'locked', len: t.len, attacks: R.attacks(t.steps) }; });
  } else { // recoordinate
    G.roles.forEach(k => { if (byId[k]) ctx[k] = copy(byId[k]); });
    G.roles.forEach(role => {
      const t = byId[role]; if (!t) return;
      if (t.lock) { info[role] = { action: 'locked', len: t.len, attacks: R.attacks(t.steps) }; return; }
      const before = JSON.stringify(ctx[role].steps);
      const rp = R.repair(role, { len: t.len, steps: copy(t).steps }, dna.relations, fixedFor(role), G, { budget: budgetFor(t.steps), protect: anchorSet(role, t.len), vel: 84 });
      repairs.push(...rp.log);
      const changed = JSON.stringify(rp.steps) !== before;
      ctx[role] = { len: t.len, steps: rp.steps };
      if (changed) out[role] = { len: t.len, steps: rp.steps, core: (t.core || []).slice() };
      info[role] = { action: changed ? 'repaired' : 'unchanged', len: t.len, attacks: R.attacks(rp.steps) };
    });
  }
  /* Relations évaluées sur l'ÉTAT FINAL (sorties + pistes inchangées), y compris celles dont le rôle régénéré est la SOURCE. */
  const fin = {};
  G.roles.forEach(k => { if (out[k]) fin[k] = { len: out[k].len, steps: out[k].steps }; else if (byId[k]) fin[k] = { len: byId[k].len, steps: byId[k].steps }; });
  const report = { mode, grammar: dna.grammar, generatorVersion: GTS3.GENERATOR_VERSION, salt, roles: info,
    relations: R.report(dna.relations, fin, G, repairs), repairs, repairCount: repairs.length };
  const ctxHash = U.hash(JSON.stringify({ mode, role: opts.role || null, salt, seed: S.seed, dna, gv: GTS3.GENERATOR_VERSION,
    fixed: Object.keys(ctx).sort().map(k => [k, ctx[k].len, ctx[k].steps.map(s => (s.on ? 1 : 0) + ':' + s.v).join(',')]) }));
  report.ctxHash = ctxHash; report.notes = notes.slice();
  return { tracks: out, report, notes, ctxHash, dna };
};
GTS3.applyCompose = function (S, res) {
  S.genVersion = 3;
  S.dna = GTS3.util.deep(res.dna);
  S.tracks.forEach(t => {
    const o = res.tracks[t.id]; if (!o) return;
    t.len = o.len; t.steps = GTS3.util.deep(o.steps); t.core = (o.core || []).slice();
  });
  return res.report;
};
GTS3.run = function (S, opts) {
  opts = Object.assign({}, opts);
  if (opts.mode === 'one' && opts.salt === undefined) { S.gen = (S.gen | 0) + 1; opts.salt = S.gen; }
  const res = GTS3.compose(S, opts);
  GTS3.applyCompose(S, res);
  return res.report;
};
/* Analyse sans modification (affichage des relations dans l'interface). */
GTS3.analyze = function (S) {
  const notes = [], dna = GTS3.dna.sanitize(S.dna, notes), G = GTS3.grammars[dna.grammar], fin = {};
  S.tracks.forEach(t => { if (G.roles.includes(t.id)) fin[t.id] = { len: t.len, steps: t.steps }; });
  return { grammar: dna.grammar, relations: GTS3.relations.report(dna.relations, fin, G, []), notes };
};
/* Force d'une relation (interface) : renvoie un NOUVEAU dna. */
GTS3.setStrength = function (S, idx, strength) {
  const dna = GTS3.dna.sanitize(S.dna, []);
  if (dna.relations[idx]) dna.relations[idx].strength = GTS3.v2.clamp(+strength || 0, 0, 1);
  return dna;
};
