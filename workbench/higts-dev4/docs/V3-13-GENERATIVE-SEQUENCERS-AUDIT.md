# Audit de l'existant — générateurs et section Séquences V3

**Date :** 2026-12-28  
**Branche auditée :** `feat/v3-13-generative-sequencers-2026-12-28`  
**HEAD d'audit :** `7fa557d319429713f8a8e088a5711582f82c3faa`  
**Statut :** audit source effectué ; aucune modification du runtime dans ce commit.

## Conclusion exécutive

L'existant n'est pas vide : HI-GTS possède bien un moteur de génération V2 et des générateurs de style spécifiques, ainsi qu'une première couche V3 de composition coordonnée. Mais la couche V3 générative actuelle n'est pas une architecture à 13 générateurs spécialisés.

Le code V3 actuel est explicitement une tranche expérimentale de coordination rythmique **KICK / CLAP / HAT**. Les autres rôles retombent sur les générateurs V2. La UI l'indique elle-même. La nouvelle réalisation doit donc prolonger le système de génération historique, et non bâtir un séquenceur manuel parallèle.

## 1. Architecture historique réutilisable

### Moteur V2 — `src/engine.js` (SHA `5af6d0331e7389f79fc5ceaa9eaa0bf94816dfea`)
Observations :
- Déclare exactement six rôles historiques : `kick`, `clap`, `hat`, `perc`, `acid`, `lead`.
- Chaque rôle possède ses propres données de piste, longueur, vélocité et paramètres.
- Contient le contrat commun de pas (on, vélocité, note/degré, octave, accent, slide, durée, probabilité).
- Gère génération, mutation, morph, évolution, transport et conversion en événements.
- C'est le comportement de référence à étudier et préserver, pas à remplacer par une grille vide.

### Moteurs de style — `src/styles.js` (SHA `e9937676bacbccbb8753d6ecfdb2bef7e2215302`)
Observations :
- Les styles s'enregistrent avec `registerEngine`.
- Un moteur de style peut définir des fonctions propres par rôle : `kick(S,t,r)`, `clap(S,t,r)`, `hat(S,t,r)`, `perc(S,t,r)`, `acid(S,t,r)`, `lead(S,t,r)`.
- ACIDCORE et TRIBE contiennent déjà des algorithmes spécialisés pour plusieurs familles.
- La documentation du fichier précise que les styles acid/hardtek historiques restent encore sur `genLegacy`, et qu'un rôle non défini retombe sur le générateur legacy.
- Les algorithmes existants fournissent une base d'inspiration/réutilisation, mais leurs hypothèses musicales doivent être réévaluées à l'écoute. Les tempos/préréglages historiques ne doivent pas être recopiés aveuglément.

## 2. Couche V3 actuelle — périmètre réellement couvert

### `src/v3/grammar-hardtek.js` (SHA `05e4f137f67e6839e0eab36b5428554b38e7ce39`)
- Le commentaire d'en-tête déclare explicitement : tranche 1, section rythmique coordonnée KICK / CLAP / HAT.
- `roles` = `['kick','clap','hat']`.
- Fonctions génératrices propres : `kick`, `clap`, `hat`.
- La grammaire indique que Perc / Acid / Lead restent générés par V2.
- Les rôles manquants ne sont donc pas des générateurs V3 spécialisés.

### `src/v3/compose.js` (SHA `2a7dcd53083073ea279ea5a341decdc915584119`)
- Mode `one` : si le rôle est dans la grammaire, appelle son générateur dédié ; sinon appelle `V.genTrack`.
- Mode `all` : génère les rôles de la grammaire puis appelle le générateur V2 pour les pistes hors grammaire.
- Les fonctions de composition, relations et réparation sont une couche de coordination ; elles ne constituent pas en elles-mêmes les 13 générateurs.
- Les rôles hors grammaire conservent ainsi un générateur V2, pas un générateur V3 spécialisé.

### `src/ui3.js` (SHA `da1cc494d37923c4a2eb1e82e903378669785818`)
- Le panneau s'intitule « Composition coordonnée ».
- Le texte de statut indique explicitement : « KICK, CLAP, HAT » en V3 ; les autres pistes en V2.
- Le texte d'aide indique encore que PERC / ACID / LEAD restent générées par V2.
- Le bouton « Recomposer » lance la couche de composition V3 existante.
- Le bouton « Gen » de `ui1.js` délègue à `v3Gen` si le mode V3 est actif, sinon au moteur V2.

### `src/v3/dna.js`, `relations.js`
- Le DNA décrit grammaire, énergie, syncope, remplissage et relations entre rôles.
- Les relations imposent un ordre source → cible à l'intérieur d'une grammaire.
- C'est un contexte de composition utile, mais il n'apporte pas de générateur autonome à chaque instrument.

## 3. Section « Séquences » : constat UI

### `src/head.html` (SHA `6eeea24ec1ffee24916b95c592e23de61c1ac543`)
- La section « Séquences » contient actuellement un conteneur `#seq` alimenté par l'interface de pistes.
- Chaque piste est rendue avec une grille de pas et des commandes génériques Gen / Mut / Lock / Mute.
- Le panneau séparé `#v3panel` est intitulé « Composition coordonnée ».
- Un panneau `#midi13panel` a été ajouté pour le projet MIDI13, ce qui a contribué à déplacer l'attention vers l'édition multi-pistes.
- Le produit attendu doit remettre les commandes génératives spécialisées au centre de la section Séquences. La grille peut rester un outil de visualisation/édition secondaire, mais ne doit pas être le point de départ obligatoire de l'utilisateur.

### `src/ui1.js` (SHA `3ef09f18329934bf8401baa4303016230cf3ae20`)
- Le bouton Gen utilise d'abord `v3Gen(t)` si le mode V3 est actif.
- Sinon, il efface le noyau éventuel puis appelle `genTrack(S,t,trackRng(...))`.
- Le bouton Mut appelle `mutateTrack`.
- Ce branchement fournit un point d'intégration pour les générateurs spécialisés, mais aujourd'hui les commandes restent génériques.

### `src/ui2.js` (SHA `0a1a4a3a9363ea612fe5689cb6eb16b6bee9e7d6`)
- « Tout générer » appelle `v3All()` si `S.genVersion===3`, sinon `generateAll(S)`.
- Les macros de caractère régénèrent les pistes non verrouillées selon le moteur courant.
- L'interface contient déjà undo, lock, mute, évolutions, captures A/B, morph et sauvegarde ; ces fonctions doivent être conservées et testées au lieu d'être dupliquées.

## 4. Cartographie cible des 13 parties

| Partie cible | Base observée | Écart V3 | Travail requis |
|---|---|---|---|
| Kick | V2 + fonctions ACIDCORE/TRIBE + grammaire Hardtek | une grammaire V3 limitée | généraliser le générateur V3 et ses évolutions par style |
| Bass | pas de rôle dans TRACK_DEFS historiques | absent | créer rôle, modèle musical et générateur basse dédié |
| Snare | pas de rôle dédié (CLAP seulement) | absent | créer rôle et générateur snare distinct du clap |
| Clap | V2 + ACIDCORE/TRIBE + grammaire Hardtek | existe en partie | porter/spécialiser sans perdre comportement existant |
| Closed Hat | rôle HAT historique, ouvert/fermé combinés via données de note | séparé non existant | séparer articulation closed, conserver compatibilité HAT |
| Open Hat | articulation via note `n:1` dans HAT | piste/générateur indépendant absent | créer générateur open dédié et interactions closed/open |
| Shaker | aucun rôle historique dédié | absent | créer générateur de subdivision/accents dédié |
| Cymbals | aucun rôle historique dédié | absent | créer générateur de ponctuation/cymbales dédié |
| Percussion (toms inclus) | PERC V2 + TRIBE perc | partiel | étendre palette, cycles, toms dans la famille |
| TB Acid 1 | ACID V2 + ACIDCORE/TRIBE + synth5 | un seul rôle historique | générateur Acid V3 dédié, articulation 303 |
| TB Acid 2 | pas de rôle historique indépendant | absent | deuxième état/graine/générateur indépendant |
| Lead 1 | LEAD V2 + GHI hauteur | un seul rôle historique | générateur de phrases Lead dédié |
| Lead 2 | pas de rôle historique indépendant | absent | deuxième état/graine/générateur indépendant |

**Attention :** ce tableau décrit les rôles observés dans les sources, pas un état de réalisation futur. Bass et Snare ne doivent pas être confondus avec Acid/Lead/Clap. PolySynth reste distinct et hors de ces 13 parties.

## 5. Contrats et risques de migration

- Le modèle historique `TRACK_DEFS` contient six rôles. Ajouter des rôles n'est pas un simple changement de labels : `newState`, migration, assainissement, mutation, évolution, transport, rendu audio, synthés, MIDI, export, UI, sauvegarde et tests s'appuient sur les identifiants.
- La séparation Closed/Open Hat exige de migrer les anciennes articulations HAT sans perdre leur sens.
- La séparation Snare/Clap doit créer deux identités et deux comportements, pas copier le même pattern.
- Bass est un rôle autonome et ne doit pas être traité comme une basse Acid.
- TB Acid 1/2 et Lead 1/2 doivent avoir états, graines, paramètres, noyaux et séquences indépendants.
- Cymbals remplace le TOM du mapping MIDI13 au canal 8 ; Percussion (canal 9) inclut les toms. Cela concerne le transport/mapping, sans imposer que les anciens projets perdent leurs données TOM.
- Il faut définir une stratégie de compatibilité projet avant toute mutation du schéma existant. Ne pas modifier les snapshots V2.2 ni les fixtures golden.

## 6. Décision d'architecture proposée

1. Conserver le moteur V2 comme référence historique et filet de compatibilité.
2. Étendre le modèle V3 à 13 identifiants canoniques avec migration explicite des six rôles historiques.
3. Définir un contrat commun minimal de générateur (contexte projet, paramètres spécialisés, seed indépendante, sortie d'événements/pas, noyau d'identité, rapport).
4. Implémenter 13 stratégies génératives spécialisées, groupées en familles mais avec logique musicale propre par rôle.
5. Conserver les fonctions de coordination comme couche supérieure : elles orchestrent les générateurs, elles ne les remplacent pas.
6. Rendre chaque générateur accessible depuis la section Séquences avec une action de génération claire et des contrôles propres à son instrument.
7. Réutiliser Lock, Undo, sauvegarde, évolution et moteur d'événements existants en les adaptant et en les testant.

## 7. Séquence de travail recommandée

**Lot A — modèle et compatibilité**
- Audit exhaustif des consommateurs de `TRACK_DEFS` / `S.tracks`.
- Schéma de migration v2 six rôles → v3 treize rôles.
- Tests round-trip et non-régression V2.2.

**Lot B — générateurs**
- Formaliser le contrat commun et tests de déterminisme/indépendance/non-vide.
- Porter les générateurs existants Kick/Clap/Hat/Perc/Acid/Lead.
- Créer Bass, Snare, Closed Hat, Open Hat, Shaker, Cymbals, TB Acid 2, Lead 2 et spécialiser les variantes.

**Lot C — section Séquences**
- Intégrer les 13 générateurs dans la section existante.
- Contrôles spécialisés, variation, évolution, verrouillage et génération locale.
- Génération coordonnée globale sans écraser les pistes verrouillées.

**Lot D — validation**
- Tests unitaires + intégration navigateur + persistance + MIDI.
- Écoute humaine et retours Nano sur les patterns générés.
- Build standalone seulement après démonstration de la génération effective.

## 8. Périmètre de ce commit

Ce commit ajoute uniquement cet audit documentaire. Aucun générateur runtime n'est revendiqué comme implémenté par ce commit. PR #86 reste infrastructure MIDI en aval, Draft et non fusionnée. Aucun changement de main/baseline.
