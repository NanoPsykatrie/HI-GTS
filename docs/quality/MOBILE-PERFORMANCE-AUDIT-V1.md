# HI-GTS — audit performance mobile V1

Statut : **audit statique initial + plan de mesure**. Aucun appareil mobile n'a été profilé dans cette tâche. Le retour utilisateur est un signal de reproduction à investiguer, pas encore une cause démontrée.

## Symptôme rapporté
Sur téléphone, la manipulation des potards/curseurs provoque des ralentissements ou blocages. L'utilisateur prévoit un essai sur PC. Il apprécie le filtrage des instruments et souhaite conserver cette capacité avec une consommation CPU/mémoire réduite.

## Constat statique vérifié dans la branche Dual Acid
1. ui7-dual-acid.js traite chaque événement input des curseurs cutoff/résonance/gain immédiatement. v3DualUpdate() appelle manager.setParam() puis changed().
2. instrument-factory.js route le changement vers le moteur de l'instance.
3. Dans synth3.js, setParam() appelle applyAll() avant de traiter certains paramètres ciblés. applyAll() met à jour un ensemble étendu de paramètres/nœuds, y compris strips, delay, reverb et master. Cela fait plus de travail que nécessaire pour un simple cutoff/résonance.
4. Chaque GTS3.synth.create() construit un synthé polyvalent : chaîne de mix/master, delay, reverb, chorus et structures de plusieurs familles. Le chemin Dual Acid crée un moteur complet par instance Acid, même si seule la voix Acid est utilisée. Le PR Dual Acid signale déjà cette duplication de chaîne FX/master.
5. Le synthé crée également un buffer de bruit de deux secondes par instance. Certaines voix sont lazy (ex. banque Hat), mais la structure générale reste polyvalente.
6. changed() programme une sauvegarde canonique avec debounce de 400 ms. Elle n'écrit pas à chaque événement synchroniquement, mais le coût de sérialisation peut tout de même se produire pendant un geste prolongé.

Ces points identifient des **candidats sérieux** à l'optimisation, mais ne prouvent pas à eux seuls la cause du blocage sur le téléphone. La latence peut aussi dépendre du navigateur, de l'AudioContext, du throttling, de la taille du projet et de la fréquence des événements tactiles.

## Ordre de correction

### P0 — supprimer le travail audio inutile
- Rendre setParam() ciblé : un paramètre ne doit toucher que les AudioParams réellement concernés.
- Ne pas appeler applyAll() global pour chaque changement de cutoff, résonance, gain ou pan.
- Séparer la construction des moteurs par capacités/rôles : une instance Acid ne doit pas créer les moteurs Drum/Lead, chorus, delay/reverb et master FX inutilisés.
- Sortir les traitements master et sends vers le mixer commun. Les instances ne doivent pas embarquer une chaîne complète de mastering.
- Partager les ressources immuables sûres (ex. buffer de bruit) au niveau AudioContext lorsque cela ne crée pas de couplage d'état entre instances.

### P1 — lisser l'interface tactile
- Coalescer les événements input au plus une fois par frame via requestAnimationFrame pour l'application audio/UI.
- Garder change pour la validation finale et la persistance ; éviter sérialisation et opérations lourdes pendant le drag.
- Ne pas reconstruire tout le panneau pendant le déplacement d'un curseur.
- Ne pas créer de nouveaux AudioNodes à chaque mouvement de contrôle.
- Vérifier les listeners pointer/touch et l'absence de double traitement.
- Garder des contrôles tactiles suffisamment grands, sans animation coûteuse.

### P2 — budget et tests
Mesurer séparément :
- durée médiane et p95 du handler d'un curseur ;
- temps de sérialisation/autosave ;
- nombre de AudioNodes par instance et par rôle ;
- mémoire des buffers ;
- coût CPU audio et nombre d'underruns/glitches ;
- latence de contrôle (entrée tactile → AudioParam appliqué).

Tests automatisés :
- 1, 2, 4 et 8 instances ;
- gestes continus sur cutoff, résonance, gain et filtre ;
- aucune création de nœud pendant un drag ;
- changement d'un paramètre ne touche pas une instance sœur ;
- sauvegarde/restauration après le geste ;
- stress OfflineAudioContext et test Chromium desktop.

Validation réelle :
- téléphone Android : test tactile et lecture simultanée ;
- PC : même projet et mêmes gestes ;
- distinguer clairement mesure navigateur, mesure CPU système et écoute humaine.

## Garde-fous
- Ne pas réduire arbitrairement la qualité audio pour masquer un problème de performance.
- Ne pas annoncer une optimisation comme acquise avant profilage avant/après.
- Ne pas sacrifier l'indépendance des instances, l'automation, le MIDI ou le contrôle humain.
- Préserver le filtrage expressif, mais éviter de recalculer la chaîne entière quand un seul paramètre change.

## Priorité d'implémentation
Le meilleur premier gain attendu est de **décomposer GTS Synth en moteurs/voix spécialisés et déplacer FX/master hors des moteurs**, puis de corriger les setters pour qu'ils soient ciblés. Les boîtes à rythmes s'appuieront directement sur cette séparation au lieu de multiplier les synthés monolithiques.
