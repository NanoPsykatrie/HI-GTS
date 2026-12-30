/* GTS V3 - Factory d'instances d'instruments + gestionnaire d'hydratation atomique (P0/P1 Dual Acid).
   Aucun acces aux globaux du navigateur : l'AudioContext (`ac`), la fabrique de moteur (`createEngine`) et le schema
   de parametres (`paramSchema`) sont INJECTES. Testable avec des doubles en Node et avec un vrai contexte Web Audio.
   Graphe par instance : engine.out -> GainNode(instance) -> Common Sum -> destination (hors de ce module pour la somme).
   Une instance vivante n'est jamais serialisee : le descripteur {instanceId, engineId, params} est la seule source. */
GTS3.createInstrumentFactory = function (options) {
  options = options || {};
  const ac = options.ac;
  if (!ac || typeof ac.createGain !== 'function') throw new TypeError('createInstrumentFactory : ac (AudioContext) requis');
  const createEngine = options.createEngine;
  if (typeof createEngine !== 'function') throw new TypeError('createInstrumentFactory : createEngine requis');
  const paramSchema = options.paramSchema || null;
  const ENGINE_ID = 'gts-synth';
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const validId = x => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 120;
  const registry = options.registry || GTS3.createInstrumentRegistry({
    onError: info => { if (typeof options.onError === 'function') options.onError(info); }
  });
  const runtime = GTS3.createInstrumentRuntime({ registry });
  const ownsOutput = !options.output;
  const output = options.output || ac.createGain();
  if (!output || typeof output.connect !== 'function') throw new TypeError('createInstrumentFactory : sortie commune invalide');
  const hosts = new Map();
  const disposedHosts = [];
  const orphanedResources = [];
  let attached = false, disposed = false, disposing = false, compiled = null, boundTrackIds = [];
  let runtimeDisposed = false, outputDisconnected = !ownsOutput;
  const now = () => Number.isFinite(ac.currentTime) ? ac.currentTime : 0;
  const assertActive = () => { if (disposed || disposing) throw new Error('instrument factory disposed or disposing'); };

  function ramp(param, value, when) {
    if (!param) return;
    const t = when === undefined || when === null ? now() : Math.max(now(), Number(when) || 0);
    if (typeof param.cancelScheduledValues === 'function') { try { param.cancelScheduledValues(t); } catch (e) { /* ignore */ } }
    if (typeof param.setTargetAtTime === 'function') param.setTargetAtTime(value, t, 0.012);
    else if (typeof param.setValueAtTime === 'function') param.setValueAtTime(value, t);
    else param.value = value;
  }

  function cleanup(engine, gainNode, registered, instanceId, when) {
    const record = {
      engine, gainNode, registered, instanceId, engineDone: !engine,
      registryDone: !registered, gainDone: !gainNode, warnings: []
    };
    if (registered && typeof registry.unregisterDetailed === 'function') {
      try {
        const result = registry.unregisterDetailed(instanceId, when);
        record.registryDone = !!(result && (result.removed || result.alreadyRemoved));
        record.engineDone = record.registryDone;
        record.warnings.push(...(result && result.warnings || []));
        if (result && result.errors) record.warnings.push(...result.errors);
      } catch (e) {
        record.warnings.push({ phase: 'registry-cleanup', message: e && e.message ? e.message : String(e) });
      }
    } else if (registered) {
      try {
        registry.unregister(instanceId, when);
        record.registryDone = true;
        record.engineDone = true;
        record.warnings.push({ phase: 'registry-cleanup', message: 'legacy unregister: disposal outcome not observable' });
      } catch (e) {
        record.warnings.push({ phase: 'registry-cleanup', message: e && e.message ? e.message : String(e) });
      }
    } else if (engine) {
      if (typeof engine.allNotesOff === 'function') {
        try { engine.allNotesOff(when); } catch (e) { record.warnings.push({ phase: 'panic', message: e && e.message ? e.message : String(e) }); }
      }
      if (typeof engine.dispose === 'function') {
        try { engine.dispose(when); record.engineDone = true; }
        catch (e) { record.warnings.push({ phase: 'engine-dispose', message: e && e.message ? e.message : String(e) }); }
      } else {
        record.warnings.push({ phase: 'engine-dispose', message: 'engine.dispose indisponible' });
      }
    }
    if (gainNode) {
      try {
        if (typeof gainNode.disconnect === 'function') gainNode.disconnect();
        record.gainDone = true;
      } catch (e) {
        record.warnings.push({ phase: 'gain-disconnect', message: e && e.message ? e.message : String(e) });
      }
    }
    if (!record.registryDone || !record.engineDone || !record.gainDone) orphanedResources.push(record);
    return { ok: record.registryDone && record.engineDone && record.gainDone, pending: !(record.registryDone && record.engineDone && record.gainDone), record };
  }

  function retryOrphanedResource(record, when) {
    const errors = [];
    if (!record.registryDone && record.registered) {
      try {
        const result = registry.unregisterDetailed(record.instanceId, when);
        if (result && (result.removed || result.alreadyRemoved)) {
          record.registryDone = true;
          record.engineDone = true;
        } else (result && result.errors || []).forEach(e => errors.push(e));
      } catch (e) { errors.push({ phase: 'registry-cleanup', message: e && e.message ? e.message : String(e) }); }
    } else if (!record.engineDone && record.engine) {
      try {
        if (typeof record.engine.dispose !== 'function') throw new Error('engine.dispose indisponible');
        record.engine.dispose(when);
        record.engineDone = true;
      } catch (e) { errors.push({ phase: 'engine-dispose', message: e && e.message ? e.message : String(e) }); }
    }
    if (!record.gainDone && record.gainNode) {
      try {
        if (typeof record.gainNode.disconnect === 'function') record.gainNode.disconnect();
        record.gainDone = true;
      } catch (e) { errors.push({ phase: 'gain-disconnect', message: e && e.message ? e.message : String(e) }); }
    }
    const ok = record.registryDone && record.engineDone && record.gainDone;
    if (ok) {
      const i = orphanedResources.indexOf(record);
      if (i >= 0) orphanedResources.splice(i, 1);
    }
    return { ok, pending: !ok, instanceId: record.instanceId, errors, warnings: record.warnings || [] };
  }

  function create(spec, binding, opts) {
    assertActive();
    opts = opts || {};
    if (!spec || typeof spec !== 'object') throw new TypeError('instance : descripteur objet attendu');
    if (!validId(spec.instanceId)) throw new TypeError('instance : instanceId invalide');
    const instanceId = spec.instanceId.trim();
    if (spec.engineId !== ENGINE_ID) throw new TypeError('instance ' + instanceId + ' : engineId non pris en charge (' + JSON.stringify(spec.engineId) + ')');
    if (hosts.has(instanceId)) throw new Error('instance deja active : ' + instanceId);
    const params = spec.params === undefined ? {} : spec.params;
    if (!params || typeof params !== 'object' || Array.isArray(params)) throw new TypeError('instance ' + instanceId + ' : params objet attendu');
    const b = binding || {};
    if (!validId(b.trackId)) throw new TypeError('instance ' + instanceId + ' : trackId requis');
    const trackId = b.trackId.trim();
    const roleId = b.roleId === undefined ? 'acid' : b.roleId;
    if (!['acid', 'acid_1', 'acid_2'].includes(roleId)) throw new TypeError('instance ' + instanceId + ' : rôle Acid P1 attendu (acid, acid_1 ou acid_2)');
    let gain = b.gain === undefined ? 1 : Number(b.gain);
    if (!Number.isFinite(gain)) throw new TypeError('instance ' + instanceId + ' : gain invalide');
    gain = clamp(gain, 0, 4);
    const mute = !!b.mute;
    const when = opts.when === undefined ? now() : Math.max(now(), Number(opts.when) || 0);
    let engine = null, gainNode = null, registered = false;
    const steps = [];
    try {
      engine = createEngine(ac, {});
      steps.push('engine-created');
      if (!engine || typeof engine.trigger !== 'function' || typeof engine.setParam !== 'function' || typeof engine.dispose !== 'function' || !engine.out) {
        throw new TypeError('moteur invalide (trigger, setParam, dispose, out attendus)');
      }
      const keys = Object.keys(params);
      for (const k of keys) {
        const v = params[k];
        if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError('parametre invalide : ' + k);
        if (paramSchema && !own(paramSchema, k)) throw new TypeError('parametre inconnu : ' + k);
        const ok = engine.setParam(k, v);
        if (ok === false) throw new Error('parametre refuse par le moteur : ' + k);
      }
      steps.push('params-applied');
      if (typeof engine.getParams === 'function') {
        const got = engine.getParams() || {};
        for (const k of keys) {
          const exp = paramSchema && paramSchema[k] ? clamp(params[k], paramSchema[k].min, paramSchema[k].max) : params[k];
          if (Math.abs(Number(got[k]) - exp) > 1e-9) throw new Error('parametre non applique : ' + k + ' (attendu ' + exp + ', lu ' + got[k] + ')');
        }
      }
      gainNode = ac.createGain();
      if (!gainNode || !gainNode.gain || typeof gainNode.connect !== 'function') throw new TypeError('noeud de gain indisponible');
      gainNode.gain.value = mute ? 0 : gain;
      engine.out.connect(gainNode);
      gainNode.connect(output);
      steps.push('outputs-connected');
      /* Le moteur GTS Synth expose une seule voix Acid sous l'identifiant legacy "acid".
         L'identité canonique reste intacte dans le registre ; seule l'interface DSP reçoit
         un alias local à cette instance pour déclencher la bonne voix. */
      const audioAdapter = {
        trigger(event, at, duration) {
          const routedEvent = roleId === 'acid_1' || roleId === 'acid_2'
            ? Object.assign({}, event, { id: 'acid' })
            : event;
          return engine.trigger(routedEvent, at, duration);
        },
        allNotesOff(at) {
          if (typeof engine.allNotesOff === 'function') return engine.allNotesOff(at);
        },
        dispose(at) { return engine.dispose(at); }
      };
      registry.register({ instrumentId: instanceId, trackId, roles: [roleId], audio: audioAdapter, owned: true });
      registered = true;
      steps.push('registered');
      const host = {
        instanceId, engineId: ENGINE_ID, trackId, roleId, engine, gainNode, gain, mute,
        ready: true, failed: false, disposed: false, error: null,
        cleanup: { registry: false, gain: false, warnings: [] },
        steps, params: Object.assign({}, params), createdAt: when
      };
      hosts.set(instanceId, host);
      steps.push('ready');
      return host;
    } catch (e) {
      cleanup(engine, gainNode, registered, instanceId, when);
      const msg = e && e.message ? e.message : String(e);
      throw new Error('instance ' + instanceId + ' : ' + msg);
    }
  }

  function get(instanceId) {
    if (disposed) return null;
    return hosts.get(instanceId) || null;
  }

  function setParam(instanceId, key, value, when) {
    assertActive();
    const h = hosts.get(instanceId);
    if (!h || typeof key !== 'string' || !own(paramSchema || {}, key)) return false;
    const n = Number(value);
    if (!Number.isFinite(n)) return false;
    const spec = paramSchema[key];
    const v = clamp(n, spec.min, spec.max);
    const ok = h.engine.setParam(key, v, when);
    if (ok === false) return false;
    if (typeof h.engine.getParam === 'function') {
      const actual = Number(h.engine.getParam(key));
      if (!Number.isFinite(actual) || Math.abs(actual - v) > 1e-8) return false;
    } else if (typeof h.engine.getParams === 'function') {
      const actual = Number(h.engine.getParams()[key]);
      if (!Number.isFinite(actual) || Math.abs(actual - v) > 1e-8) return false;
    }
    h.params[key] = v;
    return true;
  }

  function setGain(instanceId, value, when) {
    assertActive();
    const h = hosts.get(instanceId);
    if (!h) return false;
    const g = Number(value);
    if (!Number.isFinite(g)) return false;
    h.gain = clamp(g, 0, 4);
    ramp(h.gainNode.gain, h.mute ? 0 : h.gain, when);
    return true;
  }

  function setMute(instanceId, muted, when) {
    assertActive();
    const h = hosts.get(instanceId);
    if (!h) return false;
    h.mute = !!muted;
    const t = when === undefined || when === null ? now() : Math.max(now(), Number(when) || 0);
    registry.setEnabled(instanceId, !h.mute);
    ramp(h.gainNode.gain, h.mute ? 0 : h.gain, t);
    return true;
  }

  function disposeInstance(instanceId, when) {
    if (disposed) return false;
    const h = hosts.get(instanceId);
    if (!h) return false;
    const t = when === undefined || when === null ? now() : Math.max(now(), Number(when) || 0);
    let error = null;
    try { registry.unregister(instanceId, t); } catch (e) { error = e; }
    try {
      ramp(h.gainNode.gain, 0, t);
      if (h.gainNode && typeof h.gainNode.disconnect === 'function') h.gainNode.disconnect();
    } catch (e) { if (!error) error = e; }
    h.ready = false; h.disposed = true;
    hosts.delete(instanceId);
    disposedHosts.push({ instanceId, at: t });
    if (error) throw error;
    return true;
  }

  function disposeInstanceDetailed(instanceId, when) {
    if (disposed) return { ok: true, alreadyDisposed: true, instanceId };
    const h = hosts.get(instanceId);
    if (!h) return { ok: true, alreadyDisposed: true, instanceId };
    const t = when === undefined || when === null ? now() : Math.max(now(), Number(when) || 0);
    const errors = [];
    const warnings = h.cleanup.warnings || (h.cleanup.warnings = []);

    if (!h.cleanup.registry) {
      try {
        let result;
        if (typeof registry.unregisterDetailed === 'function') {
          result = registry.unregisterDetailed(instanceId, t);
        } else {
          const removed = registry.unregister(instanceId, t);
          result = { ok: !!removed, removed: !!removed };
        }
        if (result && (result.removed || result.alreadyRemoved)) {
          h.cleanup.registry = true;
          (result.warnings || []).forEach(w => warnings.push(w));
        } else {
          (result && result.errors || []).forEach(e => errors.push(e));
          if (!errors.length) errors.push({ phase: 'registry', message: 'registry entry remains pending' });
        }
      } catch (e) {
        errors.push({ phase: 'registry', message: e && e.message ? e.message : String(e) });
      }
    }

    if (!h.cleanup.gain) {
      try {
        ramp(h.gainNode && h.gainNode.gain, 0, t);
        if (h.gainNode && typeof h.gainNode.disconnect === 'function') h.gainNode.disconnect();
        h.cleanup.gain = true;
      } catch (e) {
        errors.push({ phase: 'gain-node', message: e && e.message ? e.message : String(e) });
      }
    }

    if (h.cleanup.registry && h.cleanup.gain) {
      h.ready = false; h.disposed = true;
      hosts.delete(instanceId);
      disposedHosts.push({ instanceId, at: t });
      return { ok: true, removed: true, instanceId, warnings };
    }
    h.ready = false; h.failed = true;
    h.error = errors.map(e => e.message).join('; ') || 'cleanup pending';
    return { ok: false, pending: true, instanceId, errors, warnings };
  }

  function list() {
    if (disposed) return [];
    return Array.from(hosts.values()).map(h => ({
      instanceId: h.instanceId, engineId: h.engineId, trackId: h.trackId, roleId: h.roleId,
      ready: h.ready, disposed: h.disposed, failed: h.failed, error: h.error,
      gain: h.gain, mute: h.mute, hasEngine: !!h.engine, steps: h.steps.slice()
    }));
  }

  function verify() {
    assertActive();
    const errors = [];
    const entries = registry.list();
    if (entries.length !== hosts.size) errors.push('registre : ' + entries.length + ' entree(s) pour ' + hosts.size + ' instance(s)');
    const engines = new Set(), gains = new Set();
    for (const h of hosts.values()) {
      if (!h.ready || h.disposed) errors.push(h.instanceId + ' : instance non prete');
      if (!h.engine || !h.gainNode) errors.push(h.instanceId + ' : ressources manquantes');
      if (engines.has(h.engine)) errors.push(h.instanceId + ' : moteur partage');
      engines.add(h.engine);
      if (gains.has(h.gainNode)) errors.push(h.instanceId + ' : noeud de gain partage');
      gains.add(h.gainNode);
      const e = entries.find(x => x.instrumentId === h.instanceId);
      if (!e) errors.push(h.instanceId + ' : absent du registre');
      else if (!e.hasAudio || e.trackId !== h.trackId || !e.roles.includes(h.roleId) || e.owned !== true) errors.push(h.instanceId + ' : enregistrement incorrect');
    }
    if (errors.length) throw new Error('verification runtime : ' + errors.join(' ; '));
    return true;
  }

  function attach(destination) {
    assertActive();
    if (!destination || typeof destination.connect !== 'function') throw new TypeError('destination invalide');
    if (attached) return true;
    output.connect(destination);
    attached = true;
    return true;
  }

  function detachDetailed() {
    if (!attached) return { ok: true, alreadyDetached: true };
    if (typeof output.disconnect !== 'function') return { ok: false, pending: true, errors: [{ phase: 'detach', message: 'output.disconnect indisponible' }] };
    try {
      output.disconnect();
      attached = false;
      return { ok: true };
    } catch (e) {
      return { ok: false, pending: true, errors: [{ phase: 'detach', message: e && e.message ? e.message : String(e) }] };
    }
  }

  function detach() {
    const result = detachDetailed();
    return result.ok;
  }

  function compileTracks(tracks, bindings) {
    assertActive();
    const ids = new Set((bindings || []).map(b => b.trackId));
    if (!GTS3.TrackModel || typeof GTS3.TrackModel.compile !== 'function') throw new Error('TrackModel indisponible');
    const picked = (tracks || []).filter(t => ids.has(t.trackId)).map(t => Object.assign({}, t, {
      mixer: Object.assign({}, t.mixer || {}, { mute: false })
    }));
    if (compiled && typeof compiled.dispose === 'function') compiled.dispose();
    compiled = GTS3.TrackModel.compile(picked);
    boundTrackIds = Array.from(ids);
    return compiled;
  }

  function processTick(S, tick, when, stepDuration, seed) {
    assertActive();
    if (!compiled) throw new Error('aucune piste compilee');
    return runtime.processTrackTick(S || {}, compiled, tick, when, stepDuration, seed);
  }

  function retryOrphaned(when) {
    const reports = orphanedResources.slice().map(record => retryOrphanedResource(record, when));
    return { ok: orphanedResources.length === 0, pending: orphanedResources.length, reports };
  }

  function disposeDetailed(when) {
    if (disposed) return { ok: true, alreadyDisposed: true, pending: [], errors: [], warnings: [] };
    disposing = true;
    const t = when === undefined || when === null ? now() : Math.max(now(), Number(when) || 0);
    const results = Array.from(hosts.keys()).map(id => disposeInstanceDetailed(id, t));
    const pendingInstances = results.filter(result => !result.ok);
    const errors = pendingInstances.flatMap(result => result.errors || []);
    const warnings = results.flatMap(result => result.warnings || []);
    const orphanReport = retryOrphaned(t);
    orphanReport.reports.forEach(report => errors.push(...(report.errors || [])));
    if (hosts.size || orphanedResources.length) {
      return { ok: false, pending: { hosts: Array.from(hosts.keys()), orphaned: orphanedResources.length }, errors, warnings, orphaned: orphanReport };
    }

    if (typeof registry.disposeDetailed === 'function') {
      try {
        const rr = registry.disposeDetailed(t);
        if (!rr.ok) {
          (rr.errors || []).forEach(e => errors.push(e));
          return { ok: false, pending: rr.pending || [], errors, warnings: warnings.concat(rr.warnings || []) };
        }
        warnings.push(...(rr.warnings || []));
      } catch (e) {
        errors.push({ phase: 'registry-dispose', message: e && e.message ? e.message : String(e) });
        return { ok: false, pending: ['registry'], errors, warnings };
      }
    } else {
      try { registry.dispose(t); } catch (e) {
        errors.push({ phase: 'registry-dispose', message: e && e.message ? e.message : String(e) });
        return { ok: false, pending: ['registry'], errors, warnings };
      }
    }

    if (!runtimeDisposed) {
      try { runtime.dispose(); runtimeDisposed = true; }
      catch (e) { errors.push({ phase: 'runtime-dispose', message: e && e.message ? e.message : String(e) }); }
    }
    const detached = detachDetailed();
    if (!detached.ok) errors.push(...detached.errors);
    if (compiled && typeof compiled.dispose === 'function') {
      try { compiled.dispose(); compiled = null; }
      catch (e) { errors.push({ phase: 'compiled-dispose', message: e && e.message ? e.message : String(e) }); }
    }
    if (!outputDisconnected && typeof output.disconnect === 'function') {
      try { output.disconnect(); outputDisconnected = true; }
      catch (e) { errors.push({ phase: 'output-disconnect', message: e && e.message ? e.message : String(e) }); }
    }
    if (errors.length || !runtimeDisposed || !outputDisconnected || attached || compiled) {
      return { ok: false, pending: ['factory-resources'], errors, warnings };
    }
    disposed = true;
    disposing = false;
    return { ok: true, pending: [], errors: [], warnings };
  }

  function dispose(when) {
    if (disposed) return;
    const t = when === undefined || when === null ? now() : Math.max(now(), Number(when) || 0);
    Array.from(hosts.keys()).forEach(id => { try { disposeInstance(id, t); } catch (e) { /* ignore */ } });
    try { registry.dispose(t); } catch (e) { /* ignore */ }
    try { runtime.dispose(); } catch (e) { /* ignore */ }
    try { detach(); } catch (e) { /* ignore */ }
    if (compiled && typeof compiled.dispose === 'function') { try { compiled.dispose(); } catch (e) { /* ignore */ } compiled = null; }
    if (ownsOutput && typeof output.disconnect === 'function') { try { output.disconnect(); } catch (e) { /* ignore */ } }
    disposed = true;
  }

  return {
    create, get, list, setParam, setGain, setMute, disposeInstance, disposeInstanceDetailed, dispose, disposeDetailed, verify, attach, detach, detachDetailed, compileTracks, processTick,
    registry, runtime, output,
    get compiled() { return compiled; },
    get boundTrackIds() { return boundTrackIds.slice(); },
    get attached() { return attached; },
    get disposed() { return disposed; },
    get hostCount() { return hosts.size; },
    get orphanedCount() { return orphanedResources.length; },
    get disposedCount() { return disposedHosts.length; },
    get ownsOutput() { return ownsOutput; }
  };
};

/* Gestionnaire d'hydratation ATOMIQUE avec staging.
   Ordre impose : valider -> construire un runtime temporaire -> creer toutes les instances -> appliquer les parametres
   -> connecter les sorties -> verifier que toutes sont operationnelles -> basculer -> detruire l'ancien runtime.
   En cas d'echec : le runtime temporaire est detruit, l'ancien reste intact (jamais de projet partiellement charge). */
GTS3.createAcidRuntimeManager = function (options) {
  options = options || {};
  const ac = options.ac;
  if (!ac) throw new TypeError('createAcidRuntimeManager : ac requis');
  if (typeof options.createEngine !== 'function') throw new TypeError('createAcidRuntimeManager : createEngine requis');
  if (!GTS3.InstanceModel || !GTS3.TrackModel) throw new Error('createAcidRuntimeManager : InstanceModel/TrackModel requis');
  const createEngine = options.createEngine;
  const paramSchema = options.paramSchema || null;
  const destination = options.destination || null;
  let current = null, bindings = [], notes = [], lastError = null, generation = 0, disposed = false, disposing = false;
  const stagedHandles = new Set();
  const retiredRuntimes = new Set();
  const now = () => Number.isFinite(ac.currentTime) ? ac.currentTime : 0;

  function emptySwap(when) {
    const old = current;
    current = null; bindings = []; notes = []; generation++; lastError = null;
    if (old) {
      try { old.detach(); } catch (e) { /* ignore */ }
      try { old.dispose(when); } catch (e) { /* ignore */ }
    }
  }

  /* Prépare un runtime isolé sans toucher au runtime actif.
     Le handle retourné sépare explicitement publication, abandon et retraite de l'ancien runtime.
     Aucun attachement à la destination live n'est effectué, sauf stagingDestination explicite. */
  function prepare(instances, tracks, opts) {
    if (disposed || disposing) return { ok: false, error: 'gestionnaire runtime dispose ou en nettoyage', notes: [] };
    opts = opts || {};
    const when = opts.when === undefined ? now() : Math.max(now(), Number(opts.when) || 0);
    const expectedCurrent = current;
    const expectedGeneration = generation;
    const im = GTS3.InstanceModel.sanitize(instances, { paramSchema });
    if (!im.ok) { lastError = im.error; return { ok: false, error: im.error, notes: im.notes || [] }; }
    const tm = GTS3.TrackModel.sanitize(tracks || []);
    if (!tm.ok) { lastError = tm.error; return { ok: false, error: tm.error, notes: im.notes || [] }; }
    const bd = GTS3.InstanceModel.bind(im.instances, tm.tracks);
    const allNotes = (im.notes || []).concat(tm.notes || [], bd.notes || []);
    if (!bd.ok) { lastError = bd.error; return { ok: false, error: bd.error, notes: allNotes }; }

    let temp = null;
    let state = 'prepared';
    try {
      if (bd.bindings.length) {
        temp = GTS3.createInstrumentFactory({ ac, createEngine, paramSchema });
        const instById = new Map(im.instances.map(i => [i.instanceId, i]));
        for (const b of bd.bindings) {
          const spec = instById.get(b.instanceId);
          temp.create(spec, { trackId: b.trackId, roleId: b.roleId, gain: b.gain, mute: b.mute }, { when });
        }
        temp.verify();
        temp.compileTracks(tm.tracks, bd.bindings);
        const list = temp.list();
        if (list.length !== bd.bindings.length || !list.every(h => h.ready)) {
          throw new Error('toutes les instances ne sont pas operationnelles');
        }
        if (opts.stagingDestination) temp.attach(opts.stagingDestination);
      }

      const handle = {
        verify() {
          if (state !== 'prepared') throw new Error('staging Acid non disponible : ' + state);
          if (temp) temp.verify();
          return true;
        },
        publish() {
          if (state !== 'prepared') throw new Error('staging Acid deja consomme : ' + state);
          if (disposed || disposing) throw new Error('gestionnaire runtime dispose avant publication');
          if (current !== expectedCurrent || generation !== expectedGeneration) {
            throw new Error('conflit de generation : runtime actif modifie pendant le staging');
          }
          // Section synchrone et sans callback : conserver l'ancien runtime pour sa retraite post-commit.
          const previousRuntime = current;
          if (previousRuntime) retiredRuntimes.add(previousRuntime);
          const previousBindings = bindings.slice();
          const previousNotes = notes.slice();
          current = temp;
          bindings = bd.bindings.slice();
          notes = allNotes.slice();
          generation++;
          lastError = null;
          state = 'published';
          stagedHandles.delete(handle);
          return {
            ok: true,
            runtime: current,
            previousRuntime,
            previousBindings,
            previousNotes,
            generation,
            hosts: current ? current.list() : [],
            bindings: bindings.slice(),
            unbound: bd.unbound,
            notes: notes.slice()
          };
        },
        abort() {
          if (state === 'aborted') return { ok: true, alreadyAborted: true };
          if (state === 'published') return { ok: false, error: 'staging deja publie : abort interdit' };
          if (state !== 'prepared' && state !== 'cleanup-pending') return { ok: false, error: 'etat staging invalide : ' + state };
          let cleanup;
          if (!temp) cleanup = { ok: true };
          else if (typeof temp.disposeDetailed === 'function') cleanup = temp.disposeDetailed(when);
          else {
            try { temp.detach(); temp.dispose(when); cleanup = { ok: true }; }
            catch (e) { cleanup = { ok: false, pending: true, errors: [{ message: e && e.message ? e.message : String(e) }] }; }
          }
          if (cleanup.ok) {
            state = 'aborted';
            stagedHandles.delete(handle);
            return { ok: true, cleanup };
          }
          state = 'cleanup-pending';
          return { ok: false, pending: true, cleanup };
        },
        get state() { return state; },
        get bindings() { return bd.bindings.slice(); },
        get notes() { return allNotes.slice(); },
        get unbound() { return bd.unbound.slice(); }
      };
      stagedHandles.add(handle);
      return { ok: true, staged: handle, hosts: temp ? temp.list() : [], bindings: bd.bindings.slice(), unbound: bd.unbound, notes: allNotes };
    } catch (e) {
      const msg = e && e.message ? e.message : String(e);
      let cleanup = { ok: true };
      if (temp) {
        try {
          cleanup = typeof temp.disposeDetailed === 'function'
            ? temp.disposeDetailed(when)
            : (temp.detach(), temp.dispose(when), { ok: true });
        } catch (x) {
          cleanup = { ok: false, pending: true, errors: [{ message: x && x.message ? x.message : String(x) }] };
        }
        if (!cleanup.ok) retiredRuntimes.add(temp);
      }
      lastError = msg;
      return { ok: false, error: msg, notes: allNotes, cleanup };
    }
  }

  function retireRuntime(runtime, when) {
    if (!runtime) return { ok: true, alreadyRetired: true };
    let report;
    try {
      report = typeof runtime.disposeDetailed === 'function'
        ? runtime.disposeDetailed(when)
        : (runtime.detach(), runtime.dispose(when), { ok: true });
    } catch (e) {
      report = { ok: false, pending: true, errors: [{ message: e && e.message ? e.message : String(e) }] };
    }
    if (report.ok) retiredRuntimes.delete(runtime);
    else retiredRuntimes.add(runtime);
    return report;
  }

  function retryCleanup(when) {
    const reports = [];
    Array.from(retiredRuntimes).forEach(runtime => reports.push(retireRuntime(runtime, when)));
    return {
      ok: retiredRuntimes.size === 0,
      pending: retiredRuntimes.size,
      reports
    };
  }

  function hydrate(instances, tracks, opts) {
    if (disposed || disposing) return { ok: false, error: 'gestionnaire runtime dispose ou en nettoyage', notes: [] };
    opts = opts || {};
    const dest = opts.destination !== undefined ? opts.destination : destination;
    const when = opts.when === undefined ? now() : Math.max(now(), Number(opts.when) || 0);
    const stagedResult = prepare(instances, tracks, {
      when,
      stagingDestination: dest || undefined
    });
    if (!stagedResult.ok) return stagedResult;
    let published;
    try {
      published = stagedResult.staged.publish();
    } catch (e) {
      try { stagedResult.staged.abort(); } catch (ignored) { /* best effort */ }
      const msg = e && e.message ? e.message : String(e);
      lastError = msg;
      return { ok: false, error: msg, notes: stagedResult.notes || [] };
    }
    const old = published.previousRuntime;
    const report = old ? retireRuntime(old, when) : { ok: true, alreadyRetired: true };
    const cleanup = { status: report.ok ? 'complete' : 'pending', report };
    return {
      ok: true,
      runtime: published.runtime,
      hosts: published.hosts,
      bindings: published.bindings,
      unbound: published.unbound,
      notes: published.notes,
      cleanup
    };
  }

  function setParam(instanceId, key, value, when) { return !disposed && !disposing && current ? current.setParam(instanceId, key, value, when) : false; }
  function setGain(instanceId, value, when) { return !disposed && !disposing && current ? current.setGain(instanceId, value, when) : false; }
  function setMute(instanceId, muted, when) { return !disposed && !disposing && current ? current.setMute(instanceId, muted, when) : false; }
  function disposeInstance(instanceId, when) { return !disposed && !disposing && current ? current.disposeInstance(instanceId, when) : false; }
  function get(instanceId) { return !disposed && !disposing && current ? current.get(instanceId) : null; }
  function list() { return !disposed && !disposing && current ? current.list() : []; }
  function claimRoles() {
    if (disposed || disposing || !current) return [];
    const roles = new Set();
    for (const h of current.list()) if (h.ready) roles.add(h.roleId);
    return Array.from(roles);
  }
  function disposeDetailed(when) {
    if (disposed) return { ok: true, alreadyDisposed: true, pending: [], errors: [] };
    disposing = true;
    const stagedResults = Array.from(stagedHandles).map(handle => {
      try { return handle.abort(); }
      catch (e) { return { ok: false, pending: true, cleanup: { errors: [{ message: e && e.message ? e.message : String(e) }] } }; }
    });
    const stagedPending = stagedResults.filter(result => !result.ok);
    let activeResult = { ok: true };
    if (current) {
      activeResult = typeof current.disposeDetailed === 'function'
        ? current.disposeDetailed(when)
        : (current.detach(), current.dispose(when), { ok: true });
      if (activeResult.ok) {
        current = null;
        bindings = [];
        notes = [];
      }
    }
    const retiredResult = retryCleanup(when);
    if (stagedPending.length || stagedHandles.size || !activeResult.ok || !retiredResult.ok) {
      return {
        ok: false,
        pending: {
          staged: Array.from(stagedHandles).length,
          activeRuntime: current ? current.hostCount : 0,
          retiredRuntimes: retiredRuntimes.size
        },
        staged: stagedResults,
        active: activeResult,
        retired: retiredResult
      };
    }
    current = null; bindings = []; notes = [];
    generation++;
    disposed = true;
    disposing = false;
    return { ok: true, pending: { staged: 0, activeRuntime: 0, retiredRuntimes: 0 }, staged: stagedResults, active: activeResult, retired: retiredResult };
  }
  function dispose(when) { return disposeDetailed(when); }

  return {
    prepare, hydrate, setParam, setGain, setMute, disposeInstance, get, list, claimRoles, retireRuntime, retryCleanup, dispose, disposeDetailed,
    get current() { return current; },
    get hosts() { return current ? current.list() : []; },
    get bindings() { return bindings.slice(); },
    get notes() { return notes.slice(); },
    get lastError() { return lastError; },
    get generation() { return generation; },
    get retiredCount() { return retiredRuntimes.size; },
    get disposing() { return disposing; },
    get disposed() { return disposed; }
  };
};
