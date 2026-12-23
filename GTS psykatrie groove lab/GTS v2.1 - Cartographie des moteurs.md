# Cartographie exacte des moteurs musicaux (référence v2.1 — inchangée en v2.2)

**Statut du document : référence technique à conserver.** `src/styles.js` est **inchangé** en v2.2 ; la génération, la mutation, l'évolution et le morph aussi (golden G2 : 24/24 identiques). Cette cartographie décrit donc aussi les capacités musicales de la v2.2. Elle ne doit pas être reformulée en « chaque style a son propre moteur » : c'est inexact.

Méthode : lecture de `src/engine.js` et `src/styles.js` de la référence v2.1 **et** vérification exécutée (dispatch, effet des macros) sur ce code. Rien n'a été défendu a priori : la formulation précédente « chaque style a son moteur » était **inexacte** ; le constat de ChatGPT est confirmé.

## 1. Fonctions réellement appelées (vérifié par exécution)
Aiguillage : `genTrack(S,t,r)` (engine.js) = `ENGINES[S.style]` s'il définit la piste `t.id`, sinon `genLegacy(S,t,r)`.

| Style | kick | clap | hat | perc | acid | lead | Longueurs imposées (`layout`) | Macros `S.char` |
|---|---|---|---|---|---|---|---|---|
| Acid Tekno (`acid`) | genLegacy | genLegacy | genLegacy | genLegacy | genLegacy | genLegacy | aucune | défaut ; **sans effet sur la génération** |
| Hardtek (`hardtek`) | genLegacy | genLegacy | genLegacy | genLegacy | genLegacy | genLegacy | aucune | défaut ; **sans effet sur la génération** |
| Acidcore (`core`) | moteur | moteur | moteur | **genLegacy** | moteur | **genLegacy** | acid 32, lead 32, perc 16 | stab .8 vari .35 cplx .55 chaos .15 ; effectives |
| Mental / Tribe (`tribe`) | moteur | moteur | moteur | moteur | moteur | moteur | perc 24, lead 20, acid 16 | stab .7 vari .4 cplx .6 chaos .2 ; effectives |

Moteurs enregistrés : `registerEngine('core', ACIDCORE)` et `registerEngine('tribe', TRIBE)` (styles.js l.187–188). Le commentaire d'en-tête de styles.js l'annonce : « Les moteurs acid et hardtek ne sont pas encore séparés : ils utilisent toujours genLegacy ».
Vérifié : changer `S.char` ne modifie **pas** les patterns générés en `acid`/`hardtek` (identiques), mais les modifie en `core`/`tribe`. Pour `acid`/`hardtek`, les curseurs « Caractère » ne règlent donc que la résistance du noyau en mutation, et `t.core` est toujours vide (aucune mémoire de noyau) ; `S.char.stab` n'a alors aucun effet.

## 2. Fonctions communes à tous les styles
`genTrack`, `trackRng` (un flux aléatoire indépendant par piste : `h32(id, salt, seed)`), `generateAll`, `mutateTrack` (mutation **identique pour tous les styles** : bascule d'activation 34 %, degré ±1–2, octave, accent/slide pour acid, `n` hat/perc, vélocité ; résistance du noyau `core` selon `S.char.stab`), `evolve/evoBar` (mutation périodique par piste, retour au pattern initial, couches), `morphTo` (par `hash01`), `stepEvent/trackEvent/tickEvents/renderEvents` (durées, probabilité par pas, swing, slides), export SMF. Aucune de ces fonctions ne dépend du style, sauf via `S.char`, `t.core` et les réglages d'évolution initiaux (`E.evo`).
Génération : **chaque piste est générée seule** (flux et fonction indépendants) ; aucune piste ne lit une autre piste. La seule dépendance inter-pistes est la longueur (layout) et le PPCM d'affichage (`cycleSteps`).

## 3. `genLegacy` — règles par piste (utilisé intégralement par acid et hardtek ; par perc et lead de core)
Paramètres de style lus (STYLES) : `kick` (`floor` | `rolling` | autre = `broken`), `motif`, `acc`, `sl`, `percLen`, `dens` par piste.
- **kick** : `floor` (acid) : pas 0 de chaque temps à 118, contretemps (b=2) à prob. d×.25, autres temps impairs d×.1 ; `rolling` (hardtek, core) : temps + b=3 à prob. .2+d×.45 + b=2 à d×.25 ; sinon (tribe, inutilisé car moteur propre) positions fixes 0/8 + liste de pas à prob. .15+d×.4.
- **clap** : pas 4 et 12 (mod 16, `bar%8===4`) à 110 ; pas ≥ 12 à prob. d×.4 ; fantôme à d×.06.
- **hat** : b=2 à 100 ouvert (prob. .92) ; b impair à prob. d ; b pair à d×.35.
- **perc** : rotation euclidienne : k = 2+d×n×.5 pas actifs répartis par `((i+rot)*k)%n<k`, voix 0–3 aléatoires, probabilité 70/100.
- **acid / lead** : un motif court (acid : min(`motif`,n) ; lead : max(4, n/2)) de marche aléatoire de degrés (acid : pas −3…+3 ; lead : tirage dans [0,2,4,0,7,4,2,6]), accents/slides aléatoires (`acc`, `sl`), puis **recopie du motif** sur toute la longueur avec 10 % + (1−d)×6 % de perturbations ; l'acid ajoute un pas final aléatoire.
Différences acid ↔ hardtek : **uniquement des paramètres** : bpm 160/178, gamme Phrygien / Mineur naturel, kick `floor`/`rolling`, motif 8/4, accent .3/.2, slide .22/.1, percLen 12/16, densités par piste. Même grammaire.

## 4. Grammaires propres (styles.js)
**Acidcore** (`core`, 4 pistes) : kick quatre-à-l'étage + double-kick de fin de mesure à prob. selon `vari`, rare pas 10 selon `chaos` ; clap temps 2/4 + roulement vers la mesure suivante (prob. `cplx`) ; hat ouvert sur contretemps de croche + notes fermées selon densité ; **acid** : cellule obsessionnelle de 4 ou 8 pas (selon `cplx`), gabarit d'accents parmi 4, appel/réponse sur 2 mesures (la mesure 2 recopie la 1 plus ou moins fidèlement selon `stab`), notes de tension (b2, b5) dans un pool, **résolution** de fin de phrase (approche par b2, tonique accentuée en slide), phrase « ouverte » ailleurs ; `t.core` = cellule + pas accentués. Perc et lead : `genLegacy`.
**Tribe** (`tribe`, 6 pistes) : kick brisé 0/8 + positions de syncope selon `cplx` ; clap pas 12 (+ pas 4 une fois sur .55) ; hat : accents sur les débuts de groupe **3+3+2** (S332), hat ouvert pas 14 ; **perc** : rythmes additifs 3+3+3+2+4, tom sur chaque début de groupe, levée, **second cycle indépendant décalé** (contre-rythme), ghosts selon `chaos` ; **acid** : basse rare calée sur 3+3+2 avec durée = taille du groupe ; **lead** : stabs sur un cycle de 20 pas par groupes de 3–5. Longueurs différentes par piste (16/24/20) = polymétrie réelle. `t.core` renseigné pour kick, hat, perc, acid, lead.

## 5. Différences de grammaire vs différences de paramètres
- Vraies grammaires distinctes : **tribe** (toutes pistes) et **core** (kick, clap, hat, acid).
- Simples paramètres du même générateur : **acid** vs **hardtek** entre eux, et perc/lead de **core**.

## 6. Limites réelles constatées dans le code (sans extrapolation)
- Aucune relation entre pistes à la génération (ni réponse, ni évitement de collision, ni cohérence harmonique acid↔lead : ils ne se lisent pas).
- Pas de notion de phrase/tension hors la résolution de l'acid d'Acidcore et les groupes 3+3+2 de Tribe ; pas de structure de morceau (breaks, montées), pas de transitions.
- `mutateTrack` est unique et ignore le style (même mutation pour une basse Tribe 3+3+2 que pour un motif acid) : le noyau `core` n'existe que pour core/tribe.
- Acid Tekno et Hardtek n'ont ni noyau d'identité, ni macros effectives, ni layout.
- Les macros « Caractère » n'agissent que sur 2 styles sur 4.
- Les moteurs core/tribe sont des hypothèses musicales de départ (en-tête de styles.js, docs/12) : non confrontées à un corpus.
- Non vérifié ici : qualité musicale réelle de chaque style (aucune écoute) ; couverture statistique : voir docs/STATS-EMPIRIQUES.md.

## 7. Classement des capacités : existe / partiel / limite connue / proposition V3
**① Existe effectivement dans le code (vérifié)**
- Aiguillage `genTrack` : moteur du style si défini pour la piste, sinon `genLegacy` (engine.js).
- `genLegacy` complet (6 pistes) ; ACIDCORE (kick, clap, hat, acid) ; TRIBE (6 pistes) ; enregistrement `registerEngine('core'|'tribe', …)`.
- Flux aléatoire **indépendant par piste** (`trackRng` = h32(id, sel, seed)), donc reproductibilité par seed et verrouillage/redimensionnement d'une piste sans décaler les autres.
- Macros `S.char` effectives sur Acidcore et Tribe ; noyau `t.core` renseigné par ces deux moteurs ; `mutateTrack` commun avec résistance du noyau (`stab`).
- Évolution (mutation périodique par piste, retour, couches), morph, export SMF, routage MIDI.
**② Seulement partiellement implémenté**
- Acidcore : 4 pistes sur 6 ont une grammaire propre (perc et lead = `genLegacy`).
- Macros « Caractère » : effectives sur 2 styles sur 4 ; noyau `t.core` : 2 styles sur 4.
- Layouts (longueurs imposées) et polymétrie : Acidcore et Tribe seulement.
- Phrase avec résolution : seulement l'acid d'Acidcore ; structure en groupes 3+3+2 : seulement Tribe.
**③ Limites connues (constatées dans le code)**
- (L1) **Acid Tekno et Hardtek reposent entièrement sur `genLegacy`** : même grammaire, différences de paramètres uniquement.
- (L2) **Aucune coordination musicale entre pistes**, pour les **quatre** styles, y compris Acidcore et Tribe : aucune piste ne lit une autre à la génération ; les seules relations sont les longueurs imposées et le calcul du cycle d'affichage.
- (L3) `mutateTrack` identique pour tous les styles et tous les rôles (pas de grammaire de mutation par style/rôle).
- (L4) Pas de structure de morceau (breaks, montées, transitions), tension limitée à la résolution d'une phrase d'acid Acidcore.
- (L5) **Hypothèses musicales d'Acidcore et de Tribe non validées** par écoute ni par comparaison à un corpus : leur qualité musicale réelle reste à évaluer.
**④ Propositions de conception V3 (non décidées, périmètre de réflexion)**
- Deux problèmes **distincts**, à ne pas confondre : **P1** — remplacer `genLegacy` pour Acid Tekno et Hardtek par des grammaires réellement distinctes (corrige L1) ; **P2** — passer d'une génération indépendante de pistes à une génération coordonnée (corrige L2, concerne les quatre styles).
- Musical DNA (identité globale, paramètres de caractère effectifs pour chaque style), mutations adaptées au rôle et au style, structures de phrases / tension / transitions, évolution à long terme, intelligence hybride avec contrôle humain prioritaire : voir docs/19.
