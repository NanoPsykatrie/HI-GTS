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

## 4. Isolation des caches — état du prototype initial (historique)
`ghi-core.js` utilisait initialement un cache `MEMO` **global au module** (clé `JSON.stringify([réglages, graine])`, vidé au-delà de 24 entrées). Cet état décrit le prototype initial et est désormais partiellement dépassé : depuis la section 12, chaque filtre créé par `createGhiFilter()` possède son propre `FilterContext`/cache et son `dispose()`. Le cache global historique reste disponible uniquement pour l'API `GTS3.GHI.context()` utilisée par l'adaptateur legacy. Cela ne supprime pas encore le singleton ni le wrapper `tickEvents` de cet adaptateur.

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

## 8. Tests — trois niveaux, à ne pas confondre

| Niveau | Commande (dans `workbench/higts-dev4/`) | Ce que cela prouve | Résultat local |
|---|---|---|---|
| **Contrat** (Node, vm, sans navigateur) | `node tests/ghi/test-ghi-contract.js` | Propriétés du filtre et de `tickEvents()` sur des échantillons | 23/23 au prototype initial ; 37/37 en CI #49 (SHA `d459dade`) après les tests d'isolation/configuration/cycle de vie |
| **Intégration** (Node, bundle complet) | `node tests/ghi/test-ghi.js` ; `node tests/v3/test-portabilite.js` ; `node tests/v3/test-v2-intact.js` ; suites `v3-*` | Le bundle construit se comporte comme avant | `ghi-integration` 67/67, `v3-portabilite` 35, `v3-unit` 126, `v3-compat` 59, `v3-musical` 14, `v3-transport` 55, `v3-cc` 33, `v3-audit` 30, `v3-midi-limites` 44 |
| **Navigateur** (Chromium via Playwright) | `node tests/ghi/test-browser-higts.js` ; `v3-browser*` | Le HTML construit se charge et produit du signal audio **dans Chromium CI** (pas de qualité sonore) | `higts-browser` 25/25, `v3-browser` 39, `-midi` 44, `-synth` 45, `-dev3` 52 |

Suite complète : `bash tests/run-all.sh` (≈ 6 min ; elle **régénère** `index.html` et `dist/`, à restaurer par `git checkout -- index.html dist` avant tout commit). Résultat local : 35 OK, 0 échec. Les polices Google sont bloquées dans le bac à sable (sans effet sur les tests).

L'oracle « historique » du test de contrat est le V2 (`engine.js` + `styles.js`) chargé seul dans un contexte vm séparé, sans module V3/GHI ; comparaison par égalité profonde récursive (clés, valeurs, ordre).

### Les 23 assertions de `test-ghi-contract.js` (sortie réelle, ordre d'exécution)
1. oracle valide : mêmes styles dans le V2 seul et dans le bundle complet
2. états générés identiques entre le V2 seul et le bundle complet (même graine, même style)
3. GHI OFF : 32768 ticks (4 styles × 4 graines × 64 mesures × évolution off/on) strictement égaux au V2 historique (0 écarts)
4. GHI ON avec intensité 0 : strictement égal au V2 historique
5. GHI ON : nombre et ordre des événements inchangés
6. GHI ON : 82616 événements, 13795 notes modifiées, 0 violations de la liste blanche {}
7. champs inconnus (foo, bar, undef, null, objets imbriqués, vel, dur, ch, custom…) conservés sur 557 événements, 0 écarts
8. le filtre agit bien sur ces événements enrichis (169 notes modifiées) : le test n'est pas vide
9. les événements reçus (gelés en profondeur) ne sont jamais modifiés
10. sans ghi-adapter.js : la fabrique existe, mais aucun GTS3.ghi, aucun filtre global installé, aucun GTS3.onFault (aucun effet de bord à l'import)
11. créer des instances ne modifie pas tickEvents : sortie identique au V2 historique
12. deux instances avec des réglages différents produisent des sorties différentes (152 ticks)
13. modifier, rebaser ou désactiver une instance n'affecte pas l'autre (pas de singleton partagé)
14. une erreur dans l'instance A (état S invalide, exception levée) ne perturbe pas la sortie de l'instance B
15. instance OFF : le tableau d'origine est rendu tel quel (même objet)
16. la fabrique et l'instance historique GTS3.ghi donnent la même sortie pour les mêmes réglages
17. évolution OFF (P nul) : tickEvents ne dépend que de (S, tick) — ordre quelconque, répétitions et sauts donnent le même résultat (3072 appels, 0 écarts)
18. évolution ON : un appel répété sur un tick qui n'est pas une frontière de mesure est idempotent (P inchangé, mêmes événements) — 4800 appels, 0 écarts
19. évolution ON : un tick de frontière (pas 16, 32…) AVANCE l'état de lecture P : un second appel au même tick modifie P (16/16 scénarios)
20. seek : rejouer evoBar des mesures 1 à ⌊(pos−1)/16⌋ puis appeler tickEvents(pos) redonne exactement la lecture séquentielle (208 sauts, 0 écarts)
21. un état P conservé après un retour en arrière n'est PAS équivalent à un P reconstruit (16/16 scénarios) : un saut doit reconstruire P (ce que fait v4Seek), pas réutiliser l'ancien
22. rendu hors-ligne : renderEvents = concaténation séquentielle de tickEvents depuis un playState neuf (32 scénarios, 0 écarts)
23. GHI ON + évolution : seek identique à la lecture séquentielle (112 sauts, 0 écarts) — le filtre est une fonction pure de (S, tick, événements)

Précision : la plupart de ces assertions agrègent de nombreux appels (le nombre figure dans leur message) ; une assertion échoue si un seul écart existe. Les échantillons sont finis (4 styles × 4 graines × 64 mesures pour l'égalité GHI OFF ; 4 comportements × 4 styles × 2 graines × 32 mesures pour la liste blanche).

### Ce que les tests de contrat NE couvrent pas
`compare()` de la fabrique (une régression y a été trouvée par `ghi-integration`, pas par ce test), `rebase()` avec ancre sur contenu réel, l'entrelacement d'instances sur le cache `MEMO`, la durée de vie/`dispose`, l'interface graphique.

## 9. Limites connues
- Cache `MEMO` global conservé pour l'API historique legacy ; les filtres factory possèdent désormais leur `FilterContext` privé (section 12).
- Adaptateur de compatibilité à effet de bord à l'import et filtre global unique.
- Pas de migration vers le pipeline événementiel (PR #4), pas de double chemin.
- Les couvertures sont échantillonnées (4 styles × 4 graines, 64 mesures) : pas une preuve exhaustive.
- Le test « GHI OFF = historique » prouve l'identité de sortie du V2 ; il ne prouve rien sur le résultat musical du GHI activé (écoute requise).
- `index.html` et `dist/` committés restent les instantanés hérités (sans GHI) ; non régénérés ici.

## 10. Rapport de livraison

- **Branche :** `feat/ghi-filter-factory-prototype` ; PR brouillon #12 (base `integration/higts-dev3-ghi`, empilée sur la PR #7 non modifiée).
- **Commit du prototype :** `fc75b12`. CI du run `51470740607` (SHA `fc75b12`, `pull_request`) : **success** — `ghi-integration` 67, `ghi-contract` 23, `higts-browser` 25, « Résumé : 0 échec(s) ». Un commit documentaire ultérieur déclenche son propre run ; le résultat de ce run est rapporté dans la PR, pas ici (référence circulaire).
- **Régression trouvée et corrigée avant publication :** variable `raw` masquée dans `compare()` (`const raw = raw(...)`) → `ghi-integration` plantait et `higts-browser` échouait 2 fois. Renommée `rawTick`. Une assertion tautologique (`|| true`) a aussi été remplacée par une vraie comparaison.
- **Ce commit documentaire ne modifie aucun fichier de code** (`ghi-core.js`, `ghi-filter.js`, `ghi-adapter.js` inchangés).
- **Statut :** expérimental, non validé, non accepté. Reste à faire (hors périmètre de ce prototype) : isolation du cache `MEMO`, suppression de l'effet de bord à l'import de l'adaptateur, couverture de `compare()`/`rebase()`, audit indépendant, écoute et validation matérielle.

## 11. Extraction de configuration et injection UI (chantier séparé)

La suite du prototype introduit un module pur `src/v3/ghi-config.js` :
- `GTS3.GHIConfig.DEF` : valeurs par défaut gelées ;
- `GTS3.GHIConfig.sane()` : normalisation indépendante du filtre ;
- `copy()` / `copyAnchor()` : snapshots défensifs de la configuration.

`ghi-filter.js` consomme ce schéma partagé. `serialize.js` valide désormais `S.v3ghi` via `GTS3.GHIConfig.sane()`, sans exiger que `GTS3.ghi` ait été créé par l'adaptateur historique.

L'interface `ui6.js` expose maintenant `GTS3.initGhiUI(filterInstance)` au lieu de capturer le singleton à l'import. Le fichier applicatif dédié `ui6-bootstrap.js`, chargé après `ui6.js` et avant `ui2.js`, lui injecte explicitement l'instance legacy. `ui2.js` reste strictement inchangé (contrat SHA V2). Le test navigateur HIGTS vérifie cette injection ; le contrat GHI vérifie la sérialisation d'un projet avec GHI sans adaptateur.

**Limites restantes :** le build portable inclut encore `ghi-adapter.js`, le bootstrap web conserve donc son instance legacy globale ; le cache `MEMO` reste utilisé par cette API legacy, mais les filtres factory possèdent désormais leur `FilterContext` et `dispose()` (section 12). EventPipeline et la séparation des builds restent à réaliser. Cette extraction ne constitue pas encore une architecture plugin ni une preuve de multi-instance instrumentale.

## 12. FilterContext privé et cycle de vie par instance

La suite introduit maintenant `GTS3.GHI.createContext()` dans `ghi-core.js`. Chaque contexte créé possède sa propre `Map` de progression harmonique et expose :
- `context(P, seed, bar)` : lecture harmonique déterministe ;
- `clear()` : vide le cache sans détruire le contexte ;
- `dispose()` : vide le cache et interdit les lectures ultérieures ;
- `size` / `disposed` : diagnostics en lecture seule.

Chaque appel à `GTS3.createGhiFilter()` crée et possède un contexte privé. `ctxAt()`, `filter()`, `compare()` et `rebase()` utilisent ce contexte, et non le cache historique `GTS3.GHI.context()`. Le filtre expose `cacheSize`, `disposed` et `dispose()`. La destruction d'un filtre vide uniquement son cache ; les autres filtres restent utilisables. Le contexte global historique est conservé pour l'adaptateur legacy.

Tests adversariaux ajoutés : caches distincts A/B, destruction répétée, cache vidé, accès runtime bloqué après destruction, et vérification que B continue à fonctionner après destruction de A.

**Limites restantes :** l'adaptateur historique installe toujours un singleton et un wrapper global `tickEvents`. Aucun EventPipeline par instance, aucun branchement multi-instrument dans le transport, aucune séparation complète des bundles et aucune validation audio/DAW/matériel ne sont encore revendiqués.

## 13. Validation FilterContext — CI #49

Sur le SHA `d459dade837ddb25acf4f700f95bfdd34b8d49b1`, GitHub Actions run #49 (`51603951116`) : **success**, suite `tests/run-all.sh` avec **0 échec**.
- `v2-intact` 11/11 ;
- `ghi-integration` 67/67 ;
- `ghi-contract` 37/37 ;
- `v3-browser-midi` 44/44 ;
- `v3-browser-synth` 45/45 ;
- `higts-browser` 25/25 ;
- build déterministe et artefact standalone téléversé (ID `17776565821`, SHA-256 `cfa002aa62b85bba37cb5c2728af8582e81227a3aebca3e9cf1144791ead2fbb`).

Les cinq assertions ajoutées couvrent : destruction idempotente et cache vidé ; refus des appels runtime après destruction ; indépendance du cache B après destruction de A ; destruction séparée de B ; `clear()` suivi d'une réutilisation puis `dispose()`.

Une première exécution de cette branche a échoué sur deux tests de panne qui injectaient encore l'erreur dans l'ancien point d'entrée global `GTS3.GHI.context()`. Le filtre factory utilisant maintenant un contexte privé, les tests ont été corrigés pour injecter la panne sur le chemin V2 effectivement appelé par `params()`. Le run final #49 passe. Cette validation automatisée ne remplace ni écoute, ni DAW, ni essai MIDI matériel.

## 14. Primitive EventPipeline indépendant (non branché au transport)

Un module portable `src/v3/event-pipeline.js` expose `GTS3.createEventPipeline()`. Il ne patch pas `tickEvents`, ne crée pas de singleton et ne dépend ni du DOM, ni de l'audio, ni du MIDI. Chaque pipeline possède son propre registre.

Contrat :
- `add(id, filter, {priority, enabled})` : ajoute une fonction ou une instance exposant `filter()` ; ID et référence de filtre uniques dans le pipeline ;
- ordre stable : priorité numérique croissante, puis ordre d'enregistrement ;
- `remove()`, `setEnabled()`, `clear()`, `list()` : gestion explicite du registre ;
- `process(S, events, tick)` : chaîne séquentiellement les filtres ; sans filtre actif, renvoie le tableau d'origine ;
- erreur ou valeur de retour non-tableau : filtre fautif désactivé, événements précédents conservés, notification `onError`, filtres suivants continués ;
- changements d'inscriptions pendant un traitement visibles au traitement suivant (snapshot par tick) ;
- `dispose()` vide le registre et bloque les traitements ultérieurs, sans appeler implicitement `dispose()` sur les filtres : leur propriétaire les détruit explicitement.

Une suite dédiée `tests/v3/test-event-pipeline.js` couvre priorités, ordre stable, instances GHI réelles, absence de modification du singleton, doublons, erreurs, réentrance, modifications pendant le traitement, isolation de deux pipelines et cycle de vie.

**Limite importante :** ce primitive n'est pas encore connecté à `tickEvents`, au transport, aux pistes ou au mixer. Il prouve l'existence d'une chaîne multi-filtre isolée, pas encore l'exécution simultanée de plusieurs instruments GHI dans le séquenceur. Le branchement au chemin de génération doit rester un chantier distinct avec preuve GHI OFF byte-identique.

## 15. Source de tick explicite pour pipeline par instance

Un premier pont opt-in est ajouté sans modifier le chemin historique :
- `GTS3.v2.rawTickEvents(S, P, B, tick)` est le point d'accès unique au générateur brut ; il contourne le wrapper GHI global s'il est installé ;
- `GTS3.tickEventsWithPipeline(S, P, B, tick, pipeline)` produit les événements bruts puis les passe au pipeline explicitement fourni ;
- le helper ne remplace ni ne modifie `tickEvents`, ne change pas `GTS3.ghi` et ne choisit aucun pipeline global.

Tests : pipeline vide = égalité profonde avec le chemin historique GHI OFF sur 128 ticks ; deux pipelines contenant des filtres GHI TENSION et TRANSFORM appliquent leurs sorties indépendantes au même projet ; la référence de `E.tickEvents` et le singleton historique restent inchangés.

**Limite :** ce helper est un point d'entrée explicite pour un futur scheduler/runtime par instance. L'interface audio actuelle et le transport ne l'appellent pas encore. Le séquenceur principal continue d'utiliser son chemin historique tant que l'intégration et les tests de non-régression ne sont pas terminés.

## 14. Routage GHI multi-instance par IDs stables

Le FilterContext peut maintenant inclure `instrumentId` et `trackId` facultatifs. Lorsqu'ils sont fournis, `filterWithContext()` ne traite que les événements dont les deux identifiants correspondent exactement. Les contextes legacy, qui ne renseignent pas ces IDs, conservent le filtrage historique par rôle Acid/Lead.

La primitive `EventPipeline` de la PR #30 accepte des fonctions de filtre. Un hôte peut donc enregistrer chaque instance GHI avec une fermeture sur son FilterContext :

```js
pipeline.add('acid-A', (S, events, tick) =>
  filterA.filterWithContext(contextA, events, tick));
pipeline.add('acid-B', (S, events, tick) =>
  filterB.filterWithContext(contextB, events, tick));
```

Le test `tests/v3/test-event-pipeline.js` vérifie deux instances Acid routées vers des IDs d'instrument et de piste différents, ainsi qu'un événement de même instrument mais d'une autre piste qui doit rester inchangé. Cela prouve le routage de la primitive sur des événements synthétiques, pas encore l'émission de ces IDs par le générateur réel ni leur branchement dans le scheduler audio/UI.

## 15. Séparation du bundle portable et de l'adaptateur application

Le build distingue désormais deux périmètres :

- `index.html` et `dist/artifact-fragment.html` utilisent `APP_ENGINE_FILES`, qui inclut l'adaptateur historique `ghi-adapter.js` et conserve le branchement singleton `GTS3.ghi → tickEvents` nécessaire à l'application actuelle ;
- `dist/gts3-engine.js` utilise `PORTABLE_ENGINE_FILES`, qui inclut CORE/CONFIG/FILTER GHI et EventPipeline, mais exclut `ghi-adapter.js`. Il ne crée donc pas de singleton GHI ni de wrapper automatique autour de `tickEvents`.

Un test de contrat dédié inspecte les deux artefacts, puis charge réellement `dist/gts3-engine.js` sous Node sans navigateur. Il vérifie l'exposition des API GHI/FilterContext/EventPipeline, l'absence de `GTS3.ghi`, et le fonctionnement d'un filtre GHI routé.

**Portée exacte :** ce bundle portable reste le moteur GTS V3 actuel (avec ses adaptateurs V2 internes) et n'est pas encore un SDK GHI autonome, un moteur DSP, un plugin natif ou un standalone audio. Cette étape retire seulement l'effet de bord singleton GHI de l'artefact moteur portable.
