/* GTS V3 — fichiers projet : lecture / écriture / export compatible V2.
   - Format V3 : S avec v:3, genVersion:3, dna:{…}, v3:{app,generator,format}. Un V2.2 REFUSE explicitement ce fichier (v ∉ {1,2}) :
     il ne le charge pas en perdant le DNA sans le dire.
   - Sauvegarde automatique interne : S.v reste 2 en mémoire ; genVersion:3 + dna indiquent un projet V3 (sanitizeProject accepte les deux formes).
   - Export compatible V2 : copie sans dna / genVersion / v3, v:2 — lisible par V2.2 sans aucune note ; seuls les pas sont conservés. */
GTS3.toProject = function (S) {
  const o = GTS3.util.deep(S);
  if (S.v3midi) o.v3midi = GTS3.midi.sanitizeConf(S.v3midi, []);
  if (S.v3ghi) o.v3ghi = GTS3.GHIConfig.sane(S.v3ghi);
  if (S.v3tracks !== undefined) {
    const tracks = GTS3.TrackModel.sanitize(S.v3tracks);
    if (!tracks.ok) throw new TypeError(tracks.error);
    o.v3tracks = tracks.tracks;
  }
  if (S.genVersion === 3) {
    o.v = 3; o.genVersion = 3;
    o.dna = GTS3.dna.sanitize(S.dna, []);
    o.v3 = { app: GTS3.APP_VERSION, generator: GTS3.GENERATOR_VERSION, format: GTS3.PROJECT_FORMAT };
  } else if (S.dna || S.v3midi || S.v3ghi || S.v3tracks !== undefined) {           // mode V2 avec DNA / réglages MIDI « dormants » : le retour V2 → V3 reste sans perte (v:2, genVersion:2)
    o.genVersion = 2; if (S.dna) o.dna = GTS3.dna.sanitize(S.dna, []);
  }
  return o;
};
GTS3.exportV2 = function (S) {
  const o = GTS3.util.deep(S);
  delete o.genVersion; delete o.dna; delete o.v3; delete o.v3midi; delete o.v3ghi; delete o.v3tracks; o.v = 2;
  return o;
};
/* sanitizeProject(o) -> {ok, error, state, notes, isV3}  — enveloppe de sanitizeState V2 (qui reste inchangé). */
GTS3.sanitizeProject = function (o) {
  const V = GTS3.v2;
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, error: 'le fichier n\'est pas un projet', notes: [] };
  const wantsV3 = o.v === 3 || o.genVersion === 3;
  if (typeof o.v === 'number' && o.v > GTS3.PROJECT_FORMAT) return { ok: false, error: 'format de projet v' + o.v + ' inconnu (cette version lit jusqu\'à v' + GTS3.PROJECT_FORMAT + ')', notes: [] };
  if (o.genVersion !== undefined && o.genVersion !== 2 && o.genVersion !== 3) return { ok: false, error: 'genVersion ' + JSON.stringify(o.genVersion) + ' inconnue', notes: [] };
  if (!wantsV3) {
    if ((o.genVersion === undefined || o.genVersion === 2) &&
        (o.dna !== undefined || o.v3midi !== undefined || o.v3ghi !== undefined || o.v3tracks !== undefined)) {
      const c = GTS3.util.deep(o), dna = c.dna, mc = c.v3midi, gc = c.v3ghi, tm = c.v3tracks;
      delete c.dna; delete c.genVersion; delete c.v3midi; delete c.v3ghi; delete c.v3tracks;
      const r = V.sanitizeState(c); if (!r.ok) return r;
      if (o.genVersion === 2) r.state.genVersion = 2;
      if (dna !== undefined) r.state.dna = GTS3.dna.sanitize(dna, r.notes);
      if (mc !== undefined) r.state.v3midi = GTS3.midi.sanitizeConf(mc, r.notes);
      if (gc !== undefined) r.state.v3ghi = GTS3.GHIConfig.sane(gc);
      if (tm !== undefined) {
        const tr = GTS3.TrackModel.sanitize(tm);
        if (!tr.ok) return { ok: false, error: tr.error, notes: r.notes };
        r.state.v3tracks = tr.tracks; r.notes.push(...tr.notes);
      }
      r.isV3 = false; return r;
    }
    const r = V.sanitizeState(o); r.isV3 = false; return r;
  }
  const copy = GTS3.util.deep(o), dna = copy.dna, mconf = copy.v3midi, ghc = copy.v3ghi, tm = copy.v3tracks;
  delete copy.dna; delete copy.genVersion; delete copy.v3; delete copy.v3midi; delete copy.v3ghi; delete copy.v3tracks;
  copy.v = 2;
  const r = V.sanitizeState(copy);
  if (!r.ok) return r;
  const notes = r.notes.slice();
  if (dna === undefined) notes.push('DNA absent : préréglage de la grammaire appliqué.');
  r.state.dna = GTS3.dna.sanitize(dna, notes);
  if (mconf !== undefined) r.state.v3midi = GTS3.midi.sanitizeConf(mconf, notes);
  if (ghc !== undefined) r.state.v3ghi = GTS3.GHIConfig.sane(ghc);
  if (tm !== undefined) {
    const tr = GTS3.TrackModel.sanitize(tm);
    if (!tr.ok) return { ok: false, error: tr.error, notes };
    r.state.v3tracks = tr.tracks; notes.push(...tr.notes);
  }
  r.state.genVersion = 3;
  r.notes = notes; r.isV3 = true;
  return r;
};
