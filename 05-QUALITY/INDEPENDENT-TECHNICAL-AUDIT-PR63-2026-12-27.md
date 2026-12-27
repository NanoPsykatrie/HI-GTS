# Audit technique indépendant et contradictoire — PR #63 HI-GTS

**Date de l'audit :** 2026-12-27
**Nature :** audit technique indépendant, contradictoire, en lecture seule sur le dépôt.
**Objet audité :** PR #63 « [Draft] Plugin readiness audit + prevent lossy V2 export », head `8e6d126761d2acccd8e159724b08652ce09bdbb0`, base déclarée GitHub `feat/drum-engine-808-core-2026-12-25` (61 commits, 32 fichiers, `+9684 / −290`).
**Auditeur :** agent IA d'audit (session OpenCode, modèle DeepSeek V4.1 Flash) — sans lien avec les auteurs de la PR, des audits antérieurs ni du code audité.
**Statut du document :** livrable d'audit. Ce rapport ne modifie aucun code runtime, ne fusionne rien, ne supprime aucune capacité et n'exécute l'application que dans des copies extraites sous `%TEMP%`.

---

## A. Fiche de l'audit

| Rubrique | Valeur |
|---|---|
| Référence auditée | PR #63, head `8e6d126761d2acccd8e159724b08652ce09bdbb0` (branche `audit/plugin-readiness-cross-folder-2026-12-26` d'après PR #64) |
| Références comparées (aucune baseline canonique choisie) | `main` `69ef215d1bc72fcda668857e08f9f26c2cfe8047` ; candidat CI verte `dab77a12d832fc0e9d5e43229b4cfa85613d6705` (PR #60/#61) ; `merge-base` main/PR #63 = `3ee11313b8787aba7b89d430e4e2ff05d02b147d` ; PR #62 `b28f4cabc2bb0d7e2ad9dec843e382e63b74030e` ; PR #64 `1e5dbb8538754a63b8380e7c3f316f065fe89292` ; branche PLC-1A `6f96f4b1abbac9b587cbd4da38fd45b361a01c49` |
| Copie de travail | extraction LF propre de la PR #63 (`git -c core.autocrlf=false -c core.eol=lf archive`) sous `%TEMP%\opencode\contract-audit\pr63-lf` ; comparaison avec `dab77a1-lf` |
| État CI observé sur le head | run `51963392818` (contrôle PR #113) : **échec**, 2 tests en échec, reproduits localement (§3, §13.2) |
| Périmètre | `workbench/higts-dev4` de la PR #63 : `src/engine.js`, `src/styles.js`, `src/ui1.js`–`ui7-dual-acid.js`, `src/audio.js`, `src/synth3.js`, `src/v3/*.js` (25 modules), `build.js`, `tests/**`, `docs/**`, `references/**`, `AUDIT-REVIEW-2026-12-23.md`, `docs/audits/*` ; racine `.github/workflows/higts-dev4.yml`, `04-PLUGIN/PLUGIN-FEASIBILITY-AUDIT-2026-12-26.md` (mention), archives `GTS psykatrie groove lab/higts-v3.1.0-dev.0-ghi/` (vérification ponctuelle) |
| Outils | Node `v22.24.0` (portable), Python `3.13.17` (portable), Playwright `1.66.1` + Chromium `1260` (headless), Git `2.56.1` ; `bash`/`make`/`gh` absents de la machine d'audit |
| Nature des preuves | lecture statique du code et des docs ; tests Node et navigateur réellement exécutés sur la copie LF ; sondes d'audit dédiées (`probe1`, `probe2`, `probe2-browser`, `probe3`, `contre-audit-higts.js`) ; **aucune** écoute, **aucun** matériel MIDI, **aucun** hôte DAW/plugin natif |
| Empreinte du présent rapport | SHA-256 publié dans le fichier adjacent `05-QUALITY/INDEPENDENT-TECHNICAL-AUDIT-PR63-2026-12-27.sha256` et dans la synthèse de livraison (un fichier ne peut contenir sa propre empreinte) |

**Classement des conclusions utilisé dans tout le rapport :**
`OBSERVÉ` (lu dans le code/les docs), `TESTÉ` (exécuté sur la copie LF, sortie conservée), `SIMULÉ` (exécution avec doubles/faux Web Audio/MIDI ou Chromium headless), `NON DÉMONTRÉ` (pas de preuve disponible), `HYPOTHÈSE` (raisonnement non exécuté), `RECOMMANDATION` (proposition de l'auditeur).

---

## B. Verdict

> ## **NON ACCEPTABLE en l'état — fusion bloquée.**

Justification en une phrase : la tête auditée **échoue à sa propre CI** (2 tests rouges causés par le garde-fou d'export ajouté par la PR elle-même), **ne satisfait pas son propre objectif « prevent lossy V2 export »** (perte silencieuse de DNA/GHI/MIDI et de données V3 dormantes), et introduit une **divergence fonctionnelle entre ce qui est entendu (instances V3) et ce qui est envoyé en MIDI/exporté** dans la fonction Dual Acid.

Le candidat peut devenir **ACCEPTABLE SOUS CONDITIONS** si les conditions C1–C12 du §10 sont satisfaites, en priorité les conditions bloquantes C1–C4 (P0 : CI verte avec contrat d'export tranché, protection des données V3 dormantes, politique des clés inconnues) et les décisions N-01 à N-03 du §11. Cette appréciation porte sur la PR #63 telle que publiée ; elle ne préjuge ni du candidat `dab77a1…` (dont les 32 tests Node passent) ni de `main`.

---

## 1. Synthèse exécutive

1. **CI rouge réelle, pas un artefact.** Sur `pr63-lf`, 30 des 32 tests Node de `tests/run-all.sh` passent et **2 échouent** : `tests/v3/test-track-model.js:80` et `tests/v3/test-instance-model.js:73-74` appellent `GTS3.exportV2` sur des projets contenant des pistes/instances V3 et attendent l'ancien comportement de suppression ; le nouveau garde-fou (`src/v3/serialize.js:48-53`) lève `TypeError`. Les deux tests passent sur `dab77a1-lf` (32/32). `TESTÉ`
2. **Le garde-fou « prevent lossy V2 export » est incomplet.** Il ne vérifie que `v3tracks.length` et `v3instances.length`. Un projet `genVersion=3` sans instance (réglages GHI actifs, routage MIDI V3, DNA non trivial) s'exporte **sans exception** en `v:2` avec suppression silencieuse de `dna`, `genVersion`, `v3`, `v3ghi`, `v3midi`. Un projet V2 « dormant » portant `dna`/`v3ghi`/`v3midi` subit la même suppression. Aucune note, aucun rapport, aucune confirmation. `TESTÉ` (sonde 1, sonde 2, sonde 3)
3. **Perte silencieuse par un lecteur V2.2.** Le canon de persistance écrit en `v:2` (`genVersion:2` + `dna` + `v3ghi` + `v3midi`) quand des réglages V3 existent en mode V2. Un V2.2 non modifié (`sanitizeState`, `src/engine.js:71-150`) **accepte** ce fichier, jette `dna`/`v3ghi`/`v3midi`/`genVersion` sans aucune note, puis l'autosave (`localStorage 'pgl1'`) réécrit l'état amputé. Le refus explicite des fichiers `v:3` protège le format natif V3, pas les formats `v:2` portant des données V3. `TESTÉ` (sonde 3) ; recoupe et confirme le défaut D-09 de PR #62.
4. **`compose` n'est pas pure.** Le commentaire d'en-tête l'affirme (`src/v3/compose.js:2`) ; en réalité `v2gen` (`compose.js:28`) appelle `V.genTrack`, qui écrit `t.core` dans les six générateurs de style (`src/styles.js:103,125,146,157,170,182`). De plus `applyCompose` (`compose.js:83-88`) remplace `t.core` par `[]` pour les pistes non-grammaire, détruisant le « noyau d'identité » utilisé par `mutateTrack` (`src/engine.js:205-208`). Le test de pureté existant (`tests/v3/test-v3-audit.js`, boucle de 250 états) est un **faux négatif** : il travaille sur des états fraîchement générés où `genTrack` réécrit exactement le même `core`. `TESTÉ` (sondes 1 et 2)
5. **`GTS3.run` n'est pas atomique.** En mode `one` sans sel, `S.gen` est incrémenté avant l'appel à `compose` (`compose.js:94`). `GTS3.run(S,{mode:'one',role:'inconnu'})` lève `compose : piste inconnue « inconnu »` et laisse `S.gen` passé de 5 à 6. Confirme l'observation statique de ChatGPT (PR #64 §4). `TESTÉ`
6. **Dual Acid : « entendu ≠ MIDI/exporté ».** `v3DualCreatePair` copie le pattern Acid V2 dans `v3tracks` **au moment de la création** ; l'audio V3 rejoue ce snapshot figé (`TrackModel.eventsAtTick`), tandis que `tickEvents` → `midiSend` → export continuent de lire `S.tracks.acid`, évolutif et filtré GHI. Sur 8 mesures après édition de `S.tracks.acid` : 104 événements exportés vs 128 événements audio V3, **115 ticks sur 128 divergents**. `v3tracks[].midi.enabled=false` est sans effet, aucune route MIDI/CC par piste V3 n'existe (ids V3 rejetés/remappés), et le filtre GHI, installé sur `tickEvents`, n'est pas appliqué au pipeline des instances. Le test navigateur `test-browser-dual-acid.js` vérifie `midiSendCalls === generated` mais **ne compare jamais les notes** émises par les deux chemins. `TESTÉ` (sonde 2 navigateur, sonde 1)
7. **Évolution V2 : deux défauts reproductibles.** `evoBar` remet `P` à `B` **avant** la mutation (`engine.js:278-281`) : quand `evo.ret` est un multiple de `evo.bars` (ex. `bars:4, ret:4`), l'évolution n'est **jamais** appliquée (0 mesure modifiée sur 16). `tickEvents` n'est pas idempotent : un double appel au même tick frontière (tick 16, `bars:1`) mute `P` deux fois et produit des événements divergents ensuite (323 vs 305 événements sur 8 mesures). Le commentaire de `v4Seek` (« evoBar est pure et incrémentale », `src/ui4.js:37-39`) est faux sur « pure ». `TESTÉ`
8. **Mute non propagé au registre.** `create()` avec `mute:true` règle le gain à 0 mais enregistre l'instrument sans `enabled:false` et sans `setEnabled` (`src/v3/instrument-factory.js:165-169`) : le registre route quand même et le moteur reçoit le trigger. `compileTracks` force `mixer.mute:false` sur les copies (`factory:360-371`) et `TrackModel.eventsForTracks` ignore `mixer.solo` ; une piste `mixer.mute:true` hydratée déclenche le moteur. Seul un `setMute` ultérieur désactive réellement (`registry.setEnabled`, `instrument-registry.js:162-166`). `TESTÉ`
9. **Données inconnues/futures : politique incohérente.** `sanitizeProject`, `sanitizeState`, `TrackModel.sanitize`, `midi.sanitizeConf` **suppriment sans note** les clés inconnues (haut niveau, `evo`, piste, config MIDI), alors qu'`InstanceModel` les **rejette** avec `aucune suppression silencieuse`. `exportV2` laisse en revanche fuiter les clés `v3*` inconnues (ex. `v3drums`) dans le fichier V2. `TESTÉ`
10. **Gouvernance et preuve.** PR #63 est un agrégat de 61 commits (descendant de #60, cible `feat/drum-engine-808-core-2026-12-25`, 24 commits de retard / 262 d'avance sur `main`) mêlant audit, runtime, tests et docs ; la doc de statut contredit les tests rouges (`docs/V3-TRACK-INSTANCE-MODEL.md` : « persistance projet implémentés ») et le runtime est dit « pas encore appelé par le scheduler » (`docs/INSTRUMENT-EVENT-RUNTIME.md`) alors que `ui5.js:49,77` et `ui7-dual-acid.js:93` l'appellent ; `docs/28` cité par `ghi-adapter.js:5` n'existe pas dans le workbench ; l'outil `tests/audit/contre-audit-higts.js` livré dans la PR **plante** sur un chemin mort (`docs/26-SYNTHES-AMELIORES.md`, rc=1). `TESTÉ` / `OBSERVÉ`

---

## 2. Réponse explicite à la question d'export (livrable 8)

> **Question : « La solution actuelle garantit-elle qu'aucune donnée musicale importante ne peut être perdue silencieusement ? »**

### 2.1 Réponse courte (TESTÉ)

> ## **NON.**
> La solution actuelle **ne garantit pas** l'absence de perte silencieuse de données musicales importantes. Trois chemins de perte silencieuse sont reproduits sur la copie LF de la PR #63 :
>
> 1. **Export dit « compatible V2 »** : suppression sans note ni rapport de `dna`, `genVersion`, `v3ghi`, `v3midi`, `v3` dès qu'un projet `genVersion=3` ne contient ni `v3tracks` ni `v3instances` (ou projet V2 portant des réglages V3 dormants). Le garde-fou ne couvre que deux tableaux.
> 2. **Relecture par un V2.2** : le canon de persistance écrit `v:2` avec `genVersion`/`dna`/`v3ghi`/`v3midi` ; `sanitizeState` V2.2 accepte et jette ces clés **sans note**, puis l'autosave les efface du stockage.
> 3. **Relecture native HI-GTS** : `sanitizeProject` (et `sanitizeState`) suppriment **sans note** toute clé inconnue ou future (haut niveau, `evo`, piste, config MIDI) — la sauvegarde native les conserve (`toProject` copie profonde) mais le rechargement les perd en silence.

Ce qui **est** protégé aujourd'hui (pour être équitable et contradictoire) : `InstanceModel.sanitize` rejette les clés inconnues et les paramètres inconnus **quand un schéma moteur est chargé** (`aucune suppression silencieuse`) ; `TrackModel`/`InstanceModel.bind` lèvent sur identifiants dupliqués, rôles non liables (`kick`), instances orphelines signalées ; `sanitizeProject` refuse `v>3` et `genVersion` inconnu ; un fichier natif **`v:3`** est refusé explicitement par un V2.2 (`champ « v » : version 1 ou 2 attendue`, sonde 3) ; `toProject` ne modifie pas `S`. `TESTÉ`

### 2.2 Preuves (sonde 1, sonde 2, sonde 3)

| Cas | Entrée | Résultat observé | Statut |
|---|---|---|---|
| Projet V3 sans instance | `genVersion=3`, `dna` (force 0.77), `v3ghi={on:true, beh:'TENSION', amount:80}`, `v3midi={sync:{mode:'master',out:['A']}}` | `exportV2` ne lève pas ; `v=2` ; `dna`, `v3ghi`, `v3midi`, `v3`, `genVersion` absents ; aucune note | `TESTÉ` probe2 |
| Projet V3 avec pistes/instances | 1 piste + 1 instance | `TypeError: Export V2 refuse … 1 piste(s) V3 et 1 instance(s) V3` ; `S` non modifié | `TESTÉ` probe2 / `test-v3-compat.js` C3b |
| Projet V2 avec `v3ghi`/`v3midi` | `genVersion` absent/2 | `exportV2` supprime `v3ghi`/`v3midi` ; `v=2` | `TESTÉ` probe1 |
| Clé V3 inconnue | `v3drums=[{…}]` | `exportV2` la **laisse** dans le fichier `v:2` ; `sanitizeProject` la supprime sans note | `TESTÉ` probe3 |
| Projet V2 dormant | `genVersion=2`, `dna`, `v3ghi`, `v3midi` | `toProject`/`canonicalProjectJSON` : `v:2`, `genVersion:2`, `dna`, `v3ghi`, `v3midi` présents ; `sanitizeProject` les conserve ; **`sanitizeState` V2.2 : `ok:true`, `notes:[]`, aucune des clés conservée** | `TESTÉ` probe3 |
| Forme mixte `v:2 + genVersion:3 + dna` (acceptée par le test C2) | `v` forcé à 2 | `sanitizeProject` : `ok:true`, `isV3:true` ; **`sanitizeState` V2.2 : `ok:true`, `notes:[]`, `dna`/`genVersion` perdus** | `TESTÉ` probe3 |
| Fichier natif `v:3` | `toProject` d'un projet V3 | `sanitizeState` V2.2 : `ok:false`, `champ « v » : version 1 ou 2 attendue` | `TESTÉ` probe3 |
| Clés futures | `futureTop`, `v3future`, `evo.futureEvo`, `tracks[0].futureTrack`, clés midi futures | `toProject` les conserve ; `sanitizeProject` : toutes supprimées, `notes:[]` ; `sanitizeState` : idem ; `TrackModel.sanitize` : supprimée sans note ; `InstanceModel` : **rejet** (`cle inconnue "future" (aucune suppression silencieuse)`) ; `midi.sanitizeConf` : supprimées | `TESTÉ` probe2 |
| Paramètre d'instance inconnu, bundle portable sans `synth3.js` | `params:{'acid.cut':0.5,'acid.nimportequoi':12345}` | `toProject` **accepte** (validation différée) ; avec `synth3.js` chargé : `toProject` et `sanitizeProject` **rejettent** (`parametre inconnu "acid.inconnu" (aucune suppression silencieuse)`) | `TESTÉ` probe3 / probe2 |
| Route MIDI vers piste V3 | `routes:{'track-acid-A':{…}}` | `sanitizeConf` l'ignore avec note ; dans `toProject` les notes sont jetées (`[]` passé en 2ᵉ argument) ⇒ perte silencieuse à la sauvegarde | `TESTÉ` probe2 + `OBSERVÉ` `serialize.js:11` |

### 2.3 Contrat d'export robuste (RECOMMANDATION)

Il faut **trois opérations distinctes**, jamais confondues sous le même bouton :

#### (1) Export V2 **strict** — sans perte, mode par défaut

- **Entrée :** état `S` (ou document projet) quelconque.
- **Règle :** l'export réussit **si et seulement si** aucune information non représentable en V2 n'est présente. Sinon : **refus** (`TypeError` ou objet `{ok:false, code:'EXPORT_V2_LOSSY', lost:[…]}`) ; `S` n'est jamais modifié.
- **Données examinées (liste exhaustive, pas une liste fermée de suppressions) :**
  - `genVersion === 3` ; présence de `dna` (ou `v3`) ; `v3ghi` différent du réglage par défaut ; `v3midi` non trivial (routes, `ccMaps`, `devices`, sync maître/esclave, ports) ; `v3tracks` non vide ; `v3instances` non vide ; `v3` non vide ;
  - **toute clé hors schéma V2** (inconnue/future), à n'importe quel niveau : refus par défaut (ou préservation, mais pas suppression muette) ;
  - champs de piste V2 inconnus ; steps avec champs inconnus.
- **Sortie :** copie profonde conforme au schéma V2 strict (whitelist **et** vérification d'absence de résidu), `v:2`, sans `genVersion`/`dna`/`v3*`, relue par le V2.2 de référence (`tests/ref-v21/engine.js` et `sanitizeState`) avec **0 note de perte** ; test d'égalité des `steps`/`tracks` V2 avec la source.
- **UI :** message explicite listant les données bloquantes (pas « compatible V2 » trompeur).

#### (2) Export V2 **volontairement destructif** — explicite, jamais par défaut

- **API distincte :** `GTS3.exportV2Lossy(S, { confirm: true })` → `{ project, report }` ; sans `confirm:true`, refus.
- **`report` obligatoire et affiché :** `{ dropped: [{ path, kind, summary, count }], losses: n }` ; chaque donnée abandonnée est nommée (ex. `dna (grammaire hardtek, 6 relations)`, `v3ghi (TENSION, 80)`, `v3midi (sync master, 1 route, 2 CC)`, `v3drums (1 kit)`, `v3tracks (2)`, `v3instances (2)`).
- **UI :** dialogue de confirmation affichant le rapport avant écriture du fichier ; le nom de fichier et le message indiquent « export V2 destructif — données abandonnées : … ».
- **Sortie :** V2 strict pur (aucune clé V3 résiduelle, y compris inconnues : refus si inconnues non classées).
- **Test :** le fichier obtenu est relu par V2.2 sans note, et le rapport énumère exactement l'ensemble des clés perdues (comparaison avant/après).

#### (3) **Sauvegarde native HI-GTS** — format V3 canonique, sans perte

- **Format :** `v:3` (ou `v:4` si évolution incompatible), `genVersion:3`, `dna`, `v3`, `v3tracks`, `v3instances`, `v3midi`, `v3ghi`, clés connues ; **`requires`/`minReader`** pour que tout lecteur antérieur refuse explicitement.
- **Règle d'or :** ne **jamais** écrire un fichier `v:2` contenant des données V3 (aujourd'hui `toProject` le fait en mode dormant `serialize.js:33-35` et `sanitizeProject` accepte `v:2 + genVersion:3`). Un fichier natif doit porter `v:3` dès que des données V3 existent, ou un marqueur non ignorable par V2.2. Le V2.2 doit refuser (pas ignorer).
- **Données inconnues/futures :** politique explicite et testée — soit **préservation** (recommandée pour la sauvegarde native : conserver les clés inconnues dans le document et les réécrire ; signaler les clés inconnues critiques), soit **refus** avec note ; interdiction de la suppression sans note.
- **Autosave :** même canon que l'export natif ; jamais de fichier mixte ; migration atomique ; refus de charger dans un lecteur incompatible plutôt qu'amputation.
- **Tests :** round-trip canonique idempotent avec pistes + instances + `v3ghi` + `v3midi` + clés futures ; test de rejet par le V2.2 de référence ; test que `migrate` ne fabrique jamais un `v:2` portant des données V3.

### 2.4 Critères d'acceptation du contrat

1. Tout fichier écrit par HI-GTS V3 contenant des données V3 est **refusé** par V2.2 (jamais chargé avec perte silencieuse).
2. Tout export V2 s'accompagne soit d'une garantie **prouvée** d'absence de perte (test avant/après), soit d'un **rapport de perte** affiché.
3. Aucune clé inconnue n'est supprimée sans note, dans aucun chemin de lecture.
4. Les tests `test-track-model.js` et `test-instance-model.js` sont alignés sur le contrat retenu, sans être modifiés pour masquer le conflit.

---

## 3. Tableau des défauts P0 / P1 / P2 / P3 (livrable 2)

Légende gravité : **P0** = bloque la fusion (perte de données, CI rouge, contrat faux) ; **P1** = défaut fonctionnel ou contractuel important ; **P2** = défaut limité ou risque à documenter ; **P3** = mineur/documentaire. Statut : `OBSERVÉ` / `TESTÉ` / `SIMULÉ` / `NON DÉMONTRÉ` / `HYPOTHÈSE`.

| ID | Grav. | Zone (fichier:lignes) | Défaut | Preuve | Statut |
|---|---|---|---|---|---|
| **P0-01** | P0 | `tests/v3/test-track-model.js:80`, `tests/v3/test-instance-model.js:73-74` vs `src/v3/serialize.js:48-53` | CI rouge : 2 tests attendent l'ancien `exportV2` destructif ; le garde-fou ajouté par la PR lève `TypeError`. Contradiction interne au même head | run local `pr63-lf` : 30/32 ; `dab77a1-lf` : 32/32 ; run CI `51963392818` en échec | `TESTÉ` |
| **P0-02** | P0 | `src/v3/serialize.js:48-57`, `src/ui3.js:39-46` | Export V2 « sans perte » incomplet : supprime sans note `dna`/`genVersion`/`v3`/`v3ghi`/`v3midi` si `v3tracks`/`v3instances` vides ; pas de mode destructif explicite ; pas de rapport ; laisse fuiter les clés `v3*` inconnues | probe2 `exportV2.genVersion3NoInstances` ; probe3 `v3drumsKey` ; probe1 | `TESTÉ` |
| **P0-03** | P0 | `src/engine.js:56-60,71-150` ; `src/v3/serialize.js:29-35,59-119` | Perte silencieuse par V2.2 de données V3 portées par un fichier `v:2` (`genVersion`, `dna`, `v3ghi`, `v3midi`, forme mixte acceptée par `sanitizeProject`) ; l'autosave réécrit l'état amputé | probe3 `dormantV2`, `mixedV3inV2` ; confirmé par lecture `sanitizeState` | `TESTÉ` |
| **P1-01** | P1 | `src/v3/compose.js:2,28,83-90` ; `src/styles.js:103,125,146,157,170,182` ; `src/engine.js:205-208` ; `tests/v3/test-v3-audit.js` (boucle 250) | `compose` non pure (mutation `t.core` via `v2gen`/`genTrack`) ; `applyCompose` écrase `t.core` à `[]` pour pistes non-grammaire (perte du noyau protégé par `mutateTrack`) ; test de pureté faux négatif | probe2 `composeSentinel` (`core` : acid mutée ; `tribe` : perc/acid/lead ; `core` toutes `[]` après apply) ; probe1 | `TESTÉ` |
| **P1-02** | P1 | `src/v3/compose.js:92-98` | `GTS3.run` non atomique : `S.gen` incrémenté avant validation en mode `one` sans sel ; en cas d'erreur `S` reste modifié | probe1 `runFailure` : `S.gen` 5→6, `compose : piste inconnue « inconnu »` | `TESTÉ` |
| **P1-03** | P1 | `src/ui7-dual-acid.js:19-47,73-99,143-165` ; `src/ui5.js:65-84` ; `src/v3/ghi-filter.js:80-100` ; `src/v3/instrument-runtime.js:21-57` ; `src/v3/track-model.js:114-138` ; `src/v3/midi3.js:72-104` ; `src/v3/cc.js:21-39` | Dual Acid : audio V3 joue un snapshot figé `v3tracks` (sans évolution ni GHI) ; MIDI/export jouent `S.tracks.acid` évolué et filtré GHI ⇒ divergence ; `v3tracks[].midi.enabled` inopérant ; aucune route MIDI/CC V3 ; GHI non appliqué aux instances | probe2-browser `dualDivergence` (104 vs 128 événements, 115/128 ticks différents) ; probe1 `ghi.compare`, `pipelineEmpty:0` ; probe2 `v3MidiTargets` | `TESTÉ` / `SIMULÉ` (Chromium) |
| **P1-04** | P1 | `build.js:23,48-50` ; `src/v3/instance-model.js:8,20-30` ; `src/v3/serialize.js:8` | Le bundle portable `dist/gts3-engine.js` n'embarque pas `synth3.js` : sans schéma, tout paramètre numérique fini est accepté avec note « validation moteur différée » ; l'app avec schéma strict rejette ensuite le même projet. Contrat de validation dépendant de l'environnement | probe2 `roundTrip` (notes), `synthLoaded.unknownParamToProject` ; probe3 `portableNoSchema` | `TESTÉ` |
| **P1-05** | P1 | `src/engine.js:275-305` ; `src/ui4.js:37-39` | Évolution : `ret` multiple de `bars` annule l'évolution (`bars4_ret4` : 0 mesure modifiée) ; `tickEvents`/`evoBar` non idempotents (double appel tick 16 : 323 vs 305 événements) ; commentaire `v4Seek` « evoBar est pure » faux ; aucun contrat PlaybackState/seek/boucle | probe2 `evolution.doubleCall`, `diffBarsVsBaseByConfig` | `TESTÉ` |
| **P1-06** | P1 | `src/v3/instrument-factory.js:119-171,225-234,360-371` ; `src/v3/instrument-registry.js:19-41,162-166` ; `src/v3/track-model.js:114-138` | `mute:true` à la création : gain 0 mais registre `enabled:true`, trigger appelé ; `compileTracks` force `mixer.mute:false` ; `mixer.mute`/`mute` non respecté à l'hydratation ; `solo`, `pan`, `sends`, `groupId` persistés non appliqués | probe2 `registry.initialMuteBinding`, `managerMute` ; probe1 `roundTrip` | `TESTÉ` |
| **P1-07** | P1 | `src/v3/serialize.js:59-119` ; `src/engine.js:71-150` ; `src/v3/track-model.js:33-112` ; `src/v3/midi3.js:72-89` ; `src/v3/instance-model.js:20-44,46-86` | Politique incohérente des clés inconnues/futures : supprimées sans note partout sauf `InstanceModel` qui rejette ; aucune règle de préservation/refus/versionnage | probe2 `futureKeys` | `TESTÉ` |
| **P1-08** | P1 | `docs/V3-TRACK-INSTANCE-MODEL.md:3` ; `docs/INSTRUMENT-EVENT-RUNTIME.md:3,28` ; `docs/20-V3-DEVELOPPEMENT.md:36` ; `src/v3/ghi-adapter.js:5` ; `src/ui4.js:37-39` ; `src/v3/compose.js:2` | Docs/code incohérents : persistance V3 dite « implémentée » avec 2 tests rouges ; runtime dit « pas encore appelé » mais appelé par `ui5.js:49,77` et `ui7:93` ; `docs/28` introuvable dans le workbench ; Dual Acid absent des docs ; « compatible V2 » sans mention des pertes | lecture + `Test-Path docs/28` = false ; `references/higts-dev1/docs-28-GHI-HIGTS.md` seul présent | `OBSERVÉ` |
| **P2-01** | P2 | `src/engine.js:56-60` | `migrate` force `v=2` sur un état V3 (`genVersion=3` conservé) ⇒ `S.v` incohérent ; sans perte immédiate car `toProject` ré-émet `v:3` | probe2 `migrateV3` (`v:2`, `genVersion:3`, `dnaKept:true`, `toProjectV:3`) | `TESTÉ` |
| **P2-02** | P2 | `src/ui4.js:37-39,87-111` | Pas de PlaybackState sérialisable ; seek = replay `evoBar` depuis la mesure 1 ; pas de spec seek arrière/boucle/checkpoint ; dépend de l'immuabilité de `S` pendant la lecture ; changement de `root`/`seed`/`mute` en cours de lecture : mesure en cours ≠ export recalculé (attendu, mais non documenté) | lecture ; probe2 `midPlayRootChangeBarsMatchingExport` `[false,true,true,true]` | `OBSERVÉ` / `TESTÉ` |
| **P2-03** | P2 | `src/ui7-dual-acid.js:78,199-217` | `v3DualFlushPending` vide le batch avant de vérifier `ready` : si `!ready`, `S` est mis à jour mais le moteur reste à l'ancienne valeur (divergence document↔runtime silencieuse) | probe2-browser `paramWhileNotReady` : runtime 0.68→0.68, `S` 0.55, pending 1→0 | `TESTÉ` (Chromium) |
| **P2-04** | P2 | `src/ui7-dual-acid.js:167-194` | IDs Dual Acid `Date.now().toString(36)` : non déterministes ; deux créations dans la même ms ⇒ `trackId` dupliqués ⇒ `toProject`/`canonicalProjectJSON` lèvent, `sanitizeProject` rejette | probe2-browser `dateNowCollision` : 4 instances / 2 uniques ; `trackId dupliqué : track-acid-A-loyw3v28` | `TESTÉ` (Chromium) |
| **P2-05** | P2 | `src/ui7-dual-acid.js:78` | Échec d'hydratation ⇒ `dirty` reste vrai ⇒ nouvelle tentative à chaque tick ; coût non mesuré ; pas de backoff | `OBSERVÉ` (recoupe plc-review §2.5) | `OBSERVÉ` / `NON DÉMONTRÉ` (coût) |
| **P2-06** | P2 | `src/v3/ghi-filter.js:86-100` ; `src/v3/ghi-core.js:59-64` ; `src/v3/ghi-adapter.js:9-11` | `compare()` lit `rawTick(S,null,null,tk)` : ignore l'évolution (84 mélodiques, 45 changées, 53.6 % identiques ON/OFF avec évolution active) ; singleton + cache `MEMO` global (borné 24) ; `GTS3.onFault` écrasé | probe1 `ghi.compare` ; lecture | `TESTÉ` |
| **P2-07** | P2 | `src/v3/instrument-registry.js:72-76` | `dispatch` appelle `dispatchAudio` **et** `dispatchMidi` : si l'instrument expose les deux, double route non spécifiée | probe2 `dispatchAudioAndMidiBoth` : audio 1, midi 1, `[true,true]` | `TESTÉ` |
| **P2-08** | P2 | `src/v3/midi3.js:21` | `SendQueue.removePort` retire port et messages en attente sans panic ni purge du ledger : notes tenues possibles côté appareil (risque logiciel ; matériel non testé) | lecture ; recoupe PR #69 / PR #64 §8 | `OBSERVÉ` / `NON DÉMONTRÉ` (matériel) |
| **P2-09** | P2 | `src/v3/midi3.js:60-104` ; `src/v3/cc.js:21-39` ; `src/v3/serialize.js:11` | Routes MIDI/CC limitées aux ids V2 : route vers piste V3 ignorée (note perdue à la sauvegarde car `[]` passé), cible CC V3 remappée sur `acid` | probe2 `v3MidiTargets` | `TESTÉ` |
| **P2-10** | P2 | `tests/audit/contre-audit-higts.js:35,33` | Script d'audit livré non exécutable sur le workbench : `ENOENT docs/26-SYNTHES-AMELIORES.md` (A11/A12 non exécutés), rc=1 ; A10 teste l'archive dev1 où « Robin Schmidt » est cité sans texte MIT complet ; `docs/08` indique qu'aucune licence n'a été choisie | exécution : rc=1 ; A1–A9 CONFORME, A10 ÉCART ; `git show` de l'archive : `permissionText=False`, `robin=True` | `TESTÉ` / `OBSERVÉ` |
| **P2-11** | P2 | `tests/run-all.sh:1-86` ; `.github/workflows/higts-dev4.yml` | Preuve partielle : pas de run unique complet local (bash/POSIX indisponible) ; 5 suites navigateur validées par `rc=0` seulement sans contrôle « erreurs JS : aucune » ; CI : Playwright non épinglé, `cancel-in-progress:true`, filtres `paths` limités, branche `push` restreinte, `main` sans workbench | exécution ; lecture workflow | `TESTÉ` / `OBSERVÉ` |
| **P2-12** | P2 | `src/v3/serialize.js:50` | `exportV2` laisse fuiter des clés V3 inconnues (`v3drums`…) dans le fichier V2 (liste fermée de `delete`) | probe3 `v3drumsKey` | `TESTÉ` |
| **P2-13** | P2 | `src/v3/track-model.js:8,114-138` ; `docs/V3-TRACK-INSTANCE-MODEL.md:12-20` | `TrackModel` déclare 6 générateurs ; seul `manual` (pattern.steps) émet ; `generator.type/params`, `midi.enabled/port`, `solo` inertes | probe1 `trackModel` (0 événement pour les 6 générateurs avec `steps:[]` ; 1 événement émis avec `midi.enabled:false`) ; recoupe PR #64 §5 | `TESTÉ` / `OBSERVÉ` |
| **P2-14** | P2 | `src/v3/serialize.js` (aucune clé drum) ; `src/v3/instance-model.js:11-13` ; `src/v3/track-model.js:9,25,74` | DrumKits disposent de factories runtime (`drum-kit-factory.js`) mais d'**aucune persistance** dans le workbench (`v3drums`/`v3drumkits` absents) ; `InstanceModel.ENGINES` = `gts-synth` (rôle `acid`) seulement ; famille `drum` acceptée par `TrackModel` mais non liable à une instance | `OBSERVÉ` + probe3 `v3drumsKey` (clé non reconnue, supprimée par `sanitizeProject`) | `OBSERVÉ` |
| **P3-01** | P3 | divers | Commentaires garantissant un invariant faux (`compose.js:2`, `ui4.js:37`) ; messages et docs sans accents selon fichiers ; `docs/26` non applicable au workbench ; références `docs/28` ; tests historiques non exécutés tels quels | lecture | `OBSERVÉ` |

---

## 4. Détail contradictoire des défauts (livrable 1)

Chaque fiche suit le format demandé : chemin, fonction, preuve code, test associé, conséquence, correction recommandée, classement.

### P0-01 — CI rouge : deux tests de persistance contredisent le garde-fou d'export

- **Chemins / fonctions :** `tests/v3/test-track-model.js:80` (`GTS3.exportV2(S3)`), `tests/v3/test-instance-model.js:73-74` (`GTS3.exportV2(S)` puis assertion `ex.v3instances === undefined && ex.v3tracks === undefined && ex.genVersion === undefined`) ; `src/v3/serialize.js:48-57` (`GTS3.exportV2`).
- **Preuve code :** `serialize.js:50-52` :
  ```js
  if (v3TrackCount || v3InstanceCount) {
    throw new TypeError('Export V2 refuse pour eviter une perte de donnees : le projet contient ' + v3TrackCount + ' piste(s) V3 et ' + v3InstanceCount + ' instance(s) V3. …');
  }
  ```
- **Test associé / exécution :** `node tests/v3/test-track-model.js` → `TypeError: Export V2 refuse … le projet contient 1 piste(s) V3 et 0 instance(s) V3` ; `node tests/v3/test-instance-model.js` → `… 2 piste(s) V3 et 2 instance(s) V3`. Mêmes résultats que la CI du head : run `51963392818` (#113) en échec. Sur `dab77a1-lf`, ces deux tests passent (l'ancien `exportV2` supprimait les clés).
- **Conséquence :** la PR ne peut pas être fusionnée avec une CI rouge ; pire, la PR ajoute le garde-fou **sans mettre à jour ses propres tests**, ce qui révèle que le changement de contrat n'a pas été décidé ni spécifié (strict vs destructif). Un lecteur du dépôt ne sait pas quel comportement est voulu.
- **Correction recommandée :** trancher le contrat d'export (§2.3), puis aligner code **et** tests sur ce contrat (test strict qui refuse ; test destructif explicite séparé) ; ne pas « corriger » les tests en les faisant passer à l'ancien comportement sans décision.
- **Classement :** `TESTÉ` — défaut confirmé.

### P0-02 — Export V2 : garde incomplet, perte silencieuse de DNA/GHI/MIDI, pas de mode destructif

- **Chemins / fonctions :** `src/v3/serialize.js:48-57` (`GTS3.exportV2`), `src/ui3.js:39-46` (`v3ExportCompatibleV2`), `src/ui3.js:77-80` (bouton « Export compatible V2 »).
- **Preuve code :** le garde ne lit que `S.v3tracks.length` et `S.v3instances.length` ; la suppression est une liste fermée `delete o.genVersion; delete o.dna; delete o.v3; delete o.v3midi; delete o.v3ghi; delete o.v3tracks; delete o.v3instances; o.v = 2;` ; aucun retour de rapport. `ui3.js:42` enregistre le fichier sous `projet-psykatrie-compatible-v2.json` avec le libellé « projet compatible V2 (sans DNA) » sans signaler les autres pertes.
- **Test associé / exécution :**
  - `test-v3-compat.js` C3b (ajouté par la PR) couvre le cas `v3tracks` non vide et le cas `v3instances` non vide → OK.
  - **Non couvert :** projet `genVersion=3` sans instances. Sonde 2 : `threw:false, v:2, hasDna:false, hasGhi:false, hasMidi:false, hasV3:false`. Sonde 1 : `genVersion=3` avec `dna/v3ghi/v3midi` → clés supprimées sans exception ; projet V2 dormant avec `v3ghi/v3midi` → supprimées.
  - Sonde 3 : `S.v3drums` non vide → `exportV2` la **conserve** dans le fichier `v:2` (fuite), tandis que `sanitizeProject` la jette sans note.
  - Sonde 2 : `S.v3tracks=[]`, `S.v3instances=[]` + `v3drums` → `v:2` avec `v3drums` présent.
- **Conséquence :** l'objectif déclaré de la PR (« prevent lossy V2 export ») n'est pas atteint. Un utilisateur qui exporte « compatible V2 » après avoir réglé le GHI (comportement TENSION, intensité 80), un routage MIDI V3, des relations DNA, ou des kits batterie perd ces réglages sans avertissement. La question d'audit « aucune donnée musicale importante perdue silencieusement » reçoit une réponse négative.
- **Correction recommandée :** contrat en trois modes du §2.3 ; UI affichant la liste des données bloquées ou abandonnées ; jamais de `delete` hors d'un rapport.
- **Classement :** `TESTÉ` — défaut confirmé, P0.

### P0-03 — Perte silencieuse des données V3 dormantes lors d'une relecture par un V2.2

- **Chemins / fonctions :** `src/engine.js:56-60` (`migrate`), `src/engine.js:71-150` (`sanitizeState` — V2.2 inchangé), `src/v3/serialize.js:9-37` (`toProject`), `src/v3/serialize.js:59-119` (`sanitizeProject`), `src/ui1.js:14` (`changed()` → autosave `localStorage['pgl1']` = `GTS3.canonicalProjectJSON(S)`), `src/ui2.js:173-177` (restauration).
- **Preuve code :**
  - `serialize.js:33-35` : `else if (S.dna || S.v3midi || S.v3ghi || S.v3tracks !== undefined || S.v3instances !== undefined) { o.genVersion = 2; if (S.dna) o.dna = …; }` — `o.v` reste `2` (valeur de `S` après `migrate` ou état V2).
  - `serialize.js:38-47` : `canonicalProjectJSON` = tri de `toProject(S)` → c'est **cette forme** qui est écrite dans `localStorage`.
  - `engine.js:71-150` : `sanitizeState` exige `v` 1 ou 2, reconstruit un état par whitelist, **sans aucune des clés** `genVersion`, `dna`, `v3`, `v3ghi`, `v3midi`, `v3tracks`, `v3instances`, et ne produit aucune note à ce sujet.
  - `serialize.js:62` : `sanitizeProject` accepte en plus la forme mixte `v:2` + `genVersion:3` (`wantsV3 = o.v === 3 || o.genVersion === 3`) — test C2 s'en sert comme « forme sauvegarde auto ».
- **Test associé / exécution (sonde 3) :**
  - Projet V2 dormant (`genVersion=2`, `dna`, `v3ghi`, `v3midi`) → `toProject`/`canonicalProjectJSON` : `v:2, genVersion:2`, `dna`/`v3ghi`/`v3midi` présents ; `sanitizeState` V2.2 : `{ok:true, notes:[], hasDna:false, hasGhi:false, hasMidi:false, hasGenVersion:false}`.
  - Forme mixte (`v:2` + `genVersion:3` + `dna`) → `sanitizeProject` `{ok:true, isV3:true, hasDna:true}` ; `sanitizeState` V2.2 `{ok:true, notes:[], hasDna:false, hasGenVersion:false}`.
  - Fichier natif `v:3` → `sanitizeState` V2.2 `{ok:false, error:"champ « v » : version 1 ou 2 attendue"}` — seule protection effective.
  - `migrate` sur état V3 : `{vAfterMigrate:2, genVersion:3, dnaKept:true, toProjectV:3}` — incohérence `S.v` sans perte immédiate (P2-01).
- **Conséquence :** un fichier (ou l'autosave) produit par HI-GTS V3 contenant des réglages V3 dormants est **accepté** par un V2.2, amputé de ces réglages sans note, puis réécrit par son autosave. C'est une perte silencieuse de données musicales (DNA, GHI, routage MIDI, pistes/instances si présentes dans une forme `v:2`). Le test C2 ne vérifie que le refus de `v:3` et ne couvre pas ces formes. Recoupe le défaut D-09 de PR #62 (DeepSeek) et la remarque de PR #64 §9.
- **Correction recommandée :** ne jamais émettre `v:2` avec des données V3 : `toProject` doit écrire `v:3` dès que `genVersion`, `dna`, `v3ghi`, `v3midi`, `v3tracks`, `v3instances` ou toute clé `v3*` est présent ; ajouter `v3.requires`/`minReader` ; `sanitizeState` V2.2 doit refuser un `v:2` portant un marqueur V3 non ignorable (bump de version ou champ bloquant) ; test avec le lecteur V2.2 de référence sur chaque forme sérialisée.
- **Classement :** `TESTÉ` — défaut confirmé, P0.

### P1-01 — `compose` non pure, `applyCompose` détruit le noyau `t.core`, test de pureté aveugle

- **Chemins / fonctions :** `src/v3/compose.js:2` (contrat affiché), `:28` (`v2gen` → `V.genTrack`), `:83-90` (`applyCompose`), `src/styles.js:103,125,146,157,170,182` (`t.core = …`), `src/engine.js:205-208` (`mutateTrack` protection `core`), `tests/v3/test-v3-audit.js` (boucle 250 états).
- **Preuve code :** `compose.js:2` : « FONCTION PURE : n'écrit JAMAIS dans S ». `compose.js:28` : `const v2gen = (t, tag) => { const steps = V.genTrack(S, t, V.trackRng(S, t, salt)); out[t.id] = { len: t.len, … } }` — `genTrack` mute `t.core` (styles.js). `compose.js:88` : `t.len = o.len; t.steps = deep(o.steps); t.core = (o.core || []).slice();` — pour les rôles `v2gen`, `out[t.id].core` est absent ⇒ `t.core = []`. `engine.js:207-208` : `const core=t.core||[]; … if(core.length&&core.includes(i)&&r()<stab)return;`.
- **Test associé / exécution :**
  - Sonde 2 `composeSentinel` : `S.tracks[*].core` initialisé à `[13,14,15]` ; après `GTS3.compose(S,{mode:'all'})` **sans** `applyCompose`, style `core` : `mutatedByCompose:["acid"]`, `stateChangedByComposeAlone:true` ; style `tribe` : `["perc","acid","lead"]`. Après `applyCompose` : `core` vaut `[]` pour `hat, perc, acid, lead` (et `[0,4,…]`/`[4,12,…]` pour kick/clap générés par la grammaire).
  - Sonde 1 : `acid` core 22→0 ; `tribe` : kick 2→8, clap 0→4, hat 6→0, perc 7→0, acid 4→0, lead 1→0.
  - Le test de pureté existant compare `JSON.stringify(S)` avant/après `compose` sur des états fraîchement `generateAll` : `genTrack` réécrit le même `t.core` ⇒ aucune différence détectée. **Faux négatif démontré.**
- **Conséquence :** (a) un appelant qui compte sur la pureté de `compose` (rollback, aperçu, comparaison A/B, composition en cas d'échec) voit `S` muté ; (b) après une composition V3, les pistes non-grammaire perdent leur noyau d'identité ⇒ l'évolution (`mutateTrack`) ne protège plus leurs temps forts, changement musical silencieux par rapport à V2 (`generateAll`/`genTrack` posent `t.core`) ; (c) la garantie affichée dans le code et dans `test-v3-audit.js` est fausse.
- **Correction recommandée :** soit `v2gen` travaille sur une copie de piste (`Object.assign({}, t, {core:t.core.slice()})`) et `compose` ne touche jamais `S`, soit le contrat est explicitement « `compose` peut normaliser `t.core` » ; `applyCompose` doit préserver `t.core` pour les rôles non-grammaire (ou recalculer le noyau) ; ajouter un test de pureté avec sentinelle (`t.core` arbitraire, champ supplémentaire) et un test de non-régression `mutateTrack` après composition.
- **Classement :** `TESTÉ` — défaut confirmé, P1.

### P1-02 — `GTS3.run` non atomique en cas d'erreur

- **Chemins / fonctions :** `src/v3/compose.js:92-98` (`GTS3.run`).
- **Preuve code :** `if (opts.mode === 'one' && opts.salt === undefined) { S.gen = (S.gen | 0) + 1; opts.salt = S.gen; } const res = GTS3.compose(S, opts); GTS3.applyCompose(S, res);`.
- **Test associé / exécution :** sonde 1 `runFailure` : `GTS3.run(S,{mode:'one',role:'inconnu'})` lève `compose : piste inconnue « inconnu »` ; `S.gen` passe **5→6**. Aucun test existant ne couvre le rollback (la boucle de `test-v3-audit.js` n'utilise que des rôles valides).
- **Conséquence :** l'état `S` est modifié par une opération qui échoue ; `S.gen` (graine de cohérence des sels V3) dérive ; un `pushUndo()` avant `v3Compose` (`ui3.js:25-33`) enregistre l'état d'avant mais l'état courant porte déjà `gen` incrémenté, et l'utilisateur peut annuler/refaire avec une graine différente.
- **Correction recommandée :** calculer `nextGen` et `salt` localement, appeler `compose` d'abord, n'écrire `S.gen` et appliquer qu'après succès ; test « deep-equal S avant/après erreur » (rôle inconnu, mode invalide, grammaire absente, sel explicite).
- **Classement :** `TESTÉ` — défaut confirmé, P1 (déjà signalé statiquement par PR #64 §4 ; reproduit ici).

### P1-03 — Dual Acid : divergence audio V3 / MIDI / export, GHI non appliqué aux instances, MIDI V3 absent

- **Chemins / fonctions :** `src/ui7-dual-acid.js:6-17` (`v3DualManager`, `paramSchema: GTS3.synth.BYID`), `:19-47` (`v3DualHydrate` → `hydrate`), `:57-71` (`v3DualRunLegacyWithoutAcidAudio`), `:73-99` (wrapper `scheduleTick` ; `runCombinedTick` : legacy isolé sans audio acid **mais avec `midiSend`** puis `manager.current.processTick(S, tk, when, sd, S.seed)`), `:143-165` (`v3DualSourcePattern` : copie `S.tracks.acid` à la création ; pattern démo si vide), `:167-194` (`v3DualCreatePair` : `midi:{enabled:false, port:'', channel:1}`), `src/ui5.js:49,65-84` (`I5.runtime = createInstrumentRuntime({registry})` sans pipeline GHI ; `events.forEach(e => midiSend(e, when, sd))` pour tous les événements, y compris acid), `src/v3/track-model.js:114-138` (`eventsForTracks` lit `pattern.steps`), `src/v3/instrument-runtime.js:21-57` (`processTick`/`processTrackTick` → `pipeline.process` sans filtre GHI), `src/v3/ghi-adapter.js:9-11` (`installTickFilter` sur `tickEvents` seulement), `src/v3/midi3.js:72-104`, `src/v3/cc.js:21-39`.
- **Preuve code / exécution :**
  - `ui7:143-165` recopie `S.tracks.acid` dans `v3tracks[].pattern.steps` à la création ; `ui7:93` rejoue ensuite `v3tracks` (statique) via `processTick`, tandis que `ui7:84` → `ui5:65-84` → `tickEvents(S, PS.P, PS.B, tk)` lit `S.tracks` (évolutif avec `P` et filtré par GHI) et appelle `midiSend` pour chaque événement, y compris `acid`.
  - `scheduleTick` de `ui7:75` ne s'active que si `S.v3instances.length` ; le reste du temps c'est le chemin V2.
  - `ghi-adapter.js:10` : `GTS3.v2.installTickFilter((S, evs, tk) => g.filter(S, evs, tk))` — le filtre n'est branché que sur `tickEvents` (V2), pas sur `InstrumentRuntime.processEvents` (V3).
  - Sonde navigateur (Chromium, `pr63-lf/index.html`) : après création d'une paire et modification de `S.tracks.acid` (tous les pas actifs) + `S.evo.on=1` : `v3PatternOnAtCreation:8`, `legacyAcidOnAfterEdit:16`, `v3PatternOnAfterEdit:8` ; sur 8 mesures : `exportAcidEvents8Bars:104`, `v3AudioEvents8Bars:128`, `ticksDifferent:115` (sur 128) ; `midiEnabledOnV3Track:false` ; route MIDI sur `track-acid-A-…` : `v3MidiRouteAccepted:[]`, avertissement « MIDI : route « track-acid-A-my5v6bbi » ignorée. » ; aucune erreur JS.
  - Sonde 1 : `ghi.compare` identique évolution ON/OFF (84 mélodiques, 45 changées, 53.6 %) ; `pipelineEmpty:0` pour des événements `TrackModel` ; `trackModelAcid=[45]` vs `acidRaw=acidFilt=[40]`.
  - Sonde 2 : `midi.sanitizeConf` sur route V3 → `routes:['acid']` seulement ; `cc.sanitizeMaps` cible V3 → remappée `acid` avec note.
- **Test associé :** `tests/v3/test-browser-dual-acid.js` vérifie la création de paire, le round-trip canon, le rechargement autosave, la lecture, `generated>0 && midiSendCalls===generated && legacyAcidAudio===0`, les RMS A/B, le mute/dispose/stop — **il ne compare jamais** les notes effectivement jouées par les instances V3 avec celles envoyées à `midiSend` ou exportées, et ne couvre ni GHI, ni évolution, ni `v3midi`. Il **passe** (rc=0) sur `pr63-lf` comme sur `dab77a1-lf` (24 réussites/0 échec).
- **Conséquence :** ce que l'on entend (audio V3, pattern figé au moment de la création, sans GHI) diffère de ce qui est envoyé en MIDI et exporté (pattern Acid V2 évolué et filtré GHI). Toute modification ultérieure de la piste Acid (pas, longueur, vélocité, notes) reste sans effet sur l'audio Dual Acid jusqu'à une nouvelle création ; inversement, l'évolution ne s'entend pas. `midi.enabled:false` de la piste V3 n'est pas respecté (les événements Acid V2, distincts, partent quand même en MIDI). Les routes MIDI/CC ne peuvent pas cibler une instance V3. Le test de non-régression donne une fausse assurance de cohérence.
- **Correction recommandée :** décider d'une **source de vérité unique** pour la piste Acid jouée en V3 (recommandé : `v3tracks` pour l'audio, le MIDI et l'export ; ou synchroniser `S.tracks.acid` depuis `v3tracks` à chaque tick), appliquer GHI aux événements V3 (pipeline de filtres) ou s'interdire GHI sur les pistes revendiquées, router MIDI/CC par `trackId` V3, respecter `midi.enabled`, et ajouter un test d'égalité tick par tick audio↔MIDI↔export.
- **Classement :** `TESTÉ` (Chromium headless) / `SIMULÉ` — défaut confirmé, P1 (impact musical direct).

### P1-04 — Validation des instances dépendante de l'environnement (bundle portable sans schéma)

- **Chemins / fonctions :** `build.js:23` (`V3_CORE` sans `synth3.js`), `:48-50` (`dist/gts3-engine.js` = `PORTABLE_ENGINE_FILES`), `src/v3/instance-model.js:8` (`gtsInstanceSchema` côté serialize), `:20-30` (`sanitizeParams`), `src/v3/serialize.js:8` (`gtsInstanceSchema()` = `GTS3.synth && GTS3.synth.BYID ? … : null`).
- **Preuve code :** `instance-model.js:20-30` : sans `paramSchema`, tout paramètre numérique fini est accepté avec la note `validation moteur differee (schema gts-synth indisponible)` ; avec schéma, paramètre inconnu → erreur, valeur hors bornes → clamp + note.
- **Test associé / exécution :** sonde 3 `portableNoSchema` : `toProject` **accepte** `'acid.nimportequoi': 12345` sans `synth3.js` ; sonde 2 `synthLoaded` (avec `synth3.js`) : `toProject` et `sanitizeProject` **rejettent** `acid.inconnu` (`aucune suppression silencieuse`) et clampent `acid.cut:9` à `1`. Le test `test-instance-model.js` charge explicitement `src/synth3.js` en plus ; les tests de la suite portable (`test-portabilite.js`, `test-build-bundle-split.js`) ne vérifient pas la validation des params dans le bundle.
- **Conséquence :** le même projet peut être accepté par le moteur embarqué (`dist/gts3-engine.js`) et refusé par l'application ; la promesse « aucune suppression silencieuse » n'est pas invariante d'un environnement à l'autre ; un projet invalide peut être **sauvegardé** par le bundle puis refusé au chargement dans l'app.
- **Correction recommandée :** embarquer le schéma de paramètres (`synth.BYID` ou un schéma JSON pur sans Web Audio) dans le bundle portable, ou refuser les instances non validables dans un environnement sans schéma (fail-closed), ou documenter formellement que le bundle n'offre pas ce contrat et ajouter un test qui le vérifie.
- **Classement :** `TESTÉ` — défaut confirmé, P1.

### P1-05 — Évolution : `ret` multiple de `bars` annule l'évolution, `tickEvents`/`evoBar` non idempotents, commentaire `v4Seek` faux

- **Chemins / fonctions :** `src/engine.js:275-305` (`playState`, `evoBar`, `tickEvents`, `renderEvents`), `src/ui4.js:37-39` (`v4Seek`), `src/ui4.js:87-111` (`v4SlaveEvent`).
- **Preuve code :** `engine.js:276-289` : `if(S.evo.ret>0&&b%S.evo.ret===0){ … return; } S.tracks.forEach(… if(b%every===0) mutateTrack(…) …);` — le retour précède la mutation. `engine.js:291-299` : `tickEvents` appelle `evoBar(S,P,B,tk/16)` à chaque `tk>0 && tk%16===0` sans garde d'idempotence. `ui4.js:37-39` : commentaire « evoBar est pure et incrémentale » ; en réalité elle mute `P` et lit `S`.
- **Test associé / exécution (sonde 2) :**
  - `diffBarsVsBaseByConfig` : `bars4_ret4: []` (aucune mesure ≠ base sur 16) ; `bars4_ret8: [5,6,7,8,13,14,15,16]` ; `bars2_ret4: [3,4,7,8,11,12,15,16]` ; `bars4_ret0: [5..16]` ; `bars1_ret4: [2,3,4,6,7,8,10,11,12,14,15,16]`.
  - `doubleCall` : `bars1_layers0` → `pDifferentAfterDouble:true`, `tailEventsEqual:false` (base 323 vs double 305) ; `bars1_layers1` → `false` (179 vs 205) ; `bars2_layers0` → identique (non concluant, mutation aux mesures paires).
  - `midPlayRootChangeBarsMatchingExport: [false,true,true,true]`, idem `seed` et `mute` : la mesure en cours reflète l'ancien état (attendu), les suivantes l'export recalculé — dépendance non documentée.
  - Sonde 1 : sur `bars:2`, live vs export égaux (156/249/297 événements), seeks égaux.
- **Conséquence :** réglage `ret` multiple de `bars` (ex. 4/4, 8/8, 2/4) ⇒ évolution silencieusement inactive ; tout code qui appellerait `tickEvents` deux fois pour le même tick (diagnostic, comparaison, double scheduler, futur cache) désynchronise `P` ; aucune spécification du seek/boucle/reprise (PlaybackState) alors que `v4Seek` rejoue depuis la mesure 1 et que le modèle `P/B` est éphémère.
- **Correction recommandée :** décider si le retour doit s'appliquer **avant** ou **après** mutation (probablement après, ou réinitialiser puis appliquer l'évolution courante) ; rendre `evoBar`/`tickEvents` idempotents ou documenter le contrat (avancer `P` une seule fois par barre) ; corriger le commentaire de `v4Seek` ; spécifier et tester `PlaybackState` (seek avant/arrière, boucle, reprise, export) ; documenter la non-prise en compte des modifications faites en cours de lecture.
- **Classement :** `TESTÉ` — défauts confirmés, P1.

### P1-06 — Mute non propagé au registre, mixer partiellement inerte

- **Chemins / fonctions :** `src/v3/instrument-factory.js:119-171` (`create`), `:225-234` (`setMute`), `:360-371` (`compileTracks`), `src/v3/instrument-registry.js:19-41` (`register`), `:72-76` (`dispatch`), `:162-166` (`setEnabled`), `src/v3/track-model.js:114-138` (`eventsForTracks`), `src/v3/instance-model.js:88-141` (`bind`).
- **Preuve code :** `factory:165` : `gainNode.gain.value = mute ? 0 : gain;` ; `factory:169` : `registry.register({ instrumentId: instanceId, trackId, roles: [roleId], audio: engine, owned: true });` — ni `enabled: !mute` ni `setEnabled` ; `registry:37` : `enabled: spec.enabled !== false` (défaut `true`). `setMute` (`factory:225-234`) appelle bien `registry.setEnabled(instanceId, !mute)`. `compileTracks` (`factory:360-371`) force `mixer.mute:false` sur les copies ; `eventsForTracks` ne lit jamais `solo`.
- **Test associé / exécution (sonde 2) :**
  - `registry.initialMuteBinding` : `registryEnabled:true, gainAtCreate:0, dispatchRouted:true, triggerCalls:1` ; `afterSetMute` : `registryEnabled:false, dispatchRouted:false, reason:"disabled"`.
  - `managerMute` : `hydrateOk:true, bindingMute:true, hostMute:true, gainValue:0, registryEnabled:true, triggersAfterProcessTick:1, boundTracks:1` — une piste `mixer.mute:true` déclenche quand même le moteur.
  - `InstanceModel.bind` ne transfère que `gain`/`mute` (et le gain est clampé 0..4) ; `pan`, `sends`, `groupId`, `solo` sont persistés dans `v3tracks` mais non appliqués.
- **Conséquence :** rendu CPU/audio inutile pour des pistes muettes, et surtout incohérence entre l'état persisté (`mute:true`, registre `enabled:true`) et le comportement ; un `mute` posé avant l'hydratation n'a pas le même effet qu'un mute posé après. Le mixer « dynamique » n'existe qu'en données.
- **Correction recommandée :** transmettre `enabled: !mute` (ou appeler `setEnabled`) dans `create`, respecter `mixer.mute`/`solo` dans `compileTracks`/`eventsForTracks`, implémenter pan/sends/groupId ou retirer leur persistance des docs ; tests de cohérence registre↔mixer à la création et après `hydrate`.
- **Classement :** `TESTÉ` — défaut confirmé, P1.

### P1-07 — Politique des clés inconnues/futures incohérente et silencieuse

- **Chemins / fonctions :** `src/v3/serialize.js:9-37,59-119` ; `src/engine.js:71-150` ; `src/v3/track-model.js:33-112` ; `src/v3/midi3.js:72-89` ; `src/v3/instance-model.js:20-44,46-86`.
- **Preuve code / exécution (sonde 2 `futureKeys`) :**
  - `toProject` conserve `futureTop`, `v3future`, `evo.futureEvo`, `tracks[0].futureTrack`.
  - `sanitizeProject` : les quatre supprimés (`notes:[]`).
  - `sanitizeState` V2 : `top`, `evo`, `track` supprimés (`notes:[]`).
  - `TrackModel.sanitize` : clé inconnue `futureTrack` retirée (`ok:true, kept:false, notes:[]`) ; générateur inconnu retombé sur `manual` sans note (P2-13).
  - `InstanceModel.sanitize` : `ok:false, error:'v3instances[0] : cle inconnue "future" (aucune suppression silencieuse)'`.
  - `midi.sanitizeConf` : `future`, `sync.futureSync`, `futureDevices` supprimés sans note.
- **Conséquence :** une sauvegarde native d'une version future relue par la version actuelle perd silencieusement les champs non connus, contrairement au principe affiché « aucune suppression silencieuse » et à la politique d'`InstanceModel` ; le round-trip n'est pas conservatif.
- **Correction recommandée :** choisir et documenter une politique unique (préservation par défaut en natif ; refus ou note pour les clés critiques ; liste blanche par version avec `requires`), l'appliquer à tous les `sanitize*`, et tester chaque niveau.
- **Classement :** `TESTÉ` — défaut confirmé, P1.

### P1-08 — Documentation et code en contradiction (statuts, liens, limites)

- **Chemins / preuves :**
  - `docs/V3-TRACK-INSTANCE-MODEL.md:3` : « contrat de données V3 et persistance projet implémentés » alors que `test-track-model.js` et `test-instance-model.js` échouent sur la persistance/export.
  - `docs/INSTRUMENT-EVENT-RUNTIME.md:3,28` : « pas encore appelé par le scheduler live de l'application » alors que `src/ui5.js:49,77` crée `I5.runtime` et appelle `processEvents`, et `src/ui7-dual-acid.js:93` appelle `manager.current.processTick` (via `instrument-factory.js` → `runtime.processTrackTick`).
  - `src/v3/ghi-adapter.js:5` : « Voir docs/28 » ; `docs/28-GHI-HIGTS.md` absent du workbench (`Test-Path` faux) ; seul `references/higts-dev1/docs-28-GHI-HIGTS.md` existe (archive).
  - `docs/20-V3-DEVELOPPEMENT.md:36` : présente l'export compatible V2 sans mentionner la perte de DNA/MIDI/GHI ; présente le refus `v:3` comme protection suffisante sans mentionner les formes `v:2` dormantes.
  - `src/v3/compose.js:2` et `src/ui4.js:37` : invariants faux (pureté de `compose`, `evoBar` pure).
  - Aucune documentation du workbench ne décrit Dual Acid (`ui7-dual-acid.js`, `test-browser-dual-acid.js`) ni ses limites MIDI/GHI/évolution.
  - `docs/26-V3-DEV3-SON-INSTRUMENT-SKINS.md` n'est pas `docs/26-SYNTHES-AMELIORES.md` attendu par `tests/audit/contre-audit-higts.js:35`.
- **Conséquence :** un relecteur ou un mainteneur qui se fie aux statuts prend une décision sur des faits faux ; la revendication « persistance implémentée » n'est pas étayée par une CI verte ; les limites musicales de Dual Acid sont invisibles.
- **Correction recommandée :** mettre à jour les statuts après correction du code ; corriger ou retirer les références `docs/28` ; ajouter un document Dual Acid (périmètre, limites, source de vérité) ; aligner `docs/20` sur le contrat d'export retenu ; supprimer les commentaires-garanties faux.
- **Classement :** `OBSERVÉ` — défaut confirmé, P1 (documentaire à impact contractuel).

### Défauts P2 — détail condensé

- **P2-01 `migrate` force `v=2` sur état V3.** `engine.js:56-60` (`if (S.v !== 2) S.v = 2` et complétion de champs) ; `migrate` sur projet `genVersion=3` donne `{v:2, genVersion:3, dna conservé}` (sonde 2) ; `toProject` ré-émet `v:3` (sonde 2 : `toProjectV:3`). Pas de perte immédiate mais `S.v` ment ; tout code testant `S.v` (ou un ancien chemin) se trompe. `TESTÉ`.
- **P2-02 Absence de PlaybackState.** Aucun module d'état de lecture sérialisable ; `playState` renvoie `{P,B}` éphémère (`engine.js:275`) ; `v4Seek` rejoue `evoBar` depuis la mesure 1 (`ui4.js:39`) ; seul le replay depuis 0 est cohérent tant que `S` ne change pas ; pas de test seek arrière/boucle/reprise avec `evo.ret>0`. `OBSERVÉ` ; divergence live/export après changement `root`/`seed`/`mute` : `TESTÉ` (mesure en cours, `[false,true,true,true]`). Recoupe PR #64 §3.
- **P2-03 Perte de mises à jour runtime Dual Acid quand `!ready`.** `ui7:199-217` (`v3DualFlushPending`) : batch vidé avant le test `ready`. Sonde navigateur : `runtimeBefore:0.68, pendingBefore:1, runtimeAfter:0.68, storedInS:0.55, pendingAfter:0` — le document est modifié, le moteur reste sur l'ancienne valeur, aucune erreur. `TESTÉ` (Chromium).
- **P2-04 Identifiants Dual Acid non déterministes.** `ui7:167-194` (`const stamp = Date.now().toString(36)` → `acid-A-<stamp>`, `acid-B-<stamp>`, `track-<instanceId>`). Sonde navigateur avec `Date.now` figé : `count:4, unique:2` ; `GTS3.toProject` et `canonicalProjectJSON` lèvent `trackId dupliqué : track-acid-A-loyw3v28` ; `sanitizeProject` rejette (ma sonde minimale a rencontré auparavant `champ « scale » : gamme inconnue`, l'erreur d'unicité n'étant pas atteinte dans cette construction). `TESTÉ` (Chromium).
- **P2-05 Retry d'hydratation à chaque tick.** `ui7:78` (`if (V3DUAL.dirty || !V3DUAL.ready) v3DualHydrate();`) : un échec laisse `dirty=true` ; reconstruction/disposition répétées à chaque tick. Aucun benchmark ; recoupe plc-review §2.5. `OBSERVÉ` / coût `NON DÉMONTRÉ`.
- **P2-06 GHI : `compare` aveugle à l'évolution, singleton, cache global.** `ghi-filter.js:86-92` (`rawTick(S,null,null,tk)` → `tickEvents` avec `P=null`, donc jamais `evoBar`) ; sonde 1 : même résultat ON avec et sans évolution (84 mélodiques, 45 changées, 53.6 %) ; `ghi-core.js:59-64` : `MEMO` global (`Map`, vidé au-delà de 24 entrées) partagé par `GTS3.GHI.context` ; `ghi-adapter.js:9-11` : `GTS3.onFault` réassigné sans chaînage. `TESTÉ` / `OBSERVÉ`.
- **P2-07 Double route audio+MIDI.** `instrument-registry.js:72-76` (`dispatch` appelle `dispatchAudio` puis `dispatchMidi`). Sonde 2 : `audio:1, midi:1, routed:[true,true]`. Non utilisé par la factory (audio seul), mais contrat non spécifié. `TESTÉ`.
- **P2-08 `removePort` sans panic.** `midi3.js:21` : `SendQueue.prototype.removePort = function (name) { this.ports.delete(name); this.q = this.q.filter(m => m.port !== name); };` — ni `allNotesOff`, ni purge du ledger ; `ui4.js` (détection de disparition) appelle `removePort` sans panic préalable d'après PR #69 §1. Conséquence : note tenue côté appareil possible. Matériel non testé. `OBSERVÉ` ; recoupe PR #69 et PR #64 §8.
- **P2-09 MIDI/CC sans cible V3.** `midi3.js:87` : `if (o.routes && … ) Object.keys(o.routes).forEach(id => { if (V.trackIds().includes(id)) … })` sinon note « MIDI : route « id » ignorée. » ; `cc.js:29` : cible hors `V.trackIds()` → note « CC « id » : piste inconnue, remplacée par ACID. » et `target.id='acid'`. `serialize.js:11` : `toProject` appelle `sanitizeConf(S.v3midi, [])` → ces notes sont jetées à la sauvegarde. Sonde 2 `v3MidiTargets` : `routes:['acid']`, `ccTarget:{type:'track',id:'acid'}`. `TESTÉ`.
- **P2-10 Outil d'audit livré cassé / licence.** `tests/audit/contre-audit-higts.js` exécuté depuis la racine du workbench : A1–A9 `CONFORME`, A10 `ÉCART` (archive dev1 : « Robin Schmidt » cité, texte de permission MIT absent ; `git show` confirme `permissionText=False, robin=True`), puis `ENOENT … docs/26-SYNTHES-AMELIORES.md` (ligne 35), rc=1 ; A11/A12 non exécutés. `docs/08-DEPENDANCES-LICENCES.md:23` : « Aucune licence n'a été choisie. » `TESTÉ` / `OBSERVÉ`.
- **P2-11 Preuve partielle.** Pas de run unique complet local (`tests/run-all.sh` requiert bash, `/tmp`, `python3`, `cmp`, `grep`). Dans `run-all.sh`, seules **2** suites navigateur (`test-browser`, `test-browser-v2`, fonction `smoke`) sont validées par la ligne « erreurs JS : aucune » **et** le code de sortie ; les **10** autres (dont `b2`) ne le sont que par `rc=0`. Dans mes exécutions, la ligne « erreurs JS : aucune » est confirmée pour 7 suites (`test-browser`, `test-browser-v2`, `v3-browser`, `v3-browser-midi`, `drum-routing`, `c-harness`, `higts-browser`), les 5 restantes (`test-browser-b4`, `test-browser-b3`, `test-browser-synth`, `test-browser-dual-acid`, `test-browser-dev3`) n'étant validées que par `rc=0`. Workflow CI : Playwright installé sans version figée (`npm install playwright` puis `npx playwright install`), `actions/checkout@v7`/`setup-node@v7`/`setup-python@v7` non épinglés par SHA, `cancel-in-progress:true`, `paths` limités à `workbench/higts-dev4/**`, `build.js`, `tests/**` (une modification de doc ne déclenche pas la CI runtime ; le workflow lui-même est inclus par un motif `paths`), `push` limité à 3 branches, `main` ne contient pas `workbench/higts-dev4` (donc la CI `pull_request` sur `main` ne peut pas s'exécuter sur ce workdir). `TESTÉ` / `OBSERVÉ` ; recoupe PR #65 §4.
- **P2-12 `exportV2` laisse fuiter les clés V3 inconnues.** `serialize.js:50` (liste fermée de 7 `delete`) ; sonde 3 : `v3drums` reste dans le fichier `v:2` (`exportV2HasV3drums:true`) puis `sanitizeProject` le supprime sans note. `TESTÉ`.
- **P2-13 Générateurs TrackModel déclaratifs.** `track-model.js:8` (`GENERATORS` = 6 valeurs), `:114-138` (`eventsForTracks` ne lit que `pattern.steps`, ignore `generator`, `midi.enabled`, `solo`). Sonde 1 : 0 événement pour les 6 générateurs avec `steps:[]` ; 1 événement émis avec `midi.enabled:false`. `TESTÉ` ; recoupe PR #64 §5.
- **P2-14 DrumKits sans persistance.** Modules `drum-voices-808.js`, `drum-engine-808.js`, `drum-kit-factory.js`, `drum-track-channel.js` présents et testés (tests passent) ; aucune clé `v3drums`/`v3drumkits` dans `serialize.js` ; `InstanceModel.ENGINES` = `gts-synth` (`family:'synth'`, `role:'acid'`) uniquement ; `bind` rejette tout rôle autre que `acid` (sonde 1 : rôle `kick` rejeté ; piste orpheline conservée non instanciée) ; `TrackModel.sanitize` accepte `family:'drum'` pour kick/clap/hat/perc mais aucune instance batterie ne peut être liée. `OBSERVÉ` / `TESTÉ` (partiel).

---

## 5. Architecture V2 / V3, sérialisation et contrats de données

### 5.1 Vue d'ensemble

- **V2.2 en place, non modifié.** `src/engine.js`, `src/styles.js`, `src/audio.js`, `standalone-shim.js` sont identiques à la V2.2 (SHA-256 vérifiés par `tests/v3/test-v2-intact.js`, qui passe sur l'extraction LF ; auparavant en échec sur les copies CRLF — artefact de copie). `ui1.js`/`ui2.js` ne contiennent que des lignes balisées V3. `TESTÉ`
- **V3 = espace de noms `GTS3` dans le même scope global**, concaténé par `build.js` :
  - bundle **portable** `dist/gts3-engine.js` = `engine.js` + `styles.js` + `V3_CORE` (25 fichiers, **sans** `synth3.js` ni `ghi-adapter.js`) ; `sha256 01d24453acab8ab0efd22f19f17ea6fba257fbde6dcf9d6c1c9dce0f075bf7d7`.
  - **application** `index.html` = bundle app (`V3_CORE` + `ghi-adapter.js`) + `audio.js`, `ui1.js`, `ui3.js`, `ui4.js`, `synth3.js`, `ui5.js`, `ui6.js`, `ui6-bootstrap.js`, `ui7-dual-acid.js`, `ui2.js` ; `sha256 135c356aeee74db7493487663cc68993ac617a8c4a31d7010a55892ced7e8a18`.
  - build déterministe (deux builds successifs identiques) ; `build.js` rc=0 sur `pr63-lf` et `dab77a1-lf`. `TESTÉ`
- **Couplage V3 → V2.** `src/v3/core3.js` expose `GTS3.v2` qui délègue à `genTrack`, `trackRng`, `rng`, `h32`, `sanitizeState`, `tickEvents`, `cycleSteps`, styles. `compose.js:28` appelle `V.genTrack` pour les rôles hors grammaire (perc, acid, lead dans Hardtek ; tous en mode V3 avec un style différent). Le test `tests/v3/test-portabilite.js` (P2) injecte `GTS3.v2` du premier contexte dans la VM isolée : il démontre l'absence d'accès direct aux globals V2 hors adaptateur, **pas** l'indépendance musicale (recoupe PR #64 §2). `OBSERVÉ`
- **Modes de l'application.** `S.genVersion === 3` ⇒ chemins V3 (`GTS3.run`, `GTS3.compose`) ; sinon V2 (`generateAll`). `ui3.js:12-33` : `v3Gen` (mode `one`), `v3All`, `v3Toggle`, `v3Compose` (`pushUndo` puis `GTS3.run`), `v3Compare` (A : V2 `generateAll` sur copie ; B : `GTS3.run` ; `morphTo`). `ui5.js` : takeover audio GTS Synth (`I5.runtime.processEvents`) pour les 6 rôles V2 ; `ui7-dual-acid.js` : takeover des seules instances V3 `acid` (modèle 1:1, moteur `gts-synth`). `OBSERVÉ`

### 5.2 Flux de sérialisation (état réel)

| Fonction | Fichier:lignes | Rôle | Comportement vis-à-vis des données V3 |
|---|---|---|---|
| `toProject(S)` | `serialize.js:9-37` | Project State → document | copie profonde ; `genVersion===3` → `v:3, genVersion:3, dna, v3` ; sinon si `dna`/`v3midi`/`v3ghi`/`v3tracks`/`v3instances` → `genVersion:2` + `dna`, **`v` reste 2** ; conserve les clés inconnues ; lève sur pistes/instances invalides ; passe `[]` aux notes de `midi.sanitizeConf` |
| `canonicalProjectJSON(S)` | `serialize.js:40-47` | canon d'autosave/export | `stable(toProject(S))` ; utilisé par `changed()` → `localStorage['pgl1']` (`ui1.js:14`) |
| `exportV2(S)` | `serialize.js:48-57` | export compatible V2 | refuse si `v3tracks`/`v3instances` non vides ; sinon `delete` liste fermée (7 clés) + `v=2` ; sans note/rapport ; laisse les clés inconnues |
| `sanitizeProject(o)` | `serialize.js:59-119` | lecture fichier/stockage | `wantsV3 = o.v===3 \|\| o.genVersion===3` ; refuse `v>3`, `genVersion∉{2,3}` ; conserve `dna/v3midi/v3ghi/v3tracks/v3instances` en mode V2 dormant ; branche V3 force `genVersion=3,isV3=true`, ajoute une note si DNA absent ; supprime les clés inconnues sans note |
| `sanitizeState(o)` | `engine.js:71-150` | lecture V2.2 | exige `v∈{1,2}` ; reconstruit par whitelist ; **aucune** clé V3 ; aucune note de perte |
| `migrate(S)` | `engine.js:56-60` | adoption UI | force `v=2`, complète les champs manquants ; ne supprime pas `genVersion/dna/v3*` |
| `TrackModel.sanitize` | `track-model.js:33-112` | pistes V3 | bornes, ids uniques, rôles ; clés inconnues supprimées sans note ; générateur inconnu → `manual` |
| `InstanceModel.sanitize` / `bind` | `instance-model.js:20-141` | instances V3 / liaison | clés inconnues rejetées ; params inconnus rejetés **si schéma** ; sinon acceptés + note ; liaison 1:1 `instrumentId↔instanceId`, rôle `acid` seulement |
| `midi.sanitizeConf` / `cc.sanitizeMaps` | `midi3.js:60-104`, `cc.js:21-39` | config MIDI/CC | routes/CC limitées aux ids de pistes V2 ; clés inconnues supprimées sans note |

**Constats de synthèse (tous `TESTÉ`) :**
- Round-trip V3 natif stable avec `v3tracks` + `v3instances` + `synth3.js` chargé : `ok:true, isV3:true, canonicalStable:true` ; note `piste track-acid-A : instrument.engineId absent, l'instance acid-A fait foi.` (sonde 2).
- Round-trip **sans** `synth3.js` : `ok:true, canonicalStable:true` avec note `validation moteur differee` (sonde 1) — même projet accepté dans un environnement, rejeté dans l'autre (P1-04).
- Aucun mécanisme ne bloque l'écriture d'un fichier `v:2` contenant des données V3, et aucun ne bloque sa lecture amputante par un V2.2 (P0-03).

### 5.3 Données inconnues / futures

| Niveau | `toProject` (écriture) | `sanitizeProject` (lecture) | `sanitizeState` V2.2 | Politique souhaitable (recommandation) |
|---|---|---|---|---|
| Haut niveau (`futureTop`) | conservé | supprimé, sans note | supprimé, sans note | préserver ou refuser avec note |
| `v3future` | conservé | supprimé, sans note | n/a | idem |
| `evo.futureEvo` | conservé | supprimé, sans note | supprimé, sans note | préserver en natif |
| `tracks[0].futureTrack` | conservé | supprimé, sans note | supprimé, sans note | préserver en natif |
| `v3tracks[0].futureTrack` | conservé | supprimé, sans note | n/a | idem |
| `v3instances[0].future` | levée (`cle inconnue … aucune suppression silencieuse`) | rejet | n/a | cohérent : aligner les autres niveaux |
| `v3midi.future*` | conservé | supprimé, sans note | n/a | préserver/refuser avec note |
| `v3drums` (inconnue du schéma) | conservé | supprimé, sans note | n/a ; fichier `v:3` refusé | budgéter un schéma DrumKits versionné (N-10 PR #62) |

### 5.4 Instances, générateurs, registre — état exact

- **`InstanceModel`** : définitions `ENGINES = { 'gts-synth': {family:'synth', role:'acid', schema:'GTS3.synth'} }` seulement ; `MAX_INSTANCES = 64` ; `bind()` 1:1 strict, rôle `acid` uniquement, `instrument.params` ignorés avec note, `instrument.engineId` incohérent rejeté, gain clampé 0..4, instances non liées conservées mais non instanciées. `OBSERVÉ` / `TESTÉ`
- **`InstrumentRegistry`** : `register` (clé `instrumentId`, `trackId`, `roles`, `audio`, `midi`, `enabled` défaut `true`, `owned`) ; `match` exige `roleId = event.roleId || event.id` égal à un rôle enregistré, rôle non désactivé, `trackId` égal, `instrumentId` égal ; `dispatch` audio **et** midi ; `setEnabled(false)` déclenche un panic ; `unregisterDetailed`/`disposeDetailed` traçables ; `dispatch` non trouvé → raison (`disabled`, `track-mismatch`, `role-mismatch`, `unregistered`). `OBSERVÉ`
- **`TrackModel`** : 9 rôles, 6 générateurs déclarés, 4 familles ; `eventsForTracks` = lecteur de `pattern.steps` (probabilité `hash01('v3track:'+trackId,tick,seed)`, ratchet, offset, vélocité/note) ; ignore `enabled` de l'instrument, `generator.*`, `midi.*`, `solo` ; `compile`/`eventsAtTick`/`assert`. `OBSERVÉ` / `TESTÉ`
- **`InstrumentRuntime`** : `processEvents` = `eventIdentity.normalize` → `pipeline.process` → `assert` → `registry.dispatch` (offset × `stepDuration`) + `onUnrouted` ; `processTick` lit `GTS3.v2.rawTickEvents` ; `processTrackTick` lit `TrackModel` ; **aucun filtre GHI** dans le pipeline créé par `ui5.js:49`. `OBSERVÉ` / `TESTÉ`
- **`InstrumentFactory`** : `create` (engine + `setParam` + gain/mute + register) ; `verify` ; `setGain`/`setMute`/`setParam` ; `disposeInstanceDetailed`/`disposeDetailed` (rapports `{ok,pending,errors}`) ; `compileTracks` (force `mixer.mute:false`) ; **`prepare`/`publish`/`abort`/`retireRuntime`/`retryCleanup`** (staging atomique, conflit de génération par compteur, retrait post-commit) — présents dans la PR #63 (ils n'existaient pas dans la base `cd9c918` auditée par plc-review). `OBSERVÉ` / `TESTÉ` (tests `test-acid-staging.js`, `test-acid-disposal.js`, `test-instrument-disposal.js` passent)
- **`createAcidRuntimeManager`** : `prepare` construit une factory temporaire sans toucher `current` ; `publish` bascule `current` de façon synchrone et retourne `previousRuntime` ; `hydrate` = `prepare` + `publish` + `retireRuntime` immédiat. `ui7:34` appelle `hydrate` et **ignore `cleanup.pending`**. `OBSERVÉ`

### 5.5 DrumKits

- Les factories Drum (`drum-kit-factory.js`, `drum-track-channel.js`, `drum-engine-808.js`, `drum-voices-808.js`) existent, sont testées (tests unitaires et navigateur `test-browser-drum-routing.js` : 24 réussites / 0 échec) et restent cantonnées au runtime.
- **Aucune persistance DrumKit** dans `serialize.js` (`v3drums` n'est pas une clé du schéma) ; `InstanceModel` ne connaît que `gts-synth`/`acid` ; `TrackModel` accepte `family:'drum'` mais `bind` rejette les rôles `kick/clap/hat/perc`. Un projet V3 ne peut donc pas décrire une batterie persistée ni la relier à une instance ; `exportV2` refuse désormais un projet dont `v3tracks` est non vide (ce qui couvre le cas D-01 de PR #62) mais supprime sans note `v3drums` à la relecture. `OBSERVÉ` / `TESTÉ`
- C'est cohérent avec « pas encore de génération multi-instances live » (`docs/V3-TRACK-INSTANCE-MODEL.md:3`) mais en tension avec la présence des factories Drum dans le bundle V3 et avec les PR empilées #50–#60.

---

## 6. Risques architecturaux (livrable 3)

| ID | Risque | Preuve / mécanisme | Impact | Atténuation recommandée |
|---|---|---|---|---|
| R-01 | **Double source de vérité des pistes/notes** (`S.tracks` V2 vs `S.v3tracks`/`v3instances`) sans contrat de réconciliation | `ui7:143-165` (snapshot), `ui7:84` + `ui5:77` + `ui7:93` (deux chemins), sonde navigateur (115/128 ticks différents) | Ce qui est entendu ≠ MIDI/exporté ; éditions perdues ; évolution/GHI inaudibles ou incohérents | Un seul propriétaire par rôle ; adapter explicite ; test d'égalité audio↔MIDI↔export |
| R-02 | **V3 est une couche sur V2, pas un CORE autonome** | `build.js` inclut `engine.js`/`styles.js` ; `core3.js` adaptateur `GTS3.v2` ; `compose.js:28` ; `test-portabilite.js` injecte `GTS3.v2` | Toute extraction/réutilisation du CORE embarque V2 ; une modification V2 change la musique V3 ; promesse de portabilité surévaluée | Définir la frontière (contrats CORE), déplacer les générateurs V2 utilisés dans V3 ou les geler, tests d'équivalence dédiés |
| R-03 | **Persistance sans versionnement ni compatibilité ascendante** | P0-02, P0-03, P1-07 ; formes `v:2` + données V3 ; listes fermées ; suppressions muettes | Perte silencieuse de données à chaque évolution de schéma ; corruption par autosave | Contrat §2.3 ; `v:3`+`requires` ; politique clés inconnues ; tests de relecture croisée V2.2/V3 |
| R-04 | **État de lecture non sérialisable et évolution mutante** | `engine.js:275-305` ; P1-05 ; `ui4.js:37-39` | Seek/boucle/reprise/rendu offline/export non équivalents ; bugs `ret/bars` ; non-idempotence | Spécifier `PlaybackState` (replay/checkpoints/précomposition) ; rendre `evoBar` total/idempotent ; tests de référence |
| R-05 | **Capacités déclarées mais partiellement inertes** (mixer, 6 générateurs, DrumKits, MIDI V3) | `track-model.js:8,114-138` ; `factory:360-371` ; `instance-model.js:11` ; P1-06, P2-13, P2-14 | Surinterprétation produit ; réglages persistés sans effet ; dette de contrat | Renommer/documenter comme lecteur de patterns ; implémenter ou retirer les champs ; tests de comportement |
| R-06 | **Contrat dépendant de l'hôte** (bundle vs app : schéma params, GHI singleton) | P1-04 ; `build.js:23,48-50` ; `serialize.js:8` | Projets acceptés/rejetés selon le moteur ; duplication de règles | Embarquer le schéma pur ou fail-closed ; matrice de tests bundle/app |
| R-07 | **Sémantiques d'événements à deux vitesses** (GHI uniquement sur `tickEvents`) | `ghi-adapter.js:10` ; `runtime.processEvents` sans filtre ; P1-03 | Filtre harmonique inaudible sur instances, audible en MIDI/export | Pipeline de filtres partagé ou interdiction explicite |
| R-08 | **Agrégat Git non convergé** | 61 commits, 32 fichiers, `main…PR #63` = 24/262, `merge-base 3ee11313`, cible `feat/drum-engine-808-core-2026-12-25` | Revue impossible, conflits, régressions non traçables, « mergeable » confondu avec validé | Scinder / rebaser ; une PR par contrat ; converger `main` (Gate 0–4, PR #66) |
| R-09 | **Preuve de test surévaluée** | test de pureté faux négatif ; 5 suites navigateur sans contrôle `erreurs JS` ; test Dual Acid sans comparaison de notes ; `contre-audit-higts.js` cassé ; `run-all.sh` POSIX | Faux verts, fausses garanties ; régressions futures invisibles | Tests orientés propriétés/invariants ; mutants ; CI reproductible et unique |
| R-10 | **Chargement de projet non transactionnel côté UI** | `ui2.js:7-12` (`adoptState` → `S = migrate(next)` → `changed()`), `ui7:122-141` (wrappers installés en `setTimeout(0)` ; hydratation après `adoptState` ; `dirty=true` en cas d'échec) ; plc-review §2.3–2.6 | Autosave du nouveau document avant succès de l'hydratation ; ancien runtime orphelin ; retry par tick ; Incohérence possible si l'utilisateur agit avant l'installation des wrappers (dirty initial vrai) | Implémenter PLC-1 (coordinateur, staging, commit, ledger) ; tests d'échec d'hydratation |
| R-11 | **GHI : état global et diagnostic faux** | `ghi-core.js:59-64` (`MEMO` global) ; `ghi-adapter.js:9-11` (`onFault` écrasé) ; `ghi-filter.js:86-92` (`compare` sans évolution) ; P2-06 | Cache partagé, erreurs masquées, panneau « Comparer » trompeur | `createContext()` par projet ; chaîner `onFault` ; `compare` avec `playState`/`renderEvents` |
| R-12 | **Licence et distribution** | `docs/08:23` « aucune licence choisie » ; archive dev1 sans texte MIT complet ; `docs/28` absent ; licence absente du dépôt | Risque juridique à la diffusion ; confusion sur les obligations | Décision Nano (N-09) ; ajouter `LICENSE` et avis tiers dans chaque distribution |

---

## 7. Pérennité des capacités (état dans la PR #63)

| Capacité | État observé dans la PR #63 | Preuve | Risque / verdict |
|---|---|---|---|
| **V2 (moteur, styles, audio, shim)** | Inchangé octet pour octet vs V2.2 | `test-v2-intact.js` OK sur LF ; hashes ; golden/B1/B4/B2-unit/test-engine/test-v2/test-v21/test-golden OK | **Préservé** — garder le manifeste comme verrou |
| **Export MIDI V2** | Inchangé ; exemple `examples/01-acid-tekno-seed303/export.zip` validé | `validate-midi.py` rc=0 (4-perc 32 notes, 5-acid 84, 6-lead 9, 0-toutes 7 pistes, durées 11520 identiques) ; `exportFiles` OK | **Préservé** (portée : exemple V2, 4 styles non rejoués hors run-all.sh) |
| **Architecture V3 (DNA, grammaire Hardtek, relations, compose)** | Présente, utilisée par l'UI V3 | `test-v3-unit.js`, `test-v3-musical.js`, `test-v3-audit.js`, `test-v3-compat.js` OK | **Menacée** par P1-01/P1-02 (pureté, atomicité, `core`) |
| **Styles multiples** | 4 styles V2 (`acid`, `hardtek`, `core`, `tribe`) ; 1 grammaire V3 (`hardtek`) ; les autres rôles V3 retombent sur `genTrack` V2 | `styles.js`, `grammars.js`, `dna.js` | **Préservé** ; V3 dépend de V2 pour perc/acid/lead |
| **Évolution** | Présente en V2 ; réglages `bars/amt/ret/layers/evoEvery` | P1-05 ; sonde 2 | **Fragile** : `ret` multiple de `bars` inactif ; non idempotente ; pas de PlaybackState |
| **PlaybackState** | **Absent** — `{P,B}` éphémère non sérialisable | `engine.js:275-305` ; `ui4.js:37-39` ; PR #64 §3 | **Manquant** — contrat à définir (N-06) |
| **GHI** | Noyau + filtre + config + adaptateur ; A1–A9 conformes | `test-ghi.js`, `test-ghi-contract.js`, `test-ghi-portable-context.js`, `test-browser-higts.js` OK ; contre-audit A1–A9 CONFORME, A10 ÉCART | **Préservé mais limité** : singleton, `compare` aveugle à l'évolution, non appliqué aux instances, `docs/28` absent |
| **Générateurs V3 (6 types)** | Déclaratifs : seul `manual`/`pattern.steps` émet | P2-13 ; sonde 1 | **Non démontré** — à renommer/documenter ou implémenter |
| **Instruments multiples / instances** | 1 définition (`gts-synth`), rôle `acid`, liaison 1:1, max 64 instances, 2 en Dual Acid ; pas de partage multi-rôles | `instance-model.js` ; `test-instance-model.js` (échoue sur `exportV2`), `test-dual-acid-runtime.js` OK | **Prototype** — ne pas présenter comme générique |
| **DrumKits** | Factories runtime + tests OK ; **aucune persistance**, pas de liaison Track/Instance | P2-14 ; sonde 1 (`bind` rejette `kick`) | **Partiel** — décisions PR #62 N-01..N-18 en attente ; PERSIST non commencé |
| **Mixer dynamique** | Champs `gain/pan/mute/solo/groupId/sends` persistés ; seuls gain/mute partiellement appliqués (mute non propagé, `compileTracks` force `mute:false`, solo/pan/sends inertes) | P1-06 ; sonde 2 | **Non démontré** — risque de surinterprétation |
| **MIDI (V2/V3)** | V2 : file, maître/esclave, CC, 88 assertions historiques OK ; V3 : transport simulé, file, CC, MIDI export simulé ; `removePort` sans panic ; **pas de route MIDI/CC par piste V3** | `test-v3-transport.js`, `test-v3-midi-limites.js`, `test-v3-cc.js`, `test-browser-midi.js` OK ; P1-03/P2-08/P2-09 | **Partiel** — aucune validation matérielle ; cycle de vie des notes à corriger |
| **DSP natifs / synthèse** | `synth3.js` (GTS Synth, 100 % Web Audio, sans échantillon) : rendu OfflineAudioContext testé | `test-browser-synth.js` rc=0 ; `test-instrument-runtime.js` OK | **Simulé** — qualité sonore, latence, CPU, stabilité longue non mesurées ; **aucun DSP natif/plugin** |
| **Standalone** | `index.html` autonome `file://`, build déterministe, shim inchangé | tests navigateur rc=0 ; hashes | **Préservé** — headless Chromium uniquement ; pas de test Safari/Firefox/iOS |
| **Plugin natif (VST3/AU/standalone produit)** | Hors PR #63 ; aucun socle natif | étude précédente | **Non démontré** — ne pas confondre avec le standalone HTML |

---

## 8. Tests manquants (livrable 4)

Classés par priorité ; chaque test vise un défaut ou un contrat du présent rapport.

| ID | Test manquant | Ce qu'il doit démontrer | Priorité |
|---|---|---|---|
| T-01 | Export V2 **strict** : refus si `genVersion=3`, `dna`, `v3ghi`, `v3midi`, `v3tracks`, `v3instances`, clé inconnue ; sortie V2 pure relue par `tests/ref-v21/engine.js` + `sanitizeState` sans note ; `steps` identiques | Contrat §2.3 (1) ; P0-02 | **P0** |
| T-02 | Export V2 **destructif** : `confirm` requis ; `report.dropped` énumère exactement les pertes ; aucune clé résiduelle ; UI affiche le rapport | Contrat §2.3 (2) | **P0** |
| T-03 | Relecture croisée V2.2 : `sanitizeState` sur toutes les formes sérialisées par HI-GTS (natif V3, dormant, mixte `v:2+genVersion:3`) ⇒ refus explicite ou préservation, **jamais** acceptation avec perte | Contrat §2.3 (3) ; P0-03 | **P0** |
| T-04 | `compose` pure avec sentinelle (`t.core` arbitraire, champ supplémentaire, piste non-grammaire) : deep-equal `S` avant/après succès **et** après exception | P1-01 | **P1** |
| T-05 | `GTS3.run` atomique : rôle inconnu, mode invalide, grammaire absente, sel explicite ⇒ deep-equal `S` avant/après | P1-02 | **P1** |
| T-06 | `applyCompose` conserve le noyau `t.core` des pistes non-grammaire (ou contrat décidé) ; non-régression `mutateTrack` après composition | P1-01 | **P1** |
| T-07 | Évolution : combinaisons `bars`/`ret` (4/4, 8/8, 2/4…), `evoEvery`, `layers` ; double appel `tickEvents` au même tick ; `renderEvents` vs `tickEvents` ; `v4Seek` avant/arrière, boucle, reprise ; changement `root`/`seed`/`mute` en cours de lecture documenté | P1-05, P2-02 | **P1** |
| T-08 | Dual Acid cohérence : espion sur `engine.trigger` des 2 instances vs `midiSend` vs `renderEvents(S,N,true)` vs export SMF, avec GHI ON/OFF et évolution ON/OFF, après édition de `S.tracks.acid` ; `v3tracks[].midi.enabled=false` respecté ; route MIDI/CC par piste V3 | P1-03 | **P1** |
| T-09 | Clés inconnues/futures à tous les niveaux (`S`, `evo`, `tracks[]`, `v3tracks[]`, `v3instances[]`, `v3midi`) : politique unique testée (note/refus/préservation) et round-trip | P1-07 | **P1** |
| T-10 | Mixer/registre : `create({mute:true})` ⇒ `registry.enabled=false` et zéro trigger ; `hydrate` avec piste `mixer.mute:true`/`solo` ; `compileTracks` respecte mute ; pan/sends/groupId (ou retrait) | P1-06 | **P1** |
| T-11 | Bundle portable vs app : même verdict d'acceptation/refus d'un projet avec paramètres d'instance (inconnu, hors bornes) ; note ou refus | P1-04 | **P1** |
| T-12 | Migration : `migrate` sur V3 ; cohérence `S.v` / `toProject` ; `sanitizeProject` vs `sanitizeState` sur chaque forme | P2-01 | P2 |
| T-13 | Dual Acid : collision d'IDs (`Date.now` figé), unicité après création, déterminisme des IDs ; `v3DualUpdate`/`flush` pendant `!ready` ⇒ pas de perte silencieuse (appliquer ou refuser visiblement) ; échec d'hydratation ⇒ pas de retry par tick | P2-03, P2-04, P2-05 | P2 |
| T-14 | Cleanup : `hydrate` avec `cleanup.status:'pending'` ⇒ visible dans l'UI/le retour ; `disposeDetailed` en échec ⇒ `retryCleanup` testé ; coordinateur PLC (import/undo/redo/restauration) en échec d'hydratation | R-10 ; plc-review §2 | P2 (P1 avant PLC) |
| T-15 | GHI : `compare` avec évolution active ; `createContext` par projet (pas de `MEMO` partagé) ; `onFault` chaîné ; GHI sur instances (ou interdiction testée) | P2-06, P1-03 | P2 |
| T-16 | Navigateur : vérifier explicitement la ligne « erreurs JS : aucune » pour `test-browser-b4`, `b3`, `v3-browser-synth`, `v3-browser-dual-acid`, `v3-browser-dev3` ; Playwright épinglé ; run unique complet | P2-11 | P2 |
| T-17 | Licence/avis : `LICENSE` choisi ; texte MIT Open303 dans l'archive/distribution ; `contre-audit-higts.js` réparé (chemin docs, cible workbench) ou retiré ; A11/A12 exécutés | P2-10 | P2 |
| T-18 | DrumKits : persistance `v3drums` (après décisions PR #62), liaison Track/Instance, round-trip, refus/notes sur définition inconnue | P2-14 | Après N-10/N-14 (PR #62) |
| T-19 | MIDI : `removePort` ⇒ panic/ledger ; tests sur ports factices puis matériel séparé | P2-08 | P2 / matériel |
| T-20 | Audio/qualité : L2 aliasing, latence, CPU, stabilité longue, écoute humaine — **hors automatisation** | PR #67 ; `docs/07`, `23` | Validation humaine/matérielle |

---

## 9. Recommandations (livrable 5)

1. **Trancher puis coder le contrat d'export en trois modes** (§2.3) et **écrire les tests T-01 à T-03 avant** de toucher à l'UI. Le bouton « Export compatible V2 » doit soit être strict (refus motivé), soit explicitement destructif avec rapport.
2. **Ne jamais écrire de `v:2` avec des données V3.** Émettre `v:3` dès que `genVersion=3` ou qu'une clé V3 existe ; ajouter `requires` ; faire refuser les formes dormantes par le V2.2 (test de référence croisé). Corriger `migrate` pour ne pas mentir sur `v`.
3. **Rendre `compose` réellement pure** (copie de piste pour `v2gen`, `genTrack` sans effet de bord) ou requalifier le contrat ; **préserver `t.core`** des pistes non-grammaire dans `applyCompose` ; **atomiciser `run`** ; ajouter les tests sentinelles.
4. **Corriger l'évolution** : ordre reset/mutation, idempotence de `evoBar`/`tickEvents`, `evo.ret` vs `evo.bars` ; documenter le comportement en cas de modification de `S` pendant la lecture ; spécifier `PlaybackState` (décision N-06) et corriger le commentaire `v4Seek`.
5. **Unifier la source de vérité Dual Acid** : `v3tracks` (ou synchronisation `S.tracks.acid` ← `v3tracks`) pour l'audio, le MIDI et l'export ; appliquer GHI (ou l'interdire) sur les instances ; router MIDI/CC par `trackId` V3 ; respecter `midi.enabled` ; tester l'égalité tick par tick.
6. **Propager le mute au registre** à la création ; respecter `mixer.mute`/`solo` dans `compileTracks`/`eventsForTracks` ; implémenter ou retirer `pan`/`sends`/`groupId` ; grader la politique audio+midi du registre.
7. **Définir une politique unique des clés inconnues** : préservation par défaut en sauvegarde native, refus ou note motivée pour les champs critiques ; appliquer à `sanitizeProject`, `sanitizeState`, `TrackModel`, `midi`, `cc` ; aligner sur `InstanceModel`.
8. **Uniformiser la validation des instances** : embarquer un schéma pur (`BYID`) dans le bundle portable ou fail-closed hors app ; tester les deux environnements.
9. **Réparer la preuve** : exécuter un run complet unique sur la CI et l'archiver ; épingler Playwright/Node/Python ; contrôler « erreurs JS : aucune » dans toutes les suites navigateur ; réparer ou retirer `tests/audit/contre-audit-higts.js` ; ajouter les tests T-04 à T-12.
10. **Séparer les chantiers** : sortir les modifications runtime et les corrections d'une PR d'audit ; créer des PR atomiques par contrat (export, pureté compose, évolution/PlaybackState, Dual Acid, mixer, PLC) sur une base convergée ; ne pas fusionner PR #63 en bloc.
11. **Mettre les docs au niveau** : statut réel de la persistance V3, runtime branché, `docs/28` corrigé/rétabli, doc Dual Acid, limites explicites (non-écoute, non-matériel, non-plugin).
12. **Licence** : décider (N-09), ajouter `LICENSE`, avis MIT Open303 dans toute distribution contenant du code dérivé, cesser de diffuser une archive sans avis complet.

---

## 10. Conditions nécessaires avant fusion (livrable 6)

**Bloquantes (P0) :**
- **C1 — CI verte sur le head exact.** Les 2 tests rouges sont réglés par la mise en œuvre du contrat d'export tranché (code + tests alignés), pas par un retour silencieux à l'ancien comportement. Un run CI complet et unique passe (`tests/run-all.sh`), log conservé.
- **C2 — Contrat d'export à trois modes** implémenté (strict par défaut, destructif explicite avec `report.dropped`, natif sans perte) avec tests T-01/T-02 et UI affichant les pertes ou le refus.
- **C3 — Protection des données V3 contre les lecteurs V2.2** : plus aucun fichier écrit par HI-GTS avec des données V3 ne porte `v:2` ; `sanitizeState` refuse ces formes ; test T-03 avec le moteur V2.2 de référence.
- **C4 — Politique clés inconnues/futures** unique, documentée et testée (T-09) ; aucune suppression sans note dans la sauvegarde native.

**Importantes (P1, à corriger ou à encadrer par une décision Nano écrite) :**
- **C5 — `compose` pure / `run` atomique / `t.core` préservé** (T-04 à T-06) ; ou décision N-05 explicite avec documentation et tests du comportement choisi.
- **C6 — Évolution et lecture** : corriger `ret`/`bars`, l'idempotence, le commentaire `v4Seek` ; décision N-06 sur `PlaybackState` et documentation des limites de seek/boucle/modification en cours de lecture (T-07).
- **C7 — Dual Acid** : décision N-07 et alignement audio/MIDI/export + GHI + `midi.enabled` + routes V3, ou retrait du takeover V3 tant que la cohérence n'est pas démontrée ; test T-08.
- **C8 — Mute/registre/mixer** corrigé à la création et à l'hydratation (T-10) ; `pan`/`sends`/`groupId`/`solo` implémentés ou retirés de la persistance/documentation.
- **C9 — Bundle portable** : validation des params identique à l'app ou contrat explicite (T-11).
- **C10 — Docs alignées** (statuts, `docs/28`, Dual Acid, limites, commentaires faux) ; `contre-audit-higts.js` réparé/retiré ; au moins une décision sur la licence (N-09).

**De gouvernance (à défaut de quoi la fusion reste impossible) :**
- **C11 — Convergence Git** : PR #63 n'est pas fusionnée en agrégat ; les 24 commits de retard sur `main` sont réconciliés ou la cible d'intégration est explicitement choisie (N-03) ; les commits runtime, tests, docs et audit sont séparés ou clairement justifiés.
- **C12 — Décisions Nano** N-01 à N-03 au minimum consignées dans `DECISIONS.md` avant fusion ; N-04 à N-12 planifiées.

---

## 11. Décisions nécessitant l'accord de Nano (livrable 7)

Ces décisions sont **produit / contrat**. L'auditeur formule une recommandation, mais ne peut pas les trancher à la place du propriétaire. Tant qu'elles ne sont pas écrites dans un document de décision (ex. `DECISIONS.md`), les défauts correspondants restent ouverts et la fusion reste bloquée par C12.

| ID | Décision | Options | Recommandation de l'auditeur | Défaut lié | Bloquant avant fusion ? |
|---|---|---|---|---|---|
| **N-01** | **Contrat d'export** | (a) `exportV2` strict par défaut (refus motivé si perte) + `exportV2Lossy({confirm:true})` avec rapport ; (b) uniquement strict ; (c) uniquement destructif avec rapport | **(a)** : trois opérations distinctes — export V2 strict, export V2 destructif explicite, sauvegarde native HI-GTS (§2.3) | P0-01, P0-02 | **Oui** |
| **N-02** | **Protection des données V3 contre les lecteurs V2.2** | (a) émettre `v:3` dès qu'une donnée V3 existe + `requires`/`minReader` → refus par V2.2 ; (b) ajouter au V2.2 un refus des `v:2` portant `genVersion`/`dna`/`v3*` (modifie le cœur V2.2) ; (c) accepter la perte (inacceptable au regard de la question d'audit) | **(a)**, complété par (b) si un fichier `v:2` mixte a déjà été diffusé ; le test C2 doit couvrir toutes les formes sérialisées | P0-03 | **Oui** |
| **N-03** | **Cible d'intégration et convergence Git** | (a) rebaser la PR #63 sur `main` et la scinder ; (b) laisser la cible `feat/drum-engine-808-core-2026-12-25` et fusionner en agrégat ; (c) convergence séparée (#66) puis PR atomiques par contrat | **(c)** : ne pas fusionner #63 en bloc ; conserver #63 comme brouillon d'audit + correctifs minimaux, transférer les contrats dans des PR dédiées sur une base convergée ; aucune baseline canonique n'est choisie ici (`main` = docs-led sans workbench, `dab77a1` = candidat CI verte) | R-08, C11 | **Oui** (au moins la décision) |
| **N-04** | **Politique des clés inconnues/futures** | (a) préservation en sauvegarde native + note ; (b) rejet avec note ; (c) suppression avec note | **(a)** en natif (le round-trip doit être conservatif), refus pour les champs critiques (version, moteur, schéma) ; appliquer la même règle à `sanitizeProject`, `sanitizeState`, `TrackModel`, `midi`, `cc` et aligner `InstanceModel` | P1-07, C4 | **Oui** (C4) |
| **N-05** | **Pureté de `compose`, rôle de `t.core`, atomicité de `run`** | (a) rendre `compose` pure (copie de piste) et préserver `t.core` des pistes non-grammaire dans `applyCompose` ; (b) requalifier le contrat (« compose normalise `t.core` ») et corriger le test | **(a)** ; l'atomicité de `run` n'est pas négociable quelle que soit l'option | P1-01, P1-02 | Non (P1) mais C5 |
| **N-06** | **Évolution, lecture, PlaybackState** | (a) spécifier `PlaybackState` sérialisable et rendre `evoBar`/`tickEvents` idempotents ; (b) limiter la promesse (pas de seek fiable, lecture seule sans modification en cours) et documenter ; (c) corriger seulement `ret`/`bars` | **(a)** à terme ; immédiatement corriger `ret`/`bars`, l'idempotence et le commentaire faux, et décider (b) explicitement en attendant | P1-05, P2-02 | Non (P1) mais C6 |
| **N-07** | **Dual Acid : source de vérité** | (a) `v3tracks` source unique pour audio, MIDI, export ; (b) synchroniser `S.tracks.acid` ← `v3tracks` à chaque tick ; (c) retirer le takeover V3 tant que la cohérence n'est pas démontrée ; GHI sur instances : oui / non | **(a)** ou **(c)** ; GHI doit être soit appliqué au pipeline V3, soit explicitement interdit sur les pistes revendiquées ; routes MIDI/CC par `trackId` V3 et respect de `midi.enabled` | P1-03, P2-09 | Non (P1) mais C7 |
| **N-08** | **Mixer dynamique : périmètre** | (a) implémenter `gain/mute/solo/pan/sends/groupId` ; (b) limiter le contrat à `gain`/`mute` et retirer le reste de la persistance/docs | **(b)** à court terme (retirer ce qui est inerte), puis (a) par étapes ; corriger d'abord la propagation du mute au registre | P1-06, P2-13 | Non (P1) mais C8 |
| **N-09** | **Licence du dépôt et avis tiers** | (a) choisir une licence et ajouter `LICENSE` + avis MIT Open303 dans chaque distribution ; (b) laisser « aucune licence choisie » et cesser de diffuser des archives | **(a)** ; la diffusion actuelle d'une archive sans texte de permission complet expose juridiquement | P2-10, R-12 | Non (P2) mais C10 ; décision recommandée avant toute diffusion |
| **N-10** | **DrumKits et persistance** | (a) reprendre les décisions PR #62 (N-01..N-18) et définir un schéma `v3drums` versionné + liaison Track/Instance batterie ; (b) geler DrumKits hors runtime sans persistance | **(a)** après convergence ; en attendant, documenter explicitement l'absence de persistance | P2-14 | Non ; **ne pas commencer PERSIST-1/2/3** avant décisions |
| **N-11** | **Bundle portable : validation des instances** | (a) embarquer un schéma de paramètres pur dans le bundle ; (b) fail-closed hors app ; (c) documenter que le bundle n'offre pas ce contrat | **(a)** ; à défaut **(b)** pour ne pas accepter un projet que l'app refusera | P1-04 | Non (P1) mais C9 |
| **N-12** | **Politique de preuve / CI** | (a) épingler Node/Python/Playwright/actions, run unique archivé, contrôle « erreurs JS : aucune » dans toutes les suites, script multiplateforme ; (b) statu quo | **(a)** ; ajouter un test d'égalité tick par tick audio↔MIDI↔export et des tests sentinelles (T-04 à T-12) | P2-11, R-09 | Non (P2) mais condition de crédibilité |

---

## 12. Confrontation des audits et sources (contradictoire)

Statuts employés : **CONFIRMÉ** (reproduit ou vérifié dans notre audit), **COMPLÉMENTAIRE** (apporte un angle non couvert ici, compatible), **CONTRADICTOIRE** (contredit nos observations ou les faits), **NON DÉMONTRÉ** (pas de preuve disponible), **À TESTER** (reproductible mais non exécuté ici).

### 12.1 Synthèse par source

| Source (réf.) | Constat examiné | Statut | Notre preuve / nuance |
|---|---|---|---|
| **PR #63 — audit « plugin readiness » embarqué (Grok)** | « Prevent lossy V2 export » | **CONTRADICTOIRE** | Le garde-fou ne couvre que `v3tracks`/`v3instances` ; `dna`/`v3ghi`/`v3midi` et les données V3 dormantes sont supprimés sans note (sondes 1–3) |
| PR #63 — audit embarqué | « Persistance V3 implémentée » (docs et tests) | **CONTRADICTOIRE** | 2 tests rouges (`test-track-model.js:80`, `test-instance-model.js:73-74`), CI run `51963392818` en échec |
| PR #63 — audit embarqué (`tests/audit/contre-audit-higts.js`) | A1–A9 conformes | **CONFIRMÉ** (partiel) | Exécuté : A1–A9 `CONFORME` |
| PR #63 — `contre-audit-higts.js` | A10 conformité licence ; A11/A12 | **CONTRADICTOIRE** / **NON DÉMONTRÉ** | A10 `ÉCART` sur l'archive dev1 (« Robin Schmidt » cité sans texte de permission complet) ; crash `ENOENT docs/26-SYNTHES-AMELIORES.md` avant A11/A12 (rc=1) : script non exécutable sur le workbench |
| **PR #64 — ChatGPT interim CORE boundaries (`1e5dbb8`)** | `compose` non pure / `run` non atomique (`S.gen` incrémenté avant échec) | **CONFIRMÉ** | Sonde 1 : `run({mode:'one',role:'inconnu'})` → `S.gen` 5→6 ; sonde 2 : `core` muté par `compose` seul |
| PR #64 | `tickEvents`/`evoBar` non idempotents | **CONFIRMÉ** | Sonde 2 : double appel tick 16 → 323 vs 305 événements ; `bars1_layers1` 179 vs 205 |
| PR #64 | Pas de CORE autonome (bundle portable embarque `engine.js`/`styles.js` + adaptateur `GTS3.v2`) | **CONFIRMÉ** | `build.js:23,48-50` ; `core3.js` ; `compose.js:28` ; `test-portabilite.js` injecte `GTS3.v2` |
| PR #64 | `TrackModel` = lecteur de patterns ; 6 générateurs déclarés non fonctionnels | **CONFIRMÉ** | Sonde 1 : 0 événement avec `steps:[]` pour les 6 générateurs ; 1 événement avec `midi.enabled:false` ; `track-model.js:114-138` |
| PR #64 | `InstanceModel` Acid 1:1 seulement ; mixer partiel | **COMPLÉMENTAIRE** / **CONFIRMÉ** | `ENGINES={gts-synth,role:'acid'}` ; sonde 2 : mute non propagé au registre, `compileTracks` force `mixer.mute:false` |
| PR #64 | `SendQueue.removePort` sans `allNotesOff` ni purge du ledger | **CONFIRMÉ** (code) / **NON DÉMONTRÉ** (matériel) | Lecture `midi3.js:21` ; aucun port physique testé |
| PR #64 | Conflit `exportV2` : garde-fou PR #63 incomplet (ne bloque pas DNA/MIDI/GHI) | **CONFIRMÉ** | Sondes 1–3 ; recoupe P0-02 |
| PR #64 | 11 contrats à stabiliser ; plan de correction | **COMPLÉMENTAIRE** | Notre contrat d'export à 3 modes (§2.3), T-01 à T-20, C1–C12 ; convergence N-03 |
| PR #64 | Verdict/plan non exécuté ici (ex. liste exacte des 11 contrats) | **NON DÉMONTRÉ** / **À TESTER** | Non réaudité point par point au-delà des constats testés ci-dessus |
| **PLC-1 (Grok, `plc-review` sur PR #55 `cd9c918`)** | P0 n°1 : adapter Acid non stageable via `hydrate` | **CONFIRMÉ** sur #55 ; **COMPLÉMENTAIRE** sur #63 | PR #63 contient `prepare`/`publish`/`abort`/`retireRuntime`/`retryCleanup` + `disposeDetailed` (`instrument-factory.js:469-696`, `instrument-registry.js`) et les tests `test-acid-staging.js`/`test-acid-disposal.js`/`test-instrument-disposal.js` **passent** : corrigé au niveau runtime ; mais `ui7:34` appelle `hydrate` (= prepare+publish+retire) directement, sans coordinateur |
| PLC-1 | P0 n°2 : publication non atomique | **COMPLÉMENTAIRE** (runtime) / **CONFIRMÉ** (UI) | `publish` bascule `current` de façon synchrone et retourne `previousRuntime` ; le flux UI reste `migrate` → `adoptState` → `changed()` (autosave) → `hydrate` (`ui2.js:7-12`, `ui1.js:14`) : l'autosave précède le succès de l'hydratation |
| PLC-1 | P0 n°3 : cleanup non fiable | **COMPLÉMENTAIRE** / résiduel **CONFIRMÉ** | `disposeDetailed`/`retryCleanup` existent ; `ui7:34` ignore `cleanup.pending` ; pas de reprise visible |
| PLC-1 | P0 n°4 : transport | **NON DÉMONTRÉ** | Hors de nos sondes ; non réaudité sur #63 |
| PLC-1 | `adoptState` → `changed()` → autosave avant hydratation | **CONFIRMÉ** (lecture) | `ui2.js:7-12`, `ui1.js:14` ; sonde navigateur `wrappers` : wrappers installés en `setTimeout(0)`, `dirtyInitially=true`, `hasManagerAtBoot=false` |
| PLC-1 | Undo/redo non transactionnels | **À TESTER** | Non exécuté ici |
| PLC-1 | Retry d'hydratation à chaque tick | **CONFIRMÉ** (lecture) / coût **NON DÉMONTRÉ** | `ui7:78` : `if (V3DUAL.dirty || !V3DUAL.ready) v3DualHydrate();` à chaque `scheduleTick` ; aucun benchmark |
| PLC-1 | Callbacks de paramètres async hors document | **COMPLÉMENTAIRE** | Sonde navigateur `paramWhileNotReady` : pendant `ready=false`, `v3DualUpdate('acid.cut',0.55)` stocke 0.55 dans `S`, le runtime reste à 0.68, le pending est vidé (perte silencieuse de la mise à jour moteur) |
| PLC-1 | Schedulers non session-scoped ; Stop ne coupe pas tout | **À TESTER** / **NON DÉMONTRÉ** | Non exécuté ; tests navigateur stop/dispose rc=0 sans vérification d'horloge résiduelle |
| PLC-1 | Sérialisation = prérequis DrumKit | **CONFIRMÉ** | Aucune clé DrumKit dans `serialize.js` (P2-14) |
| **DeepSeek PR #62 (`b28f4ca`, DRUM-PERSIST-0, verdict ACCEPTABLE SOUS CONDITIONS)** | D-01 : `exportV2` perd les pistes drum V3 | **COMPLÉMENTAIRE** | Sur #63, `exportV2` **refuse** désormais dès que `v3tracks` est non vide (donc aussi pistes drum) ; mais le garde reste incomplet (DNA/GHI/MIDI, `v3drums` fuité) : P0-02 |
| PR #62 | D-02 : sous-comptage | **NON DÉMONTRÉ** | Non reproduit dans nos sondes |
| PR #62 | D-03 : registre partagé | **CONFIRMÉ** (lecture) | `createAcidRuntimeManager` crée sa propre factory sans registry partagé ; `createInstrumentRuntime({registry})` reçoit un registre distinct |
| PR #62 | D-04 : atomicité globale non démontrée | **CONFIRMÉ** | `prepare`/`publish` ajoutés mais UI séquentielle sans `ProjectLoadCoordinator` ; autosave avant hydratation (R-10) |
| PR #62 | D-05 : `verify()` kit absent ; D-06 : binding orphelin ; D-08 : règles d'édition | **NON DÉMONTRÉ** / **À TESTER** | Hors périmètre de nos sondes ; non revérifié |
| PR #62 | D-07 : `effectiveMix` global vs solo | **CONFIRMÉ** | `eventsForTracks` (`track-model.js:114-138`) ignore `mixer.solo` ; `compileTracks` force `mute:false` |
| PR #62 | **D-09 : `requires` ne protège pas les lecteurs antérieurs ; `sanitizeState` V2 détruit `v3drumkits`/mode dormant = perte silencieuse** | **CONFIRMÉ** | Sonde 3 : `sanitizeState` accepte `v:2` dormant (`ok:true, notes:[]`) et jette `dna`/`v3ghi`/`v3midi`/`genVersion` ; forme mixte `v:2+genVersion:3` acceptée aussi ; `v3drums` supprimé sans note par `sanitizeProject` |
| PR #62 | Verdict « ACCEPTABLE SOUS CONDITIONS » | **COMPLÉMENTAIRE** (heads différents) | Non contradictoire : #62 portait sur `b28f4ca` ; #63 ajoute le garde-fou et casse 2 tests ; notre verdict est **NON ACCEPTABLE en l'état** pour #63 |
| **PR #65 — evidence register** | Risques CI : filtres `paths`, workdir absent de `main`, `cancel-in-progress`, versions non épinglées, `rc=0` possible si Playwright absent | **COMPLÉMENTAIRE** / **CONFIRMÉ** (lecture workflow) | `run-all.sh:62,83` : si `require('playwright')` échoue, tests navigateur « NON RELANCÉS » avec `SKIP=1` et `exit $FAIL` — un run sans Playwright peut sortir 0 ; workflow non réexécuté ici |
| **PR #66 — convergence map** | PR #63 = agrégat #50–#60 + 10 commits, base déclarée #48 ; mergeability ≠ validation ; `main` ≠ workbench | **CONFIRMÉ** | API : base `feat/drum-engine-808-core-2026-12-25`, 61 commits, 32 fichiers, 262 en avance / 24 en retard sur `main`, merge-base `3ee11313` ; diff vs `dab77a1` réduit à `ui3.js` (+9), `serialize.js` (+5), `test-v3-compat.js` (+28) |
| **PR #67 — L2 aliasing** | Protocole, pas de mesure | **NON DÉMONTRÉ** / **À TESTER** | Aucune mesure audio de notre côté ; validation humaine/matérielle hors périmètre |
| **PR #69 — MIDI note lifecycle** | `removePort(name)` sans panic ni purge du ledger ; notes tenues possibles | **CONFIRMÉ** (code) / **NON DÉMONTRÉ** (matériel) | `midi3.js:21` ; recoupe P2-08 et PR #64 §8 |

### 12.2 Points où notre audit diverge des sources antérieures

1. **PR #63 contre elle-même** : l'audit embarqué et le titre de la PR (« prevent lossy V2 export ») sont contredits par les tests de la PR (2 rouges) et par nos sondes (pertes DNA/GHI/MIDI/dormant). C'est la contradiction la plus lourde du dossier.
2. **PLC-1 vs état #63** : les correctifs de staging/disposal existent désormais dans le runtime (ne pas répéter « rien n'a été fait »), mais le flux UI n'est pas branché sur un coordinateur ; le défaut se déplace du runtime vers l'orchestration.
3. **PR #62 vs PR #63** : les deux audits ne portent pas sur le même head ; le verdict de #62 ne peut pas être étendu à #63, et le garde-fou ajouté par #63 ne referme pas D-09.
4. **PR #64 (ChatGPT) est le plus proche de nos constats** ; notre apport est la reproduction exécutée (sondes 1–3, navigateur), la qualification P0/P1, le contrat d'export à 3 modes et la réponse explicite à la question de perte silencieuse.
5. **Réserve d'indépendance** : l'audit contenu dans la PR #63 est du même auteur que le code de la PR ; il ne peut pas servir de preuve d'acceptation. Les rapports #64/#65/#66/#67/#69 et #62 sont des travaux distincts, confrontés ci-dessus.

---

## 13. Méthode, outils, exécutions et résultats (traçabilité)

### 13.1 Outils et environnement

| Élément | Version / chemin |
|---|---|
| Node.js | `v22.24.0` portable (`…\higts-tools\node-v22.24.0-win-x64\node.exe`) |
| Python | `3.13.17` portable (`…\higts-tools\python-3.13.17-embed\python.exe`) |
| Playwright / Chromium | Playwright `1.66.1`, Chromium headless (`…\higts-tools\ms-playwright`) |
| Git | `2.56.1` (GitHub Desktop) |
| OS | Windows (PowerShell) ; `bash`, `make`, `gh` absents |
| Copies de travail | `%TEMP%\opencode\contract-audit\pr63-lf` (PR #63, `git archive` head `8e6d126…`, `core.autocrlf=false core.eol=lf`) ; `dab77a1-lf` (candidat `dab77a1…`) |
| Sondes | `probes\probe1.js`, `probe2.js`, `probe2-browser.js`, `probe3.js` et sorties `*.out.json` ; `probes\contre-audit.out.txt` |
| Documents de référence | `contract-audit\audits-ref\pr-62.md`, `pr-64.md`, `pr-65.md`, `pr-66.md`, `pr-67.md`, `pr-69.md`, `plc-review.md`, `plc-design.md` |

### 13.2 Tests réellement exécutés

| Exécution | Commande (adaptée Windows) | Copie | Résultat | Statut |
|---|---|---|---|---|
| Reconstruction déterministe | `node build.js` (deux fois, comparaison SHA-256) | `pr63-lf`, `dab77a1-lf` | rc=0 ; artefacts identiques entre deux builds ; `index.html` `135c356a…`, `dist/artifact-fragment.html` `607997e8…`, `dist/gts3-engine.js` `01d24453…`, `src/engine.js` `9b5d9add…`, `src/styles.js` `eab955e1…`, `src/audio.js` `3b091d2d…` | `TESTÉ` |
| 32 tests Node de `tests/run-all.sh` (hors navigateur, hors boucle `validate-midi`) | `node tests/<fichier>.js` un par un | `pr63-lf` | **30 OK / 2 ÉCHECS** : `tests/v3/test-track-model.js` (L80, `TypeError: Export V2 refuse … 1 piste(s) V3 et 0 instance(s) V3`), `tests/v3/test-instance-model.js` (L73-74, `TypeError: Export V2 refuse … 2 piste(s) V3 et 2 instance(s) V3`) | `TESTÉ` |
| Mêmes 32 tests Node | idem | `dab77a1-lf` | **32 OK / 0 échec** (les 2 tests ci-dessus passent avec l'ancien `exportV2`) | `TESTÉ` |
| 12 suites navigateur | Playwright/Chromium headless, `NODE_PATH=…\pw\node_modules`, `PLAYWRIGHT_BROWSERS_PATH=…\ms-playwright` | `pr63-lf` et `dab77a1-lf` | **12/12 rc=0** sur chaque copie : `test-browser`, `test-browser-v2`, `test-browser-b4`, `test-browser-b3`, `v3-browser-v3`, `v3-browser-midi`, `v3-browser-synth`, `v3-browser-dual-acid`, `v3-browser-dev3`, `v3-browser-drum-routing` (24 réussites/0 échec), `v3-c-harness`, `higts-browser` ; `test-browser-b2` sur `index.html` : rc=0 (9/9 verts), référence v2.1 : rc=1 (échec attendu) ; ligne « erreurs JS : aucune » confirmée pour 7/12 (voir P2-11) | `TESTÉ` (Chromium headless = `SIMULÉ` pour l'audio) |
| `tests/validate-midi.py` | Python portable sur `examples\01-acid-tekno-seed303\export.zip` | `pr63-lf` | rc=0 : 6 pistes SMF + fichier toutes-pistes cohérents, durées 11520 ticks identiques | `TESTÉ` |
| Contre-audit GHI livré | `node tests/audit/contre-audit-higts.js` | `pr63-lf` | rc=1 : A1–A9 `CONFORME`, A10 `ÉCART` (archive dev1 sans texte MIT complet), puis `ENOENT … docs/26-SYNTHES-AMELIORES.md` (A11) ; A11/A12 non exécutés | `TESTÉ` (échec) |
| Sonde 1 | `node probes/probe1.js` → `probe1.out.json` | `pr63-lf` | pureté compose (faux négatif du test existant), `run` non atomique, évolution/seek/root, `exportV2` pertes silencieuses, générateurs TrackModel, GHI compare, pipeline instances, round-trip, bind, `removePort` | `TESTÉ` |
| Sonde 2 (Node) | `node probes/probe2.js` → `probe2.out.json` | `pr63-lf` | rc=0 : sentinelle `core`, lock/run, évolution (`bars4_ret4`, double appel), clés futures, `exportV2` (genVersion=3 sans instances, avec instances, `v3drums`), synth chargé, registre (mute, audio+midi), manager mute, cibles MIDI/CC V3, `migrate` V3 | `TESTÉ` |
| Sonde 2 (navigateur) | `node probes/probe2-browser.js` → `probe2-browser.out.json` | `pr63-lf/index.html` (Chromium) | rc=0 : divergence Dual Acid 104 vs 128 événements (115/128 ticks), route MIDI V3 refusée, `paramWhileNotReady` (0.68 vs 0.55), collision `Date.now` (2 ids uniques sur 4 instances ; `trackId dupliqué`), wrappers `adoptState`/`restoreState` en `setTimeout(0)` | `TESTÉ` / `SIMULÉ` (Chromium) |
| Sonde 3 | `node probes/probe3.js` → `probe3.out.json` | `pr63-lf` | rc=0 : V2 dormant (`v:2` + `dna`/`v3ghi`/`v3midi`) accepté par `sanitizeState` V2.2 avec perte (`notes:[]`) ; fichier natif `v:3` refusé ; forme mixte `v:2+genVersion:3` acceptée puis amputée par V2.2 ; `v3drums` fuité par `exportV2` et supprimé par `sanitizeProject` ; bundle sans schéma accepte un paramètre inconnu | `TESTÉ` |
| Lectures statiques | code, docs, workflow, comparaison `dab77a1-lf` | — | constats `OBSERVÉ` du rapport | `OBSERVÉ` |

### 13.3 Tests / vérifications **non** exécutés (à ne pas confondre avec des réussites)

| Élément | Raison | Statut |
|---|---|---|
| `bash tests/run-all.sh` tel quel (run unique) | bash/POSIX, `/tmp`, `cmp`, `grep` absents sous Windows ; CI non déclenchable par l'auditeur | **NON EXÉCUTÉ** |
| Boucle `validate-midi` sur les 4 styles exportés par `run-all.sh` | dépend du script bash ci-dessus | **NON EXÉCUTÉ** (seul l'exemple V2 a été validé) |
| CI GitHub sur le head (rejeu) | Pas de déclenchement manuel ; run `51963392818` consulté (échec) | **OBSERVÉ** (non rejoué) |
| Écoute audio, qualité sonore, aliasing (L2), latence, CPU, stabilité longue | Pas de sortie audio ni de banc de mesure | **NON DÉMONTRÉ** / validation humaine |
| Matériel MIDI (ports physiques, notes tenues, horloge) | Aucun matériel connecté | **NON DÉMONTRÉ** |
| Hôte DAW / plugin natif (VST3/AU/CLAP) | Hors périmètre ; aucun socle natif | **NON DÉMONTRÉ** |
| Safari, Firefox, iOS, mobile | Seul Chromium headless installé | **NON EXÉCUTÉ** |
| DrumKits persistés, PERSIST-1/2/3 | Absents du code ; décisions PR #62 en attente | **NON EXÉCUTÉ** (interdit par la mission) |
| Tests de charge / collision d'IDs en conditions réelles | Non exécutés hors sonde `Date.now` figé | **NON DÉMONTRÉ** |
| Undo/redo transactionnels, schedulers session-scoped, Stop résiduel | Non couverts par les sondes | **À TESTER** |

### 13.4 Limites de l'audit

- **Indépendance** : audit réalisé par un agent IA (DeepSeek V4.1 Flash) sans lien avec les auteurs ; il ne remplace ni une revue humaine, ni une écoute, ni une validation matérielle.
- **Reproductibilité** : les sorties des sondes sont conservées dans `%TEMP%` (hors dépôt) ; le rapport en reproduit les faits saillants et les valeurs. Les preuves de ligne renvoient à la copie LF de la PR #63 (`8e6d126…`) ; toute modification ultérieure du head invalide les références de ligne.
- **Portée** : l'audit porte sur le `workbench/higts-dev4` de la PR #63 et sur les références comparées ; il ne prétend pas couvrir les autres PR empilées (#50–#62) au-delà de ce qui est cité.
- **Non-écoute** : aucun test RMS, aucune mesure acoustique, aucune validation utilisateur ; les conclusions audio sont logicielles/simulées.
- **Aucune baseline canonique** : `main` `69ef215…` (docs-led sans workbench), `dab77a1…` (candidat CI verte) et la PR #63 `8e6d126…` sont traités comme références distinctes ; aucune n'est érigée en canon.
- **Aucun fichier runtime modifié, aucune fusion, aucune suppression de capacité, aucune exécution hors copies `%TEMP%`.**

---

## 14. Conclusion et suite

**Verdict : NON ACCEPTABLE en l'état.** La PR #63 ne peut pas être fusionnée telle quelle : CI rouge, objectif « prevent lossy V2 export » non atteint, perte silencieuse démontrée par un lecteur V2.2, divergence audio V3 / MIDI / export dans Dual Acid, et documentation contredisant les faits.

**Chemin vers « ACCEPTABLE SOUS CONDITIONS » :** traiter d'abord les quatre conditions bloquantes (C1–C4) et faire trancher N-01 à N-04 par Nano ; puis C5–C10 (P1 et docs) et C11–C12 (gouvernance). Ne pas fusionner l'agrégat : extraire les correctifs en PR atomiques après convergence, avec les tests T-01 à T-20.

**Ce que la PR #63 apporte réellement** (à ne pas effacer) : le garde-fou partiel `exportV2` (bonne direction, mais incomplet), le test de compatibilité C1–C3, `prepare`/`publish`/`abort`/`retireRuntime`/`retryCleanup` + `disposeDetailed` avec leurs tests (staging/disposal), la séparation bundle portable / application et la documentation d'audit. Ces acquis doivent être conservés et complétés, pas supprimés.

---

## 15. Références et empreinte

### 15.1 Références Git citées

| Réf. | SHA |
|---|---|
| `main` | `69ef215d1bc72fcda668857e08f9f26c2cfe8047` |
| Candidat CI verte (PR #60/#61) | `dab77a12d832fc0e9d5e43229b4cfa85613d6705` |
| PR #63 (head audité) | `8e6d126761d2acccd8e159724b08652ce09bdbb0` |
| `merge-base` `main` ↔ PR #63 | `3ee11313b8787aba7b89d430e4e2ff05d02b147d` |
| PR #62 (DeepSeek DRUM-PERSIST-0) | `b28f4cabc2bb0d7e2ad9dec843e382e63b74030e` |
| PR #64 (ChatGPT interim CORE boundaries) | `1e5dbb8538754a63b8380e7c3f316f065fe89292` |
| PR #55 (base de plc-review) | `cd9c918cc0242b89e652a8f559aa89c26ba91d49` |
| PLC-1A | `6f96f4b1abbac9b587cbd4da38fd45b361a01c49` |
| CI PR #63 (run en échec) | run `51963392818`, contrôle #113 |

### 15.2 Empreintes SHA-256 des artefacts reconstruits (`pr63-lf`)

| Fichier | SHA-256 |
|---|---|
| `workbench/higts-dev4/index.html` | `135c356aeee74db7493487663cc68993ac617a8c4a31d7010a55892ced7e8a18` |
| `workbench/higts-dev4/dist/artifact-fragment.html` | `607997e871fb48300eed93375a536bfa9c2dd16f3495f4bb843535d2f2ddf579` |
| `workbench/higts-dev4/dist/gts3-engine.js` | `01d24453acab8ab0efd22f19f17ea6fba257fbde6dcf9d6c1c9dce0f075bf7d7` |
| `workbench/higts-dev4/src/engine.js` | `9b5d9add47afba1955e0ee4b5bd1dc49dc284e1f386ebb9a87c861e94af37911` |
| `workbench/higts-dev4/src/styles.js` | `eab955e1321b0b69c9552025a40692fd68877cfc53715384c5f4ff0bb11ad7ca` |
| `workbench/higts-dev4/src/audio.js` | `3b091d2dea487f4734dbc8a03a49f5bce6d44624c3538e3e8ce93d54b3ba1b1e` |

### 15.3 Empreinte du rapport

L'empreinte SHA-256 de ce rapport (UTF-8, sans BOM, fins de ligne LF) est publiée dans le fichier adjacent **`05-QUALITY/INDEPENDENT-TECHNICAL-AUDIT-PR63-2026-12-27.sha256`** et reprise dans la description de la PR Draft et la synthèse de livraison (un fichier ne peut pas contenir sa propre empreinte). Vérification : `sha256sum 05-QUALITY/INDEPENDENT-TECHNICAL-AUDIT-PR63-2026-12-27.md`.

*Fin du rapport.*





