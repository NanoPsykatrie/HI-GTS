# HI-GTS — Mission complète pour Claude
## Phase 3 : persistance DrumKit / cycle de vie / Project Load Coordinator
## Complément séparé : consolidation documentaire de la validation audio

**Date de préparation :** 26 décembre 2026  
**Dépôt :** `NanoPsykatrie/HI-GTS`  
**Nature de ce document :** brief de mission pour Claude ; ce document n'est ni une implémentation ni une validation.  
**Statut :** à prendre en charge au retour de Claude.  
**Règle générale :** aucune fusion sans autorisation explicite de Nano.

---

# PARTIE A — MISSION PRINCIPALE PRIORITAIRE
# Phase 3 : persistance DrumKit, cycle de vie et intégration PLC

## A0. Message de cadrage à Claude

À ton retour, commence par cette mission principale Phase 3. Elle prolonge les travaux DrumKit et Project Load Coordinator déjà engagés ; elle ne doit pas être remplacée par une simple mission de traçabilité CI ou par le chantier documentaire audio de la Partie B.

Le dépôt GitHub est la mémoire technique centrale. Travaille avec des branches dédiées, des commits explicites, des tests associés et une PR Draft. Ne fusionne rien. Ne réécris pas les branches historiques et ne modifie pas les archives anciennes.

Le travail doit être séquencé en portes de validation. Ne commence pas une implémentation PERSIST-1 tant que les décisions d'architecture et les conditions de l'audit DeepSeek #62 ne sont pas explicitement résolues dans un document de décision ou dans la PR de travail. Si une décision manque, arrête-toi à un rapport précis au lieu de deviner.

## A1. Contexte technique et références à vérifier

État connu au 26-12-2026 — à rafraîchir avant toute action :

- PR #55 : routage DrumKit indépendant par piste ; Draft.
- PR #59/#60 : staging Acid et nettoyage Acid récupérable ; Draft, empilées au-dessus de la pile DrumKit.
- PR #62 : audit indépendant DeepSeek DRUM-PERSIST-0 ; Draft, rapport seulement, aucun runtime code ajouté.
- PR #63 : audit transversal plugin et garde contre export V2 destructif ; Draft, base candidate et pile à vérifier.
- PR #65 : registre des preuves / traçabilité CI ; tâche documentaire distincte.
- PR #67 : annexe L2 aliasing ; tâche documentaire distincte.

Audit DeepSeek #62 :
- branche : `audit/deepseek-drum-persist-0-2026-12-26`
- commit : `b28f4cabc2bb0d7e2ad9dec843e382e63b74030e`
- cible annoncée : `feat/drum-kit-per-track-routing-2026-12-26`
- verdict : **ACCEPTABLE SOUS CONDITIONS**
- rapport : défauts D-01 à D-20, recommandations R-01 à R-14, décisions Q-1 à Q-6, points N-07 à N-21 et tests T-01 à T-59.
- le rapport ne constitue pas une implémentation et ne prouve pas que PERSIST-1/2/3 ont été exécutés.

Correctif candidat Phase 2 :
- commit communiqué : `26dc173`
- archive SHA-256 communiqué : préfixe `f65c0762`, suffixe `61952` (récupérer la valeur complète depuis l'archive originale ; ne pas reconstituer le hash).
- base annoncée : `8e6d126761d2acccd8e159724b08652ce09bdbb0`
- audit Grok : ACCEPTÉ SOUS CONDITIONS ; audit réalisé en appliquant le contenu ZIP à un clone propre, car le commit n'était pas présent sur GitHub au moment du rapport.
- un point de correction a été signalé autour de `confirm === true` : retrouver précisément le contexte, vérifier la correction dans l'archive et confirmer qu'elle est bien dans le candidat final.

**Important :** ces références sont des points de départ. Vérifier les états GitHub actuels, les SHA, les parents, le diff et les fichiers réels avant de conclure.

## A2. Porte 0 — Vérifier le candidat Phase 2 avant de poursuivre

Avant toute modification :

1. Récupérer l'archive originale associée à `26dc173`.
2. Calculer son SHA-256 complet et le comparer à la valeur de référence fournie par Nano / le rapport Grok.
3. Vérifier le SHA de base `8e6d126761d2acccd8e159724b08652ce09bdbb0`.
4. Appliquer le contenu dans un clone propre ou utiliser le commit GitHub s'il est désormais publié.
5. Vérifier :
   - le parent exact ;
   - le diff exact ;
   - les fichiers modifiés ;
   - l'absence de fichiers supprimés ou écrasés involontairement ;
   - le traitement de `confirm === true` ;
   - les tests et leur portée.
6. Comparer les résultats avec le rapport Grok et le rapport DeepSeek #62.
7. Si le commit / archive ne peut pas être authentifié, déclarer la porte bloquée et demander la source exacte. Ne pas traiter une archive non vérifiée comme une base officielle.

Livrable Porte 0 : rapport court avec SHA complet, parent, diff, résultats et verdict. Aucun merge.

## A3. Architecture cible DRUM-PERSIST-0 — décisions déjà acceptées par Nano

Les principes suivants sont la direction de référence :

### A3.1 Collection de persistance DrumKit
- Introduire une collection projet dédiée, nommée `v3drumkits`.
- Chaque définition de kit doit avoir une identité stable et unique.
- Les bindings kit/piste doivent être représentés explicitement, avec les paramètres de binding nécessaires, notamment `{ trackId, params }`.
- Ne pas confondre définition persistée, instance runtime, voix audio, canal de piste et binding.

### A3.2 Source de vérité du mixeur
- `TrackModel.mixer` est l'unique source de vérité persistée pour les paramètres de mixage de piste.
- Les paramètres runtime des DrumTrackChannel doivent être dérivés de cette source, pas devenir une seconde vérité persistée concurrente.
- Éviter la duplication contradictoire de gain, pan, mute, solo, sends ou autres paramètres entre TrackModel et DrumKit.
- Distinguer clairement mixage local de voix, strip de piste et futur graphe de mixage général.

### A3.3 Définitions inconnues
- Une définition de kit inconnue ou d'une version future doit être conservée comme donnée opaque/dormante.
- Ne pas la supprimer, la normaliser destructivement ou tenter de l'instancier avec un moteur incompatible.
- Elle doit pouvoir être resérialisée sans perte, avec une indication claire qu'elle n'est pas activée.

### A3.4 Ordre d'hydratation
- Les DrumKits doivent être préparés/hydratés avant Acid lors du chargement transactionnel du projet, selon l'ordre et les dépendances définis par PLC.
- Une erreur de préparation doit laisser la session active précédente intacte.
- Ne pas publier une partie du nouveau projet avant que toutes les ressources requises aient été préparées et vérifiées.

### A3.5 Préserver Acid
- Ne pas régresser le staging Acid de PR #59 ni le nettoyage récupérable de PR #60.
- Conserver les garanties P0/P1 déjà obtenues et les tests existants.
- Ne pas fusionner les registres Acid et DrumKit si leurs invariants ne sont pas compatibles.

## A4. Porte 1 — Spécification d'architecture détaillée avant code

Produire ou compléter une spécification qui couvre au minimum :

1. Schéma canonique de `v3drumkits` :
   - identifiant, type/famille, version de définition ;
   - paramètres de définition ;
   - bindings piste/kit ;
   - paramètres de binding ;
   - métadonnées et champs inconnus conservés.
2. Séparation des couches :
   - définition persistée ;
   - instance runtime ;
   - VoiceHandle / voix ;
   - DrumTrackChannel ;
   - DrumKitFactory ;
   - TrackModel ;
   - InstrumentRegistry / adaptateurs ;
   - Project Load Coordinator.
3. Invariants :
   - unicité des IDs ;
   - cardinalité des bindings ;
   - ownership des ressources ;
   - source de vérité mixer ;
   - comportement des définitions inconnues ;
   - ordre de construction et destruction.
4. Compatibilité :
   - projets V2 ;
   - projets V3 sans DrumKit ;
   - projets V3 avec DrumKit ;
   - données inconnues/futures ;
   - export V2 strict et refus de perte ;
   - import, undo, redo, autosave et restauration.
5. Stratégie de migration et de versionnement.
6. Contrat d'erreur, rollback et nettoyage différé.

Confronter chaque décision aux remarques DeepSeek #62. Créer une table D-01…D-20 / R-01…R-14 / Q-1…Q-6 / N-07…N-21 / T-01…T-59 indiquant : accepté, corrigé, rejeté avec justification, ou décision Nano requise.

**Gate :** ne pas commencer le code PERSIST-1 tant que les décisions bloquantes ne sont pas explicites. Les choix déjà acceptés dans A3 ne doivent pas être rouverts sans preuve technique nouvelle.

## A5. Porte 2 — Cycle de vie DrumKit : nettoyage observable et récupérable

Le défaut identifié dans l'audit transversal doit être traité comme un sujet autonome avant d'intégrer DrumKit à PLC :

- `releaseTrack()` retire actuellement des références de Maps avant d'avoir la preuve que les ressources sont détruites.
- Les erreurs de `voice.dispose()` / `channel.dispose()` peuvent être absorbées.
- Le registre peut alors considérer la destruction comme terminée et perdre la possibilité de réessayer.
- `DrumVoice808.dispose()`, `DrumTrackChannel.dispose()` et le rollback de factory doivent être audités ensemble.
- Le chemin Acid PLC-1A de PR #60 sert de comparaison, pas de copie aveugle.

Définir un contrat cohérent sur les couches concernées :
- résultats de destruction observables ;
- états indépendants par ressource ;
- idempotence ;
- conservation des références tant que la destruction n'est pas confirmée ;
- journal / ledger des nettoyages en échec ;
- réessai contrôlé ;
- erreurs agrégées sans masquer les échecs ;
- absence de double destruction dangereuse.

Tests par injection de panne :
- échec de déconnexion d'une voix ;
- échec de destruction d'un canal ;
- échec partiel pendant la destruction d'un kit multi-voix ;
- échec de rollback après création partielle ;
- retry réussi après échec ;
- répétition de dispose ;
- plusieurs kits indépendants ;
- destruction pendant changement de projet ;
- absence de références fantômes et absence de fuite logique.

Ne pas prétendre prouver l'absence de fuite mémoire native à partir de simples tests de Maps ou de fake AudioNodes.

## A6. Porte 3 — Persistance et intégration Project Load Coordinator

Intégrer la persistance DrumKit au PLC selon un cycle transactionnel clair :

1. Parse / validation sans mutation de la session active.
2. Construction du modèle candidat.
3. Préparation des définitions et instances DrumKit dans un espace staging.
4. Préparation des ressources Acid selon le staging existant.
5. Vérification croisée des IDs, bindings, instruments, pistes et paramètres.
6. Barrière de commit synchrone et non-throwing autant que possible.
7. Publication atomique du nouveau projet et de ses pointeurs runtime.
8. Nettoyage de l'ancienne session après commit, avec ledger de retry si une destruction échoue.

Contraintes :
- l'ancienne session doit rester active si Prepare / Build / Verify échoue ;
- aucune publication partielle de S, DrumKit ou Acid ;
- les échecs de cleanup après commit ne doivent pas annuler le nouveau projet actif ;
- autosave ne doit pas persister un état candidat invalide ;
- import / undo / redo / reload doivent passer par le même coordinateur ;
- callbacks RAF, timers et événements asynchrones doivent être protégés contre les générations de projet périmées ;
- arrêter ou mettre en pause le transport à la barrière selon le contrat documenté ;
- ne pas promettre un basculement audio sans clic si ce n'est pas mesuré ;
- les événements déjà planifiés dans Web Audio / MIDI doivent être explicitement traités comme limite de rollback.

Documenter les états, transitions, erreurs, journaux et invariants du coordinateur. Ne pas transformer le PLC en simple wrapper autour de fonctions qui publient déjà leur état.

## A7. Porte 4 — Sérialisation, import/export et protection contre la perte de données

Auditer tous les chemins :
- save natif V3 ;
- load V3 ;
- import ;
- export V2 ;
- autosave / localStorage ;
- undo / redo ;
- duplication / reset / migration, s'ils existent.

Exigences :
- sauvegarde native V3 sans perte des DrumKits connus ou inconnus ;
- validation stricte des définitions connues ;
- préservation opaque des définitions futures inconnues ;
- refus explicite d'export V2 si des données non représentables existent ;
- aucune suppression silencieuse de champs V3, DNA, GHI, MIDI, tracks, instances ou DrumKits ;
- si un export destructif est envisagé, il doit être distinct, explicitement confirmé et accompagné d'un rapport de perte détaillé. Ne pas l'implémenter sans décision Nano.

Créer des tests de round-trip et de non-mutation en échec.

## A8. Porte 5 — Plan de tests et validation

Construire une matrice traçable, avec pour chaque test :
- ID ;
- exigence/invariant ;
- fichier/fonction ;
- précondition ;
- procédure ;
- résultat attendu ;
- résultat observé ;
- SHA du code testé ;
- statut PASS / FAIL / BLOCKED / NOT RUN.

Couvrir au minimum :
- round-trip natif V3 ;
- projets sans DrumKit ;
- plusieurs kits ;
- plusieurs pistes par kit selon le modèle décidé ;
- définitions inconnues ;
- IDs dupliqués ;
- bindings invalides ;
- mixer source de vérité ;
- rollback de préparation ;
- échec de cleanup et retry ;
- import / undo / redo / autosave ;
- export V2 non destructif ;
- compatibilité V2 historique ;
- non-régression Acid staging / disposal ;
- tests browser réels si le chemin navigateur est concerné ;
- suite intégrée complète sur la bonne base.

Ne pas appeler « full suite » une sélection de tests ciblés. Ne pas annoncer PASS si un test est ignoré, conditionnel ou exécuté sur une autre tête de branche. Distinguer tests simulés, navigateur, rendu audio, mesures, écoute et matériel.

## A9. Gouvernance GitHub et livrables

Travailler par étapes, branches dédiées et commits lisibles. Ne pas empiler une modification non vérifiée sur une base incertaine.

Livrables attendus :
1. Rapport Porte 0 (authentification candidat Phase 2).
2. Spécification DRUM-PERSIST / décision d'architecture.
3. Contrat de lifecycle et stratégie de retry.
4. Implémentation PERSIST-1 uniquement après levée des gates.
5. Tests associés et résultats complets.
6. Intégration PLC sur branche dédiée, si les tests préalables le permettent.
7. PR Draft avec résumé, base exacte, head SHA, tests exécutés et limites.
8. Handoff clair vers Nano et auditeur indépendant.

Cible de PR : utiliser la branche de travail HI-GTS appropriée, en respectant les dépendances #55 / #59 / #60 et la convergence réelle. Ne pas cibler `main` par automatisme si la pile active exige une base différente. Vérifier l'ascendance avant d'ouvrir la PR.

**Interdictions :**
- aucun merge ;
- aucun rebase destructif ;
- aucun force-push ;
- aucune suppression d'archives ou de snapshots ;
- aucune modification de licence/framework ;
- aucun claim plugin natif, CPU, mémoire ou qualité sonore non mesuré ;
- aucun changement non demandé des comportements musicaux.

## A10. Définition de terminé

La mission n'est pas terminée simplement parce que le projet se charge ou que les tests unitaires passent.

Elle est terminée lorsque :
- le candidat de départ est authentifié ;
- les décisions d'architecture sont tracées ;
- les données DrumKit sont persistées et restaurées sans perte ;
- les définitions inconnues restent intactes et dormantes ;
- le mixer n'a pas deux sources de vérité ;
- le cycle de vie est observable et réessayable ;
- le PLC ne publie pas un projet partiel ;
- les échecs de préparation conservent l'ancienne session ;
- les échecs de cleanup post-commit restent suivis ;
- les tests requis ont été exécutés sur le SHA indiqué ;
- la PR est Draft, documentée, sans fusion.

---

# PARTIE B — COMPLÉMENT SÉPARÉ
# Consolidation documentaire du protocole de validation audio HI-GTS

Cette partie est une seconde tâche, indépendante de la persistance DrumKit. Elle ne doit pas être mélangée aux commits runtime de la Partie A. Elle ne remplace pas la mission principale Phase 3.

## B1. Objectif

Consolider le protocole audio L0–L5 à partir :
- du protocole général ;
- de l'audit indépendant Grok ;
- des annexes L2 transitoires, non-linéarités et aliasing ;
- de la nouvelle analyse Grok sur la stabilité temporelle des filtres ;
- du registre de preuves PR #65.

Commencer par retrouver les fichiers exacts, leurs branches et leurs SHA. Ne pas supposer que les documents sont déjà fusionnés dans main.

## B2. Corrections issues de l'audit Grok

### P0
- Distinguer THD sur attaque courte et THD sur signal stationnaire stabilisé.
- Ne pas traiter une mesure THD sur un transitoire bref comme une mesure fiable de distorsion harmonique stationnaire.
- Ajouter un test d'aliasing sous saturation : sinus haute fréquence + processeur non linéaire.
- Définir exactement les chemins de rendu offline et temps réel utilisés comme références.

### P1
- Définir la méthodologie IMD.
- Documenter l'hystérésis éventuelle des filtres.
- Définir les conditions d'initialisation.
- Prévoir plusieurs répétitions.
- Séparer les scénarios **Identity** (reproductibilité stricte) et **Character** (évolution musicale activée).
- Marquer explicitement le mixer N/A tant qu'il n'est pas implémenté.
- Pour Dual Acid : tests paramétriques dans les deux sens, sommation, stems séparés et session longue ; la seule corrélation des stems ne suffit pas.

## B3. Nouvelle annexe L2 — stabilité temporelle des filtres

Créer une annexe dédiée, par exemple :
`05-QUALITY/AUDIO-VALIDATION/L2-FILTER-TEMPORAL-STABILITY.md`

Distinguer :
- enveloppes ADSR, LFO et automation voulus ;
- stabilisation initiale normale ;
- dérive des coefficients ;
- dérive de l'état interne ;
- dérive de la réponse audio mesurée ;
- dérive des performances CPU, notamment denormals.

Protocole :
1. paramètres fixes (cutoff, résonance, type), automation désactivée ;
2. LFO et enveloppe de filtre désactivés pour le test de dérive ;
3. sample rate, buffer, SHA, preset, seed et état initial consignés ;
4. source de test stable : sinusoïdes ou balayage fréquentiel ; une saw/pattern peut être un scénario musical complémentaire mais pas l'unique référence ;
5. mesures de réponse fréquentielle, cutoff effectif, RMS de bandes, DC offset, pic/largeur de résonance et auto-oscillation éventuelle ;
6. instants proposés : démarrage, 30 s, 2 min, 10 min, puis session prolongée ; ces horizons sont indicatifs et non des seuils d'acceptation ;
7. comparaison cold start / session chaude / reload ;
8. Dual Acid : stems A/B, mêmes paramètres, modification paramétrique A→B puis B→A, sommation et endurance.

Le centroid spectral est un indicateur complémentaire, pas une preuve suffisante de déplacement du cutoff. Distinguer réponse du filtre, contenu de la source, phase et gain. Distinguer aussi stabilisation initiale et dérive persistante.

## B4. Organisation documentaire proposée

Étudier une structure cohérente, sans duplication inutile :

- `05-QUALITY/AUDIO-VALIDATION/README.md`
- `VALIDATION-PROTOCOL-L0-L5.md`
- `REPRODUCIBILITY.md`
- `L2-TRANSIENT-ANALYSIS.md`
- `L2-NONLINEARITY-ANALYSIS.md`
- `L2-ALIASING-ANALYSIS.md`
- `L2-FILTER-TEMPORAL-STABILITY.md`
- `L2-DUAL-ACID-INDEPENDENCE.md`
- `L3-LISTENING-PROTOCOL.md`
- `L4-HARDWARE-DAW-VALIDATION.md`
- `L5-ENDURANCE-VALIDATION.md`

Cette arborescence est une proposition à confronter à l'existant. Préserver les historiques et références des PR #65/#67.

## B5. Relation avec PR #65

PR #65 est un registre de preuves et de traçabilité CI ; elle ne valide pas les performances DSP.

Le protocole audio peut référencer le registre, mais :
- un document méthodologique n'est pas une preuve de mesure ;
- un test CI de code n'est pas une mesure audio ;
- un résultat L2 ne démontre pas à lui seul la qualité musicale L3 ou la fidélité matérielle L4 ;
- aucun résultat non exécuté ne doit être présenté comme réussi.

## B6. Seuils réservés à Nano

Ne fixer aucune valeur numérique d'acceptation pour :
- tolérance de dérive fréquentielle ;
- RMS / DC offset ;
- THD / THD+N / IMD ;
- aliasing résiduel ;
- indépendance Dual Acid ;
- true peak ;
- durée minimale L5 ;
- tolérances de performance.

Conserver le statut **CRIT — décision Nano**.

## B7. Livrables de la Partie B

1. Audit de l'existant, branches et SHA.
2. Tableau des points Grok : corrigé / non applicable / décision Nano requise.
3. Documents harmonisés et annexes complétées.
4. Matrice exigence × niveaux L0–L5.
5. Liste des mesures qui restent à exécuter.
6. PR Draft documentaire séparée de toute PR runtime de la Partie A.

Contraintes :
- aucun changement de moteur audio ;
- aucune mesure prétendument exécutée ;
- aucun seuil inventé ;
- préserver DOC / PRO / PROP / HYP / CRIT / MESURÉ ;
- aucun merge.

---

# PARTIE C — MESSAGE DE REPRISE À CLAUDE

À ton retour, merci de confirmer la prise en charge de ce brief et de commencer par la Partie A, Porte 0 : authentification du candidat `26dc173`, puis confrontation complète au rapport DeepSeek #62.

La Partie B (protocole audio et stabilité temporelle des filtres) est également prévue, mais elle doit rester un chantier documentaire distinct, avec sa propre branche et sa propre PR. Ne mélange pas ses commits avec la persistance DrumKit / PLC.

La mission CI/evidence-register PR #65 est un sujet de gouvernance distinct : ne la considère pas comme un substitut à la Phase 3.

Aucune fusion n'est autorisée. En cas de conflit entre le rapport DeepSeek, le candidat Phase 2, les PR empilées et les décisions déjà prises par Nano, documente précisément le conflit et arrête la partie concernée jusqu'à arbitrage.
