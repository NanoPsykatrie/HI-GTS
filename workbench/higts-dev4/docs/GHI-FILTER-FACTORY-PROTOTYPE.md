# GHI — fabrique `createGhiFilter()` (PROTOTYPE EXPÉRIMENTAL, NON VALIDÉ)

**Statut : expérimental, non validé, non accepté.** Ce document accompagne la branche `feat/ghi-filter-factory-prototype`, publiée pour conservation et évaluation (contre-audit indépendant attendu). Aucune écoute, aucun test matériel, aucun test DAW. Ce n'est pas une refonte du CORE.

Niveaux de preuve (vocabulaire du dépôt) : *implemented*, *unit-tested* (contrat, Node), *browser-tested* (suite existante, Chromium CI). Rien n'est *listened* ni *hardware-validated*.

## 1. Architecture

| Fichier | Rôle |
|---|---|
| `src/v3/ghi-core.js` | Mathématiques GHI, **inchangé** (identique au blob dev.1). |
| `src/v3/ghi-filter.js` (**nouveau**) | `GTS3.createGhiFilter(config?)` : fabrique d'instances autonomes. N'installe rien. |
| `src/v3/ghi-adapter.js` (réécrit) | Couche de compatibilité mince : crée **une** instance, la publie en `GTS3.ghi`, branche `GTS3.onFault` et `GTS3.v2.installTickFilter`. Comportement observable identique à l'ancien adaptateur. |
| `build.js`, `tests/v3/load.js` | Ordre explicite : `ghi-core.js` → `ghi-filter.js` → `ghi-adapter.js`. |

Une instance expose : `DEF, get, set, replace, rebase, clearAnchor, disable, sane, filter, compare, ctxAt, params`.
Contrat de `filter(S, evs, tk)` : ne re-décide que la hauteur (`note`, et `prev`) des événements `acid`/`lead` ; copie superficielle des seuls événements modifiés ; jamais de mutation des événements reçus ; GHI inactif ou intensité 0 → **le même tableau** est rendu.

## 2. Gestion des instances
Chaque appel à `createGhiFilter()` crée une configuration, une ancre et des méthodes propres (fermeture). Pas de singleton dans la fabrique. Le singleton `GTS3.ghi` n'existe que dans `ghi-adapter.js`, uniquement pour la compatibilité de l'interface actuelle.

## 3. Isolation des configurations
`cfg` est une variable locale à la fermeture. `set`, `replace`, `rebase`, `clearAnchor` et `disable` n'agissent que sur l'instance appelée. Testé (instances A/B, réglages différents, sorties différentes, B inchangée après modification/rebase/désactivation de A).

## 4. Isolation des caches — **NON isolée**
`ghi-core.js` garde un cache de progression `MEMO` **global au module** (clé `JSON.stringify([réglages, graine])`, vidé au-delà de 24 entrées). Il n'a pas été modifié (le noyau reste identique à dev.1). La clé est déterministe et la valeur ne dépend que de la clé, donc le partage **ne devrait pas** changer les sorties ; cette hypothèse n'est testée qu'indirectement (deux instances aux réglages différents). Pas de test d'entrelacement intensif, pas de contrôle du cycle de vie par instance, pas de `dispose()`. À traiter avant tout usage multi-instance sérieux (plugin).

## 5. Gestion des erreurs
- La **fabrique ne rattrape pas** les exceptions : `instance.filter(null, …)` lève. L'appelant décide.
- Le « fail-open » reste dans le wrapper global de `core3.js` (`installTickFilter`) : exception → événements d'origine rendus, `GTS3._fault` renseigné, `GTS3.onFault` appelé. L'adaptateur de compatibilité y branche `disable()` de **son** instance.
- Une erreur dans une instance n'altère pas la sortie d'une autre (testé).
- Limite : le wrapper global reste un chemin unique pour tout le processus (« premier installateur gagne »).

## 6. Comportement à l'import
- Charger `ghi-core.js` + `ghi-filter.js` seuls : aucun `GTS3.ghi`, aucun `GTS3._rawTick`, aucun `GTS3.onFault`, `tickEvents` non enveloppé (testé).
- Charger `ghi-adapter.js` : **effet de bord conservé volontairement** (installe le filtre global et `onFault`), pour ne pas changer le comportement du bundle actuel.

## 7. Contrat de `tickEvents()` (caractérisé, pas imposé)
- Évolution OFF (`P` nul) : fonction pure de `(S, tick)` ; ordre, répétitions et sauts quelconques donnent le même résultat.
- Évolution ON : `P` est un accumulateur. Un tick de frontière (`tk>0 && tk%16===0`) appelle `evoBar` et **avance** `P` ; l'appeler deux fois n'est pas idempotent. Un tick hors frontière l'est.
- Seek : reconstruire `P` (`playState` neuf + `evoBar` pour les mesures 1…⌊(pos−1)/16⌋), comme `v4Seek`, redonne exactement la lecture séquentielle ; réutiliser un ancien `P` après retour en arrière ne le garantit pas.
- Rendu hors-ligne : `renderEvents` = concaténation séquentielle depuis un `playState` neuf.
- Les appels non monotones ne sont **pas interdits** : le comportement est seulement documenté et testé.

## 8. Tests
**Contrat (Node, sans navigateur) : `tests/ghi/test-ghi-contract.js`, 23 assertions.** Lancé aussi dans `run-all.sh` (ligne `ghi-contract`). L'oracle « historique » est le V2 (`engine.js` + `styles.js`) chargé seul dans un contexte vm séparé, sans aucun module V3/GHI. Comparaison par égalité profonde récursive (clés, valeurs, ordre).
**Intégration (existants, non modifiés par ce prototype) :** `ghi-integration` (67), suites V3, `higts-browser` (Chromium, correctif de la PR #7 inclus dans la base de cette branche).
Les résultats exacts figurent dans la description de la PR.

## 9. Limites connues
- Cache `MEMO` global (section 4).
- Adaptateur de compatibilité à effet de bord à l'import et filtre global unique.
- Pas de migration vers le pipeline événementiel (PR #4), pas de double chemin.
- Les couvertures sont échantillonnées (4 styles × 4 graines, 64 mesures) : pas une preuve exhaustive.
- Le test « GHI OFF = historique » prouve l'identité de sortie du V2 ; il ne prouve rien sur le résultat musical du GHI activé (écoute requise).
- `index.html` et `dist/` committés restent les instantanés hérités (sans GHI) ; non régénérés ici.
