# Limites MIDI restantes de GTS V3 dev.2 — état précis (aucune n'est corrigée)

Gel des fonctionnalités : **rien de ce document n'est implémenté**. Chaque point décrit le comportement **actuel du code** (références `fichier:fonction`), vérifié par un test de **caractérisation** (`tests/v3/test-v3-midi-limites.js`, 25 assertions) qui fige ce comportement, défauts compris : si on corrige un point, le test échoue volontairement et doit être inversé en le disant.

Niveaux de preuve utilisés : **U** = test unitaire, **S** = simulation navigateur (faux Web MIDI), **C** = Chrome avec Web MIDI réel, **M** = matériel réel. **Tout ce qui existe aujourd'hui est U ou S ; C et M : néant** (voir docs/23).

Référence MIDI : 1 pas (double-croche) = 6 impulsions d'horloge ; un Song Position Pointer (F2, 14 bits) compte en « MIDI beats » = 6 impulsions = 1 pas. Après Start, la machine démarre à la première impulsion F8 reçue.

## Synthèse

| # | Point | Statut | Gravité musicale |
|---|---|---|---|
| 1 | Song Position Pointer (F2) | non géré | haute si maître = MPC X / RS7000 avec relocalisation |
| 2 | Continue (FB) et reprise | non géré correctement (redémarre au début) | haute (même cause que 1) |
| 3 | Ordre à même horodatage à l'arrêt | **garanti par la spécification** pour le cas utilisé ; reste non mesuré sur C/M | faible |
| 4 | `clockWhenStopped` | sans effet dans l'application | faible (option jamais exposée) |
| 5 | Esclave, « Suivre le tempo » décoché | comportement incohérent avec le message affiché | moyenne |
| 6 | Esclave → freerun → esclave | **défaut mesuré** : grille des pas décalée de (L mod 6) impulsions | **haute** |
| 7 | Perte puis retour de synchro | partiellement traité ; dépend du défaut 6 | moyenne |

## 1. Song Position Pointer (F2)
- **Code.** `Controller.onInput` ne transmet que les octets ≥ F8 (`midi3.js:isRealtime`) : un message F2 (3 octets) est **supprimé avant tout traitement** (même pas compté). Test L1.
- **Conséquence musicale.** Si la machine maître est relocalisée (ex. mesure 17) puis lancée par Continue, GTS ne le sait pas.
- **Risque matériel.** MPC X et Yamaha RS7000 envoient SPP + Continue quand on les relance depuis une position ; comportement exact de chaque machine **non vérifié** (documentations officielles non consultées).
- **Solution envisageable.** Analyser F2 (octets de poids faible puis fort, 14 bits), mémoriser la position en pas ; sur Continue, démarrer à `tick = position mod cycle` (le cycle est le PPCM des longueurs de pistes, `cycleSteps`). Nécessite que la lecture V2 puisse démarrer à un `tick` arbitraire (à vérifier : état d'évolution, `PS`, `pq`, CC lane).
- **Tests nécessaires.** U : analyse 14 bits (bornes 0 et 16383), SPP puis Continue, SPP pendant la lecture, SPP malformé (octets tronqués) ; S : reprise à `tick` N sans pas dupliqué ni manquant ; M : H-SPP (docs/23).

## 2. Continue (FB) et reprise à la bonne position musicale
- **Code.** `Slave.feed` : Continue met `running = true` **sans** remettre à zéro le compteur d'impulsions ni l'index de pas, donc la **grille horloge** est conservée (test L2). Mais `ui4.js:v4SlaveEvent` traite `continue` **comme `start`** (`v4_startPlay()` → `tick = 0`) et affiche « Continue reçu : redémarrage au début ».
- **Conséquence musicale.** GTS repart de son premier pas alors que la machine reprend en cours de morceau : décalage de phase de mesure (la grille des pas reste, elle, cohérente).
- **Côté maître.** `Master.continue` existe (U) mais l'interface n'envoie jamais FB ni F2 : un Stop suivi d'un Play envoie **Start (depuis le début)**.
- **Risque matériel.** Une machine qui reçoit Start repart de son pas 1 : cohérent avec GTS qui repart de 0 ; le problème n'existe que dans le sens machine → GTS.
- **Solution.** Dépend de 1 (position). Décision à prendre : en l'absence de SPP, Continue doit-il reprendre à la **dernière position jouée par GTS** (reprise vraie, GTS ayant été arrêté par ce Stop) plutôt qu'à 0 ? Changement de comportement à valider avant application.
- **Tests.** U : Continue après Stop à mi-pas (grille) ; S : reprise sans trou ni doublon ; M : H-SYNC-3.

## 3. Ordre des messages de même horodatage à l'arrêt
- **Code.** `SendQueue.stopAll` : pour un Note-On déjà confié avec horodatage futur *t*, envoie Note-Off puis CC123 avec **le même horodatage *t***, dans cet ordre d'appel (test L3).
- **Spécification (lue le 16/12/2026, W3C Web MIDI API).** « Multiple calls to send() with the same timestamp must result in the data being sent in the order the calls were made » ; horodatage zéro ou passé : « sent as soon as possible ». Rien n'est garanti entre un message immédiat et un message futur ; `clear()` existe mais la V3 ne l'utilise pas.
- **Conséquence.** Note de durée nulle (Note-On puis Note-Off au même instant) : peut produire un clic ou une enveloppe amorcée sur certains synthés (hypothèse H4 de docs/18, non entendue).
- **Risque matériel.** Pilote/interface USB qui réordonne ou fusionne : non mesuré.
- **Solution.** Mesure d'abord (H-WEBMIDI-2 : boucle MIDI + enregistrement) ; éventuellement `clear()` si présent et **port dédié**.
- **Tests.** U fait (L3) ; C : enregistrer ce que reçoit une entrée en boucle ; M : écoute de chaque synthé.

## 4. `clockWhenStopped`
- **Code.** `Master.step` honore l'option (test L4, classe seule) mais `ui4.js` construit `new Master({ queue: V4.q })` **sans** l'option, et n'appelle `Master.step` que depuis `v4Tick`, donc **seulement en lecture**. `sanitizeConf` conserve le booléen dans le projet ; il n'a aucun effet et aucune interface.
- **Conséquence.** Une machine esclave qui a besoin d'une horloge permanente (certaines boîtes à rythmes, arpégiateurs) n'en reçoit pas à l'arrêt.
- **Solution.** Minuteur d'horloge indépendant de la lecture quand l'option est active ; case dans le panneau MIDI. Décision : implémenter ou **supprimer le champ** du modèle (suppression = changement de format de projet, à éviter).
- **Tests.** S : horloge régulière à l'arrêt, arrêt net au changement de mode ; M : H-SYNC-4.

## 5. Esclave avec « Suivre le tempo » désactivé
- **Code.** `Slave` continue d'émettre les pas (cadence par l'horloge) mais aucun événement `tempo` (test L5). `S.bpm` reste celui de l'utilisateur ; V2 calcule durées de gate et décalages de swing avec `stepSec(S.bpm)`. Le mode freerun (`v4SlaveEvent`, `lost`) reprend à `S.bpm` alors que le message affiché dit « au dernier tempo ».
- **Même avec « Suivre le tempo » coché** : `S.bpm = clamp(round(bpm), 100, 220)` : tempo externe hors 100–220 ou fractionnaire → durées de gate faussées (environ 10 % trop courtes à 90 BPM ; < 0,5 % pour l’arrondi).
- **Conséquence musicale.** Notes trop courtes/longues (legato, acid) et swing légèrement déplacé quand le tempo interne diffère du tempo réel ; non audible si l'écart est < 1–2 %.
- **Solution.** Base de temps des durées = tempo mesuré (`V4.tempo`) en esclave, sans écrire `S.bpm` ; corriger le message freerun. Change le comportement (S.bpm ne serait plus modifié) : à valider.
- **Tests.** S : durées mesurées en ms pour tempo externe ≠ interne ; M : écoute MB33/Sub Phatty en legato.

## 6. Esclave → freerun → esclave — **défaut mesuré**
- **Code.** À la perte (`Slave.check`), le compteur d'impulsions est **gelé** ; le séquenceur interne continue (`V4.freerun`, `nextT`). À la reprise, le maître a émis L impulsions que l'esclave n'a pas vues, mais le compteur reprend où il s'était arrêté : les pas sont émis à (L mod 6) impulsions de décalage de la grille du maître. Mesure (test L6) : pertes de 1, 3, 7, 9, 45 impulsions → décalages 1, 3, 1, 3, 3 impulsions (≈ 21 à 63 ms à 120 BPM : de 1/6 à une demi-croche). Multiples de 6 : aligné.
- **Conséquence musicale.** Après une coupure de câble ou un hoquet USB, GTS joue décalé d'une fraction de pas par rapport à la machine, **durablement** (jusqu'au prochain Start). De plus la position de mesure en freerun diverge (le séquenceur interne avance à sa propre vitesse).
- **Risque matériel.** Fréquence réelle des pertes sur ton interface : inconnue (M).
- **Solution.** À la reprise : estimer les impulsions manquantes `round((t − dernier_t)/intervalle)` et avancer le compteur, ou resynchroniser sur le prochain Start/Continue. L'alignement de **mesure** (pas seulement de pas) exige 1/2.
- **Tests.** U : inverser L6 (décalage = 0 pour toute perte) ; S : perte de N ms en navigateur ; M : H-SYNC-5 (débrancher/rebrancher).

## 7. Comportement après perte et retour de synchronisation
- **Code (test L7).** Politique `stop` : arrêt à la perte, **le transport reste arrêté au retour** (il faut un Start), sauf « démarrer sur horloge » qui redémarre au **début**. Politique `freerun` : lecture continue, voir 6. `recovered` vide l'estimateur de tempo ; le tempo n'est ré-annoncé que s'il diffère de ≥ 0,5 BPM (donc pas de ré-annonce, et aucun suivi pendant 12 impulsions). La perte n'est détectée **que si le transport tourne** et qu'au moins une impulsion a été reçue.
- **Conséquence.** Un maître arrêté sans Stop (câble tiré à l'arrêt) n'est pas signalé ; en `stop`, la reprise manuelle est nécessaire.
- **Solution.** Dépend de 6 ; indicateur visible de l'état (déjà : `V4.state`).
- **Tests.** U fait (L7) ; S/M : H-SYNC-5.

## Décisions techniques à prendre (par toi)
1. SPP/Continue : implémenter la reprise à la position (1+2) **avant** les essais matériels sur MPC X / RS7000 ? (recommandé : oui)
2. Défaut 6 : corriger le décalage de grille par estimation des impulsions manquantes, ou imposer un Start après perte ?
3. `clockWhenStopped` : implémenter ou retirer l'option (le retrait casse le format de projet : à éviter).
4. Base de temps des durées en esclave : tempo mesuré (au lieu de `S.bpm`) ; plage 100–220 conservée ?
5. Continue sans SPP : reprendre à la dernière position GTS plutôt qu'à zéro ?

---
**Mise à jour dev.3 (19/12/2026)** : les 5 recommandations ci-dessus ont été appliquées ; voir docs/26. Le texte qui précède décrit la dev.2.
