# GTS V3 — état du développement (3.0.0-dev.2)

Ce document sépare strictement : **FAIT ET TESTÉ**, **TESTÉ EN SIMULATION UNIQUEMENT**, **NON FAIT / PROPOSÉ**, **HYPOTHÈSES MUSICALES**.
Rien ici n'est une validation sur matériel.

## 1. Ce qui a été construit

| Phase | Contenu | Statut |
|---|---|---|
| 0 Socle | arbre `gts-v3` copié de la V2.2 ; `src/v3/` (espace de noms `GTS3`) ; `build.js` étendu ; manifeste SHA-256 des fichiers V2 ; contrats de ports (`ports.js`) ; bundle moteur portable `dist/gts3-engine.js` | fait et testé |
| 1 Moteur V3 | DNA, relations (avoid / follow / complete / respond), grammaire **Hardtek** (kick / clap / hat coordonnés), `compose` (all / one / recoordinate), rapports tracés, graine V3 | fait et testé |
| 2 Interface HTML | panneau « Composition coordonnée » : bascule V2/V3 sans perte, Recomposer, Recoordonner, forces de relations, comparaison V2/V3 (via Morph A/B), export compatible V2, sauvegarde/chargement V3, autosave | fait et testé (Chromium headless) |
| 3 MIDI | file d'envoi multi-ports, **maître** (Start/Stop/Continue + horloge 24 ppqn), **esclave** (suivi du tempo, perte d'horloge configurable), anti-boucle, routage piste→port, **CC configurables** (plage, inversion, valeur initiale, DNA, automations, learn, profils utilisateur) | logique et branchement testés **en simulation** ; **aucun test sur matériel** |
| 4 Plugin | recherche de faisabilité seulement (voir §6) | **non commencé** |

## 2. Architecture (un moteur, des adaptateurs)

```
 engine.js + styles.js (V2, inchangés)  ─┐
 src/v3/core3 dna relations grammars      │  moteur PORTABLE : aucun accès DOM/Web
        grammar-hardtek compose cc        │  (vérifié : exécution dans un contexte vide,
        midi3 transport serialize ports  ─┘   analyse statique, exécution SANS globaux V2)
            │  ports (contrats : midiOut, midiIn, clock, storage ; capacités déclarées)
 ┌──────────┴────────────┬──────────────────────────┐
 HTML (ui1 ui3 ui4 ui2)   plugin (à faire)           application native (à faire)
 Web MIDI / Web Audio     SDK plugin                 MIDI natif
```
- Le HTML reste la **version de référence** ; `dist/gts3-engine.js` est le même moteur sans interface (ce que chargera un test ou un moteur JS embarqué).
- Trois versions distinctes : application `3.0.0-dev.2`, format de projet `v:3` (V2 = `v:1|2`), générateurs `GENERATOR_VERSION = 1` (même graine + mêmes réglages + même version = même résultat).
- **Les capacités du navigateur, d'un plugin et d'une application native ne sont pas supposées identiques** : les adaptateurs déclarent `caps` (horloge, transport, cc, note). Pour Web MIDI, aucune capacité n'est exposée par le navigateur : toutes sont supposées présentes et le choix des sorties d'horloge sert de filtre.

## 3. Garanties V2 (vérifiées)
- `engine.js`, `styles.js`, `audio.js`, `standalone-shim.js` : **octet pour octet** identiques à la V2.2 (SHA-256, `tests/v3/test-v2-intact.js`). La V3 n'enveloppe `audio.js` qu'à l'exécution (`ui4.js`), sans le modifier.
- `ui1.js`, `ui2.js`, `head.html` : seules des lignes balisées `V3` diffèrent (1 + 7 + 1 lignes d'accroche ; test sur les copies de référence `tests/v3/baseline/`).
- Golden V2 (144 combinaisons), non-régression B1–B4, 88 assertions historiques, exports SMF validés en Python : inchangés, 0 échec.
- Projets V2 : `sanitizeProject(V2) ≡ sanitizeState(V2)` (états et notes identiques, 12 projets). Un fichier V3 (`v:3`) est **refusé explicitement** par une V2.2 (jamais lu en silence avec perte du DNA). « Exporter compatible V2 » produit un `v:2` sans DNA/MIDI, lu sans aucune note.
- En mode V2 (`genVersion` absent ou 2), tout est inchangé : Gen/Tout générer appellent les générateurs V2 (testé : sortie identique au générateur V2 à graine égale).

## 4. Comportements demandés (mission) — état
| Exigence | Réalisation | Test |
|---|---|---|
| Generate All = composition globale | `compose('all')` : verrouillés = contexte fixe, rôles Hardtek en ordre de priorité, perc/acid/lead = V2 aux graines V2 | I3 : identique à V2 (4 styles × 3 graines) |
| Gen individuel : cible régénérée, autres fixes | `compose('one')` | I7 : 5 autres pistes octet pour octet identiques |
| « Recoordonner » explicite | `compose('recoordinate')`, corrections bornées (≤ 15 % des attaques), tracées | I8 : réduit les collisions 54/55 ; jamais d'aggravation ; point fixe ≤ 6 appels |
| Lock jamais modifié par la coordination | piste Lock = contexte, jamais cible ; collisions restantes **rapportées** | I5 + navigateur B5 |
| Mute reste dans le contexte | contexte construit sur toutes les pistes | I6 (60 sels) + contrôle positif |
| Force de relation continue 0–1 (0 = libre) | tolérance `floor((1−force)×événements)` + pondération des probabilités | I4 (force 0 ≡ génération indépendante), I9 (monotone) |
| Corrections automatiques limitées et traçables | budget, journal `repairs`, rapport par relation | U5, rapport affiché |
| Déterminisme | graine V3 par rôle ; `compose` pure (S non modifié) | I1, I2, B3, P4 (bundle = sources) |
| Pas de grammaires complètes avant la tranche | seule Hardtek (kick/clap/hat) | — |

## 5. MIDI : maître ET esclave, CC configurables (SIMULATION)
- **Maître** : FA au 1ᵉʳ pas, 6 impulsions F8 par pas (24 ppqn), intervalle exact (15,625 ms à 160 BPM, vérifié sur les horodatages), suit les changements de tempo en lecture ; FC à l'arrêt avec annulation des impulsions non parties ; choix des sorties.
- **Esclave** : estimation du tempo (médiane + rejet des intervalles aberrants, ±3 % avec 15 % de gigue simulée), pas cadencés par l'horloge (1ᵉʳ pas sur la 1ʳᵉ impulsion après Start), Stop, Continue, **transport et horloge séparés** (`Suivre le tempo`, `Suivre Start/Stop`, `Démarrer sur la 1ʳᵉ horloge`), perte d'horloge : *arrêter* ou *continuer sur l'horloge interne*, délai réglable.
- **Un seul mode à la fois** : en Maître l'horloge entrante est ignorée (comptée), en Esclave rien n'est renvoyé (pas de Thru d'horloge) ; avertissements si une sortie porte le nom de l'entrée.
- **Routage** par piste vers un port ; port absent = notes **jamais** envoyées ailleurs ; avertissements de conflits de canal (pistes mélodiques) ; doublons exacts supprimés ; Note-Off + CC123 à l'arrêt.
- **CC** : n° 0–127, canal (piste/appareil/explicite), port, min/max, inversion, valeur initiale (envoyée au démarrage), activation individuelle, sources manuel / DNA (énergie, syncope, remplissage) / automations (rampe, aller-retour, aléatoire déterministe, pas), envoi seulement si la valeur change, curseur de test, **MIDI learn**, profils d'appareil créés par l'utilisateur (import/export JSON), tout enregistré dans le projet (`v3midi`).
- **Aucun profil de machine fourni** (Sub Phatty, K-2, MB33, Shruti-1, MPC X, RS-7000) : je n'invente pas de numéros de CC. Ma recherche de documentation officielle a été interrompue (limite d'usage) ; les profils vérifiés viendront après lecture des documents constructeurs.
- **Limites connues** (mises à jour par le contre-audit, voir `docs/21-CONTRE-AUDIT-V3.md` ; analyse détaillée de chaque point : `docs/22-LIMITES-MIDI-RESTANTES.md`) : (1) Continue (FB) redémarre au début et **Song Position Pointer (F2) n'est pas géré** : une machine maître qui reprend au milieu d'un morceau n'est pas suivie ; (2) l'esclave écrit `S.bpm` (limité 100–220, arrondi à l'entier) ; si « Suivre le tempo » est décoché, durées de gate et swing restent calculés sur le tempo interne ; (3) conversion audio→MIDI : minimum glissant sur 20 s, pente limitée à 200 ppm (hypothèse, non mesurée sur une vraie carte son) ; (4) l'option `clockWhenStopped` fonctionne dans la classe Master (testée seule) mais **l'interface ne la transmet pas et n'appelle jamais le maître à l'arrêt** : aucun effet dans l'application ; (5) pas d'éditeur graphique de la liste des CC d'un profil (édition JSON) ; (6) bascule esclave → freerun → retour : **défaut mesuré**, la grille des pas reste décalée de (L mod 6) impulsions après une perte de L impulsions (docs/22 §6) ; (7) CC 7 bits uniquement : ni NRPN/RPN, ni 14 bits, ni pitch-bend/aftertouch ; (8) en esclave, la lecture est décalée de « Avance (ms) » (30 par défaut, réglable 0–100) par rapport à l'horloge reçue, plus les latences réelles du port et de la machine, non compensables ici ; (9) à l'arrêt, l'ordre des messages de même horodatage (Note-On puis Note-Off de durée nulle) suppose que le navigateur respecte l'ordre d'envoi.

## 6. Plugin DAW (Phase 4) — non commencé
Résultats partiels de recherche (sources officielles/secondaires mêlées, à re-vérifier avant décision) : Ableton Live charge VST2/VST3/AU en *instruments* sur pistes MIDI ; récupérer la **sortie MIDI** d'un plugin se fait en routant une seconde piste MIDI vers la piste du plugin (« MIDI From ») ; les plugins VST3 « effet MIDI » ne sont pas chargés comme effets MIDI par Live ; Max for Live (MIDI Effect) est la voie la plus sûre pour émettre du MIDI et peut héberger du JavaScript ; l'envoi direct d'un VST3 vers un port matériel depuis Live n'est pas documenté. Non étudiés : moteur JS embarqué dans un plugin, application native, CLAP, AU. **Aucune de ces affirmations n'a été testée dans Live.** Le moteur est prêt pour cette étape (bundle portable sans DOM).

## 7. Hypothèses musicales (à corriger à l'oreille)
Grammaire Hardtek : kick 4 temps fixes + cellules de roll hors temps (budget borné par l'énergie) ; clap 4/12 + remplissage des 4 derniers pas ; hat croches en contretemps + doubles-croches qui évitent le kick. Phrase de 32 pas. Les statistiques mesurent la **structure** (coordination, ancres, densité), pas la qualité musicale. La diversité mesurée (188 motifs de kick et 200 de hat sur 200 graines, contre 76 et 176 en V2) est **élevée** : ce n'est pas un gage de qualité — risque de motifs trop aléatoires pour du hardtek ; à juger à l'écoute (protocole L1, §9).

## 8. Résultats mesurés (200 graines, `tests/v3/test-v3-musical.js`)
| métrique | V3 | V2 hardtek | V3 force 0 (ablation) |
|---|---|---|---|
| hat sur kick (même projet) | 0,097 | 0,237 | 0,206 |
| t apparié même/mélangé | −9,37 | 1,29 | −0,01 |
| clap sur roulement de kick hors temps | 0,040 | 0,089 | 0,195 |
| attaques par mesure (kick+clap+hat) | 14,3 | 16,3 | 15,3 |
Lecture : la coordination vient bien des relations (ablation ≈ 0), V2 n'en a pas. C'est une propriété de structure construite exprès : elle montre que le mécanisme fonctionne, pas que le résultat sonne mieux.

## 9. À faire par toi (rien de ceci n'est validé)
**H-SYNC (matériel)** : H-SYNC-1 maître vers chaque machine (Start, tempo, stabilité sur 10 min) ; H-SYNC-2 premier F8 après Start (certains appareils attendent un délai : à observer) ; H-SYNC-3 esclave depuis une machine ou un DAW (tempo, Start/Stop, perte d'horloge en débranchant) ; H-SYNC-4 latence constante de l'esclave (`V4_LEAD` = 30 ms, à comparer à l'oreille) ; H-ROUTE : chaque port/canal reçoit bien ses pistes ; H-CC : chaque CC saisi/learn fait bien ce que tu attends sur chaque machine ; H-WEBMIDI : Chrome réel (autorisation, noms de ports, `timeStamp` entrant) ; et les H1–H10 de la V2.2 (B2 non validé pour le concert).
**L1 écoute à l'aveugle** : « Comparer V2 / V3 » (même graine) → Morph 0 % / 100 % ; noter pour 10 graines laquelle tu préfères sans savoir laquelle est laquelle (demande à quelqu'un de cacher la position).

## 10. Divergences par rapport à la conception (doc 2) — décisions d'implémentation
- `scope` d'une relation = **ensemble de positions nommé** défini par la grammaire (`beat`, `backbeat`, `offbeat`…), au lieu de `all|anchor|off-anchor`.
- Une relation exige `priorité(source) < priorité(cible)` : pas de cycle possible, vérifié à l'assainissement du DNA.
- Gen individuel sur une piste Lock : comme en V2, l'ordre explicite de l'utilisateur prime (seule la **coordination** ne touche jamais un Lock).
- Le DNA et les réglages MIDI d'un projet en mode V2 sont conservés « dormants » (`genVersion:2`) pour que le retour V2→V3 soit sans perte.

---
**dev.3** : gel levé, moteur de son, mode instrument, skins — voir docs/26.
