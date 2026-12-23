/* GTS V3 — Control Change configurables et profils d'appareils.
   Une « mapping » relie une SOURCE (manuel, paramètre GTS, automation) à un CC d'un canal / port / appareil :
     {id,label,enabled,target:{type:'track'|'device',id},channel:null|1..16,port:null|nom,cc:0..127,min,max,invert,init:null|0..127,source}
     source : {kind:'manual'} | {kind:'dna',param:'energy'|'sync'|'fill'} | {kind:'lane',lane:{…}}
     lane   : {type:'steps',values:[0..1…],every:'step'|'bar'} | {type:'ramp',from,to,bars,mode:'loop'|'pingpong'} | {type:'random',base,amp,every:N barres}
   Les automations sont des fonctions PURES de la position (tick) et de la graine : même résultat en lecture, en évolution et en test.
   AUCUN profil d'appareil prédéfini : les numéros de CC de chaque machine ne sont pas inventés. L'utilisateur crée ses profils (ou utilise « MIDI learn »),
   ils sont stockés dans le projet et exportables. Les profils officiels vérifiés viendront APRÈS vérification de la documentation constructeur (docs/20). */
GTS3.cc = (function (V, U) {
  const SRC = ['manual', 'dna', 'lane'], DNA_PARAMS = ['energy', 'sync', 'fill'], LANES = ['steps', 'ramp', 'random'];
  const int = (x, d, a, b) => (Number.isFinite(+x) && x !== null && x !== '' && x !== undefined ? V.clamp(Math.round(+x), a, b) : d);
  const num01 = (x, d) => (Number.isFinite(+x) && x !== null && x !== '' ? V.clamp(+x, 0, 1) : d);
  const text = (x, d) => (typeof x === 'string' ? x.slice(0, 60) : d);

  function sanitizeLane(l) {
    if (!l || typeof l !== 'object' || !LANES.includes(l.type)) return { type: 'ramp', from: 0, to: 1, bars: 8, mode: 'loop' };
    if (l.type === 'steps') return { type: 'steps', values: (Array.isArray(l.values) ? l.values : [0]).slice(0, 64).map(x => num01(x, 0)), every: l.every === 'bar' ? 'bar' : 'step' };
    if (l.type === 'ramp') return { type: 'ramp', from: num01(l.from, 0), to: num01(l.to, 1), bars: int(l.bars, 8, 1, 256), mode: l.mode === 'pingpong' ? 'pingpong' : 'loop' };
    return { type: 'random', base: num01(l.base, .5), amp: num01(l.amp, .3), every: int(l.every, 1, 1, 64) };
  }
  function sanitizeMaps(raw, notes) {
    notes = notes || []; if (!Array.isArray(raw)) return [];
    const ids = new Set(), out = [];
    raw.slice(0, 64).forEach((m, i) => {
      if (!m || typeof m !== 'object' || Array.isArray(m)) { notes.push('CC : entrée n°' + (i + 1) + ' ignorée.'); return; }
      let id = text(m.id, '') || 'cc' + (i + 1); while (ids.has(id)) id += '_'; ids.add(id);
      const tg = m.target && typeof m.target === 'object' ? m.target : {};
      const target = { type: tg.type === 'device' ? 'device' : 'track', id: text(tg.id, tg.type === 'device' ? '' : 'acid') };
      if (target.type === 'track' && !V.trackIds().includes(target.id)) { notes.push('CC « ' + id + ' » : piste inconnue, remplacée par ACID.'); target.id = 'acid'; }
      const src = m.source && typeof m.source === 'object' && SRC.includes(m.source.kind) ? m.source : { kind: 'manual' };
      const source = { kind: src.kind };
      if (src.kind === 'dna') source.param = DNA_PARAMS.includes(src.param) ? src.param : 'energy';
      if (src.kind === 'lane') source.lane = sanitizeLane(src.lane);
      out.push({ id, label: text(m.label, id), enabled: m.enabled !== false, target, channel: m.channel === null || m.channel === undefined ? null : int(m.channel, 1, 1, 16),
        port: typeof m.port === 'string' && m.port.length <= 120 && m.port ? m.port : null, cc: int(m.cc, 74, 0, 127), min: int(m.min, 0, 0, 127), max: int(m.max, 127, 0, 127),
        invert: !!m.invert, init: m.init === null || m.init === undefined ? null : int(m.init, 0, 0, 127), source });
    });
    return out;
  }
  function sanitizeDevices(raw, notes) {
    notes = notes || []; if (!Array.isArray(raw)) return [];
    const ids = new Set(), out = [];
    raw.slice(0, 16).forEach((d, i) => {
      if (!d || typeof d !== 'object' || Array.isArray(d)) { notes.push('Appareil n°' + (i + 1) + ' ignoré.'); return; }
      let id = text(d.id, '') || 'dev' + (i + 1); while (ids.has(id)) id += '_'; ids.add(id);
      const ccs = (Array.isArray(d.ccs) ? d.ccs : []).slice(0, 128).filter(c => c && typeof c === 'object').map(c => ({ cc: int(c.cc, 0, 0, 127), name: text(c.name, 'CC'), min: int(c.min, 0, 0, 127), max: int(c.max, 127, 0, 127), def: c.def === null || c.def === undefined ? null : int(c.def, 0, 0, 127) }));
      out.push({ id, name: text(d.name, id), port: typeof d.port === 'string' && d.port.length <= 120 ? d.port : '', channel: int(d.channel, 1, 1, 16), note: text(d.note, ''), ccs });
    });
    return out;
  }
  const template = () => ({ id: 'nouvel-appareil', name: 'Nouvel appareil', port: '', channel: 1, note: 'Profil vide : renseigne les CC d\'après la documentation de TA machine ou avec MIDI learn.', ccs: [] });
  const exportDevice = d => JSON.stringify({ gtsDevice: 1, ...d }, null, 1);
  function importDevice(str) { let o; try { o = JSON.parse(str); } catch (e) { return { ok: false, error: 'JSON illisible' }; } if (!o || o.gtsDevice !== 1) return { ok: false, error: 'ce fichier n\'est pas un profil d\'appareil GTS' }; const notes = []; const d = sanitizeDevices([o], notes)[0]; return d ? { ok: true, device: d, notes } : { ok: false, error: 'profil invalide' }; }
  /* Génère les mappings d'un profil (un par CC déclaré) : à l'utilisateur de les activer. */
  function mapsFromDevice(dev) { return sanitizeMaps(dev.ccs.map((c, i) => ({ id: dev.id + '-cc' + c.cc, label: dev.name + ' · ' + c.name, enabled: false, target: { type: 'device', id: dev.id }, cc: c.cc, min: c.min, max: c.max, init: c.def, source: { kind: 'manual' } })), []); }

  /* ---- Valeurs et messages ---- */
  function scale(m, x) { x = V.clamp(+x || 0, 0, 1); if (m.invert) x = 1 - x; return V.clamp(Math.round(m.min + x * (m.max - m.min)), 0, 127); }
  function channelOf(m, S, conf) {
    if (m.channel) return m.channel;
    if (m.target.type === 'track') { const t = S.tracks.find(x => x.id === m.target.id); return t ? V.clamp(t.ch | 0, 1, 16) : 1; }
    const d = ((conf && conf.devices) || []).find(x => x.id === m.target.id); return d ? d.channel : 1;
  }
  function portOf(m, S, conf) {
    if (m.port) return m.port;
    if (m.target.type === 'device') { const d = ((conf && conf.devices) || []).find(x => x.id === m.target.id); return d && d.port ? d.port : null; }
    return (((conf && conf.routes) || {})[m.target.id] || {}).port || null;       // null = port par défaut de l'environnement
  }
  const message = (m, x, S, conf) => ({ port: portOf(m, S, conf), bytes: [0xB0 | (channelOf(m, S, conf) - 1), m.cc, scale(m, x)], mapId: m.id });
  function initMessages(maps, S, conf) { return maps.filter(m => m.enabled && m.init !== null).map(m => ({ port: portOf(m, S, conf), bytes: [0xB0 | (channelOf(m, S, conf) - 1), m.cc, V.clamp(m.init, 0, 127)], mapId: m.id })); }

  /* x ∈ [0,1] d'une lane à la position `bar` (mesures, fractionnaires : tick/16) */
  function laneValue(lane, bar, seed, id) {
    if (lane.type === 'steps') { const n = lane.values.length, pos = lane.every === 'bar' ? Math.floor(bar) : Math.floor(bar * 16); return lane.values[U.mod(pos, n)]; }
    if (lane.type === 'ramp') { const ph = U.mod(bar, lane.bars) / lane.bars, u = lane.mode === 'pingpong' ? (ph < .5 ? ph * 2 : 2 - ph * 2) : ph; return lane.from + (lane.to - lane.from) * u; }
    const e = Math.floor(bar / lane.every); return V.clamp(lane.base + lane.amp * (2 * V.hash01('cc/' + id, e, seed) - 1), 0, 1);
  }
  function valueOf(m, S, tick) {
    if (m.source.kind === 'dna') return S.dna ? V.clamp(+S.dna[m.source.param], 0, 1) : null;
    if (m.source.kind === 'lane') return laneValue(m.source.lane, tick / 16, S.seed, m.id);
    return null;
  }
  /* Événements d'automation à un pas : ne produit un message que si la valeur MIDI a changé (`last` = Map mapId -> dernière valeur envoyée). */
  function eventsForTick(maps, S, conf, tick, last) {
    const out = [];
    maps.forEach(m => {
      if (!m.enabled || m.source.kind === 'manual') return;
      const x = valueOf(m, S, tick); if (x === null) return;
      const msg = message(m, x, S, conf), v = msg.bytes[2];
      if (last.get(m.id) === v) return;
      last.set(m.id, v); out.push(msg);
    });
    return out;
  }
  /* MIDI learn : octets reçus -> {channel,cc,value} (CC uniquement) */
  function learn(bytes) { return bytes && (bytes[0] & 0xF0) === 0xB0 && bytes.length === 3 ? { channel: (bytes[0] & 15) + 1, cc: bytes[1], value: bytes[2] } : null; }
  return { sanitizeMaps, sanitizeDevices, sanitizeLane, template, exportDevice, importDevice, mapsFromDevice, scale, message, initMessages, laneValue, valueOf, eventsForTick, learn, channelOf, portOf };
})(GTS3.v2, GTS3.util);
