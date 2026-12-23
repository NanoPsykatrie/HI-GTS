/* GTS V3 — EVENT PIPELINE (additif, sans remplacement du chemin historique).
   Contrat : une instance possède sa source et sa liste ordonnée de filtres.
   Aucun global tickEvents n'est modifié ici. Les consommateurs historiques restent inchangés.
   Les filtres doivent être déterministes et ne pas muter les événements reçus. */
GTS3.events = (() => {
  function create(options = {}) {
    if (typeof options.source !== 'function') throw new TypeError('EventPipeline: source() requise');
    const filters = [];
    let disposed = false, nextId = 1;
    function use(id, filter, priority = 0) {
      if (disposed) throw new Error('EventPipeline: instance détruite');
      if (typeof filter !== 'function') throw new TypeError('EventPipeline: filter() requise');
      const entry = { token: nextId++, id: String(id || 'filter'), filter, priority: Number(priority) || 0 };
      filters.push(entry);
      filters.sort((a, b) => a.priority - b.priority || a.token - b.token);
      let active = true;
      return () => { if (!active) return; active = false; const i = filters.indexOf(entry); if (i >= 0) filters.splice(i, 1); };
    }
    function process(state, pattern, base, tick, context) {
      if (disposed) throw new Error('EventPipeline: instance détruite');
      const raw = options.source(state, pattern, base, tick);
      if (!Array.isArray(raw)) throw new TypeError('EventPipeline: source doit retourner un tableau');
      let current = raw;
      for (const entry of filters.slice()) {
        try {
          const result = entry.filter(state, current, tick, context);
          if (!Array.isArray(result)) throw new TypeError('filtre doit retourner un tableau');
          current = result;
        } catch (error) {
          if (typeof options.onError === 'function') options.onError(error, entry.id, raw);
          if (options.failOpen === false) throw error;
          return raw;
        }
      }
      return current;
    }
    return Object.freeze({
      process,
      use,
      filters: () => filters.map(({ token, id, priority }) => ({ token, id, priority })),
      dispose: () => { disposed = true; filters.length = 0; },
      get disposed() { return disposed; }
    });
  }
  return Object.freeze({ create });
})();
