# HI-GTS — Audit complémentaire MIDI : cycle de vie des notes et des ports

**Date de l'audit :** 2026-12-26  
**Source de l'audit :** rapport indépendant Grok fourni par le responsable du projet  
**Commit examiné :** `8e6d126761d2acccd8e159724b08652ce09bdbb0`  
**Périmètre annoncé :** `src/v3/midi3.js` (`SendQueue`), `transport.js`, `ports.js`, câblage `ui4.js`  
**Nature :** analyse statique rapportée ; lecture seule ; aucune mesure matérielle  
**Statut de preuve :** constats attribués à l'audit Grok, non reproduits indépendamment dans ce document

> Ce document conserve les observations et recommandations de l'audit. Il ne constitue ni une validation matérielle, ni une preuve que les correctifs proposés ont été implémentés. Les comportements des périphériques MIDI restent dépendants des appareils, pilotes et adaptateurs.

## 1. Résumé

L'audit rapporte que la file V3 suit les Note On effectivement envoyés au moyen d'un registre logiciel (`ledger`). `stopAll()` tente d'émettre un Note Off pour chaque entrée encore active, puis un CC123 sur les canaux concernés. Il traite également le cas d'un Note On déjà confié à l'adaptateur avec un timestamp futur : le Note Off correspondant est programmé au même timestamp afin d'éviter qu'il ne précède le Note On.

Le défaut principal rapporté concerne le retrait d'un port :

- `removePort(name)` supprime le port et filtre les messages encore en file ;
- il ne déclenche pas de panic ;
- il ne purge ni ne marque les entrées du ledger correspondant à ce port ;
- l'appel de détection de disparition dans `ui4.js` appelle ce retrait sans panic préalable.

Une note déjà envoyée peut donc rester tenue côté appareil alors que le logiciel a perdu le moyen de lui adresser son Note Off. C'est un **risque de cycle de vie logiciel identifié par l'audit** ; le comportement réel d'un appareil débranché ou reconnecté n'a pas été mesuré.

**Verdict rapporté :** le mécanisme de `stopAll()` est plus élaboré qu'un simple CC123 global, mais la gestion de déconnexion et de retrait de port est incomplète. Le point doit être traité avant toute revendication de fiabilité MIDI en studio.

## 2. Éléments observés dans l'audit

### 2.1 Ledger et `stopAll()`

L'audit décrit les comportements suivants :

| Opération | Comportement rapporté |
|---|---|
| Note On envoyé avec succès par `pump` | Ajout d'une entrée `{ port, ch, note, on: ts, off: false }` |
| Note Off envoyé | Marquage de la première entrée correspondante (port/canal/note) comme terminée |
| Nettoyage | Lorsque le ledger dépasse 512 entrées, les entrées terminées sont filtrées |
| `stopAll()` | Tente les Note Off pour les entrées actives, puis CC123 sur les canaux des ports concernés ; vide ensuite le ledger |
| Note On déjà confié avec timestamp futur | Note Off au même timestamp si le timestamp du On est supérieur à l'heure courante |
| Caps CC absente | CC123 omis si `caps.cc === false` |

Le ledger décrit un état logiciel, pas un accusé de réception du synthétiseur. Le succès de l'appel `send()` ne prouve pas que le périphérique a reçu ou appliqué le message.

### 2.2 Retrait de port

L'audit rapporte que `removePort(name)` effectue essentiellement :

```js
ports.delete(name);
q = q.filter(m => m.port !== name);
```

Conséquences décrites :

- les messages encore en file, y compris les Note Off futurs, sont supprimés ;
- les messages déjà confiés à l'adaptateur ne peuvent pas être annulés par ce filtrage ;
- le ledger n'est pas réconcilié ;
- aucun panic n'est tenté ;
- un appel ultérieur à `stopAll()` ne peut plus adresser le port si celui-ci n'existe plus dans le registre.

L'audit identifie également `ui4.js` comme appelant de `removePort` lors de la disparition d'une sortie Web MIDI, sans `stopAll()` préalable.

### 2.3 Transitions et horloge

L'audit signale l'absence d'un invariant unique garantissant une politique de libération des notes pour toutes les transitions :

- changement de mode pendant la lecture ;
- perte d'horloge en mode Slave ;
- retrait à chaud d'un port ;
- transition Master vers un autre mode.

Le comportement exact dépend du câblage UI et du chemin de transition. Les cas non couverts par un appel explicite à `stopAll()` sont à vérifier dans le code avant correction.

## 3. Risques et limites du modèle

| Cas | État logiciel rapporté | Risque ou limite |
|---|---|---|
| Note On envoyé, puis port retiré | Entrée ledger conservée, mais port inaccessible | Note potentiellement tenue côté appareil |
| Note Off encore en file, puis port retiré | Note Off supprimé de la file | Le On déjà envoyé peut ne jamais être compensé |
| Port retiré, puis `stopAll()` | Port absent ; envoi conditionné à la présence du port | Ledger logiciel et état matériel divergent |
| Reconnexion sous le même nom | Anciennes entrées ledger possibles | Un Off tardif pourrait être adressé au nouvel adaptateur |
| Perte d'horloge Slave | Le transport peut s'arrêter sans panic intrinsèque au Slave | Libération des notes à garantir par la couche propriétaire |
| Même note/canal jouée plusieurs fois | Association On/Off décrite par port/canal/note, sans identifiant de voix | Comportement dépendant du synthétiseur et de sa gestion des notes empilées |

Les conséquences côté appareil sont des **hypothèses de risque**, non des résultats de test matériel.

## 4. Contrat de correction recommandé

Le rapport propose une primitive de panic ciblée par port. Pour éviter qu'un état logiciel ne prétende confirmer une libération qui n'a pas pu être envoyée, la correction devrait distinguer explicitement :

- **released/sent** : message de libération remis à l'adaptateur ;
- **unconfirmed** : port déjà indisponible ou envoi ayant échoué ;
- **cancelled** : message futur supprimé avant d'avoir été envoyé.

Une proposition de contrat :

1. Introduire `panicPort(name, reason)`, limité aux notes actives associées au port.
2. Tant que l'adaptateur est encore disponible, tenter les Note Off correspondants et les messages de panic prévus par la politique.
3. Si l'envoi échoue ou si le port est déjà mort, conserver un événement de diagnostic `unconfirmed_release` ; ne pas présenter cette libération comme confirmée côté appareil.
4. Réconcilier le ledger de ce port sans laisser d'entrées actives orphelines.
5. Ensuite seulement, supprimer les messages en attente, retirer le port et incrémenter sa génération.
6. Associer chaque message en file et chaque entrée de note à une génération de port (`portEpoch`) afin qu'une reconnexion sous le même nom ne réutilise pas l'état d'une ancienne connexion.
7. Garantir une politique explicite de libération lors de toute sortie de lecture, changement de mode, perte d'horloge avec politique Stop et changement de route.

### 4.1 Sémantique de panic

Le panic doit rester **scopé aux ports ayant des notes actives**, plutôt que d'envoyer aveuglément des messages à toutes les sorties du système.

CC123 (All Notes Off) est utile, mais ne doit pas remplacer les Note Off individualisés. CC120 (All Sound Off) et CC121 (Reset All Controllers) peuvent être étudiés comme options configurables, pas ajoutés sans contrat produit ni vérification de leurs effets sur les machines ciblées.

### 4.2 Comptage des notes répétées

Le modèle actuel décrit par l'audit associe les Note On/Off par port, canal et note, sans voice ID ni compteur de stack. Une correction éventuelle avec compteur doit définir précisément les règles pour :

- deux Note On identiques avant le Note Off ;
- plusieurs Note Off identiques ;
- notes chevauchantes émises par des pistes différentes ;
- routage de plusieurs pistes vers le même port/canal ;
- panic partiel d'une piste contre panic global d'un port.

Un compteur par note peut être insuffisant si le système doit libérer les notes par piste : il faudra alors conserver l'identité de la piste ou du propriétaire de l'événement.

## 5. Ordre des opérations et concurrence

L'audit rapporte un tri de file par timestamp, priorité, puis séquence ; le transport Stop peut être envoyé avant le panic des notes selon le câblage UI. Il faut définir et tester l'ordre contractuel entre :

- Stop MIDI (FC) ;
- Note Off individualisés ;
- CC123 et éventuels messages de panic optionnels ;
- suppression des messages futurs ;
- invalidation de la génération du port.

Le fait que JavaScript exécute le code sur un seul thread ne suffit pas à documenter tous les cas de réentrance, callbacks, timestamps déjà remis à l'adaptateur ou opérations asynchrones. Le contrat doit préciser ce qui est annulable et ce qui ne l'est plus après remise à l'adaptateur.

## 6. Matrice de tests mock à ajouter

Ces tests sont automatisables avec des adaptateurs factices enregistrant les messages émis. Ils valident la logique logicielle uniquement.

| ID | Séquence | Attendu logiciel |
|---|---|---|
| MIDI-LC-A1 | Note On → `stopAll()` | Note Off tenté, CC123 selon caps, ledger réconcilié |
| MIDI-LC-A2 | Note On → `removePort()` → `stopAll()` | Reproduire le défaut actuel puis vérifier le correctif : panic tenté avant retrait |
| MIDI-LC-A3 | Note On envoyé + Note Off futur en file → retrait | Aucun Note Off supprimé silencieusement sans politique de libération/diagnostic |
| MIDI-LC-A4 | Note On timestamp futur déjà remis à l'adaptateur → `stopAll()` | Note Off au même timestamp selon le contrat existant |
| MIDI-LC-A5 | 100 cycles Note On / Stop | Ledger borné et cohérent, aucune croissance orpheline |
| MIDI-LC-A6 | Deux ports actifs → panic global | Panic tenté sur les deux ports |
| MIDI-LC-A7 | Même note/canal jouée deux fois | Sémantique de stack documentée et testée |
| MIDI-LC-A8 | Stop transport + panic notes | Ordre exact des messages vérifié |
| MIDI-LC-A9 | Changement Master → Internal pendant une note | Politique de libération exécutée |
| MIDI-LC-A10 | Caps sans Note On ou CC | Message bloqué comptabilisé ; aucun état actif fictif |
| MIDI-LC-A11 | Retrait puis reconnexion sous le même nom | Anciennes générations invalides ; aucun Off ancien vers le nouveau port |
| MIDI-LC-A12 | Perte d'horloge Slave avec politique Stop | Panic notes appelé par le propriétaire du transport |

**Important :** les tests A2/A3 doivent d'abord pouvoir documenter le défaut sur le candidat audité, puis être conservés comme tests de non-régression après correction.

## 7. Campagne matérielle requise

Aucun des points suivants n'est validé par le présent document. Une campagne sur matériel réel devra couvrir au minimum :

- débrancher physiquement un périphérique pendant qu'une note est tenue ;
- tester une reconnexion et un changement de port ;
- tester HI-GTS avec Ableton Live 12 et une machine MIDI externe ;
- tester un appareil dont la gestion de CC123 est connue comme limitée ou ignorée ;
- répéter au moins 100 cycles Start/Stop ;
- vérifier les notes bloquées, les notes coupées trop tôt et les messages reçus après reconnexion.

Les résultats devront inclure les modèles d'appareils, pilotes, ports, version du navigateur/host, séquences exactes et journaux MIDI. Une simulation mock ou Web MIDI ne remplace pas ces essais.

## 8. SPP Master — décision séparée

L'audit rapporte une réception SPP côté Slave, mais ne démontre pas une émission SPP côté Master. L'émission SPP (F2) ne doit pas être ajoutée implicitement à la correction du cycle de vie des notes.

Décision produit à prendre séparément : l'émission SPP est-elle nécessaire pour les cibles HI-GTS, notamment lorsqu'un seek utilisateur doit repositionner un esclave ou un DAW ? Si oui, définir le contrat de position, l'ordre relatif avec Stop/Start et la conversion cohérente en pulses MIDI Clock avant implémentation.

## 9. Priorités proposées

| Priorité | Sujet | Condition de clôture |
|---|---|---|
| P0 | Panic ciblé avant retrait de port et réconciliation du ledger | Tests mock de retrait, Note Off en attente et reconnexion |
| P1 | Invariant de libération sur changement de mode et perte d'horloge Stop | Tests de transitions couvrant tous les chemins UI/transport |
| P1 | Génération de port et prévention des messages orphelins | Tests retrait/reconnexion sous même nom |
| P1 | Sémantique des notes répétées et ownership par piste | Contrat écrit + tests de stack et de panic partiel |
| P1 | Politique de preuve MIDI matériel | Campagne documentée avant toute revendication de fiabilité studio |
| P2 | CC120/CC121 configurables | Décision produit et tests de compatibilité |
| P2 | SPP Master | Décision produit selon les appareils/hosts ciblés |

Ces priorités sont les recommandations de l'audit et ne constituent pas une décision de fusion ou une autorisation de modification du runtime.

## 10. Statut de preuve

- **OBSERVATIONS RAPPORTÉES :** mécanisme ledger, comportement décrit de `stopAll()`, retrait de port sans panic, filtrage de la file, appel depuis `ui4.js`.
- **RISQUE LOGICIEL :** divergence possible entre ledger et périphérique après retrait/déconnexion.
- **HYPOTHÈSES MATÉRIELLES :** notes réellement bloquées, comportement CC123, ordre sur le fil et effets d'une reconnexion.
- **NON DÉMONTRÉ :** absence de notes bloquées sur matériel, fiabilité de synchronisation, comportement avec Ableton Live 12 et machines physiques.
- **NON EXÉCUTÉ ICI :** reproduction du code, tests mock, tests navigateur, tests DAW, campagne matérielle et benchmarks.

## 11. Suite proposée

1. Faire relire ce contrat par une IA indépendante ou le développeur chargé du runtime.
2. Faire implémenter la correction dans une branche dédiée, sans toucher à la baseline V2.
3. Ajouter les tests MIDI-LC-A1 à A12 au harness CI.
4. Auditer le diff et les tests sur le SHA exact du correctif.
5. Réaliser ensuite la campagne matérielle séparément.

Aucune modification de code n'est incluse dans cette contribution documentaire.
