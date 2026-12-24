# Revue indépendante — architecture GHI multi-instance / plugin

**Statut :** analyse statique indépendante, lecture seule du runtime.  
**Référence :** `ceb34c9bfab4876b83e70be9706fcaf32cb3e0b4` (`feat/ghi-filter-factory-prototype`).  
**Périmètre :** code publié sous `workbench/higts-dev4/`. Aucun test exécuté dans cette mission ; les références aux tests existants sont des constats de code/doc, pas une nouvelle exécution.  
**Aucun fichier runtime modifié.**

## 1. Résumé exécutif

La factory `createGhiFilter()` possède bien une fermeture de configuration par instance, mais cette isolation n'est pas hermétique : plusieurs méthodes exposent des références mutables internes, et `ctxAt()` peut exposer des tableaux qui appartiennent au cache global `MEMO`. Le produit reste en outre raccordé à un singleton global par `ghi-adapter.js`. Le bundle dit portable inclut lui aussi cet adaptateur. La prochaine étape ne doit donc pas être un simple déplacement du cache : il faut séparer les frontières suivantes :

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


### 2.1 Deuxième passe — échappement de références mutables et portée réelle du mot « multi-instance »

Cette passe est une lecture statique ligne par ligne de `ghi-filter.js`, `ghi-core.js` et du test de contrat, sur le même SHA de référence. Elle ne modifie aucun comportement et ne prétend pas avoir exécuté un reproducer.

| Sujet | Preuve source | Constat |
|---|---|---|
| Référence mutable via `get()` | `ghi-filter.js:45` | `get: () => Object.assign({}, cfg)` ne fait qu'une copie superficielle. Si `cfg.anchor` existe, l'objet `anchor` et ses tableaux `chord/home` restent partagés avec la configuration interne. |
| Référence mutable via `set()` / `replace()` | `ghi-filter.js:45` | Les deux méthodes retournent directement `cfg` après normalisation. L'appelant reçoit donc la référence exacte détenue par la fermeture et peut ensuite modifier `anchor` sans repasser par `sane()`. |
| Paramètres exposés | `ghi-filter.js:16–18,45` | `params()` transmet `anchor: c.anchor` sans clone ; `params` est une méthode publique. Une mutation du résultat peut toucher la configuration fournie. |
| Contexte exposé | `ghi-filter.js:18,45` + `ghi-core.js:59–62` | `ctxAt()` retourne le résultat de `GTS3.GHI.context()`. Cette fonction renvoie directement `c.chord`, `c.home` et `n.chord` issus des objets internes de `MEMO`, sans copie défensive. |
| Cache mutable commun | `ghi-core.js:59–62` | `MEMO` est global au module. Deux filtres créés avec des paramètres identiques et la même graine utilisent la même entrée de cache. Si un appelant modifie un tableau obtenu par `ctxAt()`, il peut altérer la progression que l'autre filtre relira ensuite. Le partage n'est donc pas seulement une question de cycle de vie ou de performance : via l'API publique, il existe un chemin de contamination de données. |
| Test d'isolation incomplet | `test-ghi-contract.js:91–98` | Le test change les réglages de A puis compare le résultat de `b.get()`. Il démontre l'indépendance du chemin normal `set/rebase/disable` entre deux configurations différentes ; il ne teste pas l'échappement d'objets retournés, ni deux instances partageant exactement la même clé de cache, ni la mutation de `ctxAt()`. |
| Portée de « multi-instance » | `ghi-filter.js:21–27` | Les cibles sont identifiées uniquement par `e.id === 'acid'` / `'lead'`, puis par `S.tracks.find(x => x.id === e.id)`. Cela prouve plusieurs **instances de filtre** à configuration distincte, mais pas encore la prise en charge de plusieurs instrument instances Acid/Lead adressées par un `trackId/instanceId` stable. Le contrat ne doit pas laisser confondre ces deux niveaux. |

#### Pourquoi le cache peut être contaminé

Dans `ghi-core.js`, `prog(P, seed, bar)` place les objets de progression dans `MEMO`. `context(P, seed, bar)` renvoie ensuite `chord: c.chord`, `home: c.home` et `nextChord: n.chord` directement. Dans `ghi-filter.js`, `ctxAt()` est exposée publiquement dans l'objet retourné par la factory. Le chemin de fuite est donc réel dans le code :

```js
const a = GTS3.createGhiFilter(config);
const b = GTS3.createGhiFilter(config); // mêmes paramètres et graine S
const contextA = a.ctxAt(S, tick);
contextA.chord[0] = 11;                // référence interne du cache, pas une copie
// un ctxAt()/filter() ultérieur de b peut relire l'entrée ainsi mutée
```

Le test ne montre pas que cela arrive dans l'interface actuelle ; il montre que le contrat public ne l'empêche pas. La correction doit être vérifiée par un test de non-aliasing, pas seulement par une comparaison de sorties en usage nominal.

Précision sur le chemin UI actuel : `src/ui6.js` appelle bien `G.ctxAt(S, tk, c)` dans `paintInner()` (ligne 42 environ), puis lit `x.root`, `x.scale`, `x.chord`, `x.chordSet`, `x.scaleSet` pour dessiner l'interface et composer un libellé. Dans le code inspecté, l'UI ne mute pas ces tableaux. La fuite est donc une faiblesse de l'API publique et un risque pour les futurs consommateurs/hosts, pas la preuve que l'interface actuelle corrompt déjà le cache en fonctionnement normal.

#### Reproduction exécutée sur les sources publiées

J'ai également exécuté un petit harness isolé dans un runtime JavaScript V8 (outil d'exécution, pas Node, Chromium ni le moteur complet). Il charge les **deux fichiers sources exacts** de la branche `feat/ghi-filter-factory-prototype`, avec des stubs minimaux pour `GTS3.v2` et `tickEvents`, puis appelle les API publiques. Blobs chargés :

- `ghi-core.js` : `53f5ffbcac18b725b2b4d4216aa8f03e9f7ffd6f`
- `ghi-filter.js` : `0a133cd6786e15fcde8f52d9da8fececd2d4bbc8`.

Résultat observé :

| Sonde | Valeur avant | Mutation par A | Valeur observée ensuite par B | Résultat |
|---|---|---|---|---|
| `ctxAt().chord` | `[0,"m"]` | `chord[0] = 11` | `[11,"m"]` | alias confirmé |
| `ctxAt().home` | `[0,"m"]` | `home[0] = 10` | `[10,"m"]` | alias confirmé |
| `ctxAt().nextChord` | `[7,"m"]` | `nextChord[0] = 9` | `[9,"m"]` | alias confirmé |
| `get().anchor.chord` | `0` | `= 8` | `get().anchor.chord[0] = 8` | config interne modifiée |
| `params().anchor.home` | `0` | `= 7` | `get().anchor.home[0] = 7` | config interne modifiée |
| objet retourné par `set()` | `on=true` | `ret.on=false` | `get().on=false` | config interne exposée |
| objet retourné par `replace()` | `amount=60` | `ret.amount=3` | `get().amount=3` | config interne exposée |
| propriété publique `DEF` | `amount=60` | `a.DEF.amount=99` puis `a.replace({})` | `a.get().amount=99` | defaults internes modifiables |

C'est une **reproduction exécutée sur les sources publiées**, et non plus seulement une déduction statique. Elle prouve les chemins d'aliasing dans ce harness isolé. Elle ne constitue pas un test de l'application complète, du navigateur, du transport, de l'audio ou d'un hôte plugin. Aucun fichier du dépôt n'a été exécuté dans un clone local : l'accès réseau du conteneur de travail était indisponible ; les sources ont été récupérées par l'API GitHub puis évaluées directement dans le runtime V8.

#### Test supplémentaire : effet observable sur la sortie musicale de l'instance B

J'ai poussé le même harness un cran plus loin. Deux filtres A/B ont reçu exactement la même configuration et la même graine. Pour 49 hauteurs MIDI d'entrée (36 à 84), j'ai enregistré la sortie de `b.filter(...)`. Ensuite, j'ai appelé `a.ctxAt(S,16)` puis muté `chord[0]` sur le contexte renvoyé. J'ai recalculé les sorties de B, sans modifier sa configuration.

- Configuration de test : `STABLE`, intensité 100, root 0, structure mineure, graine 303.
- `GTS3.v2.hash01` était remplacé dans le harness par une fonction déterministe constante (`0.137`) ; ce test sert à isoler l'effet des références partagées, pas à caractériser les distributions musicales du hash réel.
- Résultat : **45 hauteurs d'entrée sur 49 ont changé de note de sortie dans B** après la mutation du contexte obtenu par A.
- Exemples : MIDI 36 → 36 avant / 38 après ; 42 → 43 / 38 ; 47 → 48 / 50 ; 48 → 48 / 50.

Cela montre que la fuite n'est pas seulement une possibilité de modifier un objet de diagnostic : elle peut influencer la sortie de re-harmonisation d'une autre instance dans ce harness contrôlé.

Limite : ce résultat dépend du stub déterministe utilisé ; il ne signifie pas que 45/49 notes changeraient avec le vrai moteur dans toutes les conditions. La propriété démontrée est l'absence d'isolation des données de contexte ; la variation exacte dépend du contexte musical et du hash/RNG.






Reproduction minimale à convertir en test de non-régression dans un clone local (exécuter depuis la racine du dépôt). Elle se limite à l'API du filtre et n'exécute pas le navigateur :

```js
const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');

const box = {
  GTS3: {
    v2: {
      clamp: (x, a, b) => Math.max(a, Math.min(b, x)),
      scales: () => [[0,2,4,5,7,9,11], [0,2,3,5,7,8,10]],
      hash01: () => 0.137
    }
  },
  tickEvents: () => []
};
vm.createContext(box);

for (const file of [
  'workbench/higts-dev4/src/v3/ghi-core.js',
  'workbench/higts-dev4/src/v3/ghi-filter.js'
]) {
  vm.runInContext(fs.readFileSync(file, 'utf8'), box, { filename: file });
}

const { GTS3 } = box;
const S = { root: 0, scale: 1, seed: 303, tracks: [] };
const cfg = { on: true, beh: 'STABLE', amount: 100, root: 0, structure: 'mineure', bpc: 1 };
const a = GTS3.createGhiFilter(cfg);
const b = GTS3.createGhiFilter(cfg);

// Same-key cache alias: A's returned context mutates what B sees.
const ca = a.ctxAt(S, 16);
ca.chord[0] = 11;
assert.equal(b.ctxAt(S, 16).chord[0], 11);

// get() exposes a nested anchor reference.
const g = GTS3.createGhiFilter({
  on: true,
  anchor: { bar: 0, root: 0, scale: 'mineure', chord: [0, 'm'], home: [0, 'm'] }
});
g.get().anchor.chord[0] = 8;
assert.equal(g.get().anchor.chord[0], 8);

// set() returns the live internal config object.
const returned = g.set({ on: true });
returned.on = false;
assert.equal(g.get().on, false);

// DEF is exposed and mutable.
const d = GTS3.createGhiFilter();
d.DEF.amount = 99;
d.replace({});
assert.equal(d.get().amount, 99);

console.log('CONFIRMED: mutable references escape from GHI filter API/cache');
```

La propriété `DEF` est elle aussi rendue directement dans l'objet public de l'instance. J'ai testé : `a.DEF.amount` vaut 60 ; en affectant `a.DEF.amount = 99`, puis en appelant `a.replace({})`, `a.get().amount` vaut 99. Cela permet de changer les valeurs par défaut internes de cette instance sans passer par le validateur. Le défaut ne contamine pas l'autre filtre, mais il rend le contrat de configuration moins prévisible. `DEF` devrait être exposé comme snapshot ou objet profondément gelé.

#### Corrections minimales avant de revendiquer l'isolation

1. Retourner des snapshots défensifs depuis `get()`, `set()` et `replace()` (y compris les tableaux imbriqués).
2. Ne pas exposer `params()` ou `ctxAt()` tels quels en API publique ; sinon leurs résultats doivent être profondément immuables ou copiés.
3. Dans `GTS3.GHI.context()`, retourner des copies gelées/copiées de `chord`, `home`, `nextChord` et des autres valeurs issues du cache.
4. Si `MEMO` reste partagé, aucune référence mutable vers ses entrées ne doit sortir. Idéalement, le runtime/cache devient possédé par instance comme déjà recommandé en §3A.
5. Clarifier dans la documentation : « instance de filtre » n'est pas encore synonyme de « piste/instrument GTS duplicable ».

Tests adversariaux requis : mutation de `get().anchor`, de la valeur renvoyée par `set()`, de `params().anchor`, et de `ctxAt().chord/home/nextChord) ; deux instances avec exactement le même contexte ; alternance A/B ; comparaison de la progression avant/après. Le résultat attendu est qu'aucune mutation externe n'altère l'état ultérieur de la même instance ni celui d'une autre.

## 3. Analyse des cinq chantiers

### A. Cache `MEMO` — P1 avant host multi-slot soutenu

**Risque établi :** partage global et absence de libération par instance. La clé inclut paramètres et graine, ce qui isole les entrées nominales de configurations différentes, mais ne protège pas contre l'échappement des références mutables via `ctxAt()` (voir §2.1) : des instances ayant la même clé peuvent partager et altérer les mêmes tableaux de progression. Les tableaux peuvent croître avec la mesure la plus éloignée demandée. L'éviction globale au-delà de 24 clés peut provoquer des recomputations/cache churn lorsque plusieurs instances alternent.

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
| Isolation | A/B avec seeds/configs différents **et identiques** ; mutations adversariales des valeurs retournées | set/rebase/disable/dispose A n'affectent jamais B ; aucun objet mutable interne n'échappe par get/set/replace/params/ctxAt |
| Cache | seeks très éloignés, beaucoup de configs | budget borné mesuré ; pas d'effacement global affectant les autres instances |
| Cycle de vie | dispose répété puis appel API | désabonnement effectif, libération cache, comportement post-dispose documenté |
| Double application | même stage enregistré deux fois / adapter + pipeline | rejet explicite ; aucun événement transformé deux fois |
| Erreurs | exception dans A pendant tick | fail-open sur le pipeline A uniquement ; B et autres projets inchangés |
| Import/build | importer core/factory/portable bundle sans adapter | aucun patch de `tickEvents`, aucun `GTS3.ghi` implicite, aucun `onFault` global |
| UI/serialization | charger/sauver projet avec `v3ghi` sans singleton global | round-trip valide et mêmes valeurs normalisées |
| Host | deux instances dans un hôte simulé puis DAW | paramètres, cache, transport et teardown indépendants ; mesures CPU/mémoire documentées |


## 6.1 Vérification des runs CI publiés pour la PR #12

Contrôle indépendant via l'API GitHub Actions et extraction du journal brut le 24 décembre 2026. Ces runs valident le workflow de la PR #12 vers `integration/higts-dev3-ghi` ; ils ne sont **pas** des tests nouvellement exécutés par cette revue et ne valident pas la présente PR #13.

| Run | SHA réellement testé par le run | PR associée | Résultat GitHub | Étapes du job |
|---|---|---|---|---|
| [51470740607](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51470740607) (run #30) | `fc75b12245971e84877bbca52516b84464d71c0e` | #12 | `completed / success` | checkout, Node, Python, installation Playwright/Chromium, suite intégrée, upload artefact : toutes `completed / success` |
| [51471834216](https://github.com/NanoPsykatrie/HI-GTS/actions/runs/51471834216) (run #31) | `ceb34c9bfab4876b83e70be9706fcaf32cb3e0b4` | #12 | `completed / success` | mêmes étapes : toutes `completed / success` |

Environnement déclaré : runner `ubuntu-latest`, Node 22, Python 3.13, Playwright et Chromium. Le job est nommé `GTS dev.3 + HIGTS dev.1 GHI integration`.

**Détail réellement extrait du journal brut du run #31 (SHA CEB34c9) :**

| Groupe | Vérifications consignées dans le journal |
|---|---|
| Build / CORE V3 | build déterministe OK ; V2 intact 11 ; portabilité 35 ; unit 126 ; compatibilité 59 ; musical 14 ; transport 55 ; CC 33 ; audit 30 ; limites MIDI 44 |
| GHI | intégration 67 ; contrat 23 |
| Régressions historiques | moteur 41 ; V2 30 ; V2.1 17 ; golden 3 ; B1 7 ; B4 6 ; B2-unit 11 |
| Exports MIDI | validation Python des exports Acid, Hardtek, Core et Tribe : OK ; durées de piste identiques, `[15360]` |
| Navigateur / Chromium | test-browser et test-browser-v2 : aucune erreur JS ; B4 35 ; B3 27 ; B2 9 ; V3-browser 39 ; V3-browser-midi 44 ; V3-browser-synth 45 ; V3-browser-dev3 52 ; C-harness 19 ; HIGTS-browser 25 |

Le script affiche également **4 échecs attendus** lorsqu'il exécute le test B2 sur la référence historique V2.1 : cette référence sert de contrôle rouge pour vérifier que le test détecte bien l'ancien défaut. Le script classe explicitement cette situation comme attendue. Le résumé final du run #31 est **`0 échec(s)`**. Toutes les étapes GitHub du job, y compris l'upload de l'artefact, sont terminées avec succès.

Le run #30 est confirmé `completed / success` avec toutes les étapes du job réussies ; je n'ai pas extrait ici son journal détaillé. Les nombres ci-dessus sont donc attribués **au seul SHA CEB34c9 / run #31**, pas rétroactivement au run #30.

**Ce que cela établit :** la suite existante définie par `tests/run-all.sh` passe dans l'environnement CI déclaré, sur le SHA CEB34c9, et le build est reproductible deux fois dans ce run. Cela n'établit ni la qualité sonore, ni la correction musicale du GHI ON, ni la validation DAW/MIDI matériel.

Pour le SHA actuel de la revue indépendante PR #13 (`2eff305c275aa5025d9f7f3de4af8be68274f5eb`), aucun run `pull_request` de ce workflow n'est retourné. C'est cohérent avec le filtre `on.pull_request.branches` : la PR #13 cible `feat/ghi-filter-factory-prototype`, branche qui ne figure pas dans la liste des branches cibles du workflow. La PR #13 ne change que ce rapport Markdown ; cette absence de run n'est pas un échec du code examiné.

## 6.2 Limitation du déclenchement manuel du workflow

Le fichier `.github/workflows/higts-dev4.yml` déclare `workflow_dispatch` sans restreindre la branche choisie, tandis que le job impose globalement `working-directory: workbench/higts-dev4`. Le SHA actuel de `main` (`69ef215d1bc72fcda668857e08f9f26c2cfe8047`) contient le workflow, mais **ne contient pas** le dossier `workbench/higts-dev4`.

Il en résulte une limitation opérationnelle : un déclenchement manuel sélectionnant `main` ne dispose pas du répertoire de travail demandé et le job ne peut pas exécuter normalement ses commandes. Un déclenchement manuel sur une branche qui contient le workbench (par exemple `integration/higts-dev3-ghi`) est différent. Cette conclusion est déduite de l'arbre Git et de la configuration du workflow ; je n'ai pas lancé volontairement un dispatch voué à échouer.

Correction CI à prévoir dans une PR dédiée : soit limiter explicitement le dispatch aux branches qui portent le workbench, soit retirer le `working-directory` global et effectuer une vérification d'existence avant d'exécuter les tests dans ce dossier. Ne pas modifier le workflow de `main` dans le cadre de cette revue GHI.
## 7. Risques et limites de cette revue

- Analyse statique du code publié sur le SHA CEB34c9 et reproduction adversariale dans un harness JavaScript V8 isolé, chargé avec les blobs exacts de `ghi-core.js` et `ghi-filter.js`. Les valeurs avant/après et les limites du harness sont décrites en §2.
- Le harness V8 utilisait des stubs minimaux pour `GTS3.v2` et `tickEvents`. Il ne s'agit **pas** d'une exécution Node du projet complet, ni du bundle construit, ni de Chromium, ni d'un DAW ou d'un hôte plugin.
- Le journal CI du run #31 a été récupéré et vérifié séparément : il confirme la suite automatisée complète sur le SHA CEB34c9. Il ne valide pas le SHA de la présente revue et ne couvre pas les mutations adversariales décrites en §2, absentes des tests de contrat actuels.
- Aucun profil CPU/mémoire ; les risques de churn et de croissance du cache sont des conséquences de la structure observée, pas des mesures de performance.
- Aucun test multi-instance en DAW, aucune écoute, aucun test MIDI hardware.
- Le comportement musical GHI ON n'est pas évalué auditivement.
- Cette proposition ne valide ni VST3/AU, ni framework/plugin SDK, ni le choix de licence.
- Aucun fichier runtime n'a été modifié dans cette revue ; aucun merge ni promotion de baseline n'a été effectué.

## 8. Verdict indépendant

**PASS WITH CONDITIONS** pour l'existence de la factory et l'indépendance nominale de configurations détenues par fermeture.  
**Isolation complète non démontrée et actuellement contournable par aliasing des références mutables** (`get/set/replace/params/ctxAt`).  
**NOT READY** pour annoncer un moteur GHI multi-instance produit, multi-piste ou sans effets de bord, ou une architecture plugin terminée.

Le premier chantier recommandé n'est pas `dispose()` seul : c'est l'extraction du **schéma/config pur et des consommateurs de `GTS3.ghi`**, puis `FilterContext`. Cela crée la frontière qui rendront cache par instance, pipeline, teardown et builds séparés cohérents.

**Aucune modification runtime, aucun merge et aucune validation produit effectués.**
