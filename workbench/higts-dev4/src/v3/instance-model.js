/* GTS V3 - contrat de donnees P0/P1 des instances d'instruments (Dual Acid).
   Ce module est PUR : aucun acces DOM / Web Audio / stockage. Il valide et normalise :
     - les definitions de moteurs (code, non serialisees) : engineId -> fabrique + schema ;
     - les descripteurs d'instances persists dans S.v3instances : {instanceId, engineId, params} ;
     - la liaison Track <-> Instance (1:1 pour ce jalon) : v3tracks[].instrumentId === instanceId.
   Une instance VIVANTE (moteur Web Audio, noeuds, voix) n'est jamais serialisee : voir instrument-factory.js. */
GTS3.InstanceModel = (() => {
  const ENGINE_ID = 'gts-synth';
  const MAX_INSTANCES = 64;
  /* Definitions de moteurs : identifiant de DEFINITION (engineId), jamais un identifiant d'instance. */
  const ENGINES = Object.freeze({
    'gts-synth': Object.freeze({ engineId: 'gts-synth', family: 'synth', label: 'GTS Synth', schema: 'GTS3.synth', role: 'acid' })
  });
  const DESCRIPTOR_KEYS = Object.freeze(['instanceId', 'engineId', 'params']);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const obj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const clone = x => JSON.parse(JSON.stringify(x));
  const validId = x => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 120;

  function sanitizeParams(raw, paramSchema, at, notes) {
    if (raw === undefined) return { ok: true, params: {} };
    if (!obj(raw)) return { ok: false, error: at + '.params doit etre un objet' };
    const out = {};
    const keys = Object.keys(raw);
    if (!paramSchema) {
      if (keys.length) notes.push(at + '.params : validation moteur differee (schema ' + ENGINE_ID + ' indisponible).');
      for (const k of keys) {
        const v = raw[k];
        if (typeof v !== 'number' || !Number.isFinite(v)) return { ok: false, error: at + '.params.' + k + ' doit etre un nombre fini' };
        out[k] = v;
      }
      return { ok: true, params: out };
    }
    for (const k of keys) {
      const v = raw[k];
      if (typeof v !== 'number' || !Number.isFinite(v)) return { ok: false, error: at + '.params.' + k + ' doit etre un nombre fini' };
      if (!own(paramSchema, k)) return { ok: false, error: at + '.params : parametre inconnu "' + k + '" (aucune suppression silencieuse)' };
      const s = paramSchema[k];
      const c = Math.max(s.min, Math.min(s.max, v));
      if (c !== v) notes.push(at + '.params.' + k + ' ' + v + ' -> ' + c + ' (borne).');
      out[k] = c;
    }
    return { ok: true, params: out };
  }

  function sanitizeOne(x, paramSchema, at, notes) {
    if (!obj(x)) return { ok: false, error: at + ' doit etre un objet' };
    for (const k of Object.keys(x)) {
      if (!DESCRIPTOR_KEYS.includes(k)) return { ok: false, error: at + ' : cle inconnue "' + k + '" (aucune suppression silencieuse)' };
    }
    if (!validId(x.instanceId)) return { ok: false, error: at + '.instanceId absent ou invalide' };
    if (typeof x.engineId !== 'string' || !own(ENGINES, x.engineId)) {
      return { ok: false, error: at + '.engineId inconnu : ' + JSON.stringify(x.engineId) + ' (moteurs connus : ' + Object.keys(ENGINES).join(', ') + ')' };
    }
    const instanceId = x.instanceId.trim();
    const engineId = x.engineId.trim();
    if (engineId !== x.engineId) return { ok: false, error: at + '.engineId invalide' };
    const pr = sanitizeParams(x.params, paramSchema, at, notes);
    if (!pr.ok) return pr;
    return { ok: true, instance: { instanceId, engineId, params: pr.params } };
  }

  function sanitize(input, opts) {
    opts = opts || {};
    const paramSchema = opts.paramSchema || null;
    const notes = [];
    if (!Array.isArray(input)) return { ok: false, error: 'v3instances doit etre un tableau', instances: [], notes };
    if (input.length > MAX_INSTANCES) return { ok: false, error: 'v3instances : ' + MAX_INSTANCES + ' instances au maximum', instances: [], notes };
    const instances = [], seen = new Set();
    for (let i = 0; i < input.length; i++) {
      const r = sanitizeOne(input[i], paramSchema, 'v3instances[' + i + ']', notes);
      if (!r.ok) return { ok: false, error: r.error, instances: [], notes };
      if (seen.has(r.instance.instanceId)) return { ok: false, error: 'instanceId duplique : ' + r.instance.instanceId, instances: [], notes };
      seen.add(r.instance.instanceId);
      instances.push(r.instance);
    }
    return { ok: true, error: null, instances, notes };
  }

  function create(spec, opts) {
    const r = sanitize([spec], opts);
    if (!r.ok) throw new TypeError(r.error);
    return r.instances[0];
  }

  /* Lie les pistes aux instances. Retourne les liaisons effectives (trackId <-> instanceId).
     Les pistes non liees restent legacy ; les instances non liees sont conservees mais non instanciees. */
  function bind(instances, tracks) {
    const notes = [];
    if (!Array.isArray(instances)) return { ok: false, error: 'instances doit etre un tableau', bindings: [], unbound: [], notes };
    if (!Array.isArray(tracks)) return { ok: false, error: 'tracks doit etre un tableau', bindings: [], unbound: [], notes };
    const byId = new Map();
    for (const inst of instances) {
      if (!obj(inst) || !validId(inst.instanceId)) return { ok: false, error: 'instance sans instanceId valide', bindings: [], unbound: [], notes };
      const id = inst.instanceId.trim();
      if (byId.has(id)) return { ok: false, error: 'instanceId duplique : ' + id, bindings: [], unbound: [], notes };
      if (!own(ENGINES, inst.engineId)) return { ok: false, error: 'instance ' + id + ' : engineId inconnu', bindings: [], unbound: [], notes };
      byId.set(id, inst);
    }
    const bindings = [], boundInstances = new Set(), boundTracks = new Set();
    for (const track of tracks) {
      if (!obj(track)) return { ok: false, error: 'piste invalide', bindings: [], unbound: [], notes };
      const trackId = typeof track.trackId === 'string' ? track.trackId.trim() : '';
      const instrumentId = typeof track.instrumentId === 'string' ? track.instrumentId.trim() : '';
      if (!trackId || !instrumentId) return { ok: false, error: 'piste sans trackId ou instrumentId', bindings: [], unbound: [], notes };
      const inst = byId.get(instrumentId);
      if (!inst) {
        if (track.instrument && track.instrument.engineId === ENGINE_ID) {
          notes.push('piste ' + trackId + ' declare ' + ENGINE_ID + ' sans instance : conservee, non jouee par V3.');
        }
        continue;
      }
      const at = 'piste ' + trackId;
      if (!['acid', 'acid_1', 'acid_2'].includes(track.roleId)) return { ok: false, error: at + ' : role ' + JSON.stringify(track.roleId) + ' non pris en charge par une instance P0/P1 (acid_1/acid_2 uniquement)', bindings: [], unbound: [], notes };
      if (boundTracks.has(trackId)) return { ok: false, error: 'piste liee deux fois : ' + trackId, bindings: [], unbound: [], notes };
      if (boundInstances.has(inst.instanceId)) return { ok: false, error: 'instance liee a plusieurs pistes (1:1 attendu) : ' + inst.instanceId, bindings: [], unbound: [], notes };
      const tEngine = track.instrument && track.instrument.engineId;
      if (tEngine !== undefined && tEngine !== null && tEngine !== '') {
        if (tEngine !== inst.engineId) return { ok: false, error: at + ' : instrument.engineId (' + tEngine + ') differe de l\'instance ' + inst.instanceId + ' (' + inst.engineId + ')', bindings: [], unbound: [], notes };
      } else {
        notes.push(at + ' : instrument.engineId absent, l\'instance ' + inst.instanceId + ' fait foi.');
      }
      if (track.instrument && obj(track.instrument.params) && Object.keys(track.instrument.params).length) {
        notes.push(at + ' : instrument.params ignores (l\'instance ' + inst.instanceId + ' est la source unique des parametres).');
      }
      const mixer = obj(track.mixer) ? track.mixer : {};
      let gain = mixer.gain === undefined ? 1 : Number(mixer.gain);
      if (!Number.isFinite(gain)) { notes.push(at + '.mixer.gain invalide : 1 applique.'); gain = 1; }
      if (gain < 0 || gain > 4) { const g2 = Math.max(0, Math.min(4, gain)); notes.push(at + '.mixer.gain ' + gain + ' -> ' + g2 + ' (borne).'); gain = g2; }
      bindings.push({ trackId, instanceId: inst.instanceId, roleId: track.roleId, engineId: inst.engineId, gain, mute: !!mixer.mute });
      boundInstances.add(inst.instanceId); boundTracks.add(trackId);
    }
    const unbound = [];
    for (const inst of instances) {
      if (!boundInstances.has(inst.instanceId)) {
        unbound.push(inst.instanceId);
        notes.push('instance ' + inst.instanceId + ' non liee a une piste : conservee, non instanciee.');
      }
    }
    return { ok: true, error: null, bindings, unbound, notes };
  }

  return Object.freeze({ ENGINE_ID, ENGINES, MAX_INSTANCES, sanitize, create, bind });
})();
