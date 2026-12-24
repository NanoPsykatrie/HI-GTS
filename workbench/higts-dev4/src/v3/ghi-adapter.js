/* ---------- GTS V3 : GHI — adaptateur (SEUL code qui connaît S et les événements) ----------
   Filtre d'événements : re-décide la HAUTEUR des notes acid/lead ; ne touche ni au rythme, ni aux durées, ni aux vélocités, ni aux accents, ni aux slides.
   GHI inactif (ou intensité 0) : le tableau d'événements d'origine est rendu TEL QUEL (même objet). Fonction pure de (graine, réglages, tick) : lecture = export.
   Réglages : persistés dans S.v3ghi via serialize.js / ui6.js ; l'export V2 les retire volontairement. Voir docs/28. */
GTS3.ghi = (() => {
  const own = GTS3.GHI.own, DEF = { on: false, beh: 'STABLE', amount: 60, root: null, structure: null, bpc: 1, lockToo: false, acid: true, lead: true };
  let cfg = Object.assign({}, DEF);
  const sane = c => { const o = Object.assign({}, DEF, c || {}); o.on = !!o.on; if (!['STABLE', 'TENSION', 'TRANSFORM', 'EXPLORE'].includes(o.beh)) o.beh = 'STABLE';
    o.amount = GTS3.v2.clamp(+o.amount || 0, 0, 100); o.bpc = [1, 2, 4].includes(+o.bpc) ? +o.bpc : 1;
    o.root = (o.root == null || o.root === '') ? null : (((+o.root | 0) % 12) + 12) % 12; o.structure = typeof o.structure === 'string' && own(GTS3.GHI.SCALES, o.structure) ? o.structure : null;
    const a = o.anchor; o.anchor = null; if (a && typeof a === 'object' && Number.isInteger(a.bar) && a.bar >= 0 && own(GTS3.GHI.SCALES, a.scale) && Number.isInteger(a.root) && Array.isArray(a.chord) && Array.isArray(a.home) && ['M', 'm'].includes(a.chord[1]) && ['M', 'm'].includes(a.home[1])) o.anchor = { bar: a.bar, root: ((a.root % 12) + 12) % 12, scale: a.scale, chord: [((a.chord[0] | 0) % 12 + 12) % 12, a.chord[1]], home: [((a.home[0] | 0) % 12 + 12) % 12, a.home[1]] };
    o.lockToo = !!o.lockToo; o.acid = o.acid !== false; o.lead = o.lead !== false; return o; };
  const nameOf = iv => { const s = iv.join(); for (const k in GTS3.GHI.SCALES) if (GTS3.GHI.SCALES[k].join() === s) return k; return iv[2] === 3 ? 'mineure' : 'majeure'; };
  const params = (S, c) => ({ beh: c.beh, en: c.amount / 100, root: c.root == null ? (((S.root | 0) % 12) + 12) % 12 : c.root,
    scale: c.structure || nameOf(GTS3.v2.scales()[S.scale] || [0, 2, 4, 5, 7, 9, 11]), bpc: c.bpc, anchor: c.anchor || undefined });
  const ctxAt = (S, tk, c = cfg) => GTS3.GHI.context(params(S, c), S.seed >>> 0, Math.floor(tk / 16));
  function filter(S, evs, tk, c = cfg) {
    if (!c.on || c.amount <= 0 || !evs.length) return evs;
    const seed = S.seed >>> 0, P = params(S, c), h = GTS3.v2.hash01, bar = Math.floor(tk / 16), ctx = GTS3.GHI.context(P, seed, bar); let ch = false;
    const out = evs.map(e => {
      if (!((e.id === 'acid' && c.acid) || (e.id === 'lead' && c.lead))) return e;
      const t = S.tracks && S.tracks.find(x => x.id === e.id); if (t && t.lock && !c.lockToo) return e;
      if (h('ghisel' + e.id, tk, seed) * 100 >= c.amount) return e;
      const mk = (p, k) => GTS3.GHI.resolve(k === tk ? ctx : GTS3.GHI.context(P, seed, Math.floor(k / 16)), { pitch: p, tick: k, strong: k % 4 === 0, accent: !!e.acc, rnd: (g, m) => h('ghi' + g + e.id + m, k, seed) });
      const r = Object.assign({}, e, { note: mk(e.note, tk) }); if (e.prev != null && tk > 0) r.prev = mk(e.prev, tk - 1);
      if (r.note !== e.note || r.prev !== e.prev) ch = true; return r; });
    return ch ? out : evs;
  }
  /* A/B : mêmes conditions (même projet, même graine), GHI OFF puis GHI ON, sur N mesures, sans évolution */
  function compare(S, bars = 8, c = cfg) {
    const on = Object.assign({}, c, { on: true }); let mel = 0, chg = 0, rhythmSame = true, samples = [];
    for (let tk = 0; tk < bars * 16; tk++) { const raw = GTS3._rawTick(S, null, null, tk), f = filter(S, raw, tk, on);
      raw.forEach((e, i) => { const g = f[i]; if (e.id !== 'acid' && e.id !== 'lead') return; mel++;
        if (g.note !== e.note) { chg++; if (samples.length < 6) samples.push({ tick: tk, id: e.id, off: e.note, on: g.note }); }
        for (const k of ['id', 'ch', 'vel', 'dur', 'acc', 'slideIn', 't']) if (e[k] !== g[k]) rhythmSame = false; }); }
    return { bars, melodic: mel, changed: chg, pct: mel ? Math.round(1000 * chg / mel) / 10 : 0, rhythmSame, samples };
  }
  /* Continuité au changement de comportement : la progression repart de l'état harmonique COURANT (ancre à la mesure courante) au lieu d'être recalculée depuis la mesure 0. */
  const rebase = (S, tk) => { if (!cfg.on) { cfg.anchor = null; return; } const x = ctxAt(S, tk, cfg); cfg.anchor = { bar: Math.floor(tk / 16), root: x.root, scale: x.scale, chord: x.chord.slice(), home: x.home.slice() }; };
  GTS3.onFault = () => { cfg.on = false; };
  GTS3.v2.installTickFilter((S, evs, tk) => filter(S, evs, tk));
  return { DEF, get: () => Object.assign({}, cfg), set: c => { cfg = sane(Object.assign({}, cfg, c)); return cfg; }, replace: c => { cfg = sane(c); return cfg; }, rebase, clearAnchor: () => { cfg.anchor = null; }, sane, filter, compare, ctxAt, params };
})();
