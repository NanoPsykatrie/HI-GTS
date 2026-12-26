# DRUM-PERSIST-0 — revue critique indépendante de la PR #57

Date : 2026-12-26 · Statut : **documentation uniquement, aucun code runtime** · Draft.

## 0. Cadre, SHA, limites de l'indépendance

- **Code inspecté** : `cd9c918cc0242b89e652a8f559aa89c26ba91d49` (head PR #55), arbre de travail propre.
- **Proposition revue** : PR #57, head `5aed04d101d6c2810fb810aef6bf95ef45154792`, fichier `docs/architecture/DRUM-PERSIST-0-DECISION-V1.md`.
- **Fichiers lus** : `src/v3/serialize.js` (intégral), `track-model.js`, `instance-model.js`, `instrument-registry.js` (intégral), `instrument-factory.js` (l.1-30, 240-370 : factory + `createAcidRuntimeManager.hydrate`), `drum-kit-factory.js` (`bindTrack`, `describe`, `createDrumKitFromDescriptor`, solo), `drum-voices-808.js` (schéma), `engine.js` (`sanitizeState`), `src/ui7-dual-acid.js` (hydratation Acid dans l'UI), `src/ui2.js` (appels `sanitizeProject`), `tests/v3/test-drum-kit-factory.js` (setup), audit PR #53 (`MIXER-TRACK-CONTROL-CONTRACT-AUDIT-V1.md`, `830b406`).
- **Non relu pour ce rapport** : audit PR #56 (relu à la mission précédente, pas ici).
- **Limite importante** : ce rapport est rédigé par le même modèle que la PR #57. L'indépendance est **méthodologique** (sondes exécutées sur le code, pas de relecture de mémoire), pas **humaine**. Les conclusions doivent être recoupées par un relecteur extérieur, surtout les points marqués « choix ».
- Aucune modification de #55, #56, #57, ni de `serialize.js`, `TrackModel`, `InstanceModel`, `InstrumentRegistry`. Les sondes (annexe A) sont exécutées depuis le scratchpad, hors dépôt.

---

## 1. Faits vérifiés dans le code

| # | Fait | Source / preuve |
|---|---|---|
| F1 | `toProject` copie **en profondeur toute clé inconnue** de `S` sans la valider : un `v3drumkits` passerait non validé dans le fichier écrit. | Sonde A1 (`'v3drumkits' in toProject(S)` = true) |
| F2 | `sanitizeProject` **supprime silencieusement** toute clé inconnue, en V3 comme en V2 : `sanitizeState` reconstruit un objet neuf. Sans note. | Sonde A2, A3 |
| F3 | Un fichier V2 qui ne porte **que** `v3drumkits` ne déclenche même pas la branche « dormante » (condition l.71-72 limitée à 5 clés) et perd la clé sans note. | Sonde A3 |
| F4 | **`v3` n'est jamais relu** : `sanitizeProject` le supprime de la copie (l.94) et ne le restitue pas ; `toProject` le **régénère** `{app, generator, format}` seulement si `genVersion === 3` (l.29-32), jamais en mode V2 dormant. | `serialize.js` l.29-35, 94 ; sondes A1, A2 |
| F5 | `exportV2` supprime une liste fermée (l.50) : `v3drumkits` **fuit** dans l'export `v:2` ; et **`v3tracks` entier disparaît** de l'export V2 (donc aussi leur `mixer`). | Sonde A4 |
| F6 | `TrackModel.sanitize` supprime `kitId` (au niveau piste et dans `instrument`) **sans note**. | Sonde A5 |
| F7 | L'hydratation Acid est **build-then-swap** : `createAcidRuntimeManager.hydrate` construit une *temp factory* (avec **son propre registre**), vérifie, bascule seulement en cas de succès, et dispose la temp en cas d'échec. L'UI affiche « Le runtime précédent est préservé ». | `instrument-factory.js` l.297-345, `ui7-dual-acid.js` l.34-40 |
| F8 | `hydrate` avec zéro binding Acid appelle `emptySwap` : **il détruit le runtime précédent**. | `instrument-factory.js` l.307-312 |
| F9 | Le registre refuse un `instrumentId` déjà enregistré (`instrument already registered`). | `instrument-registry.js` l.25 ; sonde A6 |
| F10 | `createDrumKitFromDescriptor` est atomique **dans un registre donné** : un échec partiel (rôle non supporté au 2ᵉ binding) laisse le registre intact ; un paramètre d'un autre rôle est refusé. | Sondes A7, A8 |
| F11 | **Aucun code de `src/` hors `src/v3/` n'appelle `createDrumKit*`** ; seul le chemin Acid passe par `processTrackTick` (`instrument-factory.js` l.244). Le DrumKit n'est branché ni à l'UI, ni au transport, ni à l'hydratation de projet. | `grep` |
| F12 | Pour Acid, `InstanceModel.bind` lit déjà `gain` et `mute` depuis `TrackModel.mixer` ; `pan`/`solo` sont ignorés. Le principe « `TrackModel.mixer` = source unique » est donc **déjà celui d'Acid**. | `instance-model.js` bind |
| F13 | `ui7-dual-acid.js` ne filtre que les événements `id === 'acid'` du chemin historique V2 ; il n'existe aucun équivalent pour kick/clap/hat/perc. | `v3DualRunLegacyWithoutAcidAudio` |

---

## 2. Défauts confirmés dans la PR #57

**D1 — `v3.requires` ne peut pas fonctionner (§5.4 de #57).** Par F4, la valeur n'est ni lue ni conservée : elle est écrasée à l'écriture et absente en mode V2 dormant. La proposition omet qu'il faudrait modifier `toProject` **et** `sanitizeProject`, et ne couvre de toute façon pas le cas dormant. Le mécanisme proposé est non implémentable en l'état. *Confirmé.*

**D2 — Affirmation fausse sur l'export V2 (§5.3 de #57).** #57 écrit « l'export V2 perd seulement la liaison de kit, jamais le pattern ni le mixer de piste ». Par F5, `v3tracks` (et leur mixer gain/pan/mute/solo) **disparaissent entièrement** de l'export V2 ; seules les pistes V2 d'origine restent. Ce comportement préexiste et est cohérent avec la doc de `serialize.js`, mais l'affirmation de #57 est inexacte. *Confirmé.*

**D3 — Rollback/atomicité incompatibles avec un registre partagé (§6.1 de #57).** #57 construit les kits « dans le registre » après un simple contrôle de collision. Par F9, **recharger le même projet** (mêmes `instrumentId`) dans le registre vivant **échoue** (sonde A6 : `instrument already registered: i1`, ancien kit intact). Donc soit on détruit d'abord l'ancien état (non atomique), soit chaque génération doit disposer de **son propre registre**, comme le fait déjà Acid (F7). #57 ne le dit pas et laisse même la question ouverte (Q-5) alors que le code d'Acid y répond. *Confirmé.*

**D4 — L'ordre « kits avant Acid » (§6.3 de #57) ne suffit pas.** Il ne traite pas l'**ancien** état des kits ni le point de non-retour : `Acid.hydrate` bascule dès qu'il réussit (F7) et détruit l'ancien runtime si zéro binding (F8). Un coordinateur correct doit : (1) construire les nouveaux kits dans un registre temporaire, (2) appeler `Acid.hydrate` (point de commit), (3) seulement si OK, basculer les kits et disposer les anciens ; sinon disposer les nouveaux et garder les anciens. L'ordre de #57 ne garantit pas la préservation des anciens kits. *Confirmé.*

**D5 — « Aucune clé inconnue / `definitionId` inconnu = erreur » rend le projet illisible et contredit le but « sans perte ».** C'est une politique cohérente avec `InstanceModel`, mais elle interdit toute évolution du format sans rupture et ne répond pas à la question de conservation. Voir §4. *Défaut de conception, pas un bug.*

**D6 — Liste de sites `serialize.js` incomplète.** #57 parle de « quatre endroits ». Il y en a au moins **cinq** : bloc de sanitation de `toProject` (l.19), condition dormante de `toProject` (l.33), `exportV2` (l.50), condition d'entrée dormante de `sanitizeProject` (l.71-72) et extraction/suppression V3 (l.93-94), plus le double `delete` dormant (l.74). Une clé oubliée à un seul site est perdue **sans note** (F2, F3). Risque d'oubli élevé : recommander une constante unique `DORMANT_KEYS`. *Confirmé (dénombrement).*

**D7 — Aucun hôte runtime décrit (F11).** #57 spécifie une hydratation sans dire quel objet la porte, ni comment les événements des pistes drum atteignent le registre (seul Acid est compilé via `processTrackTick`). Il ne traite pas non plus la **double émission** : tant que le chemin V2 historique joue kick/clap/hat/perc (F13), un kit hydraté sonnerait **en plus** de V2. *Lacune confirmée ; la double émission elle-même n'est pas démontrée (pas de runtime branché).*

**D8 — Cycle de vie des suppressions sous-spécifié (axe 9).** #57 ne traite que l'orphelin **au chargement**. Rien sur l'opération d'édition : supprimer une piste, un binding, un kit, changer le rôle d'une piste liée (aujourd'hui = erreur globale au prochain `bind`, donc projet non rechargeable après une édition permise). Voir §3.

**D9 — Persistance de `solo` non discutée.** `TrackModel.mixer.solo` est persisté ; la portée solo actuelle est le kit. Recharger un projet ré-applique donc un solo, ce qui peut produire un projet **muet sauf une piste** à l'ouverture, et le sens du champ changera quand la portée deviendra globale (MIX-3). #57 le range dans « portée kit tant que… » sans noter l'effet sur les fichiers déjà écrits. *Risque réel, comportement non testé.*

---

## 3. Comparaison des options de lien piste→kit (axes 1-2) et suppression (axe 9)

| Critère | A. `kitId` dans TrackModel | B1. `v3drumkits` imbriqué (#57) | B2. `v3drumbindings` séparé |
|---|---|---|---|
| Touche TrackModel/Acid | Oui (F6) | Non | Non |
| États invalides possibles | kit absent | binding→piste absente | binding→piste absente **et** binding→kit absent |
| « Une piste dans deux kits » | impossible par construction | erreur de validation | erreur de validation |
| Suppression de piste | lien emporté | cascade modèle requise | cascade modèle requise |
| Atomicité de lecture | 1 collection + champ | 1 collection | 2 collections à relire ensemble |
| Évolutivité (ex. ordre, groupes) | mauvaise | bonne | bonne |

**Avis** : B1 est le meilleur compromis, donc je **confirme** le choix de #57, mais avec amendements (§5). Aucune architecture alternative nettement supérieure trouvée ; la plus robuste est **B1 + manager runtime dédié + gestion opaque des définitions inconnues**.

**Opérations d'édition à spécifier (manquantes dans #57)** :

| Opération | Effet données | Effet runtime |
|---|---|---|
| Supprimer une piste liée | retirer sa liaison du kit (même transaction) | `kit.unbindTrack` ; le kit reste si d'autres pistes restent |
| Retirer une liaison | piste conservée, redevient « legacy » | `unbindTrack` (voix coupée, `when`) |
| Supprimer un kit | toutes ses liaisons retirées ; pistes conservées | `kit.dispose` |
| Changer le rôle d'une piste liée | **refusé** tant que la liaison existe (ou retire la liaison) | — |
| Dupliquer une piste | **pas de liaison dupliquée** automatiquement | — |

---

## 4. Définition de kit inconnue : lisible ou illisible ?

Question de Nano : *rendre le projet illisible, ou conserver le kit en veille sans perte ?*

**Recommandation (choix)** : **conserver en veille**, parce que la seule alternative sûre (refus) fait perdre l'accès **à tout le projet** pour un seul kit.

- Un kit dont le `definitionId` est inconnu est stocké comme **enregistrement opaque** (copie profonde non validée), marqué `dormant`, **non instancié**, ré-écrit **octet à octet** à la sauvegarde. Ses pistes sont notées « non jouées par V3 », comme les instances Acid sans piste (F12 de #57, `InstanceModel.bind`).
- Les autres kits restent pleinement validés et instanciés.
- Un test garantit que `toProject(sanitizeProject(x)) == x` pour ce kit.
- Contrepartie : l'utilisateur peut éditer un projet contenant un kit qu'il ne peut ni entendre ni valider ; la collision d'`trackId` avec un autre kit ne peut être vérifiée qu'au niveau des `trackId` des liaisons (champ minimal exigé par l'enveloppe : `kitId`, `definitionId`, `bindings[].trackId`). Un kit sans cette enveloppe est refusé.

Cette politique remplace aussi la règle « clé inconnue dans une liaison = erreur » **pour les kits dormants seulement** ; pour une définition connue, la strictness reste souhaitable (typo ≠ perte silencieuse).

---

## 5. Architecture recommandée après revue

1. **Lien** : B1 (`v3drumkits`, liaisons `{trackId, params}` imbriquées). Inchangé.
2. **Versionnage — remplacer `v3.requires`** (D1) : écrire `v: 4` **uniquement** quand `v3drumkits` contient au moins un kit (hypothèse à tester) ; sinon `v: 3` inchangé. `sanitizeProject` refuse déjà `o.v > PROJECT_FORMAT` (l.58) : un ancien lecteur **refuse explicitement** au lieu de perdre les kits, et les projets sans kit restent lisibles par tous. `PROJECT_FORMAT` passe à 4 côté nouveau lecteur, qui accepte 3 et 4. Aucune métadonnée nouvelle à relire. *À vérifier* : `wantsV3` (l.57), les tests de refus `v:4` existants (`test-v3-compat.js`) et l'interaction avec le V2.2 (qui refuse déjà tout `v ∉ {1,2}`). Le mode V2 dormant reste exposé à la perte silencieuse par anciens lecteurs, comme `v3tracks` aujourd'hui (même limite, déjà acceptée).
3. **Clés dormantes** : une seule constante `DORMANT_KEYS` partagée par tous les sites (D6), plus un test qui énumère toutes les clés `v3*` connues et échoue si l'une manque à un site.
4. **Runtime** : un `DrumRuntimeManager` jumeau de `createAcidRuntimeManager`, avec registre **par génération** et swap atomique (D3, D4). Il expose un `claimRoles()` pour que le chemin V2 historique ne double pas les voix (D7).
5. **Mixage** : `TrackModel.mixer` source unique (F12 le confirme déjà côté Acid). `describe()` reste un format d'inspection. **Ne pas restaurer `solo` automatiquement** à l'ouverture tant que la portée n'est pas définie (D9) — décision à confirmer.
6. **MixerGraph** : l'interface `MixerSurface`/`effectiveMix` de #57 est compatible avec PR #53, à condition que `solo` reste calculé hors des canaux. Le mode `external-taps` est une promesse non testée ; il faut prouver « exactement un `StereoPannerNode` par piste » dans les deux modes avant de s'y appuyer.

---

## 6. Risques non démontrés

- R1 Double émission V2 + kit (D7) : aucun runtime branché pour le prouver.
- R2 CPU/RAM de N kits × M pistes : décomptes de nœuds seulement (PR #55), pas de mesure.
- R3 `v:4` conditionnel : comportement exact des lecteurs existants non testé hors lecture du code.
- R4 Régression Acid P0/P1 : aucune modification proposée, mais le test d'or « Acid sans kit identique octet à octet » n'existe pas encore.
- R5 Édition de `TrackModel.instrument.params` sur une piste drum : ignoré silencieusement aujourd'hui ? À tester.
- R6 Solo restauré inattendu (D9).

## 7. Questions pour Nano

1. **Définition inconnue** : conserver en veille (recommandé §4) ou refuser tout le projet ?
2. **Versionnage** : `v:4` conditionnel (recommandé) ou rien (accepter la perte silencieuse par anciens builds) ? Existe-t-il des fichiers V3 hors machine ?
3. **Solo** : restauré à l'ouverture, remis à zéro, ou non persisté ?
4. **Changement de rôle d'une piste liée** : refus ou retrait automatique de la liaison ?
5. **Qui possède le chemin runtime** drum (manager dédié, §5.4) avant toute UI ?
6. **Qui relit** ce rapport ? Il est écrit par le même modèle que #57.

## 8. Tests nécessaires (en plus des 18 de #57)

1. *Échoue aujourd'hui* : `DORMANT_KEYS` — chaque clé `v3*` survit à `toProject → sanitizeProject → toProject` en V3 **et** en V2 dormant, y compris fichier V2 ne contenant que cette clé (F3).
2. `exportV2` : aucune clé `v3*` en sortie ; documenter que `v3tracks` est perdu (F5).
3. Fichier avec kit → `v:4` ; sans kit → `v:3` identique octet à octet à avant ; ancien lecteur simulé (`PROJECT_FORMAT=3`) refuse `v:4`.
4. Rechargement du **même** projet 2 fois : le second réussit, l'ancien état reste actif tant que le nouveau n'est pas validé (D3).
5. Acid échoue après kits construits : anciens kits **et** ancien Acid intacts, nouveaux kits disposés, registre temporaire sans fuite (D4).
6. Zéro binding Acid + kits : l'`emptySwap` d'Acid ne touche pas aux kits (F8).
7. Kit dormant (définition inconnue) : round-trip octet à octet, non instancié, autres kits intacts.
8. Édition : supprimer piste / binding / kit / changer rôle → états de §3.
9. Solo persisté : ouverture d'un projet avec solo → comportement conforme à la décision Q3.
10. `claimRoles` drum : pas de double déclenchement V2 + kit.
11. Compte de `StereoPannerNode` par piste = 1 en mode interne et externe.
12. Golden Acid : projet Acid sans kit, `canonicalProjectJSON` identique avant/après.

## 9. Accord / désaccord avec #57

| Sujet | #57 | Cette revue |
|---|---|---|
| Lien B1 imbriqué | oui | **accord** |
| `describe()` ≠ format de persistance | oui | accord |
| `TrackModel.mixer` source unique | oui | accord (F12) |
| `v3.requires` | proposé | **rejeté** (D1) ; `v:4` conditionnel |
| Export V2 « sans perte du mixer » | affirmé | **faux** (D2) |
| Hydratation dans registre partagé | implicite | **rejeté** (D3) ; registre par génération |
| Kits avant Acid | oui | **insuffisant** (D4) ; commit après `Acid.hydrate` |
| Définition inconnue = erreur | proposé | **amendé** : kit dormant opaque |
| 4 sites `serialize.js` | oui | **5+**, constante unique (D6) |
| Solo | « portée kit » | à trancher avant persistance (D9) |

## 10. Limites

Revue de conception et de code ; aucune exécution de `tests/run-all.sh`, aucun Chromium, aucune mesure audio/CPU. Les sondes de l'annexe A ont été exécutées avec le chargeur de tests et le faux Web Audio, sur `cd9c918`. Les points marqués « à vérifier » sont des hypothèses.

## Annexe A — sondes exécutées (hors dépôt, résultats réels)

```
A1 toProject(S avec v3drumkits, v3.requires)   -> 'v3drumkits' conservé ; v = {"app":"3.0.0-dev.3","generator":1,"format":3} (requires écrasé)
A2 sanitizeProject(V3, v3drumkits, requires)   -> ok=true ; v3drumkits survit ? false ; state.v3 undefined
A3 sanitizeProject(V2 avec seulement v3drumkits)-> ok=true ; clé survit ? false ; notes []
A4 exportV2(S)                                  -> clés v3* restantes : v3drumkits ; relecture : v3tracks présent ? false
A5 TrackModel.sanitize(kitId piste + instrument) -> instrument = family,engineId,presetId,params ; kitId conservé ? false ; notes []
A6 createDrumKitFromDescriptor 2x mêmes ids, registre partagé
                                                -> THROWS instrument already registered: i1 ; registre 2 ; ancien kit 2 pistes
A7 échec partiel (2e binding rôle 'acid')       -> unsupported drum role/voice mapping: acid ; registre 2 -> 2
A8 params d'un autre rôle (snare.tune sur kick) -> paramètre invalide pour kick : snare.tune
```
