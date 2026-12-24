# Audit d'intégration EventPipeline au scheduler live

**Statut : audit statique / décision de non-branchement immédiat.**  
**Référence examinée :** chaîne candidate PR #31, commit `5c345a30975a6dfe9f932207234122ba1bf34670`.  
**Portée :** lecture des chemins de génération, scheduling, dispatch audio/MIDI et des points d'entrée EventPipeline. Aucun fichier V2 protégé n'a été modifié. Aucun test audio matériel ou DAW n'est revendiqué.

## 1. Chemin live actuel

### Génération des événements
Dans `src/engine.js` :
- `tickEvents(S, P, B, tk)` fait évoluer `P` aux frontières de mesure, parcourt `S.tracks`, appelle `trackEvent()` et renvoie un tableau d'événements.
- Les événements contiennent un `id` de rôle/piste tel que `kick`, `clap`, `hat`, `perc`, `acid`, `lead`.
- Aucun champ `instrumentId` ou `trackId` stable distinct du rôle n'est actuellement ajouté par ce générateur.

### Scheduling audio/MIDI
Dans `src/audio.js` :
- `scheduleTick(tk,t0)` calcule le temps du pas ;
- il appelle directement `tickEvents(S,PS.P,PS.B,tk)` ;
- chaque événement est envoyé à la fois à `voice(e,when,sd)` et `midiSend(e,when,sd)`.

Dans `voice()`, le dispatch interne dépend de `e.id` : Acid passe à `vAcid`, Lead à `vLead`, les autres rôles à leur voix dédiée. Dans `src/ui4.js`, le routage MIDI V3 consulte également `V4.conf.routes[e.id]`. Plusieurs instances ayant le même rôle ne peuvent donc pas encore être distinguées par ces dispatchers.

### Enveloppe V3 actuelle
Dans `src/ui4.js`, `scheduleTick` est enveloppé, mais l'enveloppe appelle encore `v4_scheduleTick()` — le scheduler historique qui consomme directement `tickEvents` — puis exécute `v4Tick()` pour l'horloge/CC. Cette enveloppe n'intercepte pas le tableau d'événements entre génération et dispatch.

## 2. Ce que fournit déjà EventPipeline

Dans `src/v3/core3.js` :
- `GTS3.v2.rawTickEvents()` permet de récupérer les événements bruts en contournant le wrapper legacy GHI ;
- `GTS3.tickEventsWithPipeline(S,P,B,tick,pipeline)` applique un pipeline explicitement fourni ;
- ce chemin ne remplace ni ne modifie la référence globale `tickEvents`.

Dans `src/v3/event-pipeline.js` :
- chaque pipeline possède son registre et son cycle de vie ;
- les filtres sont ordonnés, peuvent être activés/désactivés et les erreurs sont isolées ;
- il n'y a aucun branchement automatique au scheduler ou au transport.

La PR #34 ajoute un FilterContext portable, et des tests synthétiques montrent deux instances GHI filtrant des événements par `instrumentId` et `trackId`. Ces IDs ne sont toutefois pas encore produits par `engine.js`.

## 3. Pourquoi ne pas brancher le pipeline au scheduler maintenant

Un branchement immédiat serait incomplet ou risqué pour quatre raisons :

1. **Identité insuffisante :** le générateur fournit `id` comme rôle. Il ne peut pas identifier deux instruments Acid distincts, ni séparer identité de piste et identité d'instrument.
2. **Dispatch insuffisant :** `voice()` et le routage MIDI V3 utilisent encore `e.id`. Ajouter des IDs au filtre seul ne suffit pas à adresser des moteurs audio/MIDI distincts.
3. **Frontière live non isolée :** le scheduler historique appelle directement `tickEvents`. Remplacer globalement cette fonction ou la permuter temporairement à chaque tick recréerait une dépendance globale et rendrait les interactions entre filtres difficiles à raisonner.
4. **Parité export/live incomplète :** `renderEvents()` appelle encore `tickEvents()` sans pipeline. Le chemin explicite par tick n'offre pas encore un rendu hors-ligne complet avec pipeline.

**Décision :** conserver `tickEventsWithPipeline()` comme chemin opt-in et ne pas le brancher à `scheduleTick` tant que l'identité des événements, les dispatchers et le rendu hors-ligne n'ont pas été conçus ensemble.

## 4. Ordre recommandé pour l'intégration réelle

### Étape A — identité des événements
Définir et tester séparément :
- `roleId` (fonction musicale : Acid, Lead, Kick…) ;
- `trackId` (piste/générateur source stable) ;
- `instrumentId` (instance sonore ciblée, stable à travers les ticks et sauvegardable).

Conserver temporairement `id` comme alias de compatibilité pour les consommateurs historiques. Ne pas inventer un ID à partir du seul rôle si plusieurs instances peuvent exister.

### Étape B — dispatch audio et MIDI
Créer des registres explicites d'instances audio et de destinations MIDI, résolus par `instrumentId`/route ID. Garder un fallback strict vers les voix V2 seulement pour les événements legacy sans ID d'instance. Définir les règles de note-off, de déconnexion et de destruction d'instance avant de permettre le remplacement d'une route.

### Étape C — rendu hors-ligne
Ajouter un helper de rendu complet qui :
- crée un état d'évolution neuf quand nécessaire ;
- appelle le même pipeline pour chaque tick ;
- reproduit exactement la concaténation du chemin live explicite ;
- vérifie que pipeline vide = rendu historique profond ;
- vérifie que les modifications GHI restent limitées aux événements ciblés.

### Étape D — branchement live opt-in
Seulement après A–C, ajouter une voie opt-in au scheduler V3, sans toucher `audio.js` V2 protégé. Le chemin sans pipeline doit continuer à appeler exactement le scheduler historique. Tester les seek, l'évolution, les ticks répétés, l'arrêt/redémarrage, l'ordre des événements et l'absence de double filtrage.

### Étape E — validation physique
Après validation CI/navigateur et inspection de l'artefact, tester séparément les sorties audio, MIDI, notes tenues, Stop/Continue, changement d'instrument et latence sur le matériel réel. Les tests Chromium simulés ne remplacent pas ces essais.

## 5. État de preuve

- **Code lu :** `engine.js`, `audio.js`, `ui4.js`, `core3.js`, `event-pipeline.js`, tests EventPipeline.
- **Automatisé :** PR #34 / run #60 vérifie le pipeline (31 assertions), le FilterContext portable sans V2 (10 assertions), les contrats GHI et les régressions globales.
- **Non démontré :** émission des IDs par le générateur réel, plusieurs instruments audio Acid/Lead simultanés dans l'application, pipeline branché au scheduler, export pipeline complet, qualité sonore, DAW ou matériel.

Ce document est un audit de frontière et une décision d'ordre de travail, pas une déclaration d'intégration terminée.
