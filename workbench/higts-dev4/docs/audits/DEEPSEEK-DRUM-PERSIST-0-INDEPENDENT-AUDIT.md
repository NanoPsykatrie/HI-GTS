# DEEPSEEK — Audit indépendant DRUM-PERSIST-0

**Date :** 2026-12-26  
**Nature :** audit technique indépendant, source-level uniquement. Aucun code runtime modifié, aucun test exécuté, aucune mesure audio/CPU, aucune écoute humaine.  
**Base code inspectée :** `cd9c918cc0242b89e652a8f559aa89c26ba91d49` (PR #55, branche `feat/drum-kit-per-track-routing-2026-12-26`).  
**Document audité :** `workbench/higts-dev4/docs/architecture/DRUM-PERSIST-0-DECISION-V1.md`, PR #57, commit `5aed04d101d6c2810fb810aef6bf95ef45154792`, branche `docs/drum-persist-0-decision-2026-12-26`.  
**Branche de publication :** `audit/deepseek-drum-persist-0-2026-12-26`.  
**Cible de la PR Draft :** `feat/drum-kit-per-track-routing-2026-12-26` — jamais `main`.  
**Périmètre de cette PR d'audit :** un seul fichier documentaire, ce rapport. Aucune modification de `serialize.js`, `TrackModel`, `InstanceModel`, `InstrumentRegistry`, des PR #55/#56/#57 ni de la branche de Claude. Aucune fusion.

> **Aucun test n'a été exécuté pour cet audit.** Les constats ci-dessous sont des constats de lecture du code et des documents. Les tests listés au §11 sont des tests à écrire ou à valider dans les jalons futurs ; ils ne sont pas présentés comme exécutés.
>
> **Version publiée :** cette version intègre les compléments demandés après la première revue : section 7 « Points techniques critiques complémentaires » (A. Atomicité globale, B. Registres, C. Compatibilité, D. Cycle de vie), tableau final des décisions §10 avec impact sur PERSIST-1/2/3, et précisions des références de lignes au SHA `cd9c918`. Le verdict de fond reste **ACCEPTABLE SOUS CONDITIONS**.

Légende : **[CONFIRMÉ]** fait vérifié dans le code ou les documents à la base indiquée ; **[PROBABLE]** conséquence ou risque fortement étayé mais non prouvé par un test d'exécution ; **[HYPOTHÈSE]** piste non vérifiée ; **[ERREUR]** affirmation du document contredite par le code ; **[DÉCISION D'ARCHITECTURE]** choix proposé, à arbitrer par Nano ; **[RECOMMANDATION]** proposition d'audit non contraignante.

---

## 1. Résumé exécutif

**Verdict : ACCEPTABLE SOUS CONDITIONS.**

La direction générale du document est saine : une collection séparée `v3drumkits` à liaisons imbriquées, un `DrumKitModel` pur distinct d'`InstanceModel`, `TrackModel.mixer` comme source persistée du mixage, hydratation des kits avant Acid, et refus fail-closed par défaut. La base audio #55 est cohérente pour son périmètre. Ces points sont confirmés par la lecture du code.

Le document n'est pas prêt à servir de base telle quelle à PERSIST-1/2/3 sans corrections et arbitrages. Quatre points sont bloquants ou structurants :

1. **[ERREUR] `exportV2` ne perd pas « seulement la liaison de kit ».** `exportV2` supprime `v3tracks` en entier (`src/v3/serialize.js` l.48-52, suppression l.50). Les pistes drum V3 vivant dans `v3tracks`, l'export V2 perd leurs patterns, leur mixer et leur routage MIDI — pas seulement le binding. Le test 8 proposé ne le détecte pas.
2. **[ERREUR / INCOMPLET] La liste des emplacements de clés V3 est sous-comptée.** Le document dit « quatre endroits » ; le code en compte au moins cinq pour la liste codée en dur (`toProject` l.33, `exportV2` l.50, détection dormante l.72, **delete dormant l.74 omis**, delete V3 l.94), plus les blocs de sanitisation/reattachement. Risque direct de dérive et de fuite V2.
3. **[DÉFAUT D'ARCHITECTURE] Le registre partagé supposé aux étapes 4 et 8 est incompatible avec Acid tel quel.** `createAcidRuntimeManager` crée sa propre fabrique sans option `registry` (`src/v3/instrument-factory.js` l.316), et `createInstrumentFactory.verify()` exige `registry.list().length === hosts.size` (l.194-195). Partager un registre avec les drums ferait échouer `verify()` Acid, ou imposerait de modifier Acid — contraire à la contrainte. Il faut des registres séparés et une collision vérifiée au niveau du modèle.
4. **[DÉFAUT D'ARCHITECTURE] L'atomicité globale n'est pas démontrée par l'ordre proposé.** L'ordre du document fait l'hydratation Acid à l'étape 7, puis `verify()` à l'étape 8 : or `hydrate()` Acid **commite** (bascule `current`, dispose l'ancien) dès l'étape 7 (`src/v3/instrument-factory.js` l.327-336). Un échec à l'étape 8 ne peut plus restaurer l'ancien Acid. De plus, l'UI remplace `S` avant d'hydrater (`adoptState`, `src/ui2.js` l.7-12 ; wrapper `src/ui7-dual-acid.js` l.125-129), donc un échec d'hydratation laisse le nouvel `S` avec l'ancien runtime, et l'autosave programmée par `changed()` (l.400 ms) peut persister le nouvel `S`.

**Points confirmés solides :** `serialize.js` ne lit aucune clé de kit ; `TrackModel` supprime les clés inconnues sans note ; `InstanceModel` reste Acid-only et 1:1 ; `DrumTrackChannel` n'est pas le mixer général et le solo est par kit ; `describe()` est bien un format runtime (mixer, `instrumentId`, `roleId`, params complets) et non un format de persistance ; `createDrumKitFromDescriptor` est localement atomique sur les chemins normaux.

**Conditions avant PERSIST-1/2/3 :** corriger les erreurs factuelles, centraliser la liste des clés V3, définir le contrat de registre/atomicïté/coexistence legacy, trancher Q-1 à Q-6 et les décisions complémentaires du §10, puis compléter les règles d'édition/duplication. PERSIST-1 (modèle pur) peut démarrer après les décisions de modèle (stockage, définition inconnue, collisions, cycle de vie) ; PERSIST-2/3 sont bloqués tant que les points 1 à 4 et les contrats du §7 ne sont pas corrigés.

---

## 2. SHA, périmètre et méthode

| Élément | Valeur |
|---|---|
| Base code auditée | `cd9c918cc0242b89e652a8f559aa89c26ba91d49` |
| Document audité | `5aed04d101d6c2810fb810aef6bf95ef45154792` |
| PR #57 | Draft, base `feat/drum-kit-per-track-routing-2026-12-26`, head `docs/drum-persist-0-decision-2026-12-26` |
| PR #55 | `feat/drum-kit-per-track-routing-2026-12-26` à `cd9c918` (non modifiée) |
| Méthode | Lecture du code réel au SHA `cd9c918` dans un worktree d'audit dédié ; lecture du document au SHA `5aed04d` ; lecture des tests et docs associés |
| Contexte complémentaire | Audit PR #56 (`68331c3`), audit mixer PR #53 (`830b406`), `docs/architecture/DRUM-PER-TRACK-ROUTING-V1.md` |
| Non fait | **Aucun test exécuté**, aucun checkout de la branche de Claude, aucune mesure audio/CPU, aucune écoute, aucune modification du code runtime |

Les numéros de ligne cités renvoient aux fichiers du worktree au SHA `cd9c918`. Les citations du document DRUM-PERSIST-0 renvoient à sa version au SHA `5aed04d` (274 lignes).

**Statut de lecture :** statique uniquement. Les affirmations classées **[PROBABLE]** ne sont pas prouvées par une exécution ; les classifications **[CONFIRMÉ]** portent sur la lecture du code, pas sur un comportement observé.

---

## 3. Fichiers et fonctions examinés

| Fichier (SHA `cd9c918`) | Fonctions / zones | Constat principal |
|---|---|---|
| `src/v3/serialize.js` | `toProject` l.9-37, `canonicalProjectJSON` l.40-47, `exportV2` l.48-52, `sanitizeProject` l.54-115, `readInstances` l.60-69 | Aucune clé kit ; liste V3 codée en dur à plusieurs endroits ; `exportV2` supprime `v3tracks` |
| `src/v3/track-model.js` | `sanitize` l.33-112, `eventsForTracks` l.114-138, `compile` l.140-154 | `trackId`/`instrumentId` uniques par piste (l.42-43) ; clés inconnues supprimées sans note ; `mixer` complet persisté (l.96-103) ; mute ignoré à la génération (l.118) |
| `src/v3/instance-model.js` | `ENGINES` l.8-13, `sanitizeParams` l.20-44, `sanitize` l.63-78, `bind` l.88-141 | `gts-synth` seul ; rôle `acid` seul (l.114) ; 1:1 (l.115-116) ; params inconnus refusés (l.37) ; `instrument.params` ignorés avec note (l.123-125) |
| `src/v3/instrument-factory.js` | `createInstrumentFactory` l.6-270, `verify` l.191-210, `dispose` l.247-257, `createAcidRuntimeManager` l.276-377, `hydrate` l.297-347 | Acid crée son propre registre (l.17-19, l.316) ; `verify()` compare la taille du registre aux hôtes (l.194-195) ; `hydrate()` est atomique localement et bascule à l.327-336 |
| `src/v3/instrument-registry.js` | `register` l.19-40, `match` l.42-55, `unregister` l.98-111, `list` l.119-125 | Indexé par `instrumentId` seul (l.25) ; pas d'unicité `trackId` ; `owned:true` déclenche `audio.dispose()` (l.102-107) |
| `src/v3/drum-kit-factory.js` | `createDrumKitFactory` l.11-186, `recomputeSolo` l.50-54, `releaseTrack` l.63-71, `bindTrack` l.73-114, `describe` l.155-159, `dispose` l.166-177, `createDrumKitFromDescriptor` l.189-198 | Solo par kit ; `describe()` runtime ; pas de `verify()` ; rollback local ; dernier retrait détruit le kit ; `kitId` par défaut `'drum-kit'` l.24 |
| `src/v3/drum-track-channel.js` | état l.16-21, setters l.28-32, `state` l.43 | État runtime `{gain, pan, mute, solo}` uniquement ; pas de `groupId`/`sends` |
| `src/v3/drum-voices-808.js` | `SPECS` l.13-18, `getParams` l.135, `SCHEMA` l.166-168, définition l.174-179 | Schéma global toutes voix ; `getParams()` retourne tous les défauts ; `roles` mappe clap→snare, perc→tom |
| `src/v3/core3.js` | `PROJECT_FORMAT` l.16, `GTS3.v2` l.24-60 | `PROJECT_FORMAT = 3` ; aucune notion de `v3.requires` |
| `src/engine.js` | `migrate` l.56-58, `sanitizeState` l.71+, `const S` l.94, reconstruction des pistes l.107+ | `sanitizeState` V2 reconstruit `S` et `T` champ par champ : clés inconnues détruites ; exige `v` 1 ou 2 (l.79) |
| `src/ui1.js` | `changed` l.14, `restoreState` l.21, `undo`/`redo` l.22-23 | Autosave via `canonicalProjectJSON` ; `restoreState` arrête la lecture si `playing`, remplace `S`, puis reconstruit |
| `src/ui2.js` | `adoptState` l.7-12, `expJson` l.133, `loadJson` l.134-142, `loadSaved` l.172-181, boot l.182-191 | `adoptState` remplace `S` avant hydratation runtime ; `loadJson` arrête la lecture avant `adoptState` ; `changed()` dans `adoptState` programme l'autosave |
| `src/ui3.js` | `v3exp` l.72 | Export compatible V2 via `GTS3.exportV2(S)` |
| `src/ui5.js` | registre legacy l.37-47, scheduler V3 l.65-80 | Clés legacy `legacy-track:<role>` / `legacy-instrument:<role>` ; le scheduler V3 courant route les événements legacy via `I5.runtime.processEvents` |
| `src/ui7-dual-acid.js` | `v3DualHydrate` l.19-47, wrapper `scheduleTick` l.73-99, `startPlay`/`stopPlay` l.103-118, wrappers `adoptState`/`restoreState` l.122-141 | Intégration Acid uniquement ; pas de claim drum ; `adoptState` publie `S` puis hydrate ; `stopPlay` fait `registry.allNotesOff()` sans disposer |
| `build.js` | `V3_CORE` l.23 | Ordre de chargement ; un futur `drum-kit-model.js` devra être ajouté avant `serialize.js` |
| `tests/v3/test-drum-kit-factory.js` | tests 1-9 | Couvre topologie, solo par kit, rollback local, `describe()`/`createDrumKitFromDescriptor` ; ne couvre pas la persistance projet |
| `tests/v3/test-v3-compat.js` | C1-C7 | Couvre V2/V3, exportV2, mode dormant, MIDI ; aucune clé drum ; C3 ne vérifie que `S.tracks`, pas `v3tracks` |
| `tests/v3/test-v2-intact.js` | contrôle SHA V2 | Garantit l'intégrité des fichiers V2 ; non exécuté dans cet audit |

---

## 4. Vérification des affirmations [F] du document

| Affirmation du document | Vérification dans le code `cd9c918` | Statut |
|---|---|---|
| `serialize.js` ne lit aucune clé de kit | `toProject`, `sanitizeProject`, `exportV2` n'énumèrent que `dna / v3midi / v3ghi / v3tracks / v3instances` | **[CONFIRMÉ]** |
| `exportV2` laisserait fuiter un champ drum | Liste fermée l.50 ; toute nouvelle clé non ajoutée survivrait | **[CONFIRMÉ]** |
| `exportV2` perd seulement la liaison de kit, jamais le pattern ni le mixer de piste | `exportV2` supprime `v3tracks` l.50 ; les pistes drum V3 sont dans `v3tracks`. Seules les pistes V2 de `S.tracks` gardent pattern/mixer ; les pistes V3 sont entièrement perdues | **[ERREUR]** |
| `TrackModel` ne conserve pas `kitId` ; clés inconnues supprimées sans note | `sanitize` reconstruit chaque piste et chaque sous-objet (l.78-109) ; aucun `notes.push` pour clé inconnue | **[CONFIRMÉ]** |
| `InstanceModel` reste Acid seul et 1:1 | `ENGINES = { 'gts-synth' }` (l.11-13) ; `bind` refuse `roleId !== 'acid'` (l.114) et « instance liée à plusieurs pistes » (l.116) | **[CONFIRMÉ]** |
| `DrumTrackChannel` n'est pas le mixer général ; solo par kit | État `{gain, pan, mute, solo}` seulement (l.43) ; `recomputeSolo` itère les `tracks` du kit (l.50-54) ; test 3 deux kits l.92-96 | **[CONFIRMÉ]** |
| « Quatre endroits » pour la liste des clés V3 | Au moins cinq sites : l.33, l.50, l.72, **l.74**, l.94 ; plus blocs de sanitisation/reattachement (`toProject` l.14-28, `sanitizeProject` l.73-88 et l.93-111) | **[ERREUR / INCOMPLET]** |
| `sanitizeState` V2 détruit les clés inconnues | `const S={v:2,style,scale}` l.94 puis champs explicites ; `S.tracks` reconstruit l.107+ ; exige `v` 1 ou 2 l.79 | **[CONFIRMÉ]** |
| `describe()` embarque `mixer`, `instrumentId`, `roleId` | `describe()` l.155-159 : `{kitId, definitionId, tracks:[{trackId, instrumentId, roleId, mixer, params}]}` ; `params` = `getParams()` complet (`drum-voices-808.js` l.135) | **[CONFIRMÉ]** |
| `createDrumKitFromDescriptor` est atomique | Rollback local du kit et du registre sur échec de binding (l.194-196) ; test 8 l.216-224 ; pas de `verify()` final ; cas limites voir D-17 | **[CONFIRMÉ localement, avec réserves]** |
| « Aucune modification de #55 nécessaire » | Vrai pour le format runtime ; faux si un registre partagé exige de modifier Acid (`verify` + option `registry`) | **[CONFIRMÉ pour #55, faux pour le registre partagé]** |
| `v3.requires` est une piste de versionnage | Aucune occurrence de `v3.requires` dans `src/` ; aucun lecteur actuel ne le lit ni ne l'écrit | **[CONFIRMÉ : non implémenté]** |
| Q-5 : chargement actuel non vérifié | Acid : `hydrate()` construit puis bascule (l.314-346) ; UI : `S` remplacé avant hydratation (`adoptState` l.7-12, wrapper `ui7` l.125-129) | **[CONFIRMÉ : atomique localement, pas au niveau application]** |
| Étape 8 `verify()` | `DrumKitFactory` n'expose aucun `verify()` (voir retour l.179-185) ; seuls `listBindings`, `getTrackState`, `trackCount` | **[ERREUR / OMISSION]** |
| `MAX_KITS = 16` | Proposition, non mesurée ; aucun plafond de bindings total | **[CONFIRMÉ comme proposition]** |
| « Les pistes drum restent des pistes V2 » | Ambigu : les pistes V2 de `S.tracks` restent ; les pistes drum V3 de `v3tracks` sont supprimées par `exportV2` | **[ERREUR / AMBIGU]** |

---

## 5. Défauts confirmés

| ID | Défaut | Preuve | Conséquence | Statut |
|---|---|---|---|---|
| **D-01** | `exportV2` perd les pistes drum V3 entières, pas seulement le binding | `serialize.js` l.48-52, suppression `v3tracks` l.50 ; les pistes drum V3 sont dans `v3tracks` | L'export « compatible V2 » perd pattern, mixer, MIDI et générateur des pistes drum V3 ; le test 8 proposé ne le voit pas | **[ERREUR]** |
| **D-02** | Liste des emplacements V3 sous-comptée | l.33, l.50, l.72, **l.74**, l.94 + blocs l.14-28, l.73-88, l.93-111 | Oubli probable de l.74 ou d'un bloc ; fuite V2 ou perte en mode dormant | **[ERREUR / INCOMPLET]** |
| **D-03** | Registre partagé incompatible avec Acid | `createAcidRuntimeManager` l.316 crée sa fabrique sans `registry` ; `verify()` Acid l.194-195 exige `entries.length === hosts.size` | Partager le registre casse `verify()` Acid ou impose de modifier Acid | **[DÉFAUT D'ARCHITECTURE]** |
| **D-04** | Atomicité globale non démontrée | Acid `hydrate()` bascule à l.327-336 ; `verify()` étape 8 après ; UI `adoptState` remplace `S` avant hydratation (`ui2.js` l.7-12 ; `ui7` l.125-129) ; `changed()` programme l'autosave avant | Échec après Acid = ancien Acid irrécupérable ; échec d'hydratation = `S` nouveau + runtime ancien, et autosave possible du nouveau `S` | **[DÉFAUT D'ARCHITECTURE]** |
| **D-05** | `verify()` de l'étape 8 n'existe pas côté kit | `DrumKitFactory` n'expose pas `verify()` (l.179-185) | Contrat de vérification non défini ; tests 12/13 à réécrire | **[INCOMPLET]** |
| **D-06** | Binding orphelin : params par rôle impossibles à valider ; fallback legacy ambigu | Binding = `{trackId, params}` sans rôle ; rôle résolu depuis la piste absente ; `drum-808` a un schéma global toutes voix (`drum-voices-808.js` l.13-18, l.166-168) | Paramètres d'un autre rôle acceptés ou rejetés à tort ; piste V3 non liée silencieuse ou double lecture selon le claim | **[INCOMPLET]** |
| **D-07** | `effectiveMix(tracks)` global vs solo par kit | `recomputeSolo` est par kit (l.50-54) ; test deux kits l.92-96 ; le document décrit une fonction pure sur tous les tracks sans portée | Changement de comportement ou incohérence kit/global ; solo d'une piste non liée non défini | **[INCOHÉRENCE]** |
| **D-08** | Règles d'édition/duplication/rôle/définition manquantes | Le document ne traite que « cascade à la suppression » et les orphelins | PERSIST-1 n'a pas de contrat d'opérations ; états invalides possibles | **[INCOMPLET]** |
| **D-09** | `v3.requires` ne protège pas les anciens lecteurs ; mode dormant V2 avec kits également vulnérable | Ancien lecteur ignore `requires` et `sanitizeState` détruit `v3drumkits` (l.94, l.107+) ; un fichier `v:2, genVersion:2` avec kits est accepté par V2.2 puis vidé | Perte silencieuse de kits à l'ouverture/re-sauvegarde ; Q-4 trop étroite | **[ERREUR / INCOMPLET]** |

---

## 6. Risques, questions obligatoires A–H et synthèse

### 6.1 Questions obligatoires A–H

**A. Architecture `v3drumkits` + bindings imbriqués vs `kitId` dans TrackModel vs collection séparée de bindings.**  
**[DÉCISION D'ARCHITECTURE]** L'option B (une collection `v3drumkits`, bindings imbriqués) est défendable : elle évite un binding vers un kit inexistant et ne touche pas `TrackModel`. L'option A (`instrument.kitId`) modifie le chemin Acid et exige un bump de schéma TrackModel ; une collection `v3drumBindings` séparée ajoute un état invalide de plus. **Mais B ne supprime pas le coût de cohérence** : suppression de piste, renommage de `trackId`, duplication, recherche du kit d'une piste, orphelins. Il faut un `DrumKitModel.bind` global et des opérations d'édition explicites (§7.4), pas seulement un validateur de lecture.

**B. Tous les chemins de sérialisation.**  
**[CONFIRMÉ / ERREUR]** Les chemins sont : `toProject` (sanitize + bind + métadonnées), `canonicalProjectJSON` (tri des clés objet, pas des tableaux), `exportV2` (liste fermée), `sanitizeProject` V3, `sanitizeProject` V2 dormant, `sanitizeState` V2 (destructif), `ui1.changed` (autosave), `ui2.expJson` (`toProject`), `ui3.v3exp` (`exportV2`). Le document omet le delete dormant l.74, le bloc de sanitisation `toProject`, et se trompe sur `exportV2` (D-01). `canonicalProjectJSON` ne trie pas les tableaux : l'ordre des kits/bindings doit être défini ou normalisé. `v3.requires` n'existe nulle part.

**C. Définition inconnue : refus complet vs conservation opaque dormante.**  
**[DÉCISION D'ARCHITECTURE]** Le refus fail-closed est cohérent avec `InstanceModel` (engineId inconnu refusé, l.52-54) et simple à tester. La conservation dormante est possible mais exige un contrat « opaque » complet (§7.3.4) : ne pas valider les params par rôle, conserver le kit tel quel, le réécrire, ne pas l'instancier, réserver ses `trackId`, et interdire qu'une piste liée à ce kit soit aussi liée à un kit connu/Acid. Le document affirme à la fois « definitionId inconnu = erreur » (§5.1) et laisse Q-3 ouverte : il faut trancher avant PERSIST-1. `v3.requires: ["drumkits@1"]` ne couvre ni une future définition `drum-909` ni les anciens lecteurs.

**D. Atomicité réelle de l'hydratation/rollback.**  
**[CONFIRMÉ localement / DÉFAUT global]** `createDrumKitFromDescriptor` est atomique pour un kit sur les chemins normaux ; `createAcidRuntimeManager.hydrate()` est atomique pour Acid localement (temp → verify → swap → dispose old). Mais l'ordre global proposé ne l'est pas : Acid commite avant l'étape 8, et l'UI remplace `S` avant d'hydrater. Il faut : registres neufs par tentative, conservation de l'ancien runtime et de l'ancien `S` jusqu'au commit, vérification des kits avant le commit Acid, et rollback de `S` si l'hydratation échoue. Réponse à Q-5 : Acid est déjà « construire puis basculer » localement ; l'application, non. Contrat détaillé au §7.1.

**E. Source unique de vérité mixer et portée solo.**  
**[CONFIRMÉ pour la persistance / INCOHÉRENCE runtime]** `TrackModel.mixer` est la seule source persistée pour `gain/pan/mute/solo/groupId/sends` (l.96-103). `DrumTrackChannel` possède son propre état runtime `gain/pan/mute/solo` (l.43) ; `groupId` et `sends` ne sont pas appliqués par #55. Le mute existe à deux niveaux (`eventsForTracks` ignore `mixer.mute` l.118 ; le canal coupe aussi les queues). Le solo est par kit dans #55, mais `effectiveMix(tracks)` est décrit comme global sans paramètre de portée. Il faut définir la signature (`effectiveMix(tracks, scope)` ou application par kit), un seul chemin d'application (`MixerSurface.applyTrack`), et documenter que `groupId/sends` restent sans effet runtime jusqu'à MIX-1/2. Voir §7.4.4.

**F. Invariants InstrumentRegistry sans détourner InstanceModel.**  
**[CONFIRMÉ]** Le registre est indexé par `instrumentId` seul (l.25) ; il stocke un `trackId` et un `Set` de rôles ; il n'impose pas l'unicité de `trackId` (l.35-38). `DrumKitFactory` enregistre une entrée par binding avec `owned:true` (l.101) ; `unregister` appelle `adapter.dispose()` → `releaseTrack` (l.102-107). Les invariants à vérifier sont : une entrée par binding, `instrumentId` unique, `trackId` unique globalement, `roleId` attendu, `owned:true`, aucune entrée orpheline. `InstanceModel` n'est pas étendu : c'est correct. **Mais** le registre partagé Acid/drums est incompatible avec `verify()` Acid ; utiliser un registre drums neuf par tentative d'hydratation et vérifier les collisions Acid au niveau du modèle, y compris les instances Acid non liées (voir §7.2). `InstanceModel.bind` rejette déjà indirectement une piste drum dont l'`instrumentId` égale l'`instanceId` d'une instance (l.106-114), mais `DrumKitModel.bind` doit rendre cette collision explicite et testée.

**G. Suppression/édition.**  
**[INCOMPLET]** Le document ne définit pas les opérations de cycle de vie. Les règles proposées sont au §7.4 : suppression de piste liée, dernier binding, suppression de kit, duplication de piste/kit, changement de rôle/définition, renommage, suppression pendant transport. Ces règles doivent être dans `DrumKitModel` (ou un module d'édition pur) avant toute UI. Le runtime #55 détruit le kit au dernier retrait (`releaseTrack` l.69), ce qui ne règle pas la politique de données (kit vide conservé ou supprimé).

**H. Préservation Acid.**  
**[CONFIRMÉ sous conditions]** `TrackModel`, `InstanceModel`, `InstrumentRegistry` et `DrumKitFactory` n'ont pas besoin d'être modifiés pour B. `serialize.js` doit être modifié pour les clés drums, avec golden `canonicalProjectJSON` Acid identique et tests C1-C7. L'hydratation Acid ne doit pas être touchée ; le coordinateur doit utiliser le manager Acid tel quel, avec son registre privé, ou instancier un manager Acid de staging puis basculer la référence au commit (§7.1). Un registre partagé forcerait à modifier Acid et ferait échouer `verify()` : à éviter. Les wrappers `ui7` (`adoptState`, `restoreState`, `startPlay`, `stopPlay`) doivent continuer à fonctionner sans revendiquer les rôles drums.

### 6.2 Dix questions de synthèse

| # | Question | Réponse d'audit |
|---|---|---|
| 1 | `v3drumkits` à liaisons imbriquées est-il le bon choix ? | Oui, sous conditions : B est préférable à A et à une collection séparée, mais il faut un bind global, une cascade d'édition et une politique d'orphelins complète. |
| 2 | Tous les chemins de sérialisation sont-ils couverts ? | Non : au moins 5 sites de liste, blocs `toProject`/`sanitizeProject` manquants, `exportV2` mal décrit, tableaux non triés, `v3.requires` non implémenté. |
| 3 | Définition inconnue : refus ou dormant ? | Décision Nano. Refus recommandé par défaut ; dormant possible seulement avec un contrat opaque explicite et des tests dédiés. |
| 4 | L'hydratation/rollback est-elle réellement atomique ? | Localement oui pour un kit et pour Acid ; globalement non selon l'ordre proposé (Acid commite avant `verify`, `S` remplacé avant hydratation). |
| 5 | Le mixer a-t-il une source unique de vérité ? | Pour la persistance oui (`TrackModel.mixer`) ; pour le runtime non : le canal a son propre état, `groupId/sends` ne sont pas appliqués, le solo est par kit alors qu'`effectiveMix` est décrit global. |
| 6 | Les invariants Registry sont-ils préservés sans détourner InstanceModel ? | Oui pour Acid et pour les drums avec un registre drums séparé ; non si on partage le registre avec Acid sans modifier `verify()`. |
| 7 | Les règles de suppression/édition/duplication sont-elles définies ? | Non : seules la cascade et les orphelins sont esquissés ; duplication, changement de rôle/définition et suppression pendant transport manquent. |
| 8 | Acid est-il préservé ? | Oui si on ne touche pas à `TrackModel`/`InstanceModel`/`Registry`/manager Acid et si on garde un registre séparé ; goldens et tests C1-C7 à maintenir. |
| 9 | Le versionnage protège-t-il les anciens lecteurs ? | Non : `v3.requires` est ignoré par les anciens builds ; le mode V2 dormant avec kits perd aussi les kits chez V2.2/anciens V3. Un bump `v:4` (ou conditionnel) est la seule protection réelle. |
| 10 | Le document est-il prêt pour PERSIST-1 ? | Acceptable sous conditions : corriger D-01 à D-09, trancher Q-1 à Q-6 et les décisions du §10, définir registre/atomicité/claim/édition, puis tests. Pas de code runtime avant. |

### 6.3 Risques et points non prouvés

- **D-10 [PROBABLE] Versionnement des définitions absent.** `drumKitDefinitions` est un global mutable (`drum-voices-808.js` l.173-179) ; `definitionId` seul ne protège pas contre un changement de schéma/défauts de `drum-808`. Les params persistés, s'ils sont sparse, héritent des nouveaux défauts. Prévoir `definitionId` versionné ou une politique de compatibilité.
- **D-11 [CONFIRMÉ] Intégration runtime/claim absente.** `ui7` n'active le scheduler V3 que si `S.v3instances.length` (l.75) ; aucun claim `kick/clap/hat/perc`, aucune suppression legacy pour les drums, aucun `panic` drum au stop. Sans claim, double lecture V3+V2 ou silence des pistes non liées.
- **D-12 [CONFIRMÉ] `describe()` peut être sérialisé par erreur.** Il contient `mixer`, `instrumentId`, `roleId` et les params complets (`drum-kit-factory.js` l.157-158 ; `drum-voices-808.js` l.135). Le document l'interdit, mais aucun garde-fou de code ; préférer un contrat explicite ou un test qui interdit ces clés dans `v3drumkits`. Persister `params` complets fige aussi tous les défauts actuels et alourdit chaque kit.
- **D-13 [CONFIRMÉ] `TrackModel.instrument.params` reste une seconde source possible.** Pour une piste drum liée, ces params sont persistés mais ignorés par le runtime drum ; il faut les interdire, les ignorer avec note, ou les fusionner explicitement. `instrument.engineId`/`family` ne sont pas comparés à `definitionId` (`track-model.js` l.90-95).
- **D-14 [CONFIRMÉ] JSON canonique : tableaux non triés.** `canonicalProjectJSON` trie les clés objet mais pas les tableaux (`serialize.js` l.41-43) ; l'ordre des kits/bindings doit être normalisé ou déclaré significatif.
- **D-15 [PROBABLE] Bornes de ressources.** `MAX_KITS=16` ne borne pas le nombre de bindings ; chaque piste hat alloue 6 oscillateurs continus + bruit bouclé (`drum-voices-808.js` l.11-20 ; `DRUM-PER-TRACK-ROUTING-V1.md` §8). Aucune mesure CPU/RAM dans cet audit.
- **D-16 [PROBABLE] Séparation `sanitizeProject` / `bind` ambiguë.** Si `sanitizeProject` ne fait que `DrumKitModel.sanitize` et que `bind` est réservé à l'hydratation, un projet avec piste Acid dans un kit peut être accepté au chargement puis refusé à l'hydratation. Recommandation : `sanitizeProject` doit appeler `bind` (comme `readInstances` le fait pour Acid, l.60-69).
- **D-17 [PROBABLE] Atomicité locale de `createDrumKitFromDescriptor` avec cas limites.** Pas de `verify()` final ; si `createDrumKitFactory` échoue après création de `out` (ex. `out.connect` jette, l.27-31), `out` n'est pas déconnecté ; si `recomputeSolo` jette après avoir modifié d'autres pistes, le rollback ne restaure pas ces pistes. Les tests actuels ne couvrent qu'un échec au 2ᵉ binding (test 8, l.223-224).
- **D-18 [CONFIRMÉ] `kitId` runtime par défaut.** `createDrumKitFactory` remplace un `kitId` invalide par `'drum-kit'` (`drum-kit-factory.js` l.24) ; le modèle persisté doit toujours valider `kitId`, et le descripteur runtime ne doit pas masquer une erreur.
- **D-19 [CONFIRMÉ] Contradiction Q-3 / §5.1.** Le schéma dit « definitionId inconnu = erreur » puis Q-3 propose le dormant. Il faut une seule règle par défaut et un mode explicite si le dormant est retenu.
- **D-20 [LIMITE] Aucun test exécuté.** Les tests proposés au §11 sont futurs ; les tests actuels ne couvrent pas la persistance projet des kits. Toute affirmation de round-trip ou de rollback global reste à prouver.

---

## 7. Points techniques critiques complémentaires

Cette section complète l'audit à la demande de Nano. Elle décrit des **spécifications vérifiables** ; elle ne constitue pas une implémentation et ne tranche aucune décision à la place de Nano. Les recommandations sont marquées **[RECOMMANDATION]**.

### 7.1 A. Atomicité globale

#### 7.1.1 État actuel vérifié

| Élément | Code `cd9c918` | Conséquence pour l'atomicité |
|---|---|---|
| Hydratation Acid locale | `createAcidRuntimeManager.hydrate` l.297-347 | Construit une fabrique temporaire (l.316), crée les instances, `verify()` (l.322), compile (l.323), attache (l.326), puis **commite** à l.327-332 (`current = temp`), puis détache/dispose l'ancien (l.333-336). En cas d'exception avant le commit, `temp` est détruit et l'ancien reste intact (l.338-345). |
| Cas « aucun binding Acid » | `emptySwap` l.288-295, appelé l.309-312 | Détache et dispose immédiatement l'ancien runtime, puis `current = null`. C'est un commit valide pour Acid, mais pas un point de commit global. |
| Fabrique Acid | `createInstrumentFactory` l.17-19, l.316 | La fabrique crée sa propre registry si `options.registry` est absente ; `createAcidRuntimeManager` n'expose pas d'option `registry`. |
| `verify()` Acid | l.191-210, surtout l.194-195 | Exige `registry.list().length === hosts.size`. Un registre partagé avec les drums ferait échouer cette égalité. |
| Hydratation DrumKit locale | `createDrumKitFromDescriptor` l.189-198 | Vérifie la définition (l.192), crée le kit (l.193), lie chaque piste (l.195) ; en cas d'échec, `kit.dispose()` (l.196). Couvre le registre et les nœuds du kit sur les chemins normaux. Pas de `verify()` final. |
| UI import | `ui2.js` `loadJson` l.134-142, `adoptState` l.7-12 | `loadJson` valide puis arrête la lecture si `playing` ('togglePlay') avant `adoptState`. `adoptState` remplace `S` (l.8) et appelle `changed()` (l.8), qui programme l'autosave à 400 ms (`ui1.js` l.14). Le wrapper `ui7` hydrate **après** le retour d'`adoptState` (l.125-129). Si l'hydratation échoue, `S` reste le nouveau projet, l'ancien runtime Acid est conservé, et l'autosave peut persister le nouveau `S`. |
| UI undo/redo | `ui1.js` `restoreState` l.21-23 | Si `playing`, appelle `togglePlay()` puis remplace `S` et reconstruit ; le wrapper `ui7` hydrate après (l.133-139). Même divergence possible. |
| Boot | `ui2.js` `loadSaved` l.172-181, boot l.182-191 | `sanitizeProject` avant `S` ; l'hydratation runtime est paresseuse (au démarrage de lecture via `startPlay`, `ui7` l.103-108). Le boot n'a pas encore de runtime vivant à préserver. |
| Lecture pendant chargement | `loadJson` l.140, `restoreState` l.21 | Les deux chemins UI arrêtent la lecture avant de remplacer `S`. Mais si un futur coordinateur stage sans arrêter le scheduler, `scheduleTick` (`ui7` l.73-99) lit `S` et le manager courants : un tick pourrait voir le `S` candidat avec l'ancien runtime. |

**Conclusion A.1 [CONFIRMÉ] :** Acid et un kit sont atomiques **localement**. L'application ne l'est pas : il n'existe pas de point de commit unique pour `S` + runtime Acid + kits + registre drums + mixer + interface. Le point de divergence principal est `adoptState` / wrapper `ui7` (S publié avant hydratation) ; le second est l'ordre étape 7 → étape 8 du document (Acid commite avant le `verify()` global).

#### 7.1.2 Coordinateur de chargement — contrat proposé

**[RECOMMANDATION]** Introduire un coordinateur unique, pur d'orchestration runtime, par exemple `ProjectHydrationCoordinator` (nom indicatif), seul point d'entrée pour : restauration de boot, import JSON, undo/redo, nouveau projet, et plus tard changement de kit. Il possède une transaction et un bundle runtime :

```
RuntimeBundle = {
  acidManager,          // createAcidRuntimeManager staging, registre privé
  drumRegistry,         // createInstrumentRegistry neuf pour cette tentative
  drumKits,             // kits créés, dans l'ordre de v3drumkits
  mixerSurface,         // surface de mixage du bundle (ou null tant que PERSIST-5 n'existe pas)
  stagingBus,           // GainNode de staging, non connecté à la destination avant vérification
  claims                // rôles revendiqués, calculés depuis les bindings hydratés
}
```

Responsabilités :

- **Coordinateur** : capture `previousS`, `previousBundle`, les piles undo/redo et l'état de lecture ; valide et stage le candidat ; orchestre le rollback ; publie le bundle et `S` au point de commit ; détache et dispose l'ancien bundle après commit.
- **DrumKitModel (pur)** : `sanitize` + `bind` de `v3drumkits`, collisions avec `v3tracks` et `v3instances`, invariants, notes et politique d'orphelins/opaque. Aucun accès Web Audio.
- **Acid manager** : inchangé ; utilisé dans une instance de staging avec **son propre registre**. Le coordinateur ne fusionne jamais les registres.
- **Drum registry** : neuf à chaque tentative ; partagé uniquement entre les kits de cette tentative ; jamais partagé avec Acid ni avec l'ancien bundle.
- **DrumKitFactory** : inchangée ; chaque kit possède ses voix, canaux et sa sortie ; `createDrumKitFromDescriptor` reste le constructeur local.
- **MixerSurface** : reçoit l'état initial depuis `TrackModel.mixer` dans la phase de staging ; ne s'attache à l'UI/aux abonnements qu'au commit ou est démontable sans effet de bord.
- **UI** : ne publie `S`, ne programme l'autosave et ne réactive le scheduler qu'après le commit ; en cas d'échec, elle reste sur l'ancien `S` et l'ancien affichage.

**[RECOMMANDATION]** Aucun `await` entre le début du staging et le commit : la transaction doit être synchrone en JS après l'arrêt du transport, ou protégée par un verrou de transaction que `scheduleTick` et les handlers d'édition consultent. Un staging asynchrone rouvrirait la porte à un tick avec `S` candidat et ancien runtime.

#### 7.1.3 Phases et point de commit unique

| Phase | Nature | État global `S` | Ancien bundle | Nouveau bundle | Peut échouer ? |
|---|---|---|---|---|---|
| 0. Quiescence | Arrêt/panic du transport, verrou de transaction, suspension de l'autosave et du scheduler | inchangé | intact, éventuellement en pause | non créé | Non (sauf erreur interne à signaler) |
| 1. Validation | `sanitizeProject` candidat → `candidateS` (copie), `DrumKitModel.sanitize` + `bind`, collisions, définitions | inchangé | intact | non créé | Oui : abandon, rien à disposer |
| 2. Snapshot | `previousS` profond, `previousBundle`, flags undo/redo, état de lecture | inchangé | intact | non créé | Non |
| 3. Staging runtime | `stagingBus` non connecté ; `drumRegistry` neuf ; kits via `createDrumKitFromDescriptor` avec `output: stagingBus` ; Acid via un **nouveau** manager avec `destination: stagingBus` ; mixer initial appliqué | inchangé | intact | créé dans des registres neufs | Oui : rollback staging |
| 4. Vérification | collisions déjà validées ; compter les entrées du registre drums = nombre de bindings créés ; vérifier `owned`, `instrumentId`, `trackId`, `roleId`, `kit.trackCount`, `kit.listBindings()` ; vérifier les hôtes Acid ; vérifier une seule chaîne par piste ; vérifier aucun `StereoPannerNode` en double | inchangé | intact | prêt, non publié | Oui : rollback staging |
| 5. Connexion audio | Connecter `stagingBus` à la destination réelle (ou vérifier que la connexion est possible) **avant** le commit ; le bus est encore sans événements | inchangé | intact | connecté mais silencieux | Oui : déconnecter `stagingBus`, rollback staging |
| 6. Application UI (staging logique) | Construire/afficher le nouvel état sous verrou, sans autosave active ; en cas d'échec, restaurer l'ancien affichage depuis `previousS` | `candidateS` temporaire sous verrou, jamais exposé au scheduler | intact | prêt | Oui : restaurer UI + `S` précédent, rollback staging |
| **7. COMMIT** | **Point de commit unique** : publication synchrone de `S = candidateS`, `bundle = stagedBundle`, `claims`, `mixerSurface`, libération du verrou, réactivation du scheduler et de l'autosave. Aucune opération faillible ici. | devient `candidateS` | devient « ancien » | devient courant | Non |
| 8. Post-commit | Détacher/disposer l'ancien bundle ; les erreurs de nettoyage sont journalisées, sans rollback du nouveau | définitif | détruit au mieux | courant | Non (best-effort) |

**Point de commit unique [RECOMMANDATION] :** publication synchrone et non faillible de `(S, RuntimeBundle, claims, MixerSurface)` à l'étape 7. Tout ce qui peut échouer (validation, création de nœuds, `connect` audio, vérification, construction UI) est fait **avant**. Après l'étape 7, on ne rollback plus : on nettoie l'ancien au mieux.

**Conservation de l'ancien `S` et des anciens runtimes [CONFIRMÉ nécessaire] :** `S` n'est pas muté pendant les phases 0-5 ; `previousS` est une copie profonde (ou le snapshot canonique) et `previousBundle` garde les références des runtimes Acid/drums/mixer. Si l'UI doit écrire `S` pour reconstruire ses contrôles à l'étape 6, elle le fait sous verrou, sans tick ni autosave, et `S` est restauré à `previousS` avant tout retour d'échec.

**Autosave [POINT DE VIGILANCE] :** `changed()` programme un `setTimeout` de 400 ms (`ui1.js` l.14). Aujourd'hui `adoptState` appelle `changed()` avant l'hydratation (`ui2.js` l.8). Le coordinateur doit soit ne pas appeler `changed()` avant le commit, soit annuler le timer en cas d'échec et restaurer l'état de sauvegarde. Sans cela, un échec d'hydratation peut être écrasé par une sauvegarde du `S` candidat.

#### 7.1.4 Rollback par point de défaillance

| Défaillance | Ressources déjà créées | Rollback exigé | Ancien `S` / ancien runtime | Statut cible |
|---|---|---|---|---|
| Sanitisation / `DrumKitModel.sanitize` / `bind` / collision / définition inconnue (si fail-closed) | Aucune | Rien à disposer ; remonter l'erreur et les notes | Inchangés | À tester |
| Création du kit k (k ≥ 1) | `stagingBus` ; kits 1..k-1 ; entrées du `drumRegistry` | Disposer les kits créés en **ordre inverse** ; `drumRegistry.dispose()` ; déconnecter `stagingBus` ; ne pas publier | Inchangés | À tester |
| Binding d'une piste dans un kit | Kit partiel local ; `bindTrack` a déjà son rollback local (l.106-111) | `createDrumKitFromDescriptor` dispose le kit partiel (l.196) ; le coordinateur dispose les kits précédents en ordre inverse | Inchangés | Partiellement couvert par test 8 (échec 2ᵉ binding) ; **échec 3ᵉ binding et nœuds à tester** |
| Registre drums : doublon `instrumentId`, entrée en trop, `verify` | Kits et entrées | En principe impossible avec un registre neuf + validation modèle ; si détecté : disposer tous les kits, `registry.dispose()`, déconnecter `stagingBus` | Inchangés | À tester |
| Mixer : gain/pan/mute/solo invalide, application impossible, double chaîne | Kits/canaux créés | Disposer les kits (les canaux sont dans les kits) ; détruire la surface de staging ; ne pas attacher d'abonnements UI | Inchangés | À tester |
| Connexion audio : `stagingBus.connect(destination)` ou `kit.out.connect(output)` échoue | `stagingBus`, kits, éventuellement connexions partielles | Déconnecter `stagingBus` ; disposer les kits (chacun déconnecte ses nœuds) ; `registry.dispose()` ; remonter l'erreur | Inchangés | À tester |
| Hydratation Acid staging : `hydrate()` retourne `ok:false` ou jette | Kits + registre drums + `stagingBus` | Détacher/disposer le manager Acid staging s'il existe ; disposer les kits en ordre inverse ; `registry.dispose()` ; déconnecter `stagingBus` | Inchangés | À tester |
| `verify` global (registre ↔ kits ↔ hôtes, chaînes) | Tout le staging | Même rollback complet du staging | Inchangés | À tester |
| Application UI : `buildTracks`, `refreshControls`, `syncFx`, rendu, attachement d'événements | Tout le staging + DOM en cours de reconstruction | Restaurer `S = previousS`, reconstruire l'UI depuis `previousS`, restaurer undo/redo et autosave, puis rollback staging ; ne pas laisser d'écouteur ou de timer du candidat | Ancien `S` restauré, ancien runtime intact | À tester |
| Échec après le point de commit (nettoyage de l'ancien) | Nouveau bundle publié, ancien bundle en cours de destruction | Pas de rollback ; journaliser ; l'ancien est déjà hors service | Nouveau `S` et nouveau runtime restent | À tester |
| Échec du rollback lui-même (ex. `kit.dispose()` jette) | Staging partiel | Continuer à disposer les autres ressources, accumuler les erreurs, ne jamais publier, remonter une erreur composite | Anciens intacts | À tester |

**Règles de rollback [RECOMMANDATION] :**

1. Ne jamais muter `S` ni le bundle courant avant l'étape 7.
2. Utiliser uniquement des registres neufs et des nœuds de staging ; ne jamais enregistrer dans la registry de l'ancien bundle.
3. Disposer les kits en ordre inverse de création, puis `drumRegistry.dispose()`, puis déconnecter `stagingBus`. Le manager Acid staging est disposé avant ou après les kits selon l'ordre inverse des dépendances, mais toujours avant de rendre la main.
4. Le rollback doit être **idempotent** et tolérant aux erreurs : une erreur de `dispose` ne doit pas empêcher les autres dispositions ni publier le candidat.
5. En cas d'échec, les notes et l'erreur sont remontées à l'UI ; l'ancien projet reste éditable et rejouable.

#### 7.1.5 Comportement pendant la lecture

- **Politique recommandée pour PERSIST-3 [RECOMMANDATION] :** un chargement de projet (import, undo/redo, restauration) **arrête d'abord le transport** et met le scheduler en quiescence. C'est déjà ce que font `loadJson` (l.140) et `restoreState` (l.21) lorsqu'ils sont appelés pendant `playing`. Le coordinateur doit rendre cette règle obligatoire, pas accidentelle : `stopTransportForTransaction()` → verrou → staging → commit → l'utilisateur relance la lecture.
- **Pourquoi :** le scheduler tourne sur un timer de 25 ms et `scheduleTick` (`ui7` l.73-99) lit `S` et le manager. Sans arrêt/verrou, un tick peut envoyer des événements au nouvel `S` avec l'ancien manager, ou à l'ancien `S` avec le nouveau manager. Même si le staging JS est synchrone, un futur staging asynchrone (AudioContext, chargement de fichier, décompression) rendrait ce risque réel.
- **Après échec :** restaurer `S` et l'ancien bundle ; laisser le transport **arrêté** (ou proposer une reprise explicite). Ne pas redémarrer automatiquement un transport qui pourrait rejouer des événements avec des timings décalés. L'ancien runtime doit rester complet et pouvoir être relancé par l'utilisateur.
- **Si Nano veut un chargement à chaud pendant la lecture :** le commit doit être planifié sur une frontière de pas (ou de mesure), avec un verrou consulté par `scheduleTick`, un `panic` des voix de l'ancien bundle à `when`, et aucun événement candidat avant le commit. Ce mode est plus complexe et ne doit pas être implicitement introduit par PERSIST-3 ; il mérite un jalon et des tests dédiés. À défaut de décision, le mode sûr est « stop puis charger ».
- **Suppression/édition pendant le transport :** voir §7.4.1 ; le même verrou et la même règle de frontière s'appliquent. `unbindTrack(trackId, when)` et `dispose(when)` acceptent un instant, mais la mutation du modèle `S` et le claim legacy doivent être coordonnés avec le tick.

#### 7.1.6 Invariants testables de l'atomicité

- **I-A1 :** si `sanitizeProject` échoue, `S`, l'ancien bundle et l'UI sont strictement inchangés (aucun timer d'autosave en attente, aucune entrée de registre).
- **I-A2 :** pour chaque point de défaillance listé §7.1.4, après échec : `previousBundle.acidManager` est le même objet, ses hôtes sont les mêmes, `previousBundle.drumRegistry` et ses entrées sont les mêmes, `previousBundle.drumKits` sont les mêmes, l'ancien `S` est restauré, aucune entrée de staging ne subsiste, `stagingBus` est déconnecté, aucun timer/écouteur du candidat n'est actif.
- **I-A3 :** après succès, l'ancien bundle est détaché/disposé une seule fois ; le nouveau bundle est celui qui reçoit les ticks ; `S === candidateS` ; l'autosave n'est réactivée qu'après le commit.
- **I-A4 :** pendant toute la transaction, aucun tick du scheduler n'observe `S` candidat avec l'ancien bundle, ni `S` ancien avec le nouveau bundle.
- **I-A5 :** un échec d'hydratation ne modifie pas la pile undo/redo (ou la restaure exactement) et ne déclenche aucune sauvegarde du candidat.
- **I-A6 :** après un échec pendant la lecture, l'ancien projet peut être relancé et produit le même routage qu'avant la tentative.

### 7.2 B. Registres

#### 7.2.1 Séparation Acid / DrumKit — fait vérifié

| Fait | Preuve | Conséquence |
|---|---|---|
| La fabrique Acid crée sa registry si aucune n'est fournie | `instrument-factory.js` l.17-19 | Chaque `createInstrumentFactory` non paramétrée possède sa registry privée. |
| Le manager Acid crée sa fabrique sans transmettre de registry | `instrument-factory.js` l.316 | `createAcidRuntimeManager` n'accepte pas de registry externe ; Acid est isolé. |
| `createAcidRuntimeManager` n'expose pas de `registry` ni d'option `registry` | l.276-377 | Le coordinateur ne peut pas fusionner le registre Acid avec celui des drums sans modifier Acid. |
| `verify()` Acid exige une correspondance stricte registre ↔ hôtes | l.191-210, l.194-195 | Un registre commun Acid + drums échoue (`entries.length > hosts.size`) ou exige un comptage filtré, donc une modification d'Acid. |
| `DrumKitFactory` exige une registry fournie par l'appelant | `drum-kit-factory.js` l.13-16 | Le coordinateur peut fournir une registry neuve par tentative. |
| La registry drums vérifie l'unicité d'`instrumentId` | `instrument-registry.js` l.25 | Deux kits partageant la même registry ne peuvent pas enregistrer le même `instrumentId`. |
| La registry drums ne vérifie pas l'unicité de `trackId` | l.35-38 | Un même `trackId` peut être enregistré sous deux `instrumentId` différents si le modèle ne l'interdit pas ; c'est pourquoi `DrumKitModel.bind` doit imposer l'unicité globale. |
| `match` exige `instrumentId` + `trackId` + `roleId` | l.42-55 | Le routage reste strict ; une entrée d'un kit ne reçoit pas un événement d'un autre `trackId`/rôle. |

**Conclusion B.1 [CONFIRMÉ] :** la séparation des registres Acid et DrumKit n'est pas seulement recommandée : elle est **imposée** par le code actuel d'Acid tant qu'on ne modifie pas `createAcidRuntimeManager` / `verify()`. Un registre unique Acid + drums est à rejeter pour PERSIST-1/2/3 dans le périmètre « ne pas toucher Acid ».

#### 7.2.2 Responsabilités proposées

| Registre | Propriétaire | Contenu autorisé | Clés / invariants | Cycle de vie | Ne doit jamais contenir |
|---|---|---|---|---|---|
| **Registry Acid** | Chaque `createInstrumentFactory` / `createAcidRuntimeManager` (aucun partage) | Uniquement les instances `v3instances` liées à des pistes Acid | Clé `instrumentId` = `instanceId` ; `trackId` de la piste liée ; rôle `acid` ; `owned:true` ; hôtes 1:1 | Créée au staging Acid ; `verify()` avant commit ; dispositions via le manager | Entrées drums, entrées legacy, entrées de plusieurs managers |
| **Registry DrumKit** | Coordinateur de la tentative d'hydratation (ou propriétaire du bundle) | Une entrée par binding de kit effectivement créé (`v3drumkits` → pistes résolues) | Clé `instrumentId` unique ; `trackId` unique globalement (imposé par `DrumKitModel.bind`) ; rôle de la piste ; `owned:true` ; adaptateur du kit | Créée neuve à chaque tentative ; passée à tous les kits de la tentative ; détruite au rollback ; détruite après commit de l'ancien bundle | Instances Acid, entrées legacy, binding orphelin non instancié, entrée sans kit, entrée de l'ancien bundle |
| **Registry legacy** (`I5.registry`) | `ui5.js` (`i5Engine`, l.37-47) | Entrées `legacy-track:<role>` / `legacy-instrument:<role>` pour le chemin V2/GTS Synth | Inchangée | Existante, indépendante | Kit drums, instances Acid V3 |

**Règles [RECOMMANDATION] :**

1. **Un registre drums neuf par tentative d'hydratation.** Ne jamais réutiliser la registry de l'ancien bundle, même si l'ancien bundle est vide ou sur le point d'être disposé. Cela rend `verify` et le rollback déterministes.
2. **Une seule registry drums par bundle**, partagée par tous les kits du nouveau bundle. Un registre par kit ne détecte pas les doublons `instrumentId`/`trackId` entre kits et complique la vérification globale.
3. **Aucune fusion Acid + drums.** Le coordinateur ne passe jamais la registry drums à `createAcidRuntimeManager`, ni la registry Acid à `createDrumKitFactory`.
4. **Les collisions sont vérifiées dans `DrumKitModel.bind`** avant toute création audio, pas par une fusion de registres. Le `verify` runtime ne fait que confirmer les invariants déjà validés par le modèle.
5. **La registry drums est libérée par le coordinateur** : d'abord les kits (qui désenregistrent leurs entrées via `owned:true`), puis `drumRegistry.dispose()` en filet de sécurité.
6. **Aucun binding orphelin (piste absente) n'entre dans la registry** : il est conservé dans les données, non instancié, noté. Une entrée de registre doit toujours correspondre à une piste et à un kit vivants.

#### 7.2.3 Vérification des collisions par le coordinateur

Les collisions ne se limitent pas à `instrumentId` : elles portent sur `trackId`, `instrumentId`, `kitId` et l'appartenance d'une piste acid/drum. Matrice proposée :

| Collision | Où la détecter | Règle proposée | Code actuel / limite |
|---|---|---|---|
| Même `trackId` dans deux bindings du même kit | `DrumKitModel.bind` | Erreur | Un `DrumKitFactory` local la refuse déjà (l.80), mais deux kits ne se voient pas. |
| Même `trackId` dans deux kits différents | `DrumKitModel.bind` global | Erreur | Non couvert par les registries (clé `instrumentId` seule) ni par `TrackModel`. |
| Même `instrumentId` dans deux pistes | `TrackModel.sanitize` l.42-43 | Erreur (déjà) | Couvert par TrackModel pour `v3tracks`. |
| Même `kitId` dans deux kits | `DrumKitModel.sanitize` | Erreur | `DrumKitFactory` ne compare pas les `kitId` entre kits (l.24). |
| Piste liée à un kit **et** à une instance Acid | `DrumKitModel.bind` croisé avec `InstanceModel.bind` | Erreur | `InstanceModel.bind` refuse une piste non acid liée à une instance (l.114) ; la combinaison inverse doit être refusée par `DrumKitModel`. |
| Piste `acid` (ou rôle non supporté) dans un kit | `DrumKitModel.bind` via `definition.roles` | Erreur | `TrackModel.ROLES` autorise `acid`, `lead`, etc. ; `definition.roles` de `drum-808` ne contient que `kick/clap/hat/perc` (l.175). |
| `instrumentId` d'une piste drum = `instanceId` d'une instance Acid **liée** | `InstanceModel.bind` | Erreur | L'instance est trouvée par `instrumentId` et le rôle drum est refusé (l.106-114). |
| `instrumentId` d'une piste drum = `instanceId` d'une instance Acid **non liée** | `DrumKitModel.bind` explicite + `InstanceModel.bind` | Erreur | `InstanceModel.bind` le refuse déjà indirectement comme ci-dessus, car il parcourt toutes les pistes et trouve l'instance par `instrumentId` (l.101-114), même non liée. La règle doit être explicite dans le modèle drums pour ne pas dépendre de cet effet de bord. |
| `instrumentId` d'une piste liée à un kit = `instrumentId` d'une entrée de l'ancien bundle | Registry neuve | Sans objet pendant le staging ; la collision de namespace est déjà couverte par l'unicité des `instrumentId` du candidat. Ne pas réutiliser la registry évite toute collision avec l'ancien. | La nouvelle registry ne voit pas l'ancien bundle ; c'est voulu. |
| `instrumentId` d'un binding orphelin / kit opaque | `DrumKitModel.bind` | Réserver l'identité sans créer d'entrée runtime ; note. Un `trackId` réservé par un kit opaque ne peut pas être lié à un kit connu/Acid. | À définir avec Q-3 (voir §7.3.4). |

**Vérification runtime (`verify`) [RECOMMANDATION] :** comme `DrumKitFactory` n'a pas de `verify()`, le coordinateur doit exposer une fonction de vérification (ou `DrumKitModel.verifyRuntime`) qui contrôle, sans créer de nœuds :

- `drumRegistry.list().length === totalBindingsCréés` ;
- chaque entrée a `owned === true`, `hasAudio === true`, `enabled !== false` ;
- pour chaque kit : `kit.trackCount === nombre de bindings de ce kit effectivement instanciés` ;
- `kit.listBindings()` cohérent avec les entrées de la registry (`instrumentId`, `trackId`, `roleId`) ;
- aucun `instrumentId` du registre drums n'apparaît dans le manager Acid ;
- chaque piste liée a exactement une chaîne de mixage (un canal, un `StereoPannerNode`) ;
- aucune entrée de registre sans kit/piste, aucun kit sans entrée pour ses bindings.

**Note sur Acid non lié :** `InstanceModel.bind` note les instances non liées « conservée, non instanciée » (l.134-138). Une instance Acid non liée ne crée donc aucune entrée dans la registry Acid. Son `instanceId` reste néanmoins un identifiant réservé dans `v3instances` ; une piste drum qui prendrait ce même `instrumentId` fait échouer `InstanceModel.bind` (l.106-114). C'est une protection réelle mais indirecte ; le modèle drums doit la tester explicitement.

### 7.3 C. Compatibilité

#### 7.3.1 Ce que `exportV2` fait réellement

`GTS3.exportV2(S)` (`serialize.js` l.48-52) est une copie profonde de `S` puis une suppression d'une liste fermée : `genVersion`, `dna`, `v3`, `v3midi`, `v3ghi`, `v3tracks`, `v3instances`, puis `o.v = 2`. Conséquences vérifiées :

| Donnée | Dans `S` | Dans `exportV2(S)` | Commentaire |
|---|---|---|---|
| Pistes V2 historiques (`kick`, `clap`, `hat`, `perc`, `acid`, etc. de `S.tracks`) | `S.tracks` | Conservées avec leurs patterns/mixers V2 | C'est ce que le test C3 vérifie (les étapes de `S.tracks`). |
| Pistes V3 (`v3tracks`) | `S.v3tracks` | **Supprimées en entier** | Patterns, `mixer`, `instrument`, `midi`, générateur, `roleId`, `trackId` perdus. |
| Instances Acid V3 (`v3instances`) | `S.v3instances` | Supprimées | Déjà le comportement actuel. |
| DNA, config MIDI/GHI V3, métadonnées V3 | `dna`, `v3midi`, `v3ghi`, `v3`, `genVersion` | Supprimés | Comportement actuel. |
| Futur `v3drumkits` | `S.v3drumkits` | **Survivrait** si non ajouté à la liste | Fuite V2 à corriger ; test de fuite nécessaire. |
| `v3.requires` (si ajouté) | `S.v3` ou nouveau champ | À supprimer explicitement | Ne doit jamais apparaître dans un export V2. |

**Conclusion C.1 [CONFIRMÉ] :** l'affirmation « l'export V2 perd seulement la liaison de kit, jamais le pattern ni le mixer de piste » est vraie uniquement pour les pistes **V2** de `S.tracks`. Elle est fausse pour les pistes drum **V3** de `v3tracks`, qui disparaissent entièrement. Le document doit soit le dire explicitement (export V2 = perte des pistes V3), soit prévoir une conversion V3 → V2 (hors périmètre PERSIST, à ne pas improviser). Le test 8 « exportV2 ne contient aucune clé `v3*` » vérifie l'absence de fuite mais pas la perte fonctionnelle ; il doit être complété par un test documentant/verrouillant ce que devient une piste drum V3.

#### 7.3.2 `v3.requires` : portée réelle et limite

- Aucun code de `src/` ne lit ni n'écrit `v3.requires` (**[CONFIRMÉ]**, recherche sans occurrence utile).
- Un **ancien** lecteur V2.2 ou V3 ignore une clé `v3.requires` inconnue. Il ne l'utilise pas pour refuser.
  - Ancien V2.2 lisant un fichier `v:3` : il refuse déjà le fichier (`sanitizeState` exige `v` 1 ou 2, `engine.js` l.79), donc pas de perte silencieuse dans ce cas.
  - Ancien V3 lisant un fichier `v:3` contenant `v3drumkits` : il ignore la clé, `sanitizeProject` ne l'extrait pas, `sanitizeState` la détruit (`const S` l.94), et la re-sauvegarde l'efface. **Perte silencieuse.**
  - Ancien V2.2/V3 lisant un fichier **V2 dormant** (`v:2`, `genVersion:2`) contenant `v3drumkits` : V2.2 accepte `v:2`, `sanitizeState` détruit la clé ; V3 ancien fait de même dans sa branche dormante (`serialize.js` l.70-90 via `sanitizeState`). **Perte silencieuse.**
- Un **nouveau** lecteur qui connaît `v3.requires` peut refuser fail-closed une exigence inconnue. C'est utile pour la compatibilité **avant** (futurs fichiers lus par des builds plus récents), pas pour protéger les anciens builds.
- `["drumkits@1"]` ne dit rien sur la disponibilité d'une définition (`drum-909`). Un nouveau lecteur peut satisfaire `drumkits@1` et rencontrer malgré tout une définition inconnue : Q-3 reste nécessaire, ou il faut des tokens par définition (`drum-808@1`, etc.).

**Conclusion C.2 [CONFIRMÉ] :** `v3.requires` seul ne protège pas contre les lecteurs antérieurs ; il ne doit pas être présenté comme la mitigation principale de Q-4. Il peut être conservé comme mécanisme complémentaire pour les lecteurs futurs, mais la protection des anciens builds exige que le numéro de format (`v`) soit hors de leur plage acceptée.

#### 7.3.3 Options de versionnage : `v:4` conditionnel vs bump global

Hypothèses communes : `PROJECT_FORMAT` vaut actuellement 3 (`core3.js` l.16) ; `sanitizeProject` refuse `o.v > PROJECT_FORMAT` (l.58) et ne détecte V3 que si `o.v === 3 || o.genVersion === 3` (l.57) ; `genVersion` n'accepte que 2 ou 3 (l.59) ; `toProject` écrit `v:3, genVersion:3` en mode V3 (l.29-32) et `genVersion:2` avec clés V3 dormantes (l.33-35). Les deux options supposent un nouveau lecteur qui accepte encore `v:3` (et `v:2`) pour les anciens fichiers.

| Critère | Option 1 : `v:3` + `v3.requires` (statu quo documentaire) | Option 2 : `v:4` conditionnel (kits présents) | Option 3 : bump global `PROJECT_FORMAT=4`, tous les V3 en `v:4` |
|---|---|---|---|
| Ancien lecteur ouvre un projet **avec kits** | Accepte `v:3`, ignore `requires`, perd les kits | Refuse (`v:4 > 3`) : **protégé** | Refuse : **protégé** |
| Ancien lecteur ouvre un projet V3 **sans kit** | Accepte (rien à perdre) | Reste `v:3` : accepté (rien à perdre) | Refuse (`v:4 > 3`), même sans kit : **rupture inutile** |
| Ancien lecteur ouvre un projet **V2 dormant avec kits** (`v:2`, `genVersion:2`) | Accepte et détruit les kits | Doit écrire `v:4` dès qu'il y a des kits, même en mode dormant : **protégé** (voir ci-dessous) | Doit aussi écrire `v:4` dès qu'il y a des kits : **protégé** |
| Fichiers V3 déjà émis (sans kits) | Lisibles par le nouveau lecteur | Lisibles (`v:3` accepté) | Lisibles (`v:3` accepté) ; les nouveaux sans kit deviennent `v:4` |
| Coût de code | Faible : ajouter `requires` et le test | Moyen : accepter `v:3` et `v:4`, distinguer format et mode de génération, conditionner `toProject`, `exportV2`, `sanitizeProject` | Moyen-élevé : même complexité que conditionnel + changement de tous les fichiers V3 + goldens et tests de compatibilité à ajuster |
| Risque de régression Acid | Faible | Moyen : `wantsV3`, `isV3`, `genVersion`, `v3.format` à définir précisément | Moyen-élevé : tous les goldens V3 changent de `v`/`format` ; C1-C7 à revoir |
| Protection des anciens lecteurs | **Nulle** pour les anciens builds | Bonne pour les projets avec kits | Maximale pour les nouveaux fichiers V3, mais rupture de compatibilité large |
| Cas « fichiers hors machine / autres worktrees / artifact publié » | Insuffisant | Suffisant si le nouveau lecteur est déployé partout où les kits sont ouverts | Suffisant, plus large que nécessaire |
| Recommandation d'audit | À écarter comme protection principale | **Préféré** si des fichiers avec kits peuvent circuler ou si des builds antérieurs existent | Acceptable seulement si Nano veut une frontière nette et accepte que les anciens builds refusent tous les nouveaux V3 |

**Détails de l'option 2 (`v:4` conditionnel) [RECOMMANDATION] :**

1. `PROJECT_FORMAT = 4` (max supporté), mais un projet sans kit continue d'écrire `v:3` (mode V3) ou `v:2` (mode dormant sans kits).
2. Dès que `v3drumkits` est présent et non vide — ou, par prudence, dès que la clé est présente — `toProject` écrit `v:4`, que `genVersion` soit 3 (mode V3) ou 2 (mode V2 dormant avec kits).
3. Le nouveau lecteur accepte `v` dans `{2, 3, 4}` et `genVersion` dans `{2, 3}` ; il refuse `v > 4`. `wantsV3` doit inclure `v === 3 || v === 4 || genVersion === 3` (et non plus seulement `v === 3`).
4. **Séparer format et mode de génération.** Un fichier `v:4, genVersion:2` ne doit pas être converti silencieusement en mode V3 : `sanitizeProject` doit préserver `genVersion:2` et les clés V3 dormantes (dont `v3drumkits`), et ne pas forcer `state.genVersion = 3` comme le fait aujourd'hui la branche V3 à l.112. Le statut `isV3` retourné doit être défini explicitement (probablement : format V3/V4 détecté vs mode de génération). C'est le point de complexité principal de l'option 2.
5. `toProject` doit poser `v3.format` à la valeur du format réellement écrit (`3` ou `4`) ou à une constante documentée ; le choix doit être testé (un `v:3` ne doit pas prétendre `format:4` sans règle).
6. `exportV2` reste `v:2`, sans clé `v3*` ; la conversion V3 → V2 n'est pas assurée.
7. Tests obligatoires : `v:4` avec kits accepté ; `v:4` avec `genVersion:2` garde le mode dormant et les kits ; `v:5` refusé ; un ancien lecteur simulé (`v > 3` refusé) refuse un projet avec kits ; un projet sans kit reste `v:3` ; golden Acid inchangé.

**Détails de l'option 3 (bump global) :** `PROJECT_FORMAT=4` et tous les projets en mode V3 écrivent `v:4` (même sans kit), avec `genVersion:3` ; les projets V2 sans kit restent `v:2` ; les projets V2 dormant avec kits écrivent aussi `v:4`. Le nouveau lecteur accepte `v:3` et `v:4`. L'avantage est une règle unique et simple à tester ; le coût est que tout ancien build refuse désormais même un projet V3 sans kit, et que les goldens `canonicalProjectJSON` des projets Acid V3 changent (sauf si le golden exclut `v`/`v3.format`, ce qui affaiblit le test). Cette option ne doit pas être choisie par défaut sans réponse de Nano sur les fichiers existants.

**Point commun aux options 2 et 3 :** le mode V2 dormant avec kits n'est sûr que si `v:4` est écrit. Si Nano tient absolument à ce qu'un projet V2 dormant avec kits reste `v:2` pour être lu par V2.2, alors il faut accepter explicitement la perte des kits chez V2.2/anciens V3, ou interdire les kits en mode dormant. Aucune clé `v3.requires` ne résout ce cas.

#### 7.3.4 Conservation des définitions inconnues sans perte silencieuse

Le document recommande le refus fail-closed (Q-3) mais évoque aussi la conservation dormante. Les deux politiques sont concevables ; elles doivent être spécifiées complètement. Dans tous les cas, **la perte silencieuse est interdite** : un kit non compris doit être soit refusé explicitement (le projet ne se charge pas), soit conservé et réécrit à l'identique avec une note visible.

**Politique A — refus fail-closed (recommandée par défaut) :**

- `DrumKitModel.sanitize` / `bind` détecte `definitionId` absent de `GTS3.drumKitDefinitions` et retourne `{ok:false, error:...}` avant toute création audio et avant de remplacer `S`.
- L'UI affiche l'erreur et conserve le projet précédent (`previousS`, ancien runtime) ; l'utilisateur ne peut pas ouvrir le projet dans ce build.
- Aucune perte : le fichier source n'est pas réécrit.
- Coût : un projet futur (`drum-909`) n'est pas ouvrable dans un build plus ancien, même pour éditer les autres pistes. C'est le prix de la simplicité et de la sûreté.

**Politique B — conservation opaque dormante :**

Contrat minimal si Nano choisit cette voie :

1. **Reconnaissance et conservation brutes.** Le kit inconnu est conservé dans `S.v3drumkits` et dans `toProject` avec exactement `kitId`, `definitionId`, `bindings[{trackId, params}]` ; aucun paramètre n'est supprimé, borné, complété ou converti. Les clés inconnues à l'intérieur de ce kit ne sont pas validées par le schéma d'une définition absente ; leur préservation est brute (deep clone), avec une note « kit opaque conservé ».
2. **Pas d'instanciation.** Aucun `createDrumKitFromDescriptor` n'est appelé pour ce kit ; aucune entrée de registre drums, aucun nœud audio, aucune voix.
3. **Réservation d'identité.** Les `trackId` des bindings du kit opaque sont réservés : une piste ne peut pas être liée simultanément à un kit connu, ni à Acide, ni à un autre kit. Les collisions de `trackId` entre kits restent des erreurs. Le `kitId` reste unique.
4. **Validation croisée limitée.** On ne peut pas vérifier que le rôle de la piste est supporté par la définition inconnue ; on vérifie seulement que le `trackId` existe ou est orphelin, qu'il n'est pas déjà pris, et que la piste n'est pas liée à Acid. Si la piste existe, on peut noter son rôle sans le valider.
5. **Politique runtime à trancher explicitement :** pour une piste liée à un kit opaque, ne pas la revendiquer et **ne pas** la faire jouer par un kit connu. Deux sous-options : (a) piste silencieuse avec note (recommandée : évite de faire croire que le kit futur est joué) ; (b) fallback legacy V2 explicite, avec note indiquant que le rendu peut différer du futur kit. Le fallback silencieux vers le legacy sans note est à rejeter.
6. **Réécriture.** Toute sauvegarde, autosave ou export V3 réécrit le kit opaque tel quel. Un `exportV2` le supprime (comme toute donnée V3) ; cette perte doit être signalée dans l'UI ou la doc d'export.
7. **Interdiction de « réparer » automatiquement.** Pas de suppression de binding, pas de réécriture de `definitionId`, pas de suppression de params sous prétexte qu'ils sont inconnus.
8. **Tests dédiés :** projet avec `drum-909` + un kit `drum-808` + pistes mixées ; chargement → notes ; sauvegarde → kit opaque identique ; pas de nœud créé pour lui ; collision avec une piste d'un kit connu refusée ; autosave ne l'efface pas ni ne le modifie ; `exportV2` le retire avec note/documentation ; deux passes de `sanitizeProject` idempotentes sur le kit opaque.

**Décision à prendre (Q-3) :** la conservation opaque est plus tolérante mais ajoute un contrat de réservation, de non-instantiation et de réécriture ; elle ne doit pas être improvisée dans PERSIST-2. Le refus fail-closed est plus simple et cohérent avec `InstanceModel`. Voir §10.

#### 7.3.5 Autres points de compatibilité

- **Ordre canonique des tableaux.** `canonicalProjectJSON` trie les clés objet mais conserve l'ordre des tableaux (`serialize.js` l.41-43). Si l'ordre des kits ou des bindings n'est pas sémantique, `DrumKitModel.sanitize` peut normaliser (par ex. trier les bindings par `trackId` et les kits par `kitId`) ou le document doit déclarer l'ordre significatif. Sans règle, deux projets équivalents peuvent produire des octets différents, et un golden de round-trip peut échouer ou masquer une dérive.
- **`v3.format` et `PROJECT_FORMAT`.** Aujourd'hui `v3.format` vaut `GTS3.PROJECT_FORMAT` (3) (`serialize.js` l.32, `core3.js` l.16). Tout changement de version doit définir si `v3.format` suit `v` ou devient une version de schéma distincte. À documenter avant PERSIST-2.
- **Dormant V2 sans kits.** La branche dormante existante (`dna`, `v3midi`, `v3ghi`, `v3tracks`, `v3instances`) continue de fonctionner ; l'ajout de `v3drumkits` ne doit pas casser C6/C7. Le point nouveau est que les kits en mode dormant exigent la même règle de format que les kits en mode V3 (voir §7.3.3).
- **Vieux V3 sans kits.** Le nouveau lecteur doit continuer à lire `v:3` sans `v3drumkits` et produire le même `canonicalProjectJSON` qu'avant (golden Acid).
- **`exportV2` et test de fuite.** Le test doit parcourir récursivement l'export pour vérifier qu'aucune clé `v3*`/`dna`/`genVersion`/`requires` ne subsiste, et vérifier aussi le cas où `S` contient `v3drumkits` et `v3tracks` drum. Il ne doit pas se contenter de vérifier `o.v === 2` et `sanitizeState` ; il doit documenter la perte des pistes V3.

### 7.4 D. Cycle de vie

#### 7.4.1 Règles d'édition proposées

Les opérations ci-dessous sont des **commandes de modèle pures** (DrumKitModel ou module d'édition pur) ; le runtime ne modifie jamais les données. Chaque commande doit être atomique sur le modèle : soit elle retourne un nouvel état valide + notes, soit elle échoue sans mutation. Les noms sont indicatifs.

| Opération | Effet modèle | Effet runtime | Politique pendant le transport | Refus / cas limites |
|---|---|---|---|---|
| **Supprimer une piste liée** `removeTrack(trackId)` | Retirer la piste de `v3tracks` et retirer son binding du kit (au plus un par invariant). Si le kit devient vide : **supprimer le kit** en édition explicite (recommandation), ou le conserver vide si Nano choisit cette politique. | `unbindTrack(trackId, when)` : panique la voix, `unregister`, `releaseTrack` ; si dernier binding, `teardown` du kit (l.63-71, l.116-127). | **Recommandé :** transport arrêté ou commande planifiée à la prochaine frontière de pas, avec `when` cohérent et verrou de tick. Pas de mutation de `S` entre `eventsAtTick` et le dispatch. | Piste inconnue : no-op ou erreur selon API. Piste non liée : retirer seulement la piste. Si kit vide conservé : aucune entrée registre, aucun nœud. |
| **Supprimer toutes les pistes d'un kit** | Même opération répétée ; dernier retrait → kit vide ou supprimé selon la politique retenue. | Chaque piste est libérée ; dernier retrait → kit détruit. | Même règle que ci-dessus ; éviter N mutations partielles visibles : commande atomique de lot. | Ne pas laisser un kit avec des bindings vers des pistes supprimées après une édition réussie. |
| **Supprimer un kit** `removeKit(kitId)` | Retirer le kit de `v3drumkits` ; les pistes restent dans `v3tracks`. Elles deviennent non liées (candidates legacy selon claim). | `kit.dispose(when)` : panique et libère toutes ses pistes, détache `out`. Le kit ne doit plus recevoir de tick. | Transport arrêté recommandé, ou commande à frontière avec réévaluation du claim legacy. | Si des pistes deviennent non liées et que leur rôle était revendiqué par V3, définir si elles sont silencieuses (claim maintenu par une autre piste du rôle) ou reprises par le legacy (aucun claim restant). Voir §7.4.3. |
| **Supprimer une piste non liée** | Retirer la piste de `v3tracks` ; aucun kit modifié. | Retirer la piste du chemin legacy/V3 concerné ; aucun kit à libérer. | Même verrou de tick. | — |
| **Renommer `trackId`** `renameTrack(old,new)` | Mettre à jour `v3tracks[].trackId`, le binding correspondant dans son kit, et les champs dérivés par défaut (`pattern.patternId` s'il suit le trackId). Mettre à jour les références de claim/undo. | Réhydratation du kit (libérer/recréer la piste) ou mise à jour de l'identité si le runtime le permet ; le plus sûr est un remplacement de kit staging. | Transport arrêté recommandé. | Refuser si `new` existe déjà (piste ou binding), si `new` est réservé par un kit opaque, ou si la piste est liée à Acid (hors périmètre drum). |
| **Renommer `instrumentId`** | Mettre à jour `v3tracks[].instrumentId` ; la registry étant indexée par `instrumentId`, l'entrée runtime doit être remplacée. | Libérer l'ancienne entrée et enregistrer la nouvelle, ou réhydrater le kit. | Transport arrêté recommandé. | Refuser collision avec une instance Acid, une autre piste ou un `instanceId` non lié. |
| **Changer le rôle d'une piste liée** `changeRole(trackId,newRole)` | Si `newRole` n'est pas dans `definition.roles` du kit : **refus** (il faut d'abord délier). Si `newRole` est supporté : mettre à jour `roleId` et **réinitialiser les params à `{}`** ou exiger un nouvel ensemble de params validé pour la nouvelle voix ; jamais conserver silencieusement les params de l'ancienne voix. | L'ancienne voix/canal doit être libérée et une nouvelle voix créée ; le plus simple est de disposer l'ancien kit et de recréer un kit staging avec les mêmes pistes/mixers. | Transport arrêté ou frontière ; ne pas muter le rôle entre deux ticks. | Refus si la piste est liée à Acid ou à un kit opaque ; refus si le rôle est `acid`/`lead` dans un kit. |
| **Changer `definitionId` d'un kit** `changeDefinition(kitId,newDefinitionId)` | Vérifier que la définition existe (ou politique opaque). Vérifier que chaque rôle des bindings est supporté par la nouvelle définition. **Réinitialiser tous les params à `{}`** (les schémas changent), ou exiger `resetParams:true` explicite ; ne jamais supprimer des params sans note. `kitId` inchangé ; bindings inchangés (mêmes `trackId`). | Détruire l'ancien kit et créer un nouveau kit staging avec la nouvelle définition, mêmes pistes/mixers, puis commit atomique. | Transport arrêté recommandé. | Refus si un rôle n'est pas supporté. Si Nano veut conserver les params compatibles uniquement : valider clé par clé, erreur ou note, jamais « drop silencieux ». Les kits opaques ne peuvent pas être changés sans connaître la nouvelle définition. |
| **Dupliquer une piste** `duplicateTrack(trackId, options)` | Toujours générer un nouveau `trackId` et un nouveau `instrumentId` (uniques). Copier pattern/mixer/générateur/MIDI avec les nouvelles identités (`patternId` par défaut = nouveau `trackId` + `:pattern`). Si la source est liée à un kit **connu** : par défaut, copier le binding dans le **même kit** avec les mêmes `params` et le même `roleId` (plusieurs pistes du même rôle sont autorisées dans un kit) ; option `linked:false` pour créer une piste non liée. Si la source est liée à un **kit opaque** : dupliquer le binding brut dans le même kit opaque, sans interpréter les params. | Si liée : créer une nouvelle voix/canal dans le même kit (ou réhydrater le kit) ; si non liée : aucun nœud drum V3. | Transport arrêté recommandé. | Refus si la source n'existe pas ; si `trackId`/`instrumentId` générés collisionnent ; si la source est une piste Acid liée (hors périmètre drum : dupliquer une piste Acid exige aussi une instance 1:1, à traiter séparément). |
| **Dupliquer un kit** `duplicateKit(kitId, options)` | Nouveau `kitId` unique. Option recommandée : dupliquer aussi les pistes liées (nouveaux `trackId`/`instrumentId`, patterns/mixers copiés, params copiés) et lier les nouvelles pistes au nouveau kit. Option « kit vide » : copier seulement `definitionId`, sans bindings. **Interdit** de recopier les mêmes `trackId` dans le nouveau kit (une piste dans deux kits = erreur). | Créer un nouveau kit staging et, si les pistes sont dupliquées, leurs voix/canaux ; ne jamais partager les nœuds de l'ancien kit. | Transport arrêté recommandé. | Refus de collision `kitId`, de réutilisation des `trackId` sources. Si la source est un kit opaque : copier le kit brut avec un nouveau `kitId` et les mêmes `trackId` ? Non : il faut dupliquer aussi les pistes pour ne pas réutiliser les `trackId` ; ou refuser la duplication d'un kit opaque dans PERSIST-1. |
| **Changer le `kitId`** | Mettre à jour `kitId` si unique ; aucune autre référence interne (le runtime utilise `kitId` comme libellé, la registry par `instrumentId`). | Mettre à jour le descripteur runtime ; pas besoin de recréer les nœuds si le runtime accepte le nouveau libellé. | Transport arrêté ou sans effet audio. | Refus si collision de `kitId`. |

**Politique kit vide — recommandation [RECOMMANDATION] :** en **lecture tolérante** d'un fichier existant, un kit vide est conservé, non instancié, avec note (comme le propose le document). En **édition explicite**, lorsqu'on supprime la dernière piste liée à un kit, le kit est supprimé en cascade et la suppression est notée ; conserver un kit vide après une action utilisateur crée du bruit et des états ambiguës. Si Nano préfère conserver les kits vides en édition, alors il faut fixer une commande explicite « supprimer le kit vide » et l'afficher dans l'UI. Voir §10.

**Règles de transport [RECOMMANDATION] :** pour PERSIST-3, adopter la règle simple : **toute commande qui change la structure (suppression, duplication, rôle, définition, renommage) est refusée pendant la lecture**, avec message demandant l'arrêt ; les réglages de mixer (gain/pan/mute/solo) peuvent rester temps réel via `setTrack*`, car ils ne changent pas le routage et sont déjà gérés par `DrumTrackChannel`. Si Nano exige des éditions structurelles à chaud, elles passent par une file de commandes appliquées à la prochaine frontière de pas, avec `when` et `panic` ; cela demande des tests dédiés et ne doit pas être un effet de bord de PERSIST-3.

#### 7.4.2 Cycle de vie runtime et registre

- **Un kit = un propriétaire de cycle de vie** (`drum-kit-factory.js` l.1-10) : voix, canaux, `out`. Le coordinateur ne libère jamais une voix ou un canal individuellement en dehors de `unbindTrack`/`dispose`.
- **Dernier retrait** : `releaseTrack` supprime la piste des `tracks` et des `instrumentIds` ; si `tracks.size === 0`, `teardown` déconnecte `out` (l.63-71). `dispose()` est idempotent (l.166-177).
- **`unbindTrack`** : appelle `registry.unregister(instrumentId, when)` puis `releaseTrack` en repli idempotent (l.116-127). `unregister` fait `panic` puis `audio.dispose()` → `adapter.dispose()` → `releaseTrack` (registry l.98-111 ; adapter l.92-100). `closing = when` permet de transmettre l'instant à `releaseTrack`.
- **`registry.dispose()`** : désenregistre toutes les entrées ; pour les entrées `owned:true`, déclenche les adaptateurs et donc `releaseTrack`. Un `kit.dispose()` après `registry.dispose()` reste idempotent (test 6 de #55).
- **Entrée de registre orpheline** : impossible sur un chemin nominal ; si une entrée existe sans kit, le `verify` du coordinateur doit la signaler et le rollback doit `registry.dispose()`. Ne jamais laisser une entrée survivre à son kit.
- **Nœud `out` en échec de création** : `createDrumKitFactory` crée `out` (l.27) puis `out.connect(options.output)` (l.30) sans `try/catch` local ; si `connect` jette, `out` n'est pas déconnecté. Le coordinateur doit soit créer le kit sans `output` puis connecter après succès, soit accepter ce cas comme limite locale et le tester. Recommandation : passer `output` seulement après création vérifiée, ou ajouter un rollback local dans le futur jalon (sans modifier #55 dans cet audit).
- **Panic / stop** : `kit.panic(when)` coupe les voix sans détruire le kit (l.161-165) ; `stopPlay` Acid fait `registry.allNotesOff()` (`ui7` l.112-118) sans disposer. Pour les drums, le coordinateur/runtime doit exposer un `panicAll(when)` qui appelle `panic` sur chaque kit sans les détruire ; le stop du transport ne doit pas détruire les kits.

#### 7.4.3 Coexistence V2/V3 et prévention de la double lecture

**Faits [CONFIRMÉ] :**

- Le scheduler legacy `ui5.js` construit des entrées `legacy-instrument:<role>` / `legacy-track:<role>` (l.37-47) et route les événements audio legacy via `I5.runtime.processEvents` (l.65-80).
- `ui7` (Dual Acid) filtre uniquement les événements audio legacy dont `e.id === 'acid'` quand V3 Acid est prêt (`ui7` l.57-70, l.79-80). Il n'y a **aucun** claim drum, aucune suppression des rôles `kick/clap/hat/perc`, aucun routage des événements `v3tracks` vers la registry drums dans le code actuel.
- Les événements V3 de `TrackModel` portent `trackId`, `instrumentId`, `roleId` (l.126-134) ; les événements V2 legacy portent `id` = rôle. Les identités ne sont pas les mêmes.

**Contrat de claim proposé [RECOMMANDATION] :**

1. **Claim par rôle, granularité du legacy V2.** Le legacy V2 a une piste par rôle (`kick`, `clap`, `hat`, `perc`, `acid`, ...). Pour éviter la double lecture, le claim doit être calculé par rôle : si le runtime V3 joue au moins une piste liée et hydratée de rôle R, le rôle R est **revendiqué** et le chemin audio legacy de rôle R est supprimé pour ce tick. Si aucun binding hydraté de rôle R n'existe, R n'est pas revendiqué et le legacy continue de jouer.
2. **Pistes V3 non liées du même rôle.** Si le rôle R est revendiqué par au moins une piste liée, les autres pistes V3 de rôle R **non liées** (ou liées à un kit opaque non instancié) ne doivent **pas** être jouées par le legacy, sinon double lecture. Elles sont silencieuses avec note. Inversement, si aucune piste V3 de rôle R n'est liée/hydratée, le rôle n'est pas revendiqué et le legacy joue ; une piste V3 non liée de rôle R n'est alors pas jouée par V3 (comportement legacy V2 sur le rôle).
   - Cette règle tranche l'ambiguïté du document (« piste non liée : comportement legacy ») : le fallback legacy d'une piste V3 non liée n'est possible que si **aucune** piste liée du même rôle ne revendique ce rôle. C'est un point à arbitrer par Nano (voir §10).
3. **Acide.** Conserver le comportement existant : `acid` est revendiqué si au moins une instance Acid est prête (`v3DualHasAcid`, `ui7` l.49-52) ; le legacy `acid` est filtré. Les rôles drums et `acid` sont indépendants.
4. **Kits opaques.** Un kit à définition inconnue n'est pas hydraté ; ses pistes ne participent pas au claim. Si aucune autre piste liée du même rôle n'existe, le legacy du rôle peut jouer ; si une autre piste liée revendique le rôle, les pistes opaques sont silencieuses. Ne jamais instancier un kit opaque pour « tester » son rôle.
5. **Calcul du claim.** Le claim est calculé à partir du bundle **après commit** : rôles des liaisons effectivement créées et prêtes (`registry.list()`/`kit.listBindings()`), pas des simples déclarations `v3tracks`. Pendant le staging, le claim courant reste celui de l'ancien bundle.
6. **Filtre legacy unique.** Le scheduler doit filtrer les événements audio legacy par l'ensemble des rôles revendiqués (Acid + drums), pas par une liste codée en dur `e.id !== 'acid'`. Le MIDI legacy et l'affichage peuvent rester distincts ; la règle ne concerne que la production audio pour éviter le double déclenchement.
7. **Aucun double dispatch V3.** Les événements V3 d'une piste liée vont uniquement à la registry drums (par `instrumentId`/`trackId`/`roleId`) et jamais au chemin legacy. Les événements V3 d'une piste non liée ne vont ni à la registry drums ni au legacy si le rôle est revendiqué ; sinon le legacy joue le rôle V2, pas les événements V3 de la piste.
8. **Stop / redémarrage.** `stopPlay` panique les voix des kits sans les détruire ; le redémarrage réutilise le même bundle (ou réhydrate si `S` a changé). Le claim ne doit pas être perdu au stop.

**Tests de non-double-lecture [à écrire] :** compter les appels `voice`/`runtime.processEvents` legacy et les `trigger` des kits sur un tick : rôle revendiqué → legacy 0, V3 par piste exact ; rôle non revendiqué → legacy 1, V3 0 ; deux kits même rôle → chaque piste liée ne reçoit que ses propres événements ; piste non liée même rôle qu'une piste liée → 0 legacy, 0 V3 pour la non liée, note ; kit opaque → pas de V3, fallback selon décision ; arrêt → aucun nouvel événement, voix coupées, kits non détruits.

#### 7.4.4 Portée du solo entre plusieurs kits

**Fait [CONFIRMÉ] :** `DrumKitFactory.recomputeSolo` (l.50-54) calcule `anySolo` parmi les `tracks` de **ce kit** et applique `setSuppressed` aux autres pistes du même kit. `DrumTrackChannel.effective` (l.19) donne priorité au mute : `mute || suppressed ? 0 : gain`. Le test « solo : indépendance entre deux kits » (l.92-96) vérifie que le solo du kit 1 ne coupe pas le kit 2. Le solo est persisté dans `TrackModel.mixer.solo` (l.100).

**Règle proposée [RECOMMANDATION] :**

- **Tant que le mixer général n'existe pas (PERSIST-1 à PERSIST-5), la portée du solo est le kit.** Un solo dans le kit A supprime les autres pistes du kit A, jamais les pistes du kit B. C'est le comportement actuel de #55 et il ne doit pas changer par effet de bord de la persistance.
- **Fonction pure `effectiveMix(tracks, scope)`** : la portée doit être un paramètre explicite, par exemple `effectiveMix(tracks, {scope:'kit', kits:[...]})` ou une fonction appliquée kit par kit. `effectiveMix(tracks)` sans portée est ambigu et ne doit pas être spécifié comme global par défaut.
- **Mute l'emporte sur solo** ; le solo ne modifie jamais `mixer.mute` persisté ; l'état `silent`/`suppressed` est calculé, non persisté.
- **Pistes non liées** : un solo sur une piste non liée n'a pas d'effet runtime tant qu'elle n'est pas dans un kit ; le solo d'un kit ne s'applique pas aux pistes legacy. Si une piste est liée à un kit opaque, elle ne participe pas au solo runtime.
- **Évolution future (MIX-3)** : une portée globale (`scope:'project'`) ou par groupe (`groupId`) est un changement de comportement explicite, décidé et testé dans MIX-3, pas dans PERSIST. `groupId` et `sends` restent persistés mais sans effet runtime dans #55 (le doc le reconnaît partiellement).
- **Application unique** : le coordinateur applique `TrackModel.mixer` aux canaux au staging ; ensuite les réglages temps réel passent par `MixerSurface.applyTrack` ou les setters du kit. Ne pas maintenir deux états divergents (le kit `describe()` ne doit pas être la source de vérité du mixer persisté).
- **Kit master volume (Q-6)** : absent de #55 ; ne pas ajouter un gain de kit persistant sans contrat MixerBus. Si Nano le veut, le porter par un futur `MixerBus`, pas par `DrumKitModel`.

**Tests :** deux kits avec solo dans A → B non silencieux ; mute dans B reste muet ; solo + mute sur la même piste → muet ; solo dans A puis ajout d'une piste dans A → nouvelle piste supprimée si elle n'est pas solo ; `effectiveMix` avec portée kit ne modifie pas les autres kits ; golden de persistance acid/drum sans kits inchangé.

---

## 8. Comparaison des architectures

### 8.1 Emplacement du lien piste → kit

| Option | Avantages | Inconvénients | Verdict d'audit |
|---|---|---|---|
| **A. `instrument.kitId` dans TrackModel** | Une seule source ; duplication/suppression d'une piste emporte le lien | Modifie `TrackModel.sanitize` (chemin Acid) ; bump de schéma ; params de voix sans place validée ; il faut quand même une collection de kits | Défendable seulement si Nano privilégie « la piste porte tout » ; PR dédiée + goldens |
| **B. `v3drumkits` avec bindings imbriqués** | Additif ; pas de binding vers un kit inexistant ; symétrique d'`InstanceModel` ; params validés par définition | Orphelins binding→piste absente ; cascade à la suppression ; recherche du kit d'une piste ; unicité `trackId` globale à porter par le modèle | **Recommandé sous conditions** |
| **C. `v3drumkits` + `v3drumBindings` séparés** | Découplage apparent | Deux collections = plus d'états invalides ; binding vers kit inexistant possible | Rejeté |

### 8.2 Coordination de l'hydratation

| Architecture | Atomicité globale | Acid conservé ? | Coût | Verdict |
|---|---|---|---|---|
| Ordre du document : kits → Acid (étape 7) → `verify` (étape 8), UI actuelle | **Non** : Acid commite avant `verify` ; `S` publié avant hydratation | Acid non modifié mais son commit est trop tôt | Faible en apparence, rollback impossible après étape 7 | **À rejeter tel quel** |
| Coordinateur avec staging et point de commit unique (§7.1) | **Oui** si implémenté et testé | Oui : manager Acid de staging, registre privé, bascule de référence au commit ; aucune modification interne d'Acid | Moyen : nouveau coordinateur, bundle runtime, verrou transport/autosave | **Recommandé** |
| Modifier `createAcidRuntimeManager` pour exposer un `prepare/commit` ou une registry partagée | Possible mais touche Acid | Risque de régression P0/P1 et de `verify()` | Élevé | À éviter dans PERSIST-1/2/3 ; à réserver à un jalon Acid dédié si nécessaire |

### 8.3 Versionnage et compatibilité

Voir le tableau détaillé §7.3.3. Synthèse : `v3.requires` seul ne protège pas les anciens lecteurs ; le `v:4` conditionnel est le meilleur compromis si des projets avec kits peuvent être ouverts par des builds antérieurs ; le bump global est plus simple mais plus brutal. Dans les deux cas, un projet V2 dormant avec kits doit être traité (écrit en `v:4` ou perte documentée), et un kit à définition inconnue doit être refusé ou conservé opaque sans perte silencieuse.

### 8.4 Registres

| Architecture | Compatible Acid actuel ? | Verdict |
|---|---|---|
| Registre unique Acid + drums | **Non** : `createAcidRuntimeManager` crée son propre registre ; `verify()` Acid compare la taille globale | À éviter sans modification d'Acid |
| **Registre drums neuf par tentative + registre Acid privé** | Oui | **Recommandé** ; collisions Acid/drums vérifiées dans `DrumKitModel.bind` |
| Un registre par kit | Oui pour l'isolation, mais ne détecte pas les doublons `instrumentId`/`trackId` entre kits | Insuffisant seul ; préférer un registre drums partagé par tentative d'hydratation |

### 8.5 Mixer et solo

| Étape | Source persistée | Runtime | Verdict |
|---|---|---|---|
| Aujourd'hui (#55) | `TrackModel.mixer` | `DrumTrackChannel` : gain/pan/mute/solo par kit ; `groupId/sends` ignorés | OK pour le jalon audio ; ne pas présenter comme mixer général |
| Transition | `TrackModel.mixer` | `MixerSurface` applique gain/pan/mute/solo ; solo par kit avec portée explicite | **Recommandé en PERSIST-5** ; ne pas changer la portée par défaut |
| Cible MIX-1/2 | `TrackModel.mixer` | `MixerChannel` + mode `external-taps` du kit, sans double gain/pan | À spécifier dans MIX-1/2 ; le kit ne doit pas créer deux chaînes |
| Solo global | `TrackModel.mixer.solo` | `effectiveMix(tracks, {scope:'project'})` | Changement de comportement explicite en MIX-3, pas en PERSIST |

---

### 8.6 Confrontation avec les autres audits indépendants (ChatGPT / Grok et revue DRUM-PERSIST-0)

Cette confrontation est établie **avant** toute fixation d'architecture, à partir des documents distants lus dans le cadre de cet audit (lecture seule, fetchés dans le worktree d'audit) :

| Document | Branche / commit | Nature | Limite déclarée |
|---|---|---|---|
| `workbench/higts-dev4/docs/audits/DRUM-PERSIST-0-INDEPENDENT-REVIEW-V1.md` | `docs/drum-persist-0-independent-review-2026-12-26` @ `816e292` | Revue critique indépendante de la PR #57 (sondes exécutées hors dépôt par l'auteur) | Rédigée par le même modèle que la PR #57 : indépendance **méthodologique**, pas humaine |
| `workbench/higts-dev4/docs/audits/PROJECT-LOAD-COORDINATOR-V1-INDEPENDENT-AUDIT-2026-12-26.md` | `audit/chatgpt-project-load-coordinator-v1-review-2026-12-26` @ `7e119f3` | Audit indépendant de la proposition de coordinateur de chargement PLC-1 (design Grok, `PROJECT-LOAD-COORDINATOR-PLC1-CONCRETE-DESIGN.md`, « Related audit: PR #58 ») | Audit statique ; aucun test exécuté ; périmètre PLC-1 Acid-only |
| Le présent rapport | `audit/deepseek-drum-persist-0-2026-12-26` (cette PR Draft) | Audit indépendant DRUM-PERSIST-0 | Audit statique ; **aucun test exécuté** |

**Avertissement de périmètre :** la revue `816e292` a sondé le code (exécution de sondes hors dépôt) ; l'audit `7e119f3` porte sur le coordinateur de chargement PLC-1 et non spécifiquement sur DRUM-PERSIST-0. Les points ci-dessous sont confrontés sur le fond ; ils ne remplacent ni les sondes de `816e292` (que je n'ai pas ré-exécutées) ni une future campagne de tests commune. Le présent audit reste une **lecture de code** et ne prétend pas avoir ré-exécuté les sondes de `816e292`.

| Sujet | DeepSeek (ce rapport) | Revue `816e292` | Audit PLC-1 `7e119f3` (proposition Grok) | Convergence / divergence | Conséquence pour Nano |
|---|---|---|---|---|---|
| **Lien piste → kit** | Option B (`v3drumkits` + bindings imbriqués) recommandée sous conditions | **Confirme B1** comme meilleur compromis ; B2 rejeté | Hors périmètre (Acid-only), mais prône une session unique | **Convergence forte** | Q-1 : B, sans réserve de fond |
| **Versionnage** | `v3.requires` insuffisant ; `v:4` conditionnel préféré au bump global ; doit couvrir aussi le V2 dormant avec kits, sinon perte à documenter | Remplace `v3.requires` par `v:4` conditionnel ; note que le V2 dormant reste exposé « comme `v3tracks` aujourd'hui (même limite, déjà acceptée) » | Hors périmètre | **Convergence sur `v:4` conditionnel** ; **divergence** sur le V2 dormant avec kits : DeepSeek exige `v:4` ou une perte explicitement documentée ; la revue l'accepte comme limite existante | Q-4 : trancher explicitement le cas dormant (point de divergence à arbitrer) |
| **Définition inconnue** | Refus fail-closed recommandé par défaut ; opaque possible avec contrat complet (réservation, non-instantiation, réécriture) | **Recommande la conservation opaque dormante** (projet reste lisible), enregistrement brut réécrit octet à octet, enveloppe minimale `kitId`/`definitionId`/`bindings[].trackId`, sinon refus | Non traité | **Divergence de défaut** (les deux exigent zéro perte silencieuse et une enveloppe minimale) | Q-3 : choix explicite entre refus total et conservation opaque ; le contrat opaque du §7.3.4 est compatible avec la revue |
| **Registres** | Séparation **imposée** par Acid ; registre drums neuf par tentative ; collisions dans `DrumKitModel.bind` | Registre **par génération**, comme Acid | Confirme que partager un registre avec Acid viole `verify()` (`entries === hosts`) ; le registre Acid reste privé ; le coordinateur doit migrer tous les lecteurs vers la session unique | **Convergence forte** | Décision « registre séparé » conforme à tous |
| **Atomicité / staging** | Coordinateur avec staging, registre neuf, `stagingBus`, point de commit unique non faillible ; l'ancien `hydrate()` Acid commite trop tôt | Construire les nouveaux kits dans un registre temporaire, appeler Acid en commit, basculer les kits/disposer les anciens | **Point critique :** le design Grok ne peut pas utiliser `hydrate()` existant comme `prepare()` puisqu'il publie et dispose l'ancien ; il faut une vraie couture staging/commit/abort/retire (ou une fabrique staging possédée par le coordinateur) ; commit = **un seul remplacement de référence** `activeSession = nextSession`, section critique synchrone sans `await`, DOM, localStorage ni callback utilisateur ; tous les lecteurs (scheduler, dispatch, mixer, UI, autosave, undo/redo, lots différés) doivent capturer la session et vérifier une **génération** | **Convergence sur le fond, divergence sur le mécanisme** : DeepSeek propose un bundle runtime + bascule de références au commit sans modifier Acid ; `7e119f3` exige une couture staging explicite (la fabrique staging du coordinateur ou une API prepare/commit Acid). La couture « fabrique staging possédée par le coordinateur » est compatible avec la contrainte « ne pas modifier Acid » ; `hydrate()` ne doit pas être appelé sur l'ancien manager pendant le staging | Q-5 : le contrat §7.1 est compatible ; préciser que la staging Acid se fait par un **nouveau** manager/fabrique et non par `hydrate()` de l'ancien. La vision `activeSession` de `7e119f3` est une cible plus large (tous lecteurs, générations) à planifier |
| **UI et autosave** | UI traitée comme étape faillible avant commit ; rollback de `S` et de l'affichage si échec ; autosave suspendue | Non détaillé | Après le commit, l'UI et l'autosave sont des **projections** : un échec de rendu ou d'écriture localStorage après commit ne rollback pas la session (B reste actif, UI marquée « à resynchroniser », erreur d'autosave signalée) ; avant commit, l'UI d'édition asynchrone doit être planifiée | **Convergence sur l'essentiel** (UI/autosave hors section critique, jamais de `changed()` avant commit). **À préciser** dans le contrat : séparer « échec de construction UI en staging » (rollback possible) de « échec de rendu/autosave après commit » (post-commit, pas de rollback). Le rendu DOM ne doit pas être dans la section critique | Ajouter au contrat §7.1 cette séparation ; l'UI peut être reconstruite en staging avant commit, les échecs post-commit sont journalisés |
| **Nettoyage / disposition** | Rollback idempotent, erreurs de `dispose` accumulées, ancien disposé après commit | Rollback/registre temporaire | Les API actuelles avalent les erreurs (`dispose`, `unregister`, `emptySwap`, `hydrate`) : impossible de prouver `CLEANUP_COMPLETE` ; besoin d'un **registre de nettoyage** (resource id, owner, état, erreur, nouvelle tentative) et de résultats `{disposed, pending, errors[]}` | **Complément utile** : DeepSeek reste au stade « best-effort journalisé » ; `7e119f3` exige un ledger de nettoyage pour distinguer `ABORTED`, `COMMITTED_CLEANUP_PENDING`, `COMMITTED_CLEANUP_COMPLETE`, `POST_COMMIT_ERROR` | Non bloquant pour PERSIST-1/2 ; à intégrer au contrat PERSIST-3 si l'exigence de traçabilité est retenue |
| **Arrêt du transport** | `loadJson`/`restoreState` arrêtent déjà la lecture ; recommandation : stop + verrou + staging ; pas de chargement à chaud par défaut | Non détaillé | `requireStop` nécessaire mais **pas preuve de silence** : les `AudioNode` Web Audio déjà planifiés ne sont pas annulés par `stopPlay`, les messages MIDI déjà émis ne sont pas rétractables, les queues/effets peuvent finir ; politique recommandée : refuser le chargement pendant la lecture sauf auto-stop explicite, panique documentée, invalidation de génération, **aucune promesse de zéro clic** | **Convergence** ; précision importante : ne pas promettre « silence » ni « zéro clic » dans PERSIST-3 | À écrire dans le contrat : stop obligatoire, panique, générations invalidées, limite audio/MIDI explicite |
| **Boucle de retry et lots différés** | Non relevé dans la première passe | Non détaillé | `ui7` réessaie `v3DualHydrate()` à chaque tick tant que `dirty` est vrai ou `!ready` (l.78) ; les lots de paramètres différés (`v3DualQueueParam`, RAF/`setTimeout`, l.199-205) n'ont pas de génération et peuvent s'appliquer au projet B si un `instanceId` est réutilisé | **Divergence / fait nouveau** pour DeepSeek : ces deux points sont vérifiables dans `ui7` aux lignes citées et sont des risques réels de la persistance | À corriger dans PERSIST-3 : un échec d'hydratation est terminal pour la tentative (pas de retry par tick) ; chaque lot différé porte `sessionGeneration` ; annulation des RAF/timers au changement de session |
| **Undo / Redo** | Snapshot des piles et restauration en cas d'échec | Non détaillé | `undo()`/`redo()` déplacent les piles **avant** le résultat runtime ; il faut lire la cible sans la retirer, exécuter la même transaction, puis déplacer la pile seulement après commit | **Convergence** ; le point « ne pas déplacer la pile avant succès » est plus précis que le snapshot/restauration | À intégrer au coordinateur |
| **Solo persisté** | Solo par kit tant que le mixer général n'existe pas ; `effectiveMix(tracks, scope)` ; solo persisté dans `TrackModel.mixer.solo` | Soulève qu'un projet rouvert avec `solo=true` peut être **muet sauf une piste**, et que le sens du champ changera avec la portée globale (MIX-3) ; propose de ne pas restaurer `solo` automatiquement ou de trancher | Hors périmètre | **Divergence à arbitrer** : DeepSeek ne proposait pas de neutraliser le solo à l'ouverture | Décision Nano sur le solo à l'ouverture : restauré (portée kit), remis à zéro à l'ouverture, ou non persisté |
| **Duplication / changement de rôle** | Duplication de piste liée : copier le binding par défaut (option `linked:false`) ; changement de rôle possible si supporté avec reset des params, sinon refus | Propose : **pas de liaison dupliquée automatiquement** ; changement de rôle d'une piste liée **refusé** tant que la liaison existe (ou retrait de la liaison) | Hors périmètre | **Divergence de politique** (les deux sont cohérentes) | Décisions Nano sur duplication et changement de rôle ; le modèle doit implémenter la politique retenue, pas les deux |
| **Hôte runtime drum / claim** | Coordinateur de chargement + claim par rôle ; `panicAll` au stop | D7 : aucun hôte runtime décrit ; recommande un `DrumRuntimeManager` dédié, jumeau d'Acid, avec `claimRoles()` pour empêcher la double émission V2 + kit | Confirme que PLC-1 exclut DrumKit et que l'intégration DrumKit doit être gated par un schéma et un contrat acceptés | **Convergence sur le besoin** (hôte dédié + claim) ; le nom et le découpage exact restent à arbitrer | Décision sur le propriétaire du runtime drum (coordinateur de session ou `DrumRuntimeManager` dédié) avant PERSIST-3 |
| **Liste des clés dormantes** | R-02 : constante unique + test de dérive | Recommande une constante `DORMANT_KEYS` unique partagée par tous les sites | Le socle `serialize.js` doit lister `v3drumkits` dans tous les sites (toProject, dormant, V3, exportV2) | **Convergence totale** | Intégrer à PERSIST-2 |
| **Golden Acid** | Tests C1-C7 et `test-v2-intact.js` à maintenir ; golden `canonicalProjectJSON` Acid inchangé | R4 : le test « Acid sans kit identique octet à octet » n'existe pas encore | — | **Convergence** : le golden reste à créer | Test préalable à PERSIST-2 |

**Synthèse de la confrontation :**

1. **Convergences solides** : option B ; `v:4` conditionnel ; registres séparés/par génération ; staging + commit unique ; UI et autosave hors section critique ; claim par rôle ; constante unique de clés ; golden Acid.
2. **Points à arbitrer par Nano (divergences ou choix)** : Q-1 à Q-6, plus le cas du V2 dormant avec kits (`v:4` ou perte documentée), le défaut refus vs opaque, la politique solo à l'ouverture, la duplication/changement de rôle, et le propriétaire du runtime drum (coordinateur vs `DrumRuntimeManager` dédié).
3. **Apports de l'audit PLC-1 `7e119f3` à intégrer au contrat §7.1** : couture staging explicite pour Acid (ne pas appeler `hydrate()` sur l'ancien manager), session unique et générations pour tous les lecteurs, absence de retry par tick, lots différés marqués par génération, piles undo/redo déplacées après commit, séparation des échecs de projection post-commit, ledger de nettoyage, et absence de promesse de silence audio/MIDI.
4. **Apports de la revue `816e292` à intégrer** : conservation opaque des définitions inconnues comme option privilégiée par son auteur, `v:4` conditionnel, registre par génération, `DrumRuntimeManager` + `claimRoles()`, question du solo persisté, golden Acid absent.
5. **Rien de tout cela ne fixe l'architecture à la place de Nano** : ces éléments alimentent le tableau de décisions du §10. La fixation définitive (et tout code PERSIST-1/2/3) vient après les réponses de Nano.

---

## 9. Recommandations

- **R-01 — Corriger les erreurs factuelles du document.** Remplacer la phrase sur `exportV2` (§5.3) par : « l'export V2 supprime toutes les pistes V3 (`v3tracks`), donc les pistes drum V3 et leurs patterns/mixers ; seules les pistes V2 historiques de `S.tracks` subsistent ». Corriger le nombre d'emplacements de clés et l'absence de `verify()` sur `DrumKitFactory`.
- **R-02 — Centraliser la liste des clés V3.** Définir une constante unique (par ex. `V3_KEYS = ['dna','genVersion','v3','v3midi','v3ghi','v3tracks','v3instances','v3drumkits']`) utilisée par `toProject`, `sanitizeProject` (V3 et dormant) et `exportV2`, avec un test de dérive qui échoue si une clé V3 apparaît dans `exportV2`. La liste doit aussi couvrir les blocs d'extraction/restauration, pas seulement les `delete`.
- **R-03 — Spécifier `DrumKitModel` avant PERSIST-1.** Définir : forme de retour de `sanitize`/`bind`, schéma par rôle (`definition.roles` + clés de voix, actuellement préfixe `voiceId.`), politique params orphelins, ordre canonique des kits/bindings, bornes (`MAX_KITS`, max bindings), notes exactes, traitement de `track.instrument.params`/`engineId`/`family`, collisions avec instances Acid non liées.
- **R-04 — Trancher Q-1 à Q-6 et les décisions du §10 avant de coder.** En particulier Q-1 (B), Q-3 (refus par défaut ou opaque), Q-4 (conditionnel `v:4` ou bump global), Q-5 (staging global), Q-6 (master kit hors périmètre).
- **R-05 — Registres séparés + collision modèle.** Acid garde son registre privé ; les drums utilisent un registre neuf par tentative d'hydratation. `DrumKitModel.bind` vérifie toutes les collisions `trackId`/`instrumentId`/`kitId` avec `v3tracks` et `v3instances`, y compris les instances Acid non liées, et réserve les identités des kits opaques.
- **R-06 — Atomicité globale réelle.** Mettre en œuvre le coordinateur du §7.1 : staging sur registres neufs, bus de staging, vérification avant commit, un seul point de commit non faillible, conservation de `previousS`/`previousBundle`, rollback UI/autosave, disposition de l'ancien seulement après commit. Ne pas appeler `manager.hydrate` de l'ancien manager avant le commit global.
- **R-07 — Définir le claim/coexistence legacy.** Claim par rôle, filtre legacy unique pour Acid + drums, règle explicite pour les pistes V3 non liées du même rôle, aucun fallback silencieux pour un kit opaque, `panicAll` au stop sans détruire les kits, tests de comptage anti-double-lecture.
- **R-08 — Définir les opérations d'édition.** Suppression de piste/kit, dernier binding, duplication piste/kit, changement de rôle/définition, renommage `trackId`/`instrumentId`, suppression pendant transport (§7.4.1). Ces règles appartiennent au modèle pur, pas à l'UI.
- **R-09 — Rendre `effectiveMix` conscient de la portée.** Signature explicite (`effectiveMix(tracks, scope)` ou application par kit) ; ne pas changer la portée solo par effet de bord de la persistance ; un seul chemin d'application (`MixerSurface.applyTrack`) ; `groupId/sends` sans effet runtime jusqu'à MIX.
- **R-10 — Versionner les définitions et les params.** Décider si `definitionId` doit être versionné (`drum-808@1`) et si les params persistés sont sparse ou complets ; documenter l'impact des changements de défauts. Ne pas persister `describe()` tel quel.
- **R-11 — Écrire les tests avant le code runtime.** Voir §11 ; aucun test de persistance/hydratation globale n'existe aujourd'hui. Les tests existants #55/#56 restent verts mais ne couvrent pas ces contrats.
- **R-12 — Ne pas intégrer les drums au scheduler dans PERSIST-1/2.** PERSIST-1 = modèle pur ; PERSIST-2 = sérialisation ; PERSIST-3 = coordinateur/rollback ; PERSIST-4 = navigateur ; PERSIST-5 = mixer. L'intégration scheduler/claim doit être un jalon explicite, pas un implicite de l'hydratation.
- **R-13 — Préserver Acid par construction.** Aucune modification de `TrackModel`, `InstanceModel`, `InstrumentRegistry`, `createAcidRuntimeManager` pour PERSIST-1/2/3 ; `serialize.js` ajoute les clés drums sans changer le golden Acid ; C1-C7 et `test-v2-intact.js` restent verts.
- **R-14 — Documenter les limites.** Aucune mesure CPU/RAM/écoute dans cet audit ; les tests navigateur futurs doivent distinguer mesure réelle, simulation et écoute humaine. Ne pas présenter un rendu OfflineAudioContext comme une écoute.

---

## 10. Tableau final des décisions pour Nano

**Aucune décision n'est prise ici à la place de Nano.** Chaque ligne présente les options, leurs avantages/risques, la recommandation d'audit (non contraignante), les conséquences architecturales et le caractère bloquant pour chaque jalon. Les références `[Q-x]` renvoient aux questions du document `DRUM-PERSIST-0-DECISION-V1.md` ; les références `N-xx` sont les décisions complémentaires identifiées par cet audit.

Légende de blocage : **OUI** = décision nécessaire avant de commencer/valider le jalon ; **NON** = peut être tranchée plus tard sans bloquer ; **—** = sans objet.

| Réf. | Décision pour Nano | Options | Avantages / risques | Recommandation DeepSeek | Conséquences architecturales | Bloquant PERSIST-1 (modèle) | Bloquant PERSIST-2 (sérialisation) | Bloquant PERSIST-3 (hydratation/rollback) |
|---|---|---|---|---|---|---|---|---|
| **N-01** `[Q-1]` | Emplacement du lien piste → kit | **A.** `instrument.kitId` dans `TrackModel`<br>**B.** collection `v3drumkits` à bindings imbriqués `{trackId, params}`<br>**C.** `v3drumkits` + collection séparée `v3drumbindings` | A : simple mais modifie `TrackModel`/chemin Acid, bump de schéma, params de voix sans place validée.<br>B : additif, pas de binding vers kit absent, symétrique d'`InstanceModel` ; coût = orphelins binding→piste et cascade d'édition.<br>C : deux collections = plus d'états invalides | **B** (comme le document et la revue `816e292`) | `TrackModel`/`InstanceModel` inchangés ; `DrumKitModel` pur porte `sanitize`, `bind`, collisions, cycle de vie ; `serialize.js` ajoute `v3drumkits` | **OUI** | **OUI** | **OUI** |
| **N-02** `[Q-2]` | Si N-01 = A : accepter une PR dédiée modifiant `TrackModel` | **Oui** (PR dédiée + golden toutes pistes)<br>**Non** (rester sur B) | Oui : chemin Acid touché, risque P0/P1, goldens à refaire.<br>Non : aucun risque Acid | **Non à A** ; ne s'applique que si N-01 = A | PR séparée TrackModel + bump de format ; hors périmètre PERSIST-1/2/3 actuels | **OUI** (si A) | **OUI** (si A) | **OUI** (si A) |
| **N-03** `[Q-3]` | Définition de kit inconnue (`definitionId` absent, ex. `drum-909`) | **A.** Refus fail-closed de tout le projet<br>**B.** Conservation opaque dormante (kit brut réécrit, non instancié, identités réservées) | A : simple, sûr, aucune perte (fichier non réécrit) ; coût = projet futur illisible dans l'ancien build.<br>B : projet lisible et éditable, zéro perte ; coût = contrat complet (réservation, non-instantiation, réécriture, claim) et risque de fallback ambigu | **A par défaut** ; **B acceptable** seulement avec le contrat complet du §7.3.4 (la revue `816e292` privilégie B pour ne pas bloquer tout le projet) | A : `DrumKitModel.sanitize`/`bind` renvoie `{ok:false}` avant toute création audio.<br>B : enregistrement opaque, `trackId` réservés, aucun nœud, aucune revendication, note visible, round-trip octet à octet ; le fallback legacy des pistes concernées doit être tranché (N-12) | **OUI** (défaut et contrat) | **OUI** (si B : réécriture, export) | **OUI** (si B : non-instantiation, claim, tests) |
| **N-04** `[Q-4]` | Versionnage du format pour les kits | **A.** `v:3` + `v3.requires` (statu quo documentaire)<br>**B.** `v:4` conditionnel : `v:4` dès qu'il y a des kits, sinon `v:3`<br>**C.** bump global : tous les V3 en `v:4` | A : aucun code mais **ne protège pas** les anciens lecteurs ; `requires` non implémenté et non relu.<br>B : anciens builds refusent explicitement les projets avec kits ; projets sans kit restent `v:3` ; coût = distinguer format et mode de génération, `wantsV3` à adapter.<br>C : règle unique, mais anciens builds refusent même les V3 sans kit et tous les goldens changent | **B** (`v:4` conditionnel) ; **et** écrire `v:4` aussi pour un V2 dormant contenant des kits, sinon documenter la perte chez V2.2 comme limite explicite (divergence avec `816e292` qui accepte cette limite) | Nouveau lecteur accepte `v ∈ {2,3,4}`, refuse `v > 4` ; `wantsV3` inclut `v===4` ; un `v:4, genVersion:2` reste dormant et conserve ses kits ; `v3.format` à définir ; constantes uniques pour toutes les clés dormantes ; tests de refus ancien lecteur simulé | **NON** | **OUI** | **OUI** (le coordinateur doit gérer `v:4` dormant) |
| **N-05** `[Q-5]` | Mécanisme d'atomicité au chargement (réponse au fait vérifié : Acid est atomique localement, l'application non) | **A.** Garder l'ordre du document (kits → `hydrate` Acid → `verify` → UI) avec l'UI actuelle<br>**B.** Coordinateur de transaction : staging sur registres neufs + bus déconnecté, vérification, **un seul point de commit** `(S, bundle, claims, mixer)`, ancien conservé jusqu'au succès, UI/autosave hors section critique<br>**C.** Modifier `createAcidRuntimeManager` pour exposer prepare/commit ou une registry partagée | A : échoue car `hydrate()` commite et dispose l'ancien avant `verify` ; l'UI publie `S` avant hydratation et programme l'autosave.<br>B : sûreté démontrable, aucune modification interne d'Acid (staging par **nouveau** manager/fabrique), coût = coordinateur, verrou, bundle runtime, golden.<br>C : touche Acid, risque P0/P1, casse `verify()` si registry partagée | **B**, avec couture staging explicite : ne jamais appeler `hydrate()` de l'ancien manager pendant le staging ; commit = remplacement de référence synchrone non faillible ; UI/autosave = projections post-commit ; générations pour les lots différés ; piles undo/redo déplacées après succès | Nouveau module coordinateur ; `S` et bundle publiés ensemble ; l'ancien bundle n'est disposé qu'après commit ; un échec d'hydratation est terminal pour la tentative (pas de retry par tick) ; stop du transport obligatoire, sans promesse de silence/zéro clic ; ledger de nettoyage optionnel | **NON** (mais le modèle doit exposer des opérations pures compatibles) | **NON** | **OUI** |
| **N-06** `[Q-6]` | Volume master du kit (« master du kit ») | **A.** Non persisté dans PERSIST (recommandé par le document)<br>**B.** Ajouter un gain de kit persistant maintenant<br>**C.** Le porter par un futur `MixerBus` (MIX-1/2) | A : conforme à #55, aucun champ inventé.<br>B : champ sans contrat mixer, risque de divergence avec `TrackModel.mixer` et MIX-1/2.<br>C : cohérent avec la cible mixer, hors périmètre PERSIST | **A maintenant, C pour plus tard** | Aucun champ `master` dans `DrumKitModel` ni `describe()` ; `MixerBus` à spécifier en MIX-1/2 | **NON** | **OUI** si B (sinon non) | **OUI** si B (sinon non) |
| **N-07** (nouvelle) | Registres Acid et drums : séparés ou partagés | **A.** Registre unique Acid + drums<br>**B.** Acid garde son registre privé ; drums = registre neuf par tentative, partagé par les kits de la tentative ; collisions vérifiées dans `DrumKitModel.bind` | A : incompatible avec `createInstrumentFactory.verify()` (l.194-195) et `createAcidRuntimeManager` (l.316) sans modifier Acid ; échec garanti ou modification d'Acid.<br>B : aucune modification d'Acid, rollback déterministe, rechargement du même projet possible (registre neuf), collisions explicites au modèle | **B** (imposé par le code actuel ; convergence `816e292` et `7e119f3`) | `DrumKitModel.bind` vérifie `kitId`, `trackId` (unique globalement), `instrumentId`, collisions avec `v3instances` **y compris non liées** ; `verify` runtime côté coordinateur via `registry.list()` + `kit.listBindings()` ; aucune entrée orpheline | **OUI** (règles de collision) | **NON** | **OUI** |
| **N-08** (nouvelle) | Portée du solo entre kits et comportement du solo persisté à l'ouverture | **A.** Solo par kit (comportement #55), restauré à l'ouverture<br>**B.** Solo par kit, non restauré à l'ouverture (remis à zéro en runtime, champ conservé ou non)<br>**C.** Solo non persisté<br>**D.** Solo global (ou par groupe) dès maintenant | A : fidèle au runtime #55 et à `TrackModel.mixer` comme source unique ; risque signalé par `816e292` : projet rouvert muet sauf une piste.<br>B : évite le projet muet à l'ouverture, mais le fichier et le runtime divergent tant que l'utilisateur n'agit pas.<br>C : s'éloigne de « `TrackModel.mixer` = source unique » ; les fichiers écrits avec `solo` perdent l'intention.<br>D : changement de comportement (MIX-3), hors PERSIST | **A** pour la portée (kit), avec `effectiveMix(tracks, scope)` explicite ; **le comportement à l'ouverture (A ou B) doit être tranché explicitement par Nano** (divergence `816e292`) | `effectiveMix` prend la portée en paramètre ; mute l'emporte sur solo ; le solo ne modifie jamais `mixer.mute` ; un seul chemin d'application (`MixerSurface.applyTrack`) ; `groupId`/`sends` sans effet runtime jusqu'à MIX-1/2 ; si B : préciser si le champ est remis à zéro dans `S` ou seulement ignoré au runtime (la seconde option préserve le fichier) | **OUI** (portée et sémantique) | **OUI** (si B/C : quoi écrire) | **OUI** (application runtime) |
| **N-09** (nouvelle) | Que promet l'export « compatible V2 » pour les pistes drum V3 ? | **A.** Documenter la perte totale de `v3tracks` (pistes, patterns, mixers, MIDI, générateurs) et des `v3instances` ; aucune conversion<br>**B.** Convertir les pistes drum V3 vers des pistes V2 (rôle + pattern + mixer) avant export<br>**C.** Interdire/avertir l'export quand `v3drumkits`/`v3tracks` non vide | A : honnête, zéro code de conversion, cohérent avec le comportement actuel ; coût = l'utilisateur perd son travail drum V3 dans l'export.<br>B : utile mais nouveau chantier (mapping rôle→piste V2, pertes inévitables de paramètres, MIDI, routing), hors PERSIST.<br>C : protège l'utilisateur mais change l'ergonomie | **A** pour PERSIST-2 (corriger le document et verrouiller un test de perte/absence de fuite) ; **C** possible en complément ; **B** hors périmètre, à planifier séparément | `exportV2` supprime `v3drumkits` et toute clé `v3*` ; test récursif d'absence de clés V3 et test documentant la perte de `v3tracks` ; textes UI/doc à aligner | **NON** | **OUI** | **NON** |
| **N-10** (nouvelle) | Versionnement des définitions et forme des `params` persistés | **A.** `definitionId` simple (`drum-808`), params sparse (seuls les écarts aux défauts)<br>**B.** `definitionId` simple, params complets (tous les défauts figés)<br>**C.** `definitionId` versionné (`drum-808@1` ou champ `definitionVersion`), params sparse | A : léger et lisible, mais un changement futur des défauts/schémas de `drum-808` altère le rendu des anciens fichiers sans prévenir.<br>B : rendu figé pour les défauts existants, mais alourdit chaque kit et fige des clés qui pourraient disparaître.<br>C : sûr et explicite, coût = schéma et validation par version, compatibilité à gérer | **C** si Nano veut garantir la rétrocompatibilité sonore ; **A** acceptable si la définition `drum-808` est déclarée gelée pour cette version (à écrire). Ne jamais persister `describe()` tel quel | `DrumKitModel` valide les params contre le schéma de la voix du rôle (`definition.roles`) ; pas de `instrument.params` comme seconde source pour une piste liée ; `drumKitDefinitions` muni d'une version ou d'un engagement de stabilité ; `describe()` reste un format d'inspection | **OUI** | **OUI** | **NON** |
| **N-11** (nouvelle) | Dupliquer une piste liée à un kit | **A.** Copier le binding par défaut dans le même kit (mêmes params/role), nouveaux `trackId`/`instrumentId` ; option `linked:false`<br>**B.** Ne jamais dupliquer la liaison : la copie est non liée<br>**C.** Demander à l'utilisateur à chaque duplication | A : intuitif (copie d'une piste = même son), plusieurs pistes du même rôle déjà autorisées dans un kit ; coût = duplication de voix (ressources).<br>B : plus conservateur, évite la consommation CPU, cohérent avec la proposition de `816e292` ; coût = l'utilisateur doit relier manuellement.<br>C : explicite mais lourd | **A** avec option `linked:false` (choix d'ergonomie, non bloquant techniquement) ; **B** tout aussi valide si Nano préfère la prudence CPU | `duplicateTrack` génère de nouveaux identifiants, re-clé le `patternId`, copie mixer/MIDI ; si liée, crée une nouvelle voix/canal dans le même kit (ou réhydrate) ; refus si collision ; côté Acid, duplication hors périmètre drum | **OUI** (politique du modèle) | **NON** | **OUI** (réhydratation/création de voix) |
| **N-12** (nouvelle) | Dupliquer un kit | **A.** Dupliquer le kit **et** ses pistes liées (nouveaux `kitId`, `trackId`, `instrumentId`, patterns/mixers/params copiés, nouvelles liaisons) — les bindings seuls ne sont pas recopiés | A : copie complète et utilisable ; coût = beaucoup d'identifiants et de ressources ; interdit de réutiliser les mêmes `trackId`.<br>B : copier un kit vide (definitionId seul) : léger, mais duplication peu utile.<br>C : refuser la duplication de kit en PERSIST-1 (squelette seulement) | **A** | Commande atomique : si une partie échoue, rien n'est créé ; refus si `kitId`/`trackId`/`instrumentId` collisionnent ; kit opaque (si N-03=B) : dupliquer aussi ses pistes ou refuser | **OUI** | **NON** | **OUI** |
| **N-13** (nouvelle) | Changer le rôle d'une piste liée à un kit | **A.** Refus tant que la liaison existe (délier d'abord), puis changement libre<br>**B.** Autorisé si le nouveau rôle est dans `definition.roles` : reset des params à `{}` (ou nouveaux params validés), sinon refus<br>**C.** Autorisé et liaison retirée automatiquement pour un rôle non supporté | A : simple, sûr, cohérent avec `816e292` ; coût = deux actions.<br>B : plus fluide ; coût = réhydratation du kit et risque de confusion si les params sont perdus (note obligatoire).<br>C : risque de suppression silencieuse de lien, à éviter | **A** (plus simple, aucune ambiguïté) ; **B** acceptable avec reset explicite noté | Le modèle pose la règle ; le runtime rejette toute mutation de rôle entre deux ticks ; jamais de conservation silencieuse de params d'une autre voix (`drum-voices-808.js` : `setParam` refuse déjà une clé d'une autre voix) | **OUI** | **NON** | **OUI** |
| **N-14** (nouvelle) | Changer la définition d'un kit (`drum-808` → autre) | **A.** Refus si un rôle n'est pas supporté ; sinon reset de tous les params à `{}` avec note, remplacement atomique du kit<br>**B.** Migration partielle des params compatibles clé par clé<br>**C.** Interdire le changement de définition en PERSIST (commande à créer plus tard) | A : sûr et prévisible ; coût = perte des réglages (notée).<br>B : conserve des réglages, mais validation complexe et risque de mélange de schémas.<br>C : minimal, reporte le besoin | **A** | Commande modèle : vérifie chaque rôle dans `definition.roles`, remplace le kit en staging, recrée voix/canaux, mêmes `trackId`/mixers ; refus si kit opaque ; aucune suppression silencieuse | **OUI** | **NON** | **OUI** |
| **N-15** (nouvelle) | Supprimer une piste liée qui est le dernier binding / supprimer un kit / kit vide | **A.** En édition : supprimer le kit quand il devient vide ; en lecture : conserver un kit vide avec note. Supprimer un kit explicitement laisse ses pistes dans `v3tracks` (non liées/legacy selon claim)<br>**B.** Toujours conserver les kits vides (lecture et édition), avec commande explicite de suppression<br>**C.** Erreur si on tente de supprimer le dernier binding sans supprimer le kit | A : pas d'états vides après action utilisateur, lecture tolérante ; coût = perte du `kitId`/des réglages du kit (à confirmer par l'UI).<br>B : aucun kit perdu, mais bruit et kits orphelins.<br>C : protège mais complique l'édition | **A** | Commandes pures `removeTrack`, `unbindTrack`, `removeKit`, `removeBinding` ; runtime : `unbindTrack(trackId, when)` puis `teardown` au dernier retrait (l.63-71) ; `removeKit` → `kit.dispose(when)` ; re-calcul du claim legacy ; suppression pendant transport selon N-17 | **OUI** | **NON** | **OUI** |
| **N-16** (nouvelle) | Orphelins/kit vide au chargement et `instrument.params`/`engineId`/`family` d'une piste liée | **A.** Lecture tolérante : binding orphelin (piste absente) conservé + noté, non instancié ; kit vide conservé + noté, non instancié ; `instrument.params` d'une piste liée ignoré avec note ; `engineId`/`family` divergents = note ou erreur ?<br>**B.** Binding orphelin ou kit vide = erreur de chargement<br>**C.** Nettoyage automatique des orphelins/params | A : aucune perte, conforme à l'esprit du document ; coût = états conservés non joués et validation des params par rôle impossible pour un binding orphelin (le rôle est sur la piste absente).<br>B : strict, mais un fichier abîmé devient illisible.<br>C : suppression silencieuse = interdit par le document | **A**, avec validation des params d'un binding orphelin limitée au schéma global de la définition (et note « rôle non résolu »), ou conservation brute notée ; jamais de suppression silencieuse | `DrumKitModel.sanitize` conserve/note ; `bind` n'instancie que les bindings résolus ; pas de `instrument.params` actif pour une piste drum liée ; `family`/`engineId` à harmoniser dans le contrat modèle (le runtime drum ne les utilise pas aujourd'hui) | **OUI** | **OUI** (champs à écrire/garder) | **OUI** (non-instantiation) |
| **N-17** (nouvelle) | Édition structurelle pendant la lecture | **A.** Refuser toute édition structurelle (suppression, duplication, rôle, définition, renommage) pendant la lecture ; seuls gain/pan/mute/solo temps réel restent permis)<br>**B.** File de commandes appliquées à la prochaine frontière de pas avec `panic`/`when`<br>**C.** Autoriser immédiatement, comme aujourd'hui pour les champs verrouillés | A : simple, sûr, pas de mélange ancien/nouveau runtime ; coût = l'utilisateur doit arrêter.<br>B : meilleure ergonomie ; coût = verrou, planification, tests audio dédiés.<br>C : risque de tick avec `S` muté entre planification et dispatch des voix | **A** pour PERSIST-3 ; **B** jalon séparé si Nano le souhaite | Verrou de transaction consulté par `scheduleTick` ; règles portées par le modèle/coordinateur, pas par l'UI ; pas de mutation de `S` entre `eventsAtTick` et le dispatch | **NON** | **NON** | **OUI** |
| **N-18** (nouvelle) | Revendication legacy et piste V3 non liée du même rôle | **A.** Claim par rôle si au moins une piste liée/hydratée du rôle existe : legacy coupé pour ce rôle ; les pistes V3 non liées du même rôle sont **silencieuses avec note** ; sinon le legacy joue le rôle<br>**B.** Seules les pistes liées sont retirées du legacy ; toute piste non liée retombe toujours sur le legacy (peut doubler si une autre piste liée du même rôle joue)<br>**C.** Claim par piste/identité (nécessite de faire porter la piste aux événements legacy) | A : pas de double lecture ; coût = une piste V3 non liée peut devenir silencieuse sans que l'utilisateur comprenne pourquoi (note nécessaire).<br>B : correspond à la lecture littérale du document, mais double lecture dès que deux pistes partagent un rôle ;<br>C : précis mais impose des identités stables dans le chemin V2 | **A** ; **B inacceptable** s'il existe une piste liée du même rôle ; règle des kits opaques cohérente avec N-03 | Filtre legacy unique par ensemble de rôles revendiqués (Acid + drums), calculé depuis le bundle après commit ; `panicAll(when)` au stop sans détruire les kits ; aucun dispatch V3 d'une piste non liée vers le legacy ; tests de comptage anti-double-lecture | **NON** | **NON** | **OUI** |
| **N-19** (nouvelle) | Propriétaire du runtime drum | **A.** Intégré dans le coordinateur de session (bundle runtime + kits) avec un adaptateur de vérification<br>**B.** `DrumRuntimeManager` dédié, jumeau d'Acid, possédant registre par génération, `hydrate`/`dispose`/`panicAll` et `claimRoles()` | A : un seul niveau d'orchestration ; coût = coordinateur plus gros.<br>B : symétrie avec Acid, testable isolément, `claimRoles()` explicite (recommandé par `816e292`), coût = un module de plus | **B** (garde le coordinateur mince et rend le claim explicite) ; compatible avec la contrainte « ne pas modifier Acid » | Module runtime dédié, sans persistance ; registre par génération ; dépend de N-05 et N-07 ; n'altère ni `DrumKitFactory` (réutilisée) ni Acid | **NON** | **NON** | **OUI** |
| **N-20** (nouvelle) | Niveau de traçabilité du nettoyage des anciens bundles | **A.** Best-effort journalisé (les erreurs de `dispose` sont accumulées et remontées, sans ledger persistant)<br>**B.** Ledger de nettoyage (resource id, propriétaire, état, erreur, nouvel essai, statuts `ABORTED`/`COMMITTED_CLEANUP_PENDING`/`COMMITTED_CLEANUP_COMPLETE`/`POST_COMMIT_ERROR`) | A : moins de code, suffisant si `dispose` est idempotent et que les nœuds sont bien déconnectés ; coût = impossible de prouver un nettoyage complet après erreur avalée.<br>B : traçabilité forte (exigée par `7e119f3`) ; coût = API de disposition à envelopper sans modifier les modules existants | **A pour PERSIST-3 (minimum)** ; **B** comme cible si Nano veut une garantie de nettoyage vérifiable | Le coordinateur enveloppe les `dispose` des kits/registres/manager dans son propre compte de résultat ; ne jamais rollback après commit | **NON** | **NON** | **NON** (améliore PERSIST-3, non bloquant) |
| **N-21** (nouvelle) | Périmètre de la session unique (`activeSession`) et des générations | **A.** Barrière de commit synchrone + verrou pour PERSIST-3, migration complète vers `activeSession` plus tard<br>**B.** Migrer tous les lecteurs (scheduler, audio, dispatch, UI, autosave, undo/redo, lots différés) vers `activeSession` avant PERSIST-3 | A : incrémental, compatible avec le code actuel (`S` global, `PS`), coût = verrou et générations locales aux lots différés.<br>B : cible architecturale propre (`7e119f3`), coût = gros chantier transverse et risque de régression | **A** pour PERSIST-3 (barrière + générations sur les lots différés et callbacks), **B** comme cible planifiée ; dans les deux cas : pas de retry d'hydratation à chaque tick, pas de lot différé sans génération, piles undo/redo déplacées après succès | Verrou consulté par `scheduleTick` et les handlers ; `sessionGeneration` sur les lots de paramètres ; `undo`/`redo` lisent la cible sans retirer la pile tant que la transaction n'a pas réussi | **NON** | **NON** | **OUI** (barrière + générations minimales) |

**Lecture du tableau pour Nano :** pour débloquer PERSIST-1, il suffit de trancher N-01, N-03, N-07, N-08 (portée), N-10, N-11, N-12, N-13, N-14, N-15, N-16. Pour PERSIST-2 : N-04, plus les champs à écrire (N-03 si opaque, N-08 si solo non restauré, N-09). Pour PERSIST-3 : N-05, N-18, N-19 et N-21, plus les décisions de politique qui conditionnent le runtime (N-03, N-08, N-17, N-20). Aucune décision **N-xx** ne peut être remplacée par une supposition de l'implémentation : la politique non tranchée doit être notée et refusée plutôt qu'improvisée.

---

---

## 11. Tests à écrire et à exécuter après décisions

> **Aucun de ces tests n'a été exécuté pour cet audit.** Ils sont listés pour être transformés en tests automatisés dans les jalons PERSIST-1/2/3/4/5, après les décisions du §10. Les tests existants de #55/#56 (`test-drum-kit-factory.js`, `test-v3-compat.js`, `test-v2-intact.js`) restent la base de non-régression ; ils ne couvrent pas la persistance projet des kits. Les numéros T-xx sont indicatifs.

### 11.1 PERSIST-1 — `DrumKitModel` pur (aucun Web Audio)

| ID | Test | Invariant attendu | Statut |
|---|---|---|---|
| T-01 | `sanitize` d'un projet avec 1..N kits et bindings valides | Kits et bindings normalisés, `notes` vide, ordre canonique (par `kitId`/`trackId`) ou ordre déclaré significatif | À écrire |
| T-02 | `definitionId` inconnu (si N-03=A) | `{ok:false, error}` avant toute création ; aucun kit partiel | À écrire |
| T-03 | `definitionId` inconnu (si N-03=B) | Kit opaque conservé brut, `trackId` réservés, non instancié, note « kit opaque conservé » ; `sanitize` idempotent | À écrire |
| T-04 | Collision `trackId` dans le même kit et entre deux kits | Erreur explicite dans les deux cas (le registre ne détecte pas la collision inter-kits) | À écrire |
| T-05 | Collision `kitId` | Erreur explicite | À écrire |
| T-06 | Collision `instrumentId` entre piste drum et instance Acid liée **et** non liée | Erreur explicite dans `DrumKitModel.bind` (ne pas dépendre du seul effet indirect d'`InstanceModel.bind`) | À écrire |
| T-07 | Rôle `acid` ou rôle non supporté par la définition dans un kit | Erreur explicite | À écrire |
| T-08 | Binding orphelin (piste absente) | Conservé + noté, non instancié ; params validés seulement au schéma global ou conservés bruts (selon N-16) ; aucun fallback silencieux | À écrire |
| T-09 | Kit vide | Conservé + noté en lecture (N-15), non instancié | À écrire |
| T-10 | Piste liée avec `instrument.params` non vide / `engineId` / `family` divergents | Note ou erreur selon N-16 ; jamais de seconde source de params active | À écrire |
| T-11 | `params` : valeur non finie, clé d'une autre voix, clé inconnue, borne dépassée | Refus ou borne + note ; aucune suppression silencieuse | À écrire |
| T-12 | Piste présente dans deux kits, ou liée à un kit et à Acid | Erreur explicite | À écrire |
| T-13 | `sanitize → bind → sanitize` sur un projet valide | Idempotence (mêmes kits/bindings, mêmes notes ou notes stables) | À écrire |
| T-14 | `sanitizeProject` avec piste drum invalide | `sanitizeProject` appelle `bind` (ou équivalent) : projet refusé au chargement, pas seulement à l'hydratation | À écrire |

### 11.2 PERSIST-2 — sérialisation et compatibilité

| ID | Test | Invariant attendu | Statut |
|---|---|---|---|
| T-15 | `DORMANT_KEYS` — chaque clé V3 (`dna`, `v3midi`, `v3ghi`, `v3tracks`, `v3instances`, `v3drumkits`, `v3`) survit à `toProject → sanitizeProject → toProject` en V3 **et** en V2 dormant | Aucune perte ; un fichier `v:2` ne contenant que `v3drumkits` déclenche la branche dormante et conserve la clé | À écrire |
| T-16 | `exportV2(S)` avec kits et pistes drum V3 | Aucune clé `v3*`, `dna`, `genVersion`, `requires` dans tout l'arbre ; `v === 2` ; documenter/verrouiller la perte de `v3tracks` et `v3instances` | À écrire |
| T-17 | Projet Acid V3 **sans kit** | `canonicalProjectJSON` identique octet à octet à la version d'avant PERSIST (golden à créer s'il n'existe pas) | À écrire |
| T-18 | Projet avec kits (N-04=B ou C) | Écrit `v:4` ; `genVersion` et mode de génération préservés ; `v3.format` cohérent | À écrire |
| T-19 | Projet sans kit (N-04=B) | Reste `v:3` (ou `v:2` dormant) ; aucun changement d'octets | À écrire |
| T-20 | Ancien lecteur simulé (`PROJECT_FORMAT=3`) sur un fichier `v:4` | Refus explicite (`format de projet v4 inconnu`), aucune perte silencieuse | À écrire |
| T-21 | `v:5` | Refus | À écrire |
| T-22 | `v:4, genVersion:2` avec kits (si N-04=B) | Mode dormant et kits conservés ; pas de conversion silencieuse en mode V3 | À écrire |
| T-23 | Round-trip complet d'un projet avec kits (sanitize → toProject → JSON → sanitize → toProject) | Idempotent, notes stables, aucun `describe()`/champ runtime sérialisé | À écrire |
| T-24 | Export V2 puis réimport V2 | Aucune note ni erreur ; pistes V2 historiques conservées ; pertes V3 conformes à N-09 | À écrire |

### 11.3 PERSIST-3 — coordinateur, staging, rollback

| ID | Test | Invariant attendu | Statut |
|---|---|---|---|
| T-25 | Recharger deux fois de suite le **même** projet | Le second chargement réussit (registre neuf) ; aucun « instrument already registered » | À écrire |
| T-26 | Échec de `sanitizeProject` / `DrumKitModel.bind` | `S`, ancien bundle et UI strictement inchangés ; aucun timer d'autosave ; aucune entrée de registre | À écrire |
| T-27 | Échec de création du 2ᵉ kit (k ≥ 2) | Kit(s) précédent(s) disposé(s) en ordre inverse, `drumRegistry` vide, `stagingBus` déconnecté, ancien bundle intact | À écrire |
| T-28 | Échec de binding d'une 3ᵉ piste (pas seulement 2ᵉ) | Kit partiel disposé ; aucun nœud connecté résiduel ; registre vide ; ancien bundle intact | À écrire |
| T-29 | `stagingBus.connect(destination)` ou `kit.out.connect(output)` jette | Rollback complet du staging ; ancien `S` et ancien bundle intacts | À écrire |
| T-30 | Hydratation Acid staging en échec (`hydrate` retourne `ok:false` ou jette) | Manager Acid staging détruit ; kits staging disposés ; registre drums vidé ; bus déconnecté ; ancien bundle intact | À écrire |
| T-31 | Projet avec kits et **zéro** binding Acid | Le chemin `emptySwap` d'Acid ne touche pas aux kits ; ancien bundle conservé jusqu'au commit global | À écrire |
| T-32 | Échec du `verify` global (entrée de registre en trop, `owned` manquant, chaîne dupliquée) | Rollback complet ; aucun état hybride | À écrire |
| T-33 | Échec de construction UI en staging (si l'UI est reconstruite avant commit) | `S = previousS`, UI reconstruite depuis `previousS`, piles undo/redo et autosave restaurées ; staging disposé | À écrire |
| T-34 | Échec **après** commit (rendu UI, `localStorage.setItem`, `dispose` de l'ancien) | Nouveau `S` et nouveau bundle restent actifs ; statut post-commit journalisé ; aucun rollback de l'ancien | À écrire |
| T-35 | Undo/redo : transaction en échec | Piles undo/redo strictement inchangées ; ancien état actif | À écrire |
| T-36 | Undo/redo : transaction en succès | Pile déplacée une seule fois ; document et bundle publiés ensemble | À écrire |
| T-37 | Tentation de charger/éditer pendant la lecture (politique N-17) | Chargement refusé ou auto-stop documenté ; aucun tick n'observe `S` candidat avec l'ancien bundle, ni `S` ancien avec le nouveau bundle | À écrire |
| T-38 | Échec d'hydratation suivi de plusieurs ticks | Aucun retry implicite par tick ; tentative terminale jusqu'à nouvelle demande explicite | À écrire |
| T-39 | Lot de paramètres différé (RAF/`setTimeout`) émis sur le projet A puis commit de B avec le même `instanceId` | Le lot est ignoré (génération différente) ; aucun paramètre de A n'atteint B | À écrire |
| T-40 | Deux imports concurrents | Le second est rejeté ou sérialisé ; aucune session hybride | À écrire |
| T-41 | 50 cycles A ↔ B | Compteurs de nœuds/hôtes/entrées de registre reviennent au niveau de base ; pas de fuite | À écrire |
| T-42 | Nettoyage de l'ancien bundle en erreur (si N-20=B) | Statut `COMMITTED_CLEANUP_PENDING`, ledger conservé, nouvel essai possible ; nouveau bundle reste actif | À écrire |

### 11.4 Runtime, claim, solo, édition (PERSIST-3/4/5)

| ID | Test | Invariant attendu | Statut |
|---|---|---|---|
| T-43 | Deux kits avec un rôle commun (kick) | Chaque piste liée ne reçoit que ses propres événements (`instrumentId` + `trackId` + `roleId`) ; aucune voix de l'autre kit | À écrire |
| T-44 | Rôle revendiqué par une piste liée hydratée | Legacy du rôle = 0 événement audio ; V3 = routage exact par piste | À écrire |
| T-45 | Rôle non revendiqué | Legacy = 1 événement audio pour le rôle ; aucun événement V3 vers les kits | À écrire |
| T-46 | Piste V3 non liée du même rôle qu'une piste liée (politique N-18=A) | 0 legacy, 0 V3 pour la piste non liée, note visible ; pas de double lecture | À écrire |
| T-47 | Kit à définition inconnue (si N-03=B) | Aucun événement V3 pour ses pistes ; fallback legacy uniquement selon la politique tranchée (N-12) et avec note | À écrire |
| T-48 | Stop du transport | `panicAll(when)` sur chaque kit ; kits non détruits ; aucun nouvel événement ; mesurer séparément la fin des voix/queues déjà planifiées (aucune promesse de silence) | À écrire |
| T-49 | Solo dans le kit A, puis solo dans le kit B | B non coupé par le solo de A ; mute l'emporte sur solo ; solo + mute → muet ; ajout d'une piste dans A → supprimée si A a un solo | À écrire |
| T-50 | Ouverture d'un projet contenant `mixer.solo: true` (décision N-08) | Comportement conforme à la décision : restauré (portée kit) ou remis à zéro/ignoré au runtime ; `mixer.mute` intact | À écrire |
| T-51 | Comptage des `StereoPannerNode` par piste | Exactement 1 par piste liée, en mode interne et (plus tard) `external-taps` | À écrire |
| T-52 | `groupId` et `sends` persistés | Relus et réécrits sans perte ; sans effet runtime dans #55/PERSIST, conformément au contrat | À écrire |
| T-53 | Suppression d'une piste liée, du dernier binding, d'un kit | Modèle et runtime cohérents (N-15) ; aucun binding orphelin après édition réussie ; kit vide supprimé ou conservé selon la décision | À écrire |
| T-54 | Duplication d'une piste liée / duplication d'un kit (N-11/N-12) | Nouveaux identifiants, `patternId` re-clé, aucun `trackId` partagé entre kits, liaison copiée ou non selon décision, nouvelles voix indépendantes | À écrire |
| T-55 | Changement de rôle / de définition (N-13/N-14) | Refus ou reset explicite noté ; aucun paramètre d'une ancienne voix conservé silencieusement ; kit remplacé atomiquement | À écrire |
| T-56 | Édition structurelle pendant la lecture (N-17) | Refus (ou application à frontière si option B) ; aucun tick avec état intermédiaire | À écrire |
| T-57 | Piste liée à kit + instance Acid (toutes combinaisons) | Refus au modèle ; aucune collision silencieuse dans les registres | À écrire |

### 11.5 Mesures et validations humaines (hors audit, hors automatisation)

| ID | Test / mesure | Ce qui doit être rapporté | Statut |
|---|---|---|---|
| T-58 | Profil CPU/RAM de N kits × M pistes (pas de mesure dans cet audit) | Valeurs mesurées, navigateur, matériel, taille du projet ; ne pas extrapoler depuis les décomptes de nœuds | À planifier |
| T-59 | Écoute humaine / test navigateur réel | Compte rendu distinct d'un test OfflineAudioContext ; pas de conclusion audio sans écoute | À planifier |

---

**Clôture de l'audit.** Verdict maintenu : **ACCEPTABLE SOUS CONDITIONS**. Ce rapport ne modifie aucun code runtime et ne lance aucun jalon PERSIST. La publication de ce document ne vaut ni approbation de l'architecture, ni autorisation d'implémenter PERSIST-1/2/3 : elle fournit à Nano les faits vérifiés, les défauts D-01 à D-20, les spécifications vérifiables A–D du §7, la confrontation aux audits ChatGPT/Grok et à la revue DRUM-PERSIST-0 du §8.6, et le tableau de décisions du §10 à trancher avant toute fixation définitive.
