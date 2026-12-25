/* ---------- GTS V3 : GHI — adaptateur de compatibilité (SEUL code qui connaît S et les événements historiques) ----------
   Le filtrage est assuré par une instance indépendante de `GTS3.createGhiFilter` (ghi-filter.js, chargé avant ce fichier).
   Cet adaptateur expose l'API historique `GTS3.ghi` pour l'interface, la sérialisation et les tests existants, et installe
   UNE seule passerelle de compatibilité sur le `tickEvents` historique (les consommateurs live/export ne sont pas migrés).
   Le filtre lui-même ne patche rien : plusieurs instances indépendantes peuvent être créées via `GTS3.createGhiFilter` ou
   `GTS3.ghi.createFilter` et branchées sur `GTS3.events` sans toucher à cette passerelle.
   GHI inactif (ou intensité 0) : le tableau d'événements d'origine est rendu TEL QUEL (même objet). */
GTS3.ghi = (() => {
  if (GTS3.ghi && GTS3.ghi._compatFactory === true) return GTS3.ghi;
  if (typeof GTS3.createGhiFilter !== 'function') throw new Error('GHI adapter: ghi-filter.js doit être chargé avant ghi-adapter.js');
  let compat = null;
  /* Compatibilité de l'ancien point d'entrée global : l'interface et les tests historiques lisent GTS3._fault. */
  GTS3.onFault = () => { if (compat) compat.disable(); };
  const instance = GTS3.createGhiFilter(null, {
    onFault: msg => {
      GTS3._fault = msg;
      if (typeof GTS3.onFault === 'function') { try { GTS3.onFault(msg); } catch (_) { } }
    }
  });
  compat = instance;
  /* Une seule installation : core3.js conserve le garde-fou `_rawTick` ; recharger cet adaptateur ne réinstalle rien. */
  GTS3.v2.installTickFilter((S, evs, tk) => instance.filter(S, evs, tk));
  return {
    _compatFactory: true,
    DEF: instance.DEF,
    get: instance.get,
    set: instance.set,
    replace: instance.replace,
    rebase: instance.rebase,
    clearAnchor: instance.clearAnchor,
    disable: instance.disable,
    reset: instance.reset,
    dispose: instance.dispose,
    getFault: instance.getFault,
    clearFault: instance.clearFault,
    sane: instance.sane,
    filter: instance.filter,
    eventFilter: instance.eventFilter,
    compare: (S, bars, c) => instance.compare(S, bars, c, GTS3._rawTick),
    ctxAt: instance.ctxAt,
    params: instance.params,
    createFilter: GTS3.createGhiFilter
  };
})();
