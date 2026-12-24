/* ---------- GTS V3 : GHI — schéma de configuration pur ---------- 
   Aucun état d'instance, aucun DOM, aucun patch de tickEvents, aucun accès au cache harmonique.
   Partagé par la factory, la sérialisation et l'interface ; les filtres/runtime restent des objets séparés. */
GTS3.GHIConfig = (() => {
  const own = GTS3.GHI.own, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const DEF = Object.freeze({ on: false, beh: 'STABLE', amount: 60, root: null, structure: null, bpc: 1, lockToo: false, acid: true, lead: true });
  const copyAnchor = a => a && typeof a === 'object'
    ? { bar: a.bar, root: a.root, scale: a.scale, chord: Array.isArray(a.chord) ? a.chord.slice() : [], home: Array.isArray(a.home) ? a.home.slice() : [] }
    : null;
  const copy = c => Object.assign({}, c, { anchor: copyAnchor(c.anchor) });
  const sane = c => {
    const o = Object.assign({}, DEF, c || {});
    o.on = !!o.on;
    if (!['STABLE', 'TENSION', 'TRANSFORM', 'EXPLORE'].includes(o.beh)) o.beh = 'STABLE';
    o.amount = clamp(+o.amount || 0, 0, 100);
    o.bpc = [1, 2, 4].includes(+o.bpc) ? +o.bpc : 1;
    o.root = (o.root == null || o.root === '') ? null : (((+o.root | 0) % 12) + 12) % 12;
    o.structure = typeof o.structure === 'string' && own(GTS3.GHI.SCALES, o.structure) ? o.structure : null;
    const a = o.anchor; o.anchor = null;
    if (a && typeof a === 'object' && Number.isInteger(a.bar) && a.bar >= 0 && own(GTS3.GHI.SCALES, a.scale) &&
        Number.isInteger(a.root) && Array.isArray(a.chord) && Array.isArray(a.home) &&
        ['M', 'm'].includes(a.chord[1]) && ['M', 'm'].includes(a.home[1])) {
      o.anchor = {
        bar: a.bar, root: ((a.root % 12) + 12) % 12, scale: a.scale,
        chord: [((a.chord[0] | 0) % 12 + 12) % 12, a.chord[1]],
        home: [((a.home[0] | 0) % 12 + 12) % 12, a.home[1]]
      };
    }
    o.lockToo = !!o.lockToo; o.acid = o.acid !== false; o.lead = o.lead !== false;
    return o;
  };
  return Object.freeze({ DEF, copy, copyAnchor, sane });
})();
