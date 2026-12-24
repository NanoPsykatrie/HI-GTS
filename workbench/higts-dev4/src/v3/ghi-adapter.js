/* ---------- GTS V3 : GHI — adaptateur (SEUL code qui connaît S et les événements) ----------
   Adaptateur HISTORIQUE (compatibilité) : instance par défaut GTS3.ghi, branchée sur tickEvents au chargement. La logique est dans ghi-filter.js (GTS3.createGhiFilter).
   Filtre d'événements : re-décide la HAUTEUR des notes acid/lead ; ne touche ni au rythme, ni aux durées, ni aux vélocités, ni aux accents, ni aux slides.
   GHI inactif (ou intensité 0) : le tableau d'événements d'origine est rendu TEL QUEL (même objet). Fonction pure de (graine, réglages, tick) : lecture = export.
   Réglages : persistés dans S.v3ghi via serialize.js / ui6.js ; l'export V2 les retire volontairement. Voir docs/28. */
GTS3.ghi = (() => {
  const g = GTS3.createGhiFilter();
  GTS3.onFault = () => { g.disable(); };
  GTS3.v2.installTickFilter((S, evs, tk) => g.filter(S, evs, tk));
  return g;
})();
