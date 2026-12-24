# Revue indépendante — architecture GHI multi-instance / plugin

**Statut :** analyse statique indépendante, lecture seule du runtime.  
**Référence :** `ceb34c9bfab4876b83e70be9706fcaf32cb3e0b4` (`feat/ghi-filter-factory-prototype`).  
**Périmètre :** code publié sous `workbench/higts-dev4/`. Aucun test exécuté dans cette mission ; les références aux tests existants sont des constats de code/doc, pas une nouvelle exécution.  
**Aucun fichier runtime modifié.**

## 1. Résumé exécutif

La factory `createGhiFilter()` isole bien sa configuration et ses méthodes par fermeture, mais le produit reste raccordé à un singleton global par `ghi-adapter.js`. Le bundle dit portable inclut lui aussi cet adaptateur. La prochaine étape ne doit donc pas être un simple déplacement du cache : il faut séparer trois frontières :

1. **GHI Core** : calcul harmonique pur + runtime/cache explicitement possédé.
2. **Event pipeline** : application explicite, une fois, par instance de moteur.
3. **Compatibilité UI V2/V3** : adaptateur global optionnel, activé explicitement par le bootstrap historique.

Le risque le plus important repéré en plus des cinq sujets déjà listés est la dépendance transversale à `GTS3.ghi` dans l'interface et la sérialisation. Retirer l'adaptateur sans traiter ces consommateurs casserait des chemins existants.

## 2. Constats vérifiables dans le code

| Sujet | Preuve source | Constat |
|---|---|---|
| Cache global | `src/v3/ghi-core.js`, `prog()` | `const MEMO = new Map()` est au niveau module. Clé `JSON.stringify([P, seed])`; les tableaux de progression sont étendus jusqu'à la mesure demandée. |
| Éviction | même fonction `prog()` | Quand une nouvelle clé arrive et que `MEMO.size > 24`, le cache entier est vidé. Ce n'est pas une limite de taille des tableaux ni un cycle de vie par instance. |
| Dépendance à l'état V2 | `src/v3/ghi-filter.js`, `params()`, `ctxAt()`, `filter()` | La factory reçoit `S` et lit `S.root`, `S.scale`, `S.seed`, `S.tracks` et les verrous des pistes ; elle utilise aussi `GTS3.v2.scales()`, `clamp()` et `hash01()`. |
| Adaptateur global | `src/v3/ghi-adapter.js` | À l'import, crée `GTS3.ghi`, remplace `GTS3.onFault` et appelle `installTickFilter()`. |
| Patch du moteur | `src/v3/core3.js`, `GTS3.v2.installTickFilter()` | Capture `tickEvents` dans `GTS3._rawTick`, remplace la fonction globale, puis appelle un filtre unique. Si `_rawTick` existe déjà, les installations suivantes sont ignorées (« premier installateur gagne »). L'erreur et le callback sont également globaux (`GTS3._fault`, `GTS3.onFault`). |
| Double application | `ghi-filter.js` + `ghi-adapter.js` | L'API publique `filter()` ne porte aucun identifiant de passage ni garde anti-double-wrap. Un appel manuel après le wrapper historique peut réappliquer GHI. |
| Bundle portable | `build.js` | La liste V3 contient `ghi-adapter.js`. Le bundle `dist/gts3-engine.js` concatène `ENGINE_FILES`, donc inclut cet adaptateur et son installation globale, même sans DOM/audio/UI. |
| Couplage UI | `src/ui6.js` | Capture `const G = GTS3.ghi` directement au chargement. |
| Couplage sérialisation | `src/v3/serialize.js`, `GTS3.toProject()` | Si `S.v3ghi` existe, appelle `GTS3.ghi.sane()`. Exclure l'adaptateur sans remplacer ce service casse ce chemin. |

Les tests de contrat savent charger le moteur sans `ghi-adapter.js` et vérifier que la factory seule ne patch pas `tickEvents`. C'est une preuve utile du module isolé, mais cela ne décrit pas le bundle portable réellement produit par `build.js`, qui inclut aujourd'hui l'adaptateur.

## 3. Analyse des cinq chantiers

### A. Cache `MEMO` — P1 avant host multi-slot soutenu

**Risque établi :** partage global et absence de libération par instance. La clé inclut paramètres et graine, ce qui réduit le risque de contamination des résultats entre configurations ; ce n'est pas une preuve d'isolation du cycle de vie. Les tableaux peuvent croître avec la mesure la plus éloignée demandée. L'éviction globale au-delà de 24 clés peut provoquer des recomputations/cache churn lorsque plusieurs instances alternent.

**Direction recommandée :**
- Introduire un runtime GHI possédant son cache : `GTS3.GHI.createRuntime()` → `context/resolve/dispose`, ou équivalent.
- Chaque filtre possède son runtime/cache par défaut ; aucune Map mutable partagée.
- Garder les fonctions mathématiques et tables de gammes immuables au niveau module.
- Ajouter une politique de borne explicite (mesures conservées / budget mémoire / LRU) et métriques de diagnostic.
- Ne pas faire dépendre la sortie musicale de la présence ou de l'éviction d'une entrée de cache.

### B. Cycle de vie `dispose()` — P1 avant cycle de vie plugin

Le filtre actuel ne possède pas de timer, AudioNode ni port MIDI ; son principal état détenu est la configuration/ancre et, indirectement, le cache global. `dispose()` doit donc surtout libérer le runtime/cache et se désabonner du pipeline. Définir un contrat déterministe : idempotent, marque l'instance comme détruite, interdit `set/rebase/filter` après destruction (erreur explicite ou résultat documenté), et ne touche jamais aux autres instances. L'hôte doit pouvoir retirer le filtre sans modifier une fonction globale.

### C. Anti-double-filtrage — P1 avant pipeline + adaptateur simultanés

Ne pas se contenter d'un marqueur ajouté aux événements : le contrat actuel préserve les champs inconnus et ne doit pas polluer les données musicales persistées/exportées.

**Direction recommandée :** pipeline construit explicitement par instance, avec identifiants de stages uniques et rejet de l'enregistrement en double. Un seul point d'application du filtre par bloc/tick. L'adaptateur historique doit être l'unique propriétaire du branchement legacy et ne doit pas coexister implicitement avec un branchement manuel. Ajouter un test négatif démontrant que le double enregistrement est refusé.

### D. `FilterContext` — P1 pour une frontière de plugin propre

Remplacer la dépendance directe à `S` par un contexte versionné, petit et immuable, préparé par l'adaptateur V2 :

- `seed` normalisé ;
- `root` et `scale` normalisés ;
- `tick` / index de mesure ;
- état de verrouillage `acid/lead` déjà résolu ;
- paramètres GHI validés et snapshot d'ancre ;
- fonctions déterministes nécessaires injectées explicitement (ou un service RNG/hash stable versionné).

Le cœur GHI ne doit pas chercher lui-même `S.tracks` ni lire des singletons `GTS3.v2`. Le mapping V2 → `FilterContext` reste dans l'adaptateur. Prévoir des tests de validation du contexte, d'absence de mutation et de compatibilité bit-à-bit du chemin OFF.

### E. Effets de bord — P0 pour tout claim « bundle portable sans installation globale »

Séparer les entrées de build :
- **core portable** : engine/V3 + GHI core + factory, sans adaptateur UI/legacy ;
- **application historique** : ajoute explicitement l'adaptateur de compatibilité avant le bootstrap UI ;
- **plugin/standalone** : construit une instance et un pipeline propres à l'instance, sans patch global.

Avant d'exclure l'adaptateur du build, extraire un service de configuration GHI pur partagé par UI/sérialisation. `ui6.js` doit recevoir une instance/configuration explicitement injectée au lieu de capturer `GTS3.ghi`. `serialize.js` doit valider `v3ghi` via un schéma/fonction pure, pas via le singleton UI.

## 4. Architecture cible proposée

```text
GHI math/core (tables immuables, fonctions pures)
          |
          v
GHI runtime (cache borné et possédé par instance)
          |
          v
createGhiFilter(FilterContext, config)
          |
          v
EventPipeline(instance moteur, stages uniques)
          |
          +---- application web legacy : adaptateur explicite V2
          |
          +---- plugin / standalone : binding natif par instance
```

Le projet/configuration GHI (defaults + sanitize + version de schéma) doit être un module pur séparé du singleton d'interface. L'interface et la sérialisation consomment ce schéma ; elles ne possèdent pas le moteur GHI.

## 5. Ordre de réalisation recommandé

1. **Cartographier et figer les contrats** : API actuelle, consommateurs de `GTS3.ghi`, sorties OFF, ordre des événements, limites de seek/evolution.
2. **Extraire le schéma/config pur** : remplacer les dépendances UI/sérialisation au singleton sans changer le runtime.
3. **Introduire `FilterContext`** derrière l'adaptateur V2 ; tests comparatifs avant/après.
4. **Créer le runtime/cache par instance** avec bornes et compteurs ; tests d'entrelacement et de seek élevé.
5. **Créer EventPipeline par instance** avec identifiants de stages et anti-double-enregistrement.
6. **Ajouter dispose()** et tests de destruction/isolation.
7. **Séparer les builds** portable / application legacy / plugin.
8. **Valider expérimentalement** en multi-instance, puis navigateur/DAW/hardware avant toute revendication produit.

Chaque étape doit être livrée séparément et rester réversible. Ne pas combiner refonte du cache, pipeline et UI dans un seul commit.

## 6. Matrice de tests et critères d'acceptation

| Domaine | Test requis | Critère d'acceptation |
|---|---|---|
| Compatibilité | oracle V2 historique, OFF et amount=0 | égalité profonde stricte sur les mêmes graines/styles/ticks ; aucun changement d'ordre ni d'objet OFF |
| Déterminisme | mêmes contextes, ordre d'appel différent | mêmes notes et événements, quel que soit l'entrelacement des instances |
| Isolation | A/B, seeds/configs différents, appels alternés | set/rebase/disable/dispose A n'affectent jamais B |
| Cache | seeks très éloignés, beaucoup de configs | budget borné mesuré ; pas d'effacement global affectant les autres instances |
| Cycle de vie | dispose répété puis appel API | désabonnement effectif, libération cache, comportement post-dispose documenté |
| Double application | même stage enregistré deux fois / adapter + pipeline | rejet explicite ; aucun événement transformé deux fois |
| Erreurs | exception dans A pendant tick | fail-open sur le pipeline A uniquement ; B et autres projets inchangés |
| Import/build | importer core/factory/portable bundle sans adapter | aucun patch de `tickEvents`, aucun `GTS3.ghi` implicite, aucun `onFault` global |
| UI/serialization | charger/sauver projet avec `v3ghi` sans singleton global | round-trip valide et mêmes valeurs normalisées |
| Host | deux instances dans un hôte simulé puis DAW | paramètres, cache, transport et teardown indépendants ; mesures CPU/mémoire documentées |

## 7. Risques et limites de cette revue

- Analyse statique du code publié sur le SHA indiqué ; aucun test n'a été exécuté dans cette mission.
- Aucun profil CPU/mémoire ; les risques de churn et de croissance du cache sont des conséquences de la structure observée, pas des mesures de performance.
- Aucun test multi-instance en DAW, aucune écoute, aucun test MIDI hardware.
- Le comportement musical GHI ON n'est pas évalué ici.
- Cette proposition ne valide ni VST3/AU, ni framework/plugin SDK, ni le choix de licence.

## 8. Verdict indépendant

**PASS WITH CONDITIONS** pour la factory comme prototype isolé.  
**NOT READY** pour annoncer un moteur GHI produit multi-instance sans effets de bord ou une architecture plugin terminée.

Le premier chantier recommandé n'est pas `dispose()` seul : c'est l'extraction du **schéma/config pur et des consommateurs de `GTS3.ghi`**, puis `FilterContext`. Cela crée la frontière qui rendront cache par instance, pipeline, teardown et builds séparés cohérents.

**Aucune modification runtime, aucun merge et aucune validation produit effectués.**
