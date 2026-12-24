# GHI multi-instance et préparation plugin — feuille de route technique

**Statut : PROPOSITION. Aucun code n'est modifié par ce document.** Rien ici n'est implémenté, validé ni accepté. Les décisions appartiennent à Nano ; une contre-expertise (DeepSeek, Grok, OpenCode) est attendue avant toute correction.
**Base :** `ceb34c9bfab4876b83e70be9706fcaf32cb3e0b4` (branche `feat/ghi-filter-factory-prototype`, PR #12 non modifiée).
**Niveaux de preuve utilisés :** *constaté dans le code* (lecture), *mesuré* (sonde reproductible, section 11), *rapporté* (source tierce, non revérifiée), *hypothèse*, *proposé*.

---

## 1. Architecture actuelle (constatée dans le code, base `ceb34c9`)

| Fichier (`workbench/higts-dev4/src/v3/`) | Rôle | Remarque |
|---|---|---|
| `ghi-core.js` (68 l.) | Mathématiques GHI. `GTS3.GHI.context(P, seed, bar)` → contexte harmonique ; `prog()` mémoïse la progression dans `const MEMO = new Map()` **au niveau du module**. | Identique au blob dev.1 (provenance). |
| `ghi-filter.js` (46 l.) | `GTS3.createGhiFilter(config?)` : instance = `cfg` local + `filter(S, evs, tk)`, `compare`, `rebase`, `ctxAt`, `params`, `disable`… N'installe rien. | Prototype PR #12. |
| `ghi-adapter.js` (11 l.) | Couche de compatibilité : `GTS3.ghi = createGhiFilter()` ; `GTS3.onFault = …` ; `GTS3.v2.installTickFilter(...)` **à l'import**. | Seul effet de bord à l'import. |
| `core3.js` | `installTickFilter(f)` : **premier appel gagne** (`if (GTS3._rawTick) return;`), remplace le `tickEvents` global par un wrapper, fail-open (`GTS3._fault`, `GTS3.onFault`). | Global unique au processus. |
| `serialize.js`, `ui6.js` | Consomment `GTS3.ghi` (`sane`, `set`…). | Interface historique à préserver. |

Flux actuel : `tickEvents` (V2, brut) → wrapper global (core3) → `ghi.filter(S, raw, tk)` → événements. Lecture temps réel (`audio.js` : une seule invocation par pas, utilisée pour la voix **et** le MIDI) et export (`renderEvents`) passent tous deux par le `tickEvents` enveloppé (**mesuré**, sonde P2 : `renderEvents` GHI ON = séquence filtrée, ≠ brute).

Lectures de l'état global par le filtre (**constaté**, `grep`) : `S.seed`, `S.root`, `S.scale`, `S.tracks[].lock` ; plus, via `GTS3.v2` : `scales()` (table globale `SCALES`), `hash01`, `clamp`. Le filtre **ne lit pas** `P` (état d'évolution).

## 2. Problèmes confirmés

**Rapportés par l'audit Grok** (sources : `90-ARCHIVES/audits/QA-AND-GROK-MISSION-2026-12-23.md` et `00-START-HERE/ARCHITECTURE-CONTRACTS-V1.md` sur `main`) : singleton de configuration / de panne / de cache, installation à l'import, contexte lu dans `S` mutable, risque de double application si un consommateur est branché alors que l'adaptateur enveloppe encore `tickEvents`, absence de `dispose`. *Le texte du contre-audit de Grok sur la PR #12 (verdict PASS WITH CONDITIONS) ne m'a pas été fourni ; je ne le cite pas.*

**Constatés ou mesurés par moi sur `ceb34c9`** :
- **C1 — `MEMO` global** (constaté). Clé `JSON.stringify([P, seed])` (66 octets pour un cas courant), vidé en bloc quand `size > 24`. Partagé par toutes les instances de la page. Sorties indépendantes du cache (la valeur est une fonction pure de la clé), **mais** durée de vie non maîtrisée.
- **C2 — fuite d'alias par le cache** (**mesuré**, sonde P3). `context()` renvoie `chord`/`home` qui sont des **références** aux objets du cache : modifier `ctx.chord[0]` modifie le cache ; le 2ᵉ appel renvoie `[5,"m"]` au lieu de `[0,"m"]`. Le filtre actuel ne modifie pas ces tableaux (`rebase` copie avec `.slice()`), donc **latent**, mais c'est un piège pour tout consommateur futur (plugin, pipeline).
- **C3 — première installation gagnante** (constaté dans `core3.js` ; comportement « seconde instance inerte » vérifié lors de l'audit de reprise sur le code de la PR #2, non rejoué ici) : une seconde instance « installée » est **silencieusement inerte**.
- **C4 — double passage aujourd'hui sans effet** (**mesuré**, sondes P1/P1b) : `filter(filter(evs))` = `filter(evs)` sur 1 024 + 8 192 ticks (4 comportements × 2 intensités × tous styles). **Empirique, non démontré** : ne pas s'en servir comme garantie (voir §3.3).
- **C5 — `GTS3.onFault`, `GTS3._rawTick`, `GTS3._fault` globaux** (constaté).
- **C6 — la fabrique ne rattrape pas les exceptions** (constaté, test 14 de PR #12 : `filter(null, …)` lève). Le fail-open n'existe que dans le wrapper global.
- **C7 — `compare()` et `rebase()` peu couverts** par les tests de contrat (une régression dans `compare()` n'a été vue que par `ghi-integration`).

Coût du cache (**mesuré**, Node v22, 2 cœurs, valeurs indicatives) : filtre ≈ 0,03 ms/tick cache chaud ; progression ≈ 100–160 octets par mesure et par clé (64 mesures ≈ 6 Ko ; 10 000 mesures ≈ 1,5 Mo). Le « thrash » (plus de 24 clés actives) **n'a pas pu être mis en évidence** : 1, 16 et 32 instances de réglages distincts donnent 0,025–0,06 ms/appel, avec bruit. Un recalcul à froid coûte O(numéro de mesure).

## 3. Architecture cible proposée

Principe directeur : **additif et rétrocompatible**. Chaque étape garde GHI OFF = identité historique et laisse `GTS3.ghi`, `sane`, `set`, `filter(S, evs, tk)` fonctionner comme aujourd'hui.

### 3.1 Isolation de `MEMO` (cache par instance)
- **Option A (recommandée)** : `ghi-core.js` expose une fabrique de cache `GTS3.GHI.createProgressionCache({ maxKeys })` et `context(P, seed, bar, cache?)` / `prog(..., cache?)` ; sans argument, le cache de module actuel reste utilisé (appelants historiques inchangés). `createGhiFilter` crée **son** cache et le passe toujours.
- Option B : envelopper tout `ghi-core` dans une fabrique de module (`createGhiCore()`), une instance du noyau par filtre. Isolation maximale, mais diffs plus larges et sorties à re-vérifier partout.
- Option C : garder le noyau intact et mémoïser côté filtre. **Rejetée** : `context()` appelle quand même le `MEMO` global en interne.
- Politique : Map par instance, **LRU borné** (`maxKeys` par défaut 8 : une instance n'a normalement qu'une clé vivante ; `rebase` en crée une nouvelle car l'ancre fait partie de la clé). Borne mémoire ≈ `maxKeys × mesures × ~150 o`. Retourner des **copies gelées** (ou cloner `chord`/`home`) pour supprimer C2.
- Invariant testable : *le cache n'influence jamais la sortie* (froid = chaud = vidé = entrelacé avec une autre instance).
- Conséquence de provenance : modifier `ghi-core.js` rompt « identique à dev.1 » → l'écrire dans `SOURCE-PROVENANCE.md` et garder le blob d'origine comme oracle (test d'égalité de sortie noyau d'origine vs modifié).

### 3.2 Cycle de vie : `dispose()`
Sémantique proposée (idempotente) :
- **Libère** : le cache d'instance (`clear()` puis référence retirée), `cfg.anchor`, les références au contexte `S` éventuellement mémorisées, l'enregistrement éventuel dans une chaîne de filtres (§3.3), les callbacks (`onFault`) de l'instance.
- **Après `dispose()`** : `filter(S, evs, tk)` rend `evs` **tel quel (même objet)** sans jamais lever (chemin chaud : pas d'exception dans le rendu audio) ; `isDisposed()` renvoie `true` ; les mutateurs (`set`, `replace`, `rebase`, `compare`) **lèvent** une erreur explicite `GhiDisposedError` (plan de contrôle, pas chemin chaud). `get()` reste lisible.
- **Garantie** : une instance détruite ne peut plus intervenir dans le traitement — par (a) le drapeau testé en tête de `filter` et (b) le retrait du registre de filtres. Pour l'adaptateur actuel, qui ne peut pas retirer le wrapper global (C3), (a) seul assure le « pass-through » ; le retrait réel suppose le registre de l'étape 6.
- À trancher par Nano : pass-through silencieux vs. exception pour `filter` après `dispose` (la proposition privilégie la stabilité audio).

### 3.3 Anti-double-filtrage
**Scénarios identifiés** :
1. *Wrapper global + consommateur pipeline* (PR #4, branché sur `tickEvents` déjà enveloppé) : GHI appliqué deux fois.
2. *Appel direct de `instance.filter` sur la sortie de `tickEvents` enveloppé* (plugin ou UI qui « re-filtre »).
3. *Deux instances sur la même chaîne* (cas C3 inversé : aujourd'hui la seconde est ignorée ; demain, si on retire « premier gagnant », deux GHI s'empilent).
4. *Réentrance* : un filtre appelle `tickEvents` enveloppé.
5. *Chemins parallèles* : le même lot passe par le rendu live puis par l'export/MIDI (aujourd'hui un seul appel par pas — constaté dans `audio.js` — mais non garanti pour un hôte plugin).
6. *Rejeu* : `seek`/offline reconstruisent `P` et re-appellent ; ce n'est **pas** un double filtrage (entrées brutes distinctes), à ne pas bloquer.

**Protection proposée (par ordre de fiabilité)** :
- **(a) Un seul point d'application** : une *chaîne de filtres* qui possède l'unique appel à GHI et refuse un second enregistrement de même **type** (`'ghi'`) avec une erreur explicite. Garantie structurelle.
- **(b) Enveloppe de lot** `{ events, applied: ['ghi'] }` (cohérente avec le contrat Event Pipeline V1) : un filtre déjà présent dans `applied` est sauté. Fiable pour la chaîne, nécessite que tous les consommateurs passent l'enveloppe.
- **(c) Garde de repli dans l'adaptateur** : drapeau de réentrance + identité de `GTS3._rawTick` ; économique mais n'attrape que la réentrance (scénario 4).
- **Rejeté comme garantie** : marqueur sur le tableau/les événements (une copie `map`/`Object.assign`/spread le perd ou le propage selon l'énumérabilité) ; idempotence supposée de GHI (C4 est empirique).

### 3.4 `FilterContext` injectable
Objectif : `filter(events, ctx)` sans lecture de `S`. Contexte minimal **pour GHI** (cohérent avec §3 du contrat V1, réduit aux champs réellement lus) :
```
{ schema: 'higts.filter-context', version: 1,
  tick, bar, seed, root, scaleIntervals,        // scale RÉSOLUE (plus d'accès à SCALES global)
  locks: { acid: bool, lead: bool },            // plus d'accès à S.tracks
  ghi: <instantané figé de la config>,
  rng: (label, tick, seed) => [0,1[ }           // = V2 hash01 injecté, identique octet pour octet
```
Points délicats : (1) `prev` utilise le contexte de la mesure de `tk-1` (franchissement de mesure) → le contexte doit fournir un accesseur harmonique par mesure ou les deux mesures ; (2) `nameOf(scales()[S.scale])` (résolution de nom de gamme) migre dans le **constructeur de contexte** ; (3) le constructeur `buildFilterContext(S, tk, cfg)` vit côté adaptateur/CORE, pas dans le filtre ; (4) `filter(S, evs, tk)` reste, en façade, `filter(evs, buildFilterContext(S, tk, cfg))` : **comportement historique identique**, vérifié par le test de contrat existant comme oracle.

### 3.5 Effets de bord et séparation factory / adaptateur
- **Couche 1 — `ghi-core.js`** : pur (+ cache injectable).
- **Couche 2 — `ghi-filter.js`** : fabrique indépendante, aucune écriture sur `GTS3` hors `GTS3.createGhiFilter` (déjà vrai ; testé).
- **Couche 3 — compatibilité** : l'effet de bord de `ghi-adapter.js` passe dans une fonction **explicite** `GTS3.installLegacyGhi()` appelée par un fichier d'amorçage (`boot-compat.js`, dernier du bundle). Le *bundle* se comporte comme aujourd'hui ; *importer* `ghi-adapter.js` n'a plus d'effet. `GTS3.ghi`, `GTS3.onFault` restent exposés pour `ui6.js`/`serialize.js`. `GTS3.onFault` : ne plus l'écraser mais le **chaîner** ; erreurs par instance via un callback d'option.
- Optionnel (étape 7) : `core3.js` devient un registre `GTS3.v2.filters.add(id, fn) → unregister`, supprimant « premier gagnant » et permettant le retrait réel.

## 4. Modifications fichier par fichier (à ne faire qu'après décision)

| Fichier | Changement | Étape |
|---|---|---|
| `src/v3/ghi-core.js` | cache injectable (param. optionnel), copies gelées en sortie, `createProgressionCache` | 2 |
| `src/v3/ghi-filter.js` | cache par instance, `dispose()`/`isDisposed()`, `filter(events, ctx)` + façade `filter(S, evs, tk)`, `GhiDisposedError` | 2-5 |
| `src/v3/ghi-context.js` (nouveau) | `buildFilterContext`, validation de schéma | 4 |
| `src/v3/ghi-adapter.js` | `installLegacyGhi()` explicite ; garde anti-réentrance | 5-6 |
| `src/v3/boot-compat.js` (nouveau) | appelle `installLegacyGhi()` | 6 |
| `src/v3/core3.js` | (optionnel) registre de filtres avec désenregistrement | 7 |
| `build.js`, `tests/v3/load.js` | nouvel ordre : core → context → filter → adapter → boot-compat | 4-6 |
| `tests/ghi/*`, `tests/run-all.sh` | nouveaux tests (§6) | chaque étape |
| `SOURCE-PROVENANCE.md`, `docs/` | provenance de `ghi-core.js` modifié ; mise à jour de ce document | 2 |
| `serialize.js`, `ui6.js`, moteur V2 | **inchangés** | — |

## 5. Ordre recommandé
0. **Prérequis (sans changer le code)** : décision sur les points ouverts (§9) ; contre-expertise de cette proposition.
1. **Tests de caractérisation d'abord** sur le code actuel : `compare()`, `rebase()` avec ancre réelle, entrelacement de plusieurs instances, alias C2 (test qui *documente* le défaut actuel). *Risque : nul.*
2. **Cache par instance + copies gelées** (étape 3.1), noyau d'origine conservé comme oracle.
3. **`dispose()`** (3.2).
4. **`FilterContext`** (3.4) avec façade historique.
5. **Anti-double-filtrage** (3.3 a/c) ; (b) quand l'enveloppe de lot sera décidée avec la PR #4.
6. **Séparation adaptateur / amorçage** (3.5).
7. **Registre de filtres dans `core3.js`** (optionnel, plus invasif, à décider séparément).
Raison de l'ordre : observer avant de modifier ; changements additifs d'abord ; le plus invasif (core3, pipeline) en dernier. Chaque étape = une branche, un commit explicite, CI sur le SHA exact, pas de fusion sans accord de Nano.

## 6. Tests nécessaires par étape
- **Transverses (à chaque étape)** : les 23 tests de contrat, `ghi-integration` 67, `higts-browser` 25 et la suite complète restent verts ; GHI OFF = égalité profonde avec le V2 chargé seul.
- **Étape 1** : `compare()` OFF/ON vs oracle ; `rebase` avec ancre à la mesure *n* puis sorties identiques à un recalcul depuis l'ancre ; deux instances entrelacées tick à tick = chacune seule ; alias (le test échoue/documente sur le code actuel).
- **Étape 2** : sortie identique cache froid / chaud / vidé en cours de lecture / `maxKeys=1` / entrelacé avec N instances ; noyau modifié vs blob dev.1 identique sur la matrice complète ; `ctx.chord[0]=…` ne modifie plus l'appel suivant ; borne mémoire (nombre de clés ≤ `maxKeys`) ; instance A vidée n'altère pas B.
- **Étape 3** : après `dispose()` : `filter` rend le même objet, ne lève pas, ne lit pas `S` (objet piégé), n'écrit pas dans la chaîne ; `dispose()` idempotent ; mutateurs lèvent `GhiDisposedError` ; cache libéré (taille 0, référence retirée) ; B intacte.
- **Étape 4** : `filter(evs, ctx)` = `filter(S, evs, tk)` sur toute la matrice ; `S` piégé (Proxy qui lève à toute lecture) n'est jamais lu par le chemin `ctx` ; contexte gelé ; schéma/version invalides rejetés ; franchissement de mesure (`prev`) identique ; changer `S` après capture ne change pas le résultat du lot.
- **Étape 5** : scénarios 1-5 de §3.3 : un second enregistrement `'ghi'` est refusé ; réentrance détectée ; lot déjà marqué non re-filtré ; **le seek/rendu hors-ligne n'est pas bloqué** (scénario 6) ; GHI ON appliqué exactement une fois (compteur d'appels).
- **Étape 6** : charger `ghi-adapter.js` seul n'installe rien ; le bundle complet se comporte comme avant (suites existantes + `test-portabilite`) ; `GTS3.onFault` préexistant n'est pas écrasé.
- **Étape 7** : désenregistrement effectif ; ordre déterministe ; faute d'un filtre n'affecte pas un autre ; tests de la PR #4 relus.

## 7. Risques et protections
| Risque | Protection |
|---|---|
| Changer `ghi-core.js` (provenance dev.1) | Paramètre optionnel, noyau d'origine conservé comme oracle, note de provenance |
| Dérive musicale silencieuse (GHI OFF ou ON) | Égalité profonde contre le V2 seul ; comparaison octet pour octet des sorties GHI ON avant/après ; écoute A/B humaine |
| Régression dans le chemin non couvert (cf. `compare()`) | Étape 1 d'abord ; suite navigateur à chaque étape |
| Bundle cassé par l'ordre de chargement | Ordre explicite dans `build.js` **et** `load.js`, test de portabilité |
| `dispose()` silencieux masquant un bug d'intégration | Compteur/diagnostic `isDisposed`, mutateurs qui lèvent |
| Sur-ingénierie avant le choix du runtime plugin | Étapes 2-6 additives ; étape 7 et enveloppe de lot reportées |
| Contre-audit contradictoire | Chaque étape reste une branche indépendante, rejouable |

## 8. Critères d'acceptation (globaux)
1. Aucun changement de sortie : GHI OFF = V2 historique (égalité profonde) ; GHI ON = sorties identiques avant/après sur la matrice (sauf décision explicite documentée).
2. Deux instances et plus, réglages différents, entrelacées : chacune identique à son exécution seule ; aucune lecture ni écriture croisée de cache/configuration/faute.
3. `dispose()` : conforme à §3.2, testé.
4. GHI appliqué exactement une fois par lot sur tous les chemins (live, MIDI, export, hors-ligne) ; seek/rejeu non bloqués.
5. Chemin `ctx` sans lecture de `S` (preuve par objet piégé).
6. Import de chaque module sans effet de bord, hors fichier d'amorçage.
7. Suite complète verte en local **et** CI Actions sur le SHA exact ; résultats distingués contrat / intégration / navigateur.
8. Écoute A/B par Nano sur une sélection de styles : aucune dérive perceptible attribuable au refactor.

## 9. Ce qui demande encore une validation expérimentale / décision
- **Runtime plugin réel (hypothèse non tranchée)** : si chaque instance de plugin a son propre contexte JavaScript, les globaux de module sont déjà isolés entre instances et le problème se limite au *même contexte* (standalone/page, tests). Si un seul contexte est partagé, tout ce document s'applique. À décider avec l'architecture PLUGIN.
- Budget temps réel par bloc audio du filtre et de la reconstruction à froid O(mesure) (mesures ci-dessus : une seule machine, bruit élevé).
- Thrash du cache au-delà de 24 clés actives : non démontré, à mesurer sur des morceaux longs et nombreuses instances.
- Empreinte mémoire réelle d'un morceau long × `maxKeys` dans l'hôte cible.
- Politique `dispose` (pass-through vs exception), nom/forme de l'enveloppe de lot, version du `FilterContext` — décisions de Nano.
- Équivalence perçue (écoute), comportement en DAW (Live 12), validation matérielle : **non faites**.
- Interaction avec le pipeline de la PR #4 (non intégré ici).

## 10. Limites de ce document
Aucun code produit ; sondes mono-environnement (Node 22, Linux, 2 cœurs) ; pas de test navigateur dédié aux sondes ; le texte du contre-audit Grok de la PR #12 n'a pas été lu ; recommandations (options A/B/C, ordre) = jugement d'ingénierie, à contester.

## 11. Annexe — sondes reproductibles (lecture seule)
`node --expose-gc docs/ghi-roadmap-probes/probe.js` et `probe2.js` (depuis `workbench/higts-dev4/`). Résultats consignés : P1 0/1 024 écarts ; P1b 0/8 192 ; P2 `renderEvents` = filtré ; P3 alias confirmé ; P4 ≈ 0,031 ms/tick ; P5/P5b 0,025–0,06 ms/appel (1-32 instances, bruit) ; P6b 99–159 o/mesure. Ces sondes ne modifient aucun fichier du dépôt.
