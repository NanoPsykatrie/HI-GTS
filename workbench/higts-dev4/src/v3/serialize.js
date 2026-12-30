/* GTS V3 - fichiers projet : lecture / ecriture / export compatible V2.
   - Format V3 : S avec v:3, genVersion:3, dna:{.}, v3:{app,generator,format}. Un V2.2 REFUSE explicitement ce fichier (v ? {1,2}) :
     il ne le charge pas en perdant le DNA sans le dire.
   - Sauvegarde automatique interne : passe par le MEME canon que l'export (toProject -> sanitizeProject).
   - Export compatible V2 : copie sans dna / genVersion / v3 / v3midi / v3ghi / v3tracks / v3instances, v:2 - lisible par V2.2 sans note.
   - P0/P1 : S.v3instances (descripteurs d'instances d'instruments) est valide par GTS3.InstanceModel et lie a S.v3tracks
     (v3tracks[].instrumentId === instanceId). Les noeuds audio et voix ne sont JAMAIS serialises. */
function gtsInstanceSchema() { return GTS3.synth && GTS3.synth.BYID ? GTS3.synth.BYID : null; }
GTS3.sanitizeMidi13Mode = function(raw, legacy) { const o=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}; return {mode:o.mode==='midi13'||o.mode==='v2'?o.mode:(legacy==='midi13'?'midi13':'v2'),styleId:['acid','hardtek','tribe','core'].includes(o.styleId)?o.styleId:'acid'}; };
GTS3.toProject = function (S) {
  const o = GTS3.util.deep(S);
  o.midi13 = GTS3.sanitizeMidi13Mode(S.midi13, S.genVersion===3?'midi13':'v2');
  if (S.v3midi) o.v3midi = GTS3.midi.sanitizeConf(S.v3midi, []);
  if (S.v3ghi) o.v3ghi = GTS3.GHIConfig.sane(S.v3ghi);
  let tracksForBind = null;
  if (S.v3tracks !== undefined) {
    const tracks = GTS3.TrackModel.sanitize(S.v3tracks);
    if (!tracks.ok) throw new TypeError(tracks.error);
    o.v3tracks = tracks.tracks; tracksForBind = tracks.tracks;
  }
  if (S.v3instances !== undefined) {
    if (!GTS3.InstanceModel) throw new TypeError('GTS3.InstanceModel indisponible');
    const ir = GTS3.InstanceModel.sanitize(S.v3instances, { paramSchema: gtsInstanceSchema() });
    if (!ir.ok) throw new TypeError(ir.error);
    if (tracksForBind !== null) {
      const bd = GTS3.InstanceModel.bind(ir.instances, tracksForBind);
      if (!bd.ok) throw new TypeError(bd.error);
    }
    o.v3instances = ir.instances;
  }
  if (S.genVersion === 3) {
    o.v = 3; o.genVersion = 3;
    o.dna = GTS3.dna.sanitize(S.dna, []);
    o.v3 = { app: GTS3.APP_VERSION, generator: GTS3.GENERATOR_VERSION, format: GTS3.PROJECT_FORMAT };
  } else if (S.dna || S.v3midi || S.v3ghi || S.v3tracks !== undefined || S.v3instances !== undefined) { // mode V2 avec DNA / reglages V3 dormants : le retour V2 -> V3 reste sans perte
    o.genVersion = 2; if (S.dna) o.dna = GTS3.dna.sanitize(S.dna, []);
  }
  return o;
};
/* Canon unique de persistance : Project State -> toProject() -> Storage/Export -> sanitizeProject() -> Hydration -> Runtime.
   Serialisation stable (cles triees) : le meme projet produit exactement les memes octets, quel que soit l'ordre d'insertion. */
GTS3.canonicalProjectJSON = function (S) {
  const stable = x => {
    if (Array.isArray(x)) return '[' + x.map(stable).join(',') + ']';
    if (x && typeof x === 'object') return '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + stable(x[k])).join(',') + '}';
    return JSON.stringify(x);
  };
  return stable(GTS3.toProject(S));
};
GTS3.exportV2 = function (S) {
  const o = GTS3.util.deep(S);
  delete o.genVersion; delete o.dna; delete o.v3; delete o.v3midi; delete o.v3ghi; delete o.v3tracks; delete o.v3instances; delete o.midi13; o.v = 2;
  return o;
};
/* sanitizeProject(o) -> {ok, error, state, notes, isV3}  - enveloppe de sanitizeState V2 (qui reste inchangee). */
GTS3.sanitizeProject = function (o) {
  const V = GTS3.v2;
  if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, error: 'le fichier n\'est pas un projet', notes: [] };
  const wantsV3 = o.v === 3 || o.genVersion === 3;
  if (typeof o.v === 'number' && o.v > GTS3.PROJECT_FORMAT) return { ok: false, error: 'format de projet v' + o.v + ' inconnu (cette version lit jusqu\'a v' + GTS3.PROJECT_FORMAT + ')', notes: [] };
  if (o.genVersion !== undefined && o.genVersion !== 2 && o.genVersion !== 3) return { ok: false, error: 'genVersion ' + JSON.stringify(o.genVersion) + ' inconnue', notes: [] };
  const readInstances = (raw, state, notes) => {
    if (!GTS3.InstanceModel) return { ok: false, error: 'GTS3.InstanceModel indisponible' };
    const ir = GTS3.InstanceModel.sanitize(raw, { paramSchema: gtsInstanceSchema() });
    if (!ir.ok) return { ok: false, error: ir.error };
    const bd = GTS3.InstanceModel.bind(ir.instances, Array.isArray(state.v3tracks) ? state.v3tracks : []);
    if (!bd.ok) return { ok: false, error: bd.error };
    state.v3instances = ir.instances;
    notes.push(...(ir.notes || []), ...(bd.notes || []));
    return { ok: true };
  };
  if (!wantsV3) {
    if ((o.genVersion === undefined || o.genVersion === 2) &&
        (o.dna !== undefined || o.v3midi !== undefined || o.v3ghi !== undefined || o.v3tracks !== undefined || o.v3instances !== undefined || o.midi13 !== undefined)) {
      const c = GTS3.util.deep(o), dna = c.dna, mc = c.v3midi, gc = c.v3ghi, tm = c.v3tracks, ins = c.v3instances, mode = c.midi13;
      delete c.dna; delete c.genVersion; delete c.v3midi; delete c.v3ghi; delete c.v3tracks; delete c.v3instances; delete c.midi13;
      const r = V.sanitizeState(c); if (!r.ok) return r;
      if (o.genVersion === 2) r.state.genVersion = 2;
      if (mode !== undefined) r.state.midi13 = GTS3.sanitizeMidi13Mode(mode, 'v2');
      if (dna !== undefined) r.state.dna = GTS3.dna.sanitize(dna, r.notes);
      if (mc !== undefined) r.state.v3midi = GTS3.midi.sanitizeConf(mc, r.notes);
      if (gc !== undefined) r.state.v3ghi = GTS3.GHIConfig.sane(gc);
      if (tm !== undefined) {
        const tr = GTS3.TrackModel.sanitize(tm);
        if (!tr.ok) return { ok: false, error: tr.error, notes: r.notes };
        r.state.v3tracks = tr.tracks; r.notes.push(...tr.notes);
      }
      if (ins !== undefined) {
        const ir = readInstances(ins, r.state, r.notes);
        if (!ir.ok) return { ok: false, error: ir.error, notes: r.notes };
      }
      r.isV3 = false; return r;
    }
    const r = V.sanitizeState(o); if(r.ok && o.midi13 !== undefined) r.state.midi13=GTS3.sanitizeMidi13Mode(o.midi13,'v2'); r.isV3 = false; return r;
  }
  const copy = GTS3.util.deep(o), dna = copy.dna, mconf = copy.v3midi, ghc = copy.v3ghi, tm = copy.v3tracks, ins = copy.v3instances, mode = copy.midi13;
  delete copy.dna; delete copy.genVersion; delete copy.v3; delete copy.v3midi; delete copy.v3ghi; delete copy.v3tracks; delete copy.v3instances; delete copy.midi13;
  copy.v = 2;
  const r = V.sanitizeState(copy);
  if (!r.ok) return r;
  const notes = r.notes.slice();
  if (dna === undefined) notes.push('DNA absent : prereglage de la grammaire applique.');
  r.state.dna = GTS3.dna.sanitize(dna, notes);
  if (mconf !== undefined) r.state.v3midi = GTS3.midi.sanitizeConf(mconf, notes);
  if (ghc !== undefined) r.state.v3ghi = GTS3.GHIConfig.sane(ghc);
  if (tm !== undefined) {
    const tr = GTS3.TrackModel.sanitize(tm);
    if (!tr.ok) return { ok: false, error: tr.error, notes };
    r.state.v3tracks = tr.tracks; notes.push(...tr.notes);
  }
  if (ins !== undefined) {
    const ir = readInstances(ins, r.state, notes);
    if (!ir.ok) return { ok: false, error: ir.error, notes };
  }
  r.state.genVersion = 3;
  r.state.midi13 = GTS3.sanitizeMidi13Mode(mode,'midi13');
  r.notes = notes; r.isV3 = true;
  return r;
};
