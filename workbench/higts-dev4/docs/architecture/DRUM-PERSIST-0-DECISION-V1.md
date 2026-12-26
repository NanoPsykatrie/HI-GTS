# DRUM-PERSIST-0 — décision d'architecture : persistance et hydratation d'un DrumKit partagé

Date : 2026-12-26
Statut : **documentation uniquement, aucun code runtime**. Draft, à arbitrer par Nano.
Base : PR #55, head `cd9c918cc0242b89e652a8f559aa89c26ba91d49`. Cible de la PR : la branche PR #55 (jamais `main`).
Entrées : mission DRUM-PERSIST-0 (commentaire PR #55 `8093827396`), audit PR #56 (`68331c3`), contrat mixer PR #53 (`830b406`), docs PR #50/#51.
Hors périmètre : 909 / 707 / Analog Rytm / DRM1, UI, mixer général, modification d'Acid P0/P1, fusion.

Légende : **[F]** fait vérifié dans le code à la base, **[C]** choix d'architecture proposé, **[Q]** question à trancher par Nano.

---

## 1. Relecture de l'audit PR #56 : ce qui tient, ce qui manque

### 1.1 Confirmé par le code [F]

| Affirmation de l'audit | Vérification |
|---|---|
| `serialize.js` ne lit aucune clé de kit | Vrai. `toProject`, `sanitizeProject`, `exportV2` n'énumèrent que `dna / v3midi / v3ghi / v3tracks / v3instances`. |
| `exportV2` laisserait fuiter un champ drum | Vrai. `exportV2` supprime une liste fermée de clés (`serialize.js` l.50) ; toute nouvelle clé survivrait dans un export `v:2`. |
| TrackModel ne conserve pas un `kitId` | Vrai. `TrackModel.sanitize` reconstruit chaque piste champ par champ ; `instrument` ne garde que `family, engineId, presetId, params`. Toute clé inconnue est supprimée **sans note**. |
| InstanceModel reste Acid seul et 1:1 | Vrai. `ENGINES` = `gts-synth` seul ; `bind()` refuse tout `roleId !== 'acid'`, refuse « instance liée à plusieurs pistes ». |
| DrumTrackChannel n'est pas le MixerChannel général | Vrai. Portée solo = le kit, pas de bus, pas de sends (PR #55, `DRUM-PER-TRACK-ROUTING-V1.md`). |

### 1.2 Lacunes et hypothèses non justifiées dans l'audit

1. **Branche « dormante V2 » oubliée.** L'audit mentionne `exportV2` mais pas les trois autres endroits où la liste de clés V3 est codée en dur : le test de `toProject` (l.33), la condition de détection dans `sanitizeProject` (l.72) et le `delete` de la copie (l.94). Une clé `v3drumkits` ajoutée à un seul endroit casse la garantie « retour V2→V3 sans perte ». [F]
2. **Perte silencieuse non traitée.** `sanitizeState` (V2) construit un objet neuf champ par champ (`const S={v:2,…}`, `engine.js` l.~100) : toute clé qu'il ne connaît pas disparaît. Donc **un lecteur HI-GTS plus ancien qui ouvre un projet contenant des kits les perd, et les efface au re-sauvegarde**. L'audit ne le dit pas. [F]
3. **Double propriété du mixer, dont la cause est mon propre code.** `DrumKit.describe()` (PR #55) embarque `mixer {gain, pan, mute, solo}` par piste, alors que `TrackModel.mixer` est déjà persisté. Si `describe()` est sérialisé tel quel, deux sources de vérité divergent (gain réglé dans le TrackModel, ancien gain dans le kit). **`describe()` est un format d'inspection runtime, pas un format de persistance** : c'est une erreur de conception de ma part à corriger dans ce document, pas dans le code de #55. [F]+[C]
4. **`instrumentId` et `roleId` dupliqués.** `describe()` les répète alors qu'ils appartiennent à la piste (unicité déjà garantie par `TrackModel.sanitize`). Les stocker dans le kit crée un risque de dérive sans bénéfice. [F]+[C]
5. **Mute à deux niveaux non signalé.** `eventsForTracks` ignore déjà les pistes `mixer.mute` (aucun événement émis), tandis que `DrumTrackChannel` coupe aussi le canal. Les deux sont corrects mais doivent rester cohérents ; l'audit PR #53 §2.2 le signale pour Acid, pas pour le drum. [F]
6. **« Orphelin » non défini.** L'audit parle d'orphelins sans distinguer trois cas (binding sans piste, piste drum sans binding, kit vide). Voir §6. [C]
7. **Version de format.** `v` et `v3.format` valent tous deux `PROJECT_FORMAT = 3` ; l'audit ne dit pas s'il faut bumper. Voir §5.4. [F]+[Q]
8. **Hydratation globale vs Acid.** L'audit propose un rollback « multi-kit/registry/mixer » mais ne dit pas comment éviter de toucher la logique Acid P0/P1. Voir §6.3. [C]

---

## 2. Architecture recommandée (une seule)

Quatre objets, séparés par la règle de l'audit PR #53 : **la donnée persistée ne contient aucun nœud audio, et chaque valeur a un seul propriétaire.**

| Objet | Nature | Persisté ? | Propriétaire de |
|---|---|---|---|
| **DrumKitDefinition** | code (`GTS3.drumKitDefinitions[definitionId]`, déjà livré dans #55) | Non : référencé par `definitionId` | rôles → voix, schéma de paramètres, bornes |
| **DrumKitModel** | module PUR nouveau (`drum-kit-model.js`, sans Web Audio), jumeau de `InstanceModel` | Oui : `S.v3drumkits` | validation/normalisation des kits et des liaisons |
| **DrumKitInstance** | runtime = `createDrumKitFactory(...)` de #55 | Non | nœuds audio, voix, registre, cycle de vie |
| **MixerChannel** | futur (PR #53, MIX-1) | Non (état = `TrackModel.mixer`) | gain, pan, mute, solo effectifs |

`DrumTrackBinding` n'est **pas** un objet de plus : c'est l'entrée `{trackId, params}` à l'intérieur d'un kit persisté (§3). Une liaison n'a pas d'existence hors de son kit.

Répartition des propriétés, sans recouvrement :

- **TrackModel** : identité de piste (`trackId`, `instrumentId`, `roleId`), pattern, **mixer** (`gain, pan, mute, solo, groupId, sends`).
- **DrumKitModel** : `kitId`, `definitionId`, `bindings[{trackId, params}]`.
- **Definition (code)** : mapping `roleId → voiceId`, schéma des params.
- **Runtime** : tout le reste.

Le kit ne possède **ni** gain/pan/mute/solo, **ni** `instrumentId`, **ni** `roleId` en persistance.

---

## 3. Où vit le lien piste → kit : arbitrage

### Option A — champ normalisé dans TrackModel (`instrument.kitId`)

| + | − |
|---|---|
| Une seule source : copier/supprimer une piste emporte son lien. | Modifie `TrackModel.sanitize` : toucher le chemin que tout Acid emprunte (risque de régression sur P0/P1, contraire à la contrainte). |
| Pas d'orphelin « binding sans piste ». | Il faut quand même une collection de kits (`kitId → definitionId`) : le lien est donc réparti sur **deux** endroits. |
| | Les params de voix par piste n'ont pas de place validée (`instrument.params` est `plain`, sans schéma). |
| | Exige un bump de schéma TrackModel, vu par tous les consommateurs (MIDI, runtime, tests golden). |

### Option B — collection séparée (`v3drumkits` / `v3drumBindings`)

| + | − |
|---|---|
| Additif : TrackModel, InstanceModel et Acid ne sont pas modifiés. | Deux collections = états incohérents possibles (binding vers piste absente). |
| Symétrique de `v3instances` + `InstanceModel.bind` (même discipline d'erreur). | Suppression d'une piste doit déclencher un nettoyage (cascade) côté modèle. |
| Params de voix validés par le schéma de la définition. | |

### Décision [C] : **B, sous la forme d'une seule collection `v3drumkits` avec liaisons imbriquées**

Pas de `v3drumBindings` séparé : deux collections ajoutent un état invalide de plus pour rien. La liaison étant imbriquée dans son kit, « une piste dans deux kits » reste une erreur de validation globale (unicité de `trackId` sur tous les kits), mais « binding vers un kit inexistant » devient **impossible par construction**.

Le coût accepté de B : orphelin « binding vers une piste absente » (§6.2) et cascade à la suppression d'une piste (règle de modèle, pas de runtime).

Pourquoi pas A malgré sa simplicité apparente : elle ne supprime pas la collection de kits, elle ajoute une modification du chemin Acid. Elle reste défendable si Nano privilégie « une piste porte tout ce qui la concerne » ; voir [Q-2].

---

## 4. Identité d'instrument sans détourner l'InstanceModel Acid

**Fait [F]** : chaque piste a déjà un `instrumentId` unique sur le projet (`TrackModel.sanitize` rejette les doublons) ; le registre est indexé par `instrumentId` ; `InstanceModel.bind` ne s'applique qu'aux pistes dont l'`instrumentId` correspond à une instance `gts-synth`.

**Décision [C]** :

1. `InstanceModel` n'est **pas** étendu. `ENGINES` reste `gts-synth`, la règle `roleId==='acid'` et le 1:1 restent intacts. Aucune instance drum n'est ajoutée dans `v3instances`.
2. Une piste drum garde son `instrumentId` de TrackModel, **qui est** l'identifiant d'instrument enregistré au registre (comme dans #55 : `bindTrack({instrumentId})`). La liaison ne le stocke pas : il est résolu à l'hydratation depuis la piste.
3. **Un `DrumKitModel` distinct est préférable** à un InstanceModel généralisé : le rapport est 1 kit → N pistes (N:1 côté piste), alors que InstanceModel est défini 1:1. Généraliser InstanceModel casserait son invariant et ses tests, et mélangerait deux cardinalités dans un même validateur.
4. Garde-fou de collision : une piste ne peut pas être liée à la fois par `v3instances` (Acid) et par `v3drumkits` (erreur globale). Un `instrumentId` ne doit identifier qu'une seule entrée de registre.

---

## 5. Schéma JSON V3 et compatibilité V2

### 5.1 Schéma persisté [C]

```json
"v3drumkits": [
  {
    "kitId": "kit-main",
    "definitionId": "drum-808",
    "bindings": [
      { "trackId": "t-kick", "params": { "kick.tune": 48, "kick.decay": 0.72 } },
      { "trackId": "t-clap", "params": {} },
      { "trackId": "t-hat",  "params": { "hat.decay": 0.12 } },
      { "trackId": "t-perc", "params": {} }
    ]
  }
]
```

Règles du `DrumKitModel.sanitize` (pur) :

- Tableau, au plus `MAX_KITS` (proposé 16) kits, `kitId` unique, texte non vide ≤ 120.
- Clés autorisées d'un kit : `kitId, definitionId, bindings` ; d'une liaison : `trackId, params`. **Toute autre clé = erreur** (aucune suppression silencieuse, comme `InstanceModel`).
- `definitionId` doit exister dans `GTS3.drumKitDefinitions` (sinon erreur, voir [Q-3]).
- `params` : nombres finis, clés présentes dans le schéma de la définition, **bornés avec note** (même règle que `InstanceModel.sanitizeParams`). Un paramètre de la voix d'un autre rôle (ex. `snare.*` sur une piste kick) est une erreur.
- Absent des données : `mixer`, `instrumentId`, `roleId`, nœuds, `owned`, état de solo effectif.

Le format est **canonique** (clés triées par `canonicalProjectJSON`, déjà en place) : deux sauvegardes du même état produisent les mêmes octets.

### 5.2 Validation globale `DrumKitModel.bind(kits, tracks, instances)` [C]

Erreurs (le projet est refusé, comme `toProject` lève pour une piste invalide) :

- `trackId` présent dans deux liaisons (même kit ou kits différents) ;
- `trackId` présent aussi dans une liaison Acid de `v3instances` ;
- rôle de la piste absent de `definition.roles` (ex. `acid`, `lead`) ;
- deux pistes du même kit liées au même rôle : **autorisé** (c'est le but du kit partagé), chacune a sa voix et son canal ;
- `params` hors schéma / non numérique ;
- `definitionId` inconnu.

Tolérances (conservé, non instancié, noté) : voir §6.2.

### 5.3 Compatibilité V2 [C]

- **Mode V2 avec réglages V3 dormants** : `v3drumkits` rejoint la liste des clés dormantes aux **quatre** endroits de `serialize.js` (§1.2 point 1). Garantie testée : V3 → V2 dormant → V3 est sans perte octet à octet.
- **`exportV2`** : `v3drumkits` est supprimé comme `v3instances`. Un fichier `v:2` n'en contient jamais. Test « fuite » obligatoire : si `exportV2` oublie la clé, le test échoue.
- **Les pistes drum restent des pistes V2** (kick/clap/hat/perc du moteur V2) : l'export V2 perd seulement la liaison de kit, jamais le pattern ni le mixer de piste.
- **`sanitizeState` V2 non modifié.** La clé est extraite avant lui, comme `v3instances` (même mécanique, l.73-74 / l.93-94).

### 5.4 Versionnage et lecteurs plus anciens [F]+[Q-4]

Un build antérieur à ce changement supprime `v3drumkits` à la lecture (§1.2 point 2). Deux mitigations possibles :

1. **Recommandé [C]** : conserver `v:3`, et écrire `v3.requires: ["drumkits@1"]` **seulement si** des kits existent. Un lecteur *nouveau* qui rencontre une exigence inconnue refuse le fichier (fail-closed). Les lecteurs anciens ne peuvent pas être corrigés rétroactivement.
2. Bumper `PROJECT_FORMAT` à 4 : les anciens lecteurs refusent explicitement (`o.v > PROJECT_FORMAT`), au prix de casser la lecture de **tous** les fichiers V3 par les anciens builds, même sans kit.

Le choix dépend d'un fait que je ne peux pas établir : **des fichiers V3 existent-ils hors de la machine de Nano ?** Si non, l'option 1 suffit.

---

## 6. Hydratation, rollback, orphelins

### 6.1 Ordre [C]

```
 1  sanitizeProject()           PUR  : v3tracks, v3instances (inchangés), v3drumkits (DrumKitModel.sanitize)
 2  DrumKitModel.bind()         PUR  : validation croisée pistes ↔ kits ↔ instances (§5.2). Échec = fin, rien créé.
 3  résoudre les définitions    code : GTS3.drumKitDefinitions ; vérifier StereoPannerNode (fail-closed, déjà en #55)
 4  contrôle de collision registre : aucun instrumentId à créer ne doit déjà exister
 5  mixer : calcul de l'état effectif (§7) à partir de TrackModel.mixer, UNE fois
 6  pour chaque kit, dans l'ordre du tableau :
        createDrumKitFromDescriptor(descripteur runtime, {ac, registry, output})   (atomique, #55)
        created.push(kit)
 7  Acid : hydratation existante, inchangée
 8  verify() : registre ↔ liaisons (nombre d'entrées, uniques, owned) ; une seule chaîne mixer par piste
 9  publier : exposer created au runtime
    échec en 6-8 : dispose(created) en ordre inverse, puis erreur remontée ; l'état précédent n'est pas modifié
```

Le descripteur runtime passé à `createDrumKitFromDescriptor` est **construit** à l'étape 5 à partir de `v3drumkits` (params) + `v3tracks` (`instrumentId`, `roleId`, `mixer`). Le format `describe()` de #55 est conservé comme format runtime : **aucune modification de #55 n'est nécessaire**.

### 6.2 Orphelins

| Cas | Politique [C] | Justification |
|---|---|---|
| Liaison vers un `trackId` absent | **Conservée dans les données, non instanciée, note émise** | Miroir de « instance non liée » d'`InstanceModel.bind`. Pas de perte silencieuse ; la cascade à la suppression de piste est une règle du modèle d'édition. |
| Piste de rôle drum sans liaison | Piste conservée, non jouée par le runtime drum V3 (comportement legacy), note émise | Miroir de « piste sans instance : conservée, non jouée par V3 ». |
| Kit sans aucune liaison valide | Conservé, **non instancié** (aucun nœud audio) | Évite de payer des ressources pour un kit vide. |
| Liaison vers une piste de rôle non supporté / dans deux kits / paramètre inconnu | **Erreur** | Donnée contradictoire, pas un reste d'édition. |

### 6.3 Rollback sans toucher Acid [C]

- Les kits sont hydratés **avant** Acid : si un kit échoue, Acid n'a rien créé, il n'y a rien d'Acid à défaire.
- Si Acid échoue (son rollback propre est inchangé), le coordinateur dispose les kits déjà créés (`created`).
- Chaque kit est déjà atomique (#55 : `createDrumKitFromDescriptor` dispose le kit partiel et désenregistre ses entrées).
- **Non vérifié [F-]** : la façon dont le chargement d'un projet remplace aujourd'hui un état runtime vivant (teardown d'abord, ou construction puis bascule). Si c'est « teardown d'abord », un échec laisse l'utilisateur sans son projet précédent actif ; l'objectif est « construire puis basculer » dans un registre neuf. À instrumenter avant DRUM-PERSIST-3 [Q-5].
- Idempotence : `dispose` des kits est déjà idempotent (tests de #55).

---

## 7. Passerelle DrumTrackChannel → MixerChannel, sans double propriété

**Principe : la source unique de vérité du mixage est `TrackModel.mixer`.** Ni le kit, ni le canal runtime ne persistent leur propre valeur.

1. **Interface** [C] : `MixerSurface = { applyTrack(trackId, mixerState), snapshot() }`, avec `solo` arbitré par une **fonction pure partagée** `effectiveMix(tracks) → Map(trackId → {gain, pan, silent})` (mute l'emporte sur solo, solo sans toucher le mute persisté).
2. **Phase transitoire (aujourd'hui)** : `DrumTrackChannel` implémente `MixerSurface` pour ses pistes ; portée solo = le kit. L'état initial lui est injecté à l'hydratation depuis `TrackModel.mixer`.
3. **Phase cible (MIX-1/2)** : `MixerChannel` implémente la même surface ; le kit est créé en mode `taps` (une sortie par piste, sans gain/pan/mute internes) et **ne crée plus** de `DrumTrackChannel`.
4. **Garde-fou** [C] : un kit est créé soit en mode `internal-channels` (aujourd'hui), soit en mode `external-taps`. Les deux ensemble = erreur à la création (pas de double chaîne gain→pan). Test : le nombre de `StereoPannerNode` par piste est exactement 1 dans les deux modes.
5. **Solo** : tant que le mixer général n'existe pas, la portée est le kit ; la bascule vers une portée globale est un changement de comportement explicite de MIX-3, pas un effet de bord de la persistance.
6. **Mute événementiel** (`eventsForTracks` ignore `mute`) : conservé, car il évite de générer des événements ; le canal coupe en plus les queues de voix (`settleSilence`, #55). Test de non-dérive : même résultat audible via les deux chemins.

Aucun de ces points n'exige de changer le code de #55 ; l'étape 3 ajoute une option à `createDrumKitFactory` plus tard.

---

## 8. Tests d'acceptation minimaux (futurs, noms proposés)

Fichiers : `tests/v3/test-drum-kit-model.js` (pur), `tests/v3/test-drum-persist.js` (sérialisation + runtime avec fake audio), `tests/v3/test-browser-drum-persist.js` (Chromium).

**Modèle pur**
1. `sanitize` accepte le schéma §5.1 et est idempotent.
2. Clé inconnue (kit ou liaison) → erreur ; `definitionId` inconnu → erreur ; `kitId` dupliqué → erreur.
3. Paramètre hors bornes → borné + note ; paramètre inconnu / d'un autre rôle → erreur.
4. Même `trackId` dans deux kits → erreur ; piste `acid` dans un kit → erreur ; piste aussi liée par `v3instances` → erreur.
5. Liaison vers piste absente → conservée + note, non instanciée ; kit vide → non instancié.

**Sérialisation**
6. `canonicalProjectJSON` : deux ordres d'insertion → mêmes octets.
7. Aller-retour `toProject → sanitizeProject` : égalité profonde, y compris `TrackModel.mixer` (pas de copie du mixer dans le kit).
8. **Fuite V2** : `exportV2(S)` ne contient aucune clé `v3*` ; l'export reste lisible par `sanitizeState`.
9. Mode V2 dormant : V3(kits) → `genVersion=2` → V3 : `v3drumkits` identique.
10. `v3.requires` : présent seulement s'il y a des kits ; fichier avec exigence inconnue refusé.
11. Acid inchangé : golden `canonicalProjectJSON` d'un projet Acid sans kit identique octet à octet avant/après.

**Hydratation**
12. Projet avec 1 kit / 4 pistes : après hydratation, `registry` contient exactement 4 entrées `owned`, `verify()` OK.
13. Deux kits : isolation (aucun `instrumentId` croisé).
14. Échec injecté au 3ᵉ binding → registre revenu à l'état initial, zéro nœud connecté.
15. Échec Acid après kits créés → kits disposés.
16. Gain/pan/mute/solo du TrackModel appliqués au canal à l'hydratation ; modifier `TrackModel.mixer` puis re-sauvegarder ne laisse aucune valeur périmée dans le kit.
17. Chromium (OfflineAudioContext) : projet sauvegardé → rechargé → rendu **identique** au rendu avant sauvegarde (tolérance flottante documentée), avec mute/pan/gain non triviaux.
18. Compte de `StereoPannerNode` par piste = 1 (garde-fou §7.4).

---

## 9. Migration progressive (sans toucher Acid P0/P1)

| Jalon | Contenu | Modifie Acid ? | Sortie vérifiable |
|---|---|---|---|
| **PERSIST-1** | `drum-kit-model.js` pur + tests 1-5 | Non | tests purs verts, aucun chargement runtime |
| **PERSIST-2** | `serialize.js` : clé dormante aux 4 endroits, `exportV2`, `v3.requires` ; tests 6-11 | Non (golden Acid identique) | test de fuite V2 + golden |
| **PERSIST-3** | Coordinateur d'hydratation + rollback ; tests 12-16 | Non (appelle l'hydratation Acid telle quelle) | rollback prouvé |
| **PERSIST-4** | Test navigateur sauvegarde→rechargement→rendu identique (17-18) | Non | Chromium vert |
| **PERSIST-5** | `MixerSurface` + `effectiveMix` partagé ; mode `external-taps` en option | Non | préparation de MIX-1, pas son implémentation |

Chaque jalon = une PR distincte, `tests/run-all.sh` complet, aucune fusion sans validation.

---

## 10. Questions pour Nano

- **[Q-1]** Valider « un seul `v3drumkits` à liaisons imbriquées » plutôt que deux collections ou un champ de piste.
- **[Q-2]** Si vous préférez que **la piste porte son lien** (option A), j'accepte le coût sur TrackModel mais il faut alors une PR dédiée et un golden sur toutes les pistes ; recommandation : non.
- **[Q-3]** Un `definitionId` inconnu (ex. fichier futur `drum-909` ouvert dans ce build) doit-il **refuser tout le projet** (recommandé, fail-closed) ou charger le projet en gardant le kit dormant (plus tolérant, mais la sauvegarde suivante doit le réécrire tel quel) ?
- **[Q-4]** Existe-t-il des fichiers projet V3 hors de votre machine ? Réponse décisive entre `v3.requires` et le bump de `PROJECT_FORMAT`.
- **[Q-5]** Le chargement d'un projet remplace-t-il aujourd'hui l'état runtime par « teardown puis reconstruction » ? Je ne l'ai pas vérifié ; à confirmer avant PERSIST-3.
- **[Q-6]** Un volume général de kit (« master du kit ») est-il attendu ? Absent de #55, donc non persisté ici ; il appartient à MixerBus.

## 11. Limites

Document de conception : aucun test n'a été exécuté pour lui, aucune performance mesurée, aucune écoute. Les statuts [F] renvoient au code de la base `cd9c918` ; les affirmations sur `engine.js` (`sanitizeState`) viennent de la lecture du code, non d'un test dédié de clé inconnue (ce test fait partie du jalon PERSIST-2). Les chiffres proposés (`MAX_KITS = 16`) sont des paramètres de départ, pas des limites mesurées.
