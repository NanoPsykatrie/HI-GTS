/* GTS V3 — ADN musical (DNA) : schéma, assainissement, préréglages.
   Un DNA décrit l'INTENTION d'un projet : grammaire de style, énergie, syncope, remplissage, relations entre rôles.
   Il ne remplace rien de V2 : sans S.dna / avec S.genVersion≠3, le projet reste un projet V2. */
GTS3.dna = (function (V, U) {
  const REL_TYPES = ['avoid', 'follow', 'complete', 'respond'];
  const own = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);       // jamais de clé héritée (« __proto__ », « constructor »…)
  const num = (x, d, a, b) => (typeof x === 'number' && isFinite(x) ? V.clamp(x, a, b) : d);

  function defaults(grammarId) {
    const P = own(GTS3.presets, grammarId) ? GTS3.presets[grammarId] : null;
    return P ? U.deep(P) : null;
  }
  /* sanitize(raw, notes) -> DNA valide (copie). Ne lève jamais d'exception ; chaque correction ajoute une note lisible. */
  function sanitize(raw, notes) {
    notes = notes || [];
    const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    let gid = typeof o.grammar === 'string' && own(GTS3.grammars, o.grammar) ? o.grammar : null;
    if (!gid) { gid = Object.keys(GTS3.grammars)[0] || null; if (o.grammar !== undefined) notes.push('DNA : grammaire « ' + String(o.grammar) + ' » inconnue, remplacée par « ' + gid + ' ».'); }
    const base = defaults(gid) || { v: 1, grammar: gid, energy: .6, sync: .5, fill: .5, relations: [] };
    const G = GTS3.grammars[gid];
    const dna = { v: GTS3.DNA_VERSION, grammar: gid,
      energy: num(o.energy, base.energy, 0, 1), sync: num(o.sync, base.sync, 0, 1), fill: num(o.fill, base.fill, 0, 1), relations: [] };
    const src = Array.isArray(o.relations) ? o.relations : base.relations;
    const seen = new Set();
    src.forEach((x, i) => {
      const bad = why => notes.push('DNA : relation n°' + (i + 1) + ' ignorée (' + why + ').');
      if (!x || typeof x !== 'object') return bad('format');
      const prio = G ? G.roles : [];
      if (!prio.includes(x.from) || !prio.includes(x.to)) return bad('rôle hors grammaire');
      if (prio.indexOf(x.from) >= prio.indexOf(x.to)) return bad('la source doit précéder la cible dans l\'ordre de priorité (pas de cycle)');
      if (!REL_TYPES.includes(x.type)) return bad('type inconnu');
      const okScope = typeof x.scope === 'string' && (x.scope === 'all' || (G.positions && own(G.positions, x.scope)));
      if (x.scope !== undefined && !okScope) notes.push('DNA : relation n°' + (i + 1) + ' : portée « ' + String(x.scope).slice(0, 40) + ' » inconnue, remplacée par « all ».');
      const scope = okScope ? x.scope : 'all';
      const key = x.from + '>' + x.to + ':' + x.type + ':' + scope;
      if (seen.has(key)) return bad('doublon');
      seen.add(key);
      dna.relations.push({ from: x.from, to: x.to, type: x.type, scope, strength: num(x.strength, .5, 0, 1) });
    });
    return dna;
  }
  return { REL_TYPES, defaults, sanitize };
})(GTS3.v2, GTS3.util);
