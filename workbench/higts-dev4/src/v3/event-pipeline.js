/* GTS V3 — pipeline événementiel portable, sans branchement global.
   Chaque pipeline possède ses registrations et son cycle de vie. Aucun patch de tickEvents,
   aucun accès DOM/audio/MIDI, aucune destruction implicite des filtres enregistrés. */
GTS3.createEventPipeline = function (options) {
  options = options || {};
  const entries = new Map();
  const onError = typeof options.onError === 'function' ? options.onError : () => {};
  let sequence = 0, disposed = false, processing = false;
  const assertActive = () => { if (disposed) throw new Error('GHI event pipeline disposed'); };
  const ordered = () => Array.from(entries.values()).sort((a, b) => a.priority - b.priority || a.sequence - b.sequence);
  function add(id, filter, opts) {
    assertActive(); opts = opts || {};
    if (typeof id !== 'string' || !id.trim()) throw new TypeError('pipeline filter id must be a non-empty string');
    if (entries.has(id)) throw new Error('pipeline filter already registered: ' + id);
    if (!(typeof filter === 'function' || (filter && typeof filter.filter === 'function'))) throw new TypeError('pipeline filter must be a function or expose filter()');
    for (const existing of entries.values()) if (existing.filter === filter) throw new Error('pipeline filter instance already registered: ' + existing.id);
    const priority = opts.priority == null ? 0 : Number(opts.priority);
    if (!Number.isFinite(priority)) throw new TypeError('pipeline priority must be finite');
    entries.set(id, { id, filter, priority, sequence: sequence++, enabled: opts.enabled !== false, failures: 0 });
    return id;
  }
  function remove(id) { assertActive(); return entries.delete(id); }
  function setEnabled(id, enabled) {
    assertActive(); const e = entries.get(id); if (!e) return false;
    e.enabled = !!enabled; return true;
  }
  function clear() { assertActive(); entries.clear(); }
  function list() {
    assertActive();
    return ordered().map(e => ({ id: e.id, priority: e.priority, enabled: e.enabled, failures: e.failures }));
  }
  function process(S, events, tick) {
    assertActive();
    if (processing) throw new Error('GHI event pipeline is not reentrant');
    if (!Array.isArray(events)) throw new TypeError('pipeline events must be an array');
    const active = ordered().filter(e => e.enabled);
    if (!active.length) return events;
    let current = events;
    processing = true;
    try {
      for (const entry of active) {
        if (disposed) break;
        try {
          const next = typeof entry.filter === 'function'
            ? entry.filter(S, current, tick)
            : entry.filter.filter(S, current, tick);
          if (!Array.isArray(next)) throw new TypeError('filter "' + entry.id + '" did not return an event array');
          current = next;
        } catch (error) {
          entry.failures++;
          entry.enabled = false; // un filtre défaillant est isolé ; réactivation explicite via setEnabled()
          try { onError({ id: entry.id, error, tick }); } catch (ignored) { /* observateur non fiable : ne casse pas le pipeline */ }
        }
      }
      return current;
    } finally { processing = false; }
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    entries.clear(); // les filtres enregistrés restent possédés par leur appelant
  }
  return {
    add, remove, setEnabled, clear, list, process, dispose,
    get size() { return entries.size; },
    get disposed() { return disposed; }
  };
};

/* Explicit, opt-in generation path. It reads raw V2 events through the single adapter seam,
   then applies only the caller-supplied pipeline. It never changes global tickEvents. */
GTS3.tickEventsWithPipeline = function (S, P, B, tick, pipeline, identityResolver) {
  if (!pipeline || typeof pipeline.process !== 'function') throw new TypeError('an EventPipeline instance is required');
  const raw = GTS3.v2.rawTickEvents(S, P, B, tick);
  /* Identity enrichment is explicit and opt-in so an empty pipeline without a resolver
     remains deeply identical to the legacy generator output. */
  const events = identityResolver == null ? raw : GTS3.eventIdentity.normalize(raw, identityResolver);
  return pipeline.process(S, events, tick);
};
