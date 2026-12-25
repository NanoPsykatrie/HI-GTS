/* ---------- GTS V3 : GHI — filtre indépendant, sans effet de bord à l'import ----------
   Fabrique `GTS3.createGhiFilter(config, options)` : chaque instance possède sa configuration, son cache de progression,
   son état de panne et sa durée de vie. Aucun accès DOM ; aucun patch de `tickEvents` ; aucun état global GTS3 modifié.
   Le filtre ne modifie que `note` et `prev` des événements Acid/Lead autorisés ; tout le reste est conservé.
   Le noyau harmonique reste `GTS3.GHI` (ghi-core.js) ; ce fichier n'est que l'instance et sa politique d'erreur.
   Intégration Event Pipeline : `pipeline.use('ghi', instance.filter, priorité)` (contexte ignoré, signature compatible). */
GTS3.createGhiFilter = (() => {
  const BASE_DEF = Object.freeze({ on: false, beh: 'STABLE', amount: 60, root: null, structure: null, bpc: 1, lockToo: false, acid: true, lead: true });
  const own = GTS3.GHI.own;
  const sane = c => {
    const o = Object.assign({}, BASE_DEF, c || {});
    o.on = !!o.on;
    if (!['STABLE', 'TENSION', 'TRANSFORM', 'EXPLORE'].includes(o.beh)) o.beh = 'STABLE';
    o.amount = GTS3.v2.clamp(+o.amount || 0, 0, 100);
    o.bpc = [1, 2, 4].includes(+o.bpc) ? +o.bpc : 1;
    o.root = (o.root == null || o.root === '') ? null : (((+o.root | 0) % 12) + 12) % 12;
    o.structure = typeof o.structure === 'string' && own(GTS3.GHI.SCALES, o.structure) ? o.structure : null;
    const a = o.anchor;
    o.anchor = null;
    if (a && typeof a === 'object' && Number.isInteger(a.bar) && a.bar >= 0 && own(GTS3.GHI.SCALES, a.scale) &&
        Number.isInteger(a.root) && Array.isArray(a.chord) && Array.isArray(a.home) &&
        ['M', 'm'].includes(a.chord[1]) && ['M', 'm'].includes(a.home[1])) {
      o.anchor = { bar: a.bar, root: ((a.root % 12) + 12) % 12, scale: a.scale,
        chord: [((a.chord[0] | 0) % 12 + 12) % 12, a.chord[1]], home: [((a.home[0] | 0) % 12 + 12) % 12, a.home[1]] };
    }
    o.lockToo = !!o.lockToo;
    o.acid = o.acid !== false;
    o.lead = o.lead !== false;
    return o;
  };
  const nameOf = iv => {
    const s = iv.join();
    for (const k in GTS3.GHI.SCALES) if (GTS3.GHI.SCALES[k].join() === s) return k;
    return iv[2] === 3 ? 'mineure' : 'majeure';
  };
  const params = (S, c) => ({
    beh: c.beh, en: c.amount / 100,
    root: c.root == null ? (((S.root | 0) % 12) + 12) % 12 : c.root,
    scale: c.structure || nameOf(GTS3.v2.scales()[S.scale] || [0, 2, 4, 5, 7, 9, 11]),
    bpc: c.bpc, anchor: c.anchor || undefined
  });
  const copyCfg = c => {
    const o = Object.assign({}, c);
    if (c.anchor) o.anchor = Object.assign({}, c.anchor, { chord: c.anchor.chord.slice(), home: c.anchor.home.slice() });
    return o;
  };

  function createGhiFilter(config, options) {
    options = options || {};
    if (!GTS3.GHI || typeof GTS3.GHI.context !== 'function' || typeof GTS3.GHI.resolve !== 'function') throw new Error('GHI: noyau harmonique absent');
    const memo = new Map();
    const onFault = typeof options.onFault === 'function' ? options.onFault : null;
    let cfg = sane(config), fault = null, disposed = false;

    function recordFault(error) {
      const msg = String(error && error.message || error);
      fault = msg;
      cfg = Object.assign({}, cfg, { on: false });
      if (onFault) { try { onFault(msg, error); } catch (_) { /* le callback de panne ne doit jamais casser le filtrage */ } }
      return msg;
    }
    function ctxAt(S, tk, c = cfg) {
      return GTS3.GHI.context(params(S, c), S.seed >>> 0, Math.floor(tk / 16), memo);
    }
    /* Filtrage sans capture : utilisé par filter() (avec gestion de panne) et compare() (comportement historique). */
    function runFilter(S, evs, tk, c) {
      if (!c.on || c.amount <= 0 || !evs.length) return evs;
      const seed = S.seed >>> 0, P = params(S, c), h = GTS3.v2.hash01, bar = Math.floor(tk / 16);
      const ctx = GTS3.GHI.context(P, seed, bar, memo);
      let ch = false;
      const out = evs.map(e => {
        if (!((e.id === 'acid' && c.acid) || (e.id === 'lead' && c.lead))) return e;
        const t = S.tracks && S.tracks.find(x => x.id === e.id);
        if (t && t.lock && !c.lockToo) return e;
        if (h('ghisel' + e.id, tk, seed) * 100 >= c.amount) return e;
        const mk = (p, k) => GTS3.GHI.resolve(
          k === tk ? ctx : GTS3.GHI.context(P, seed, Math.floor(k / 16), memo),
          { pitch: p, tick: k, strong: k % 4 === 0, accent: !!e.acc, rnd: (g, m) => h('ghi' + g + e.id + m, k, seed) }
        );
        const r = Object.assign({}, e, { note: mk(e.note, tk) });
        if (e.prev != null && tk > 0) r.prev = mk(e.prev, tk - 1);
        if (r.note !== e.note || r.prev !== e.prev) ch = true;
        return r;
      });
      return ch ? out : evs;
    }
    /* Signature Event Pipeline : (state, events, tick, context). Le contexte est optionnel et n'est pas relu ici :
       le filtre reste piloté par sa configuration propre et par l'état transmis par l'appelant. */
    function filter(S, evs, tk) {
      if (disposed) return evs;
      try {
        if (!Array.isArray(evs)) throw new TypeError('GHI filter: tableau d’événements attendu');
        return runFilter(S, evs, tk, cfg);
      } catch (error) {
        recordFault(error);
        return evs;
      }
    }
    function eventFilter(S, evs, tk, context) { return filter(S, evs, tk); }
    function compare(S, bars = 8, c = cfg, source) {
      if (typeof source !== 'function') throw new TypeError('GHI compare: fonction source requise');
      const on = Object.assign({}, c, { on: true });
      let mel = 0, chg = 0, rhythmSame = true, samples = [];
      for (let tk = 0; tk < bars * 16; tk++) {
        const raw = source(S, null, null, tk), f = runFilter(S, raw, tk, on);
        raw.forEach((e, i) => {
          const g = f[i];
          if (e.id !== 'acid' && e.id !== 'lead') return;
          mel++;
          if (g.note !== e.note) { chg++; if (samples.length < 6) samples.push({ tick: tk, id: e.id, off: e.note, on: g.note }); }
          for (const k of ['id', 'ch', 'vel', 'dur', 'acc', 'slideIn', 't']) if (e[k] !== g[k]) rhythmSame = false;
        });
      }
      return { bars, melodic: mel, changed: chg, pct: mel ? Math.round(1000 * chg / mel) / 10 : 0, rhythmSame, samples };
    }
    const api = {
      DEF: BASE_DEF,
      get: () => copyCfg(cfg),
      set: c => {
        if (disposed) return copyCfg(cfg);
        cfg = sane(Object.assign({}, cfg, c));
        if (cfg.on) fault = null;
        return copyCfg(cfg);
      },
      replace: c => {
        if (disposed) return copyCfg(cfg);
        cfg = sane(c);
        if (cfg.on) fault = null;
        return copyCfg(cfg);
      },
      disable: () => { cfg = Object.assign({}, cfg, { on: false }); return copyCfg(cfg); },
      reset: () => {
        if (disposed) return copyCfg(cfg);
        cfg = sane(null); fault = null; memo.clear();
        return copyCfg(cfg);
      },
      dispose: () => {
        if (disposed) return;
        disposed = true; cfg = Object.assign({}, cfg, { on: false }); fault = null; memo.clear();
      },
      get disposed() { return disposed; },
      getFault: () => fault,
      clearFault: () => { fault = null; },
      cacheSize: () => memo.size,
      clearCache: () => { memo.clear(); },
      rebase: (S, tk) => {
        if (disposed) return;
        if (!cfg.on) { cfg.anchor = null; return; }
        const x = ctxAt(S, tk, cfg);
        cfg.anchor = { bar: Math.floor(tk / 16), root: x.root, scale: x.scale, chord: x.chord.slice(), home: x.home.slice() };
      },
      clearAnchor: () => { cfg.anchor = null; },
      sane, filter, eventFilter, compare, ctxAt,
      params: (S, c = cfg) => params(S, c)
    };
    return Object.freeze(api);
  }
  return createGhiFilter;
})();
GTS3.ghiFilter = Object.freeze({ create: GTS3.createGhiFilter });
