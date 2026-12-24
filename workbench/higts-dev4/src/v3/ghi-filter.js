/* ---------- GTS V3 : GHI — fabrique de filtres d'événements ---------- 
   GTS3.createGhiFilter(config?) -> instance autonome : configuration, runtime harmonique et cycle de vie propres.
   API portable : filterWithContext(FilterContext, evs, tk), ctxAtContext(FilterContext, tk), rebaseContext(FilterContext, tk).
   API legacy : filter(S, evs, tk), ctxAt(S, tk), rebase(S, tk) adaptent l'ancien état V2 vers un FilterContext.
   Le chemin portable ne lit ni S, ni GTS3.v2, ni DOM, ni transport. L'adaptateur legacy reste isolé dans contextFromState().
   GHI OFF ou intensité 0 : le tableau d'origine est rendu TEL QUEL (même objet). */

GTS3.createGhiFilter = (initial) => {
  const C = GTS3.GHIConfig, DEF = C.DEF;
  let cfg = C.copy(DEF), disposed = false;
  const runtime = GTS3.GHI.createContextRuntime();
  const assertActive = () => { if (disposed) throw new Error('GHI filter instance disposed'); };
  const sane = C.sane;

  const nameOf = intervals => {
    const s = Array.isArray(intervals) ? intervals.join() : '';
    for (const k in GTS3.GHI.SCALES) if (GTS3.GHI.SCALES[k].join() === s) return k;
    return Array.isArray(intervals) && intervals[2] === 3 ? 'mineure' : 'majeure';
  };

  /* Pure mapping from an immutable host snapshot to the harmonic-core parameters. */
  const paramsFromContext = (fc, c) => ({
    beh: c.beh,
    en: c.amount / 100,
    root: c.root == null ? fc.root : c.root,
    scale: c.structure || fc.scale,
    bpc: c.bpc,
    anchor: c.anchor ? C.copyAnchor(c.anchor) : undefined
  });

  /* Compatibility bridge only: this is the sole part of this factory that reads V2 state. */
  const contextFromState = S => {
    const tracks = Array.isArray(S.tracks) ? S.tracks : [];
    return GTS3.GHI.createFilterContext({
      seed: S.seed,
      root: S.root,
      scale: nameOf(GTS3.v2.scales()[S.scale] || [0, 2, 4, 5, 7, 9, 11]),
      locks: {
        acid: !!(tracks.find(t => t.id === 'acid') || {}).lock,
        lead: !!(tracks.find(t => t.id === 'lead') || {}).lock
      },
      hash01: GTS3.v2.hash01
    });
  };

  const params = (S, c) => paramsFromContext(contextFromState(S), c);
  const ctxAtContext = (fc, tk, c = cfg) => {
    assertActive();
    return runtime.context(paramsFromContext(fc, c), fc.seed, Math.floor(tk / 16));
  };
  const ctxAt = (S, tk, c = cfg) => ctxAtContext(contextFromState(S), tk, c);

  function filterWithContext(fc, evs, tk, c = cfg) {
    if (disposed || !c.on || c.amount <= 0 || !evs.length) return evs;
    if (!fc || !Number.isInteger(fc.seed) || typeof fc.hash01 !== 'function' ||
        !GTS3.GHI.own(GTS3.GHI.SCALES, fc.scale) || !fc.locks) {
      throw new TypeError('Invalid GHI FilterContext');
    }
    const P = paramsFromContext(fc, c), h = fc.hash01, bar = Math.floor(tk / 16);
    const ctx = runtime.context(P, fc.seed, bar);
    let changed = false;
    const out = evs.map(e => {
      if (!((e.id === 'acid' && c.acid) || (e.id === 'lead' && c.lead))) return e;
      if (fc.locks[e.id] && !c.lockToo) return e;
      if (h('ghisel' + e.id, tk, fc.seed) * 100 >= c.amount) return e;
      const mk = (pitch, tick) => GTS3.GHI.resolve(
        tick === tk ? ctx : runtime.context(P, fc.seed, Math.floor(tick / 16)),
        {
          pitch, tick, strong: tick % 4 === 0, accent: !!e.acc,
          rnd: (group, midi) => h('ghi' + group + e.id + midi, tick, fc.seed)
        }
      );
      const result = Object.assign({}, e, { note: mk(e.note, tk) });
      if (e.prev != null && tk > 0) result.prev = mk(e.prev, tk - 1);
      if (result.note !== e.note || result.prev !== e.prev) changed = true;
      return result;
    });
    return changed ? out : evs;
  }

  /* Legacy adapter API: translate S once, then use the exact same portable filter path. */
  function filter(S, evs, tk, c = cfg) {
    if (disposed || !c.on || c.amount <= 0 || !evs.length) return evs;
    return filterWithContext(contextFromState(S), evs, tk, c);
  }

  /* Legacy A/B comparison needs the V2 event source; its GHI work is still FilterContext-based. */
  const rawTick = (...a) => (GTS3._rawTick || tickEvents)(...a);
  function compare(S, bars = 8, c = cfg) {
    assertActive();
    const fc = contextFromState(S), on = Object.assign({}, c, { on: true });
    let melodic = 0, changed = 0, rhythmSame = true, samples = [];
    for (let tk = 0; tk < bars * 16; tk++) {
      const raw = rawTick(S, null, null, tk), filtered = filterWithContext(fc, raw, tk, on);
      raw.forEach((e, i) => {
        const g = filtered[i];
        if (e.id !== 'acid' && e.id !== 'lead') return;
        melodic++;
        if (g.note !== e.note) {
          changed++;
          if (samples.length < 6) samples.push({ tick: tk, id: e.id, off: e.note, on: g.note });
        }
        for (const k of ['id', 'ch', 'vel', 'dur', 'acc', 'slideIn', 't']) if (e[k] !== g[k]) rhythmSame = false;
      });
    }
    return { bars, melodic, changed, pct: melodic ? Math.round(1000 * changed / melodic) / 10 : 0, rhythmSame, samples };
  }

  const rebaseContext = (fc, tk) => {
    assertActive();
    if (!cfg.on) { cfg.anchor = null; return; }
    const x = ctxAtContext(fc, tk, cfg);
    cfg.anchor = { bar: Math.floor(tk / 16), root: x.root, scale: x.scale, chord: x.chord.slice(), home: x.home.slice() };
  };
  const rebase = (S, tk) => rebaseContext(contextFromState(S), tk);

  if (initial) cfg = sane(Object.assign({}, cfg, initial));
  return {
    DEF,
    get: () => { assertActive(); return C.copy(cfg); },
    set: c => { assertActive(); cfg = sane(Object.assign({}, cfg, c)); return C.copy(cfg); },
    replace: c => { assertActive(); cfg = sane(c); return C.copy(cfg); },
    rebase, rebaseContext,
    clearAnchor: () => { assertActive(); cfg.anchor = null; },
    disable: () => { if (!disposed) cfg.on = false; },
    sane, filter, filterWithContext, compare, ctxAt, ctxAtContext, params,
    clearCache: () => { assertActive(); runtime.clear(); },
    dispose: () => { if (!disposed) { runtime.dispose(); disposed = true; cfg = C.copy(DEF); } },
    get cacheSize() { return disposed ? 0 : runtime.size; },
    get disposed() { return disposed; }
  };
};
