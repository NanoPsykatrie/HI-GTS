# 09 — Brief de passation (à donner à ChatGPT ou à toute autre IA / développeur)

> **Version 1.** Ce document décrit la v1 ; les écarts de la v2 (moteurs Acidcore/Tribe, évolution pure, cycle, gates) sont dans `12-V2-CHANGEMENTS-ET-CALIBRAGE.md`.

Ce document résume tout ce qu'il faut savoir pour auditer et faire évoluer le projet sans l'environnement dans lequel il a été créé. Lire d'abord `README.md`, puis ce brief, puis les docs 01 à 08 selon le besoin.

## 1. Le projet et son utilisateur
- **Utilisateur** : Dr. Nano, auteur-compositeur-producteur, deux univers à ne **jamais mélanger** : *Dr. Nano-Psykatrie* (live hardware analogique : acidcore, acid tekno, hardtek, mental/tribe, darkpsy forest, expérimental/industriel, culture free party — improvisation, transe, accidents créatifs acceptés, peu d'ordinateur) et *Dr.NanopsAI-Labs* (rap conscient, spoken word, fado, afrobeat, reggae, etc.). **Ce prototype ne concerne que Psykatrie.**
- **But de l'outil** : aider à composer et faire évoluer des boucles et phrases MIDI pour des machines hardware ; devise : *la machine propose, le musicien décide*. Pas de musique commerciale, pas de structures classiques ; privilégier énergie, spontanéité, grooves hypnotiques, évolutions longues.
- **Matériel cité** (tel que fourni par l'utilisateur ; à confirmer avant toute décision de câblage) : Yamaha RS7000 ×2 (*actuellement en réparation*), BeatStep Pro, Moog Sub Phatty, Behringer UB-Xa Mini, Crave, Edge, K-2, Volca Sample 2, Shruti-1, MAM MB33, Korg EA-1, mixage PreSonus StudioLive 16.0.2 USB, MPC X (pilotée avec UC-33 et Launch Control), Ableton Live 12 ; patchbay Neutrik temporairement hors circuit. **Le routage MIDI réel n'est pas connu** : ne rien supposer (aucun canal par machine n'est encodé dans le code).
- **Préférences de collaboration** : français ; réponses concises, directes, applicables ; rigueur technique stricte sur l'audio/MIDI (calculs et affirmations vérifiables) ; l'utilisateur veut qu'on le contredise quand une affirmation est imprécise ; pas de flatterie ; transparence sur ce qui n'a pas été testé.

## 2. Ce qui a été livré (état au moment de la passation)
Un séquenceur génératif web, mono-page, sans dépendances (6 pistes : kick, clap, hat, perc, acid, lead), 4 styles-presets, mutation, morph A⇄B, évolution automatique, locks, seeds, écoute Web Audio, export MIDI (zip) et sortie Web MIDI. Détail : docs 01–05.

## 3. Règles de travail imposées par l'utilisateur
1. **Ne pas simplifier le code, ne supprimer aucune fonctionnalité existante.**
2. Pouvoir **reprendre le projet sans dépendre de l'environnement de Claude** (d'où le build autonome et le shim).
3. L'utilisateur prévoit **plus tard** une architecture à **quatre moteurs indépendants** (ACID, TRIBE, HARDTEK, ACIDCORE) + un noyau commun (MIDI, morph, locks, seeds, évolution). **Ne pas la commencer sans demande explicite.** Voir doc 10 pour l'état des lieux utile.
4. Les propositions de modification doivent être des **diffs précis** (fichier, fonction, avant/après), pas des réécritures complètes.

## 4. Où regarder en priorité (audit)
| Question d'audit | Où |
|---|---|
| La génération respecte-t-elle ce que la doc affirme ? | `engine.js` : `genTrack`, `mutateTrack`, `morphTo` ↔ docs 02–04 ; `node tools/stats.js` |
| Les fichiers MIDI sont-ils corrects pour Ableton / MPC X ? | `midiTrack`, `smf` ↔ doc 05 ; ouvrir `examples/*/midi/*.mid` dans le vrai logiciel (non fait) |
| Les constats F1–F18 sont-ils fondés ? Quels sont les plus graves pour un live hardware ? | doc 07 |
| Y a-t-il des bugs d'état/UI non listés ? | `ui1.js` (`syncAll`, `tapStep`), `ui2.js` (`loadJson`, `derive`) |
| Le scheduler tient-il en live (onglet en arrière-plan, charge) ? | `audio.js` `sched`, `startPlay` (F6) |

## 5. Constats déjà identifiés (ne pas redécouvrir)
F1 boucle polymétrique hors phase à l'export · F2 slide vers la même hauteur · F3 évolution live ≠ export · F4 aucune horloge MIDI · F5 pas de compensation de latence · F6 scheduler `setInterval` · F7 ambitus acid non contraint · F8 taux d'accent effectif > paramètre · F9 pas d'annuler · … (liste complète : doc 07).

## 6. Pièges pour qui modifie le code
- **Scope global unique** et ordre de chargement (doc 01) ; pas de modules : un `const` en double entre fichiers casse tout.
- Les mélodies sont des **degrés de gamme**, pas des notes MIDI ; convertir par `pitch()` uniquement.
- L'**événement interne** (`stepEvent`) est partagé par l'écoute, le MIDI live et l'export : toute règle de jeu doit y être modifiée une seule fois.
- Les tirages sont **consommés dans un ordre précis** : ajouter un `r()` dans `genTrack` change tous les patterns produits par un seed donné (casse les exemples et les projets sauvegardés ; régénérer `examples/` avec `node tools/make-examples.js`).
- Le rendu est **impératif** : après un changement d'état, appeler `syncAll()` (ou `paintAll()` / `renderInsp()`) puis `changed()`.
- `engine.js` termine par un `module.exports` gardé par `typeof module` : ne pas retirer, les tests Node en dépendent.
- Après toute modification de `src/`, relancer `node build.js` : `index.html` est un fichier généré.

## 7. Questions ouvertes à poser à l'utilisateur avant d'aller plus loin
1. Le frein principal est-il (a) tourner en boucle sur les mêmes patterns, (b) construire un morceau complet, (c) le manque d'idées mélodiques, (d) les grooves trop simples, (e) le workflow ? *(question posée dans la conversation d'origine ; réponse non encore donnée)*
2. Câblage MIDI réel : quelle machine sur quel canal, quelle interface, qui est maître d'horloge ?
3. Format d'échange voulu avec la MPC X (fichiers .mid par piste ? par pattern ? longueur de séquence ?).
4. Plages de notes utiles par machine (MB33, Crave, Shruti-1, Sub Phatty…).

## 8. Prompt prêt à coller (ChatGPT)

> Tu es auditeur technique et co-développeur. Je te fournis le dépôt « Psykatrie Groove Lab » (JavaScript sans dépendance, voir README.md et docs/). Lis dans l'ordre : docs/09-BRIEF-POUR-CHATGPT.md, docs/07-LIMITES-ET-NON-TESTE.md, puis src/engine.js. (1) Vérifie chaque affirmation des docs 02–06 contre le code et signale tout écart. (2) Confirme, infirme ou hiérarchise les constats F1–F18 pour un usage live hardware acid/tekno. (3) Cherche des bugs non listés. (4) Ne modifie rien : propose des diffs précis et classés par risque. Contraintes : ne supprime aucune fonctionnalité, ne simplifie pas, réponds en français, de façon concise et vérifiable, et dis explicitement ce que tu n'as pas pu vérifier.

---
## Addendum v2
L'état courant est la v2 : lire d'abord `docs/12-V2-CHANGEMENTS-ET-CALIBRAGE.md` et `docs/11-PLAN-TECHNIQUE-PRIORISE.md`. Moteurs séparés : Acidcore et Tribe (`src/styles.js`) ; Acid Tekno et Hardtek restent en v1. Règles de travail inchangées : ne rien simplifier ni supprimer, distinguer règle / hasard / hypothèse, ne rien affirmer sur le son ou le matériel sans test.
