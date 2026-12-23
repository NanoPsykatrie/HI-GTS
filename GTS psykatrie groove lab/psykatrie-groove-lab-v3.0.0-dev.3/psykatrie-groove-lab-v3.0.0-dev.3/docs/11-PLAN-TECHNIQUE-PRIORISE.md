# 11 — Plan technique priorisé (réponse à la liste de suggestions « GTS »)

Ce document répond à la consigne : *distinguer ce qui fonctionne, ce qui est partiel, ce qui est simulé, ce qui doit être corrigé, ce qui demande une nouvelle architecture ; puis, pour chaque amélioration, donner l'intérêt musical, la complexité, les dépendances et les conséquences.* Il date du passage v1 → v2 (phases 1 et 2 de la liste, partiellement).

Légende statut v2 : ✅ fait et testé par script · 🟡 fait en partie · ⬜ non commencé · ❓ fait mais **à valider par l'oreille / le matériel** (rien de ce qui touche au son ou au matériel n'a pu être vérifié ici).

## A. État des fonctionnalités

| Fonctionnalité | v1 | v2 |
|---|---|---|
| Génération 6 pistes, seed, locks, mutation, morph A⇄B (0 % = A, 100 % = B), polymétrie en lecture, swing, export SMF/ZIP, projet JSON | **Fonctionne** | inchangé |
| Évolution automatique | **Partielle** : non reproductible, lecture ≠ export (F3), modifiait le pattern | **Fonctionne** ✅ : fonction pure, lecture = export prouvé par test, base jamais modifiée, retour au pattern initial, fréquence par piste, couches |
| Boucle d'export polymétrique | **À corriger** (F1) | ✅ durée « Cycle exact (PPCM) » + avertissement si non alignée |
| Notes acid/lead monophoniques (chevauchements, slide à l'unisson) | **À corriger** (F2, F12) | ✅ plus de recouvrement à l'unisson ni de lead (testé sur 13 000 notes) ; légato conservé uniquement vers une hauteur différente ; gate par pas |
| Slide « réel » (portamento) | **Simulé** : seulement un recouvrement de notes | 🟡 inchangé : pas de CC de portamento ; dépend du mode légato de chaque synthé ❓ |
| Quatre moteurs de style distincts | **Simulé** : 4 presets d'un seul générateur | 🟡 **2 sur 4** : Acidcore et Tribe ont un module propre (`src/styles.js`) ; Acid Tekno et Hardtek restent le générateur v1 |
| Cohérence musicale (répétition, tension, résolution, respiration) | **Théorique** | 🟡 Acidcore : tension b2/b5 + résolution de phrase + cellule obsessionnelle ; Tribe : groupes additifs, couches. Rien de plus général. ❓ à valider |
| Contrôle stabilité / variation / complexité / imprévisibilité | Absent | ✅ 4 curseurs « Caractère » (effet : moteurs v2 seulement) |
| Noyau d'identité préservé pendant la mutation | Absent | ✅ pas protégés (`core`) selon « Stabilité » |
| Annuler / rétablir | Absent (F9) | ✅ 40 niveaux, Ctrl+Z / Ctrl+Y |
| Reproductibilité par seed | **Partielle** (F14) | ✅ un flux aléatoire par piste |
| Gate / vélocité / probabilité / octave / accent / slide par pas | Partiel (pas de gate acid) | ✅ gate acid ajouté ; **timing par pas** et **CC par pas** : ⬜ |
| Sortie MIDI live | **Non testée** | ❓ inchangée |
| MIDI Clock, Start/Stop/Continue, horloge externe | Absent | ⬜ |
| Canal MIDI par piste, CC, Program Change, plusieurs sorties | Absent | ⬜ |
| Scènes, morph par piste, mute/solo/fill/macros live | Absent (mute seulement) | ⬜ (mute par piste et lock existaient) |
| Espaces de travail (éditeurs, performance, MIDI setup) | Absent | ⬜ |
| Musical DNA (analyse de MIDI importés) | Absent | ⬜ |
| Web + Desktop, hors ligne, partage, contributions | Web seulement (page unique) | 🟡 hors ligne déjà possible (`index.html` sans serveur), reste à proposer |
| Tests indépendants du moteur | Partiel : écrits par le même auteur | 🟡 71 assertions Node + validateur Python ; **toujours rien de réellement indépendant** (ChatGPT, DAW, matériel) |

## B. Priorisation des suggestions

Échelle : intérêt musical ★ (1–5) · complexité S (≤ ½ j) / M (1–2 j) / L (3–5 j) / XL (> 1 semaine) · estimations de travail d'ingénierie, pas de temps de session.

| # | Suggestion | Intérêt | Cplx | Dépend de | Conséquences sur l'existant | Statut v2 |
|---|---|---|---|---|---|---|
| 10 | Fiabiliser : cycles polymétriques, chevauchements acid, lecture = évolution = export | ★★★★★ | M | — | Changement de format d'événement (gates) ; seeds donnent d'autres patterns | ✅ (reste : tests DAW/MPC/matériel, ❓) |
| 1–2 | Quatre moteurs distincts, phrases acid cohérentes, contrôle stab/var/cplx/chaos | ★★★★★ | XL | Calibrage avec toi (voir doc 12 §6) | Les presets v1 restent pour Acid Tekno/Hardtek ; seeds v1 ≠ v2 | 🟡 Acidcore + Tribe |
| 4 | Evolution Engine (par piste, fréquence, intensité, retour, 32/64/128 mesures, lecture = export) | ★★★★★ | L | Fonction pure (faite) | Évolution ne modifie plus S ; « Capturer l'évolué » pour garder | ✅ sauf : choix fin des *paramètres* qui évoluent (note/accent/slide…) ⬜ ; durées 128 : ⬜ |
| 3 | Polymétrie : longueur par piste (✅), **division rythmique par piste** (⬜), timing/décalage par pas (⬜), réalignement (✅), patterns organiques asymétriques (Tribe ✅) | ★★★★ | L | Modèle de pas à étendre (`t.div`, `s.dt`) | Format de projet à versionner (v3) | 🟡 |
| 5 | Morph : A/B par piste (⬜), morph par piste (⬜), scènes (⬜), extrêmes exacts (✅ testé) | ★★★★ | M | Modèle « scène » (liste de snapshots) | Nouveau champ `S.scenes` ; compatibilité ascendante simple | 🟡 |
| 7 | MIDI : canal par piste (S), CC par piste/pas (M), Program Change (S), plusieurs sorties (M), compatibilité Ableton/MPC (❓ **test réel**) | ★★★★★ | M | Config MIDI persistée ; tests sur ton matériel | Ajout seulement ; le mapping GM par défaut reste | ⬜ |
| 6 | Live : MIDI Clock out/in (L), Start/Stop/Continue (M), compensation de latence (M), scheduler en Worker (M), mute/solo/fill/macros (M) | ★★★★★ | L–XL | Mesures sur matériel réel ; Web MIDI | Le scheduler actuel (`setInterval`) devrait migrer vers un Worker | ⬜ |
| 8 | Espaces de travail (Main, Acid Editor, Drum Editor, Evolution Lab, Performance, MIDI Setup, Projets) | ★★★ | L | Découpage de l'UI en vues ; état partagé inchangé | Refonte de `head.html`/`ui*.js`, pas du moteur | ⬜ |
| 9 | Musical DNA (import MIDI → profil → génération inspirée) | ★★★★ (long terme) | XL | Parseur MIDI en entrée (le lecteur de test existe), modèle de profil, **moteurs stabilisés d'abord** | Nouvelle couche au-dessus des moteurs ; règles prioritaires | ⬜ |
| 11 | Web + Desktop, modules séparés, hors ligne, partage, communauté | ★★★ | L | Passage à des modules ES ; choix technologiques (§D) | Réorganisation du code, pas du comportement | 🟡 (modules séparés par fichier ; pas de packaging) |

## C. Ordre recommandé pour la suite

1. **Calibrer Acidcore et Tribe avec toi** (doc 12 §6) : c'est ce qui fait la différence entre générateur et instrument. Livrable : 3–4 itérations courtes sur des réglages ou règles précis.
2. **Test réel du MIDI** : ouvrir `examples/*/midi/*.mid` dans Ableton et la MPC X, relever tout écart (canaux, durées, boucle). Sans cela, aucun chiffre « compatible » n'est affirmable.
3. **Phase 2 bis** : séparer Acid Tekno et Hardtek en vrais moteurs (même gabarit que `styles.js`) une fois 1 validé.
4. **Phase 3 bis** : morph par piste + scènes, choix des paramètres qui évoluent.
5. **Canal MIDI par piste, CC, Program Change** (rapide, très utile avec ton matériel).
6. **Phase 4** : horloge MIDI, latence, Worker, mode performance — **avec** essais sur tes machines.
7. Espaces de travail, puis Musical DNA, puis packaging Desktop.

## D. Choix technologiques proposés (non imposés)

| Option | Pour | Contre | Avis |
|---|---|---|---|
| Rester en JavaScript sans framework, passer à des modules ES + Vite | Zéro dépendance d'exécution, lisible, hors ligne | Un outil de build à maintenir | Recommandé à la phase 6 seulement ; le scope global actuel suffit jusque-là |
| PWA installable (hors ligne via service worker) | Web MIDI fonctionne dans Chrome/Edge ; distribution triviale | Pas de ports MIDI virtuels propres, pas de Safari | Recommandé comme première « version Desktop » |
| Electron | Accès fichiers/MIDI plus libre | Lourd, mises à jour de sécurité à suivre | Seulement si la PWA bloque (horloge MIDI fiable, ports virtuels) |
| Tauri | Léger | Chaîne Rust à apprendre ; Web MIDI dépend du moteur web du système | À reconsidérer plus tard |
| Max for Live / VST3 (idée initiale) | Intégration directe à Ableton | Autre langage et autre moteur : réécriture | Hors périmètre tant que le moteur n'est pas stabilisé ; le moteur pur (`engine.js`, sans DOM) a été conçu pour pouvoir être porté |

## E. Ce que la v2 ne garantit pas
Qualité musicale des moteurs (hypothèses, doc 12) · son (jamais écouté) · sortie Web MIDI · import dans un DAW ou une MPC · compatibilité hors Chromium. Les 71 assertions vérifient que le code fait ce que les docs disent, pas que ça sonne juste.
