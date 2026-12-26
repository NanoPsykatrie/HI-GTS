# Audit indépendant du paquet de validation musicale V0.1.1

**Date :** 2026-12-26  
**Branche auditée :** `validation/bass-style-musical-2026-12-24`  
**Commit audité :** `a707b27c389bc339e86e4d3fb1f9e6e76912a1ff`  
**Périmètre :** 89 fichiers sous `03-SYNTH/specs/validation-v0.1.1/` (9 Markdown, 34 JSON, 41 MIDI, 1 TXT, 4 Python).  
**Nature :** revue statique indépendante des sources, scripts, artefacts et workflow GitHub.  
**Limite importante :** les scripts n'ont pas été exécutés dans un environnement Python propre pendant cet audit. Les résultats « 32 contrôles / 0 échec » sont donc rapportés comme résultats fournis par la branche, pas comme une reproduction indépendante.

## 1. Conclusion

Le paquet est bien séparé des spécifications historiques et présente honnêtement ses motifs comme des propositions/hypothèses, sans prétendre à une validation sonore. La structure documentaire est utile et les lacunes musicales sont rendues visibles.

En revanche, le statut « reproductible » doit être nuancé : les contrôles vérifient surtout la cohérence interne du générateur et de son propre lecteur MIDI. Ils ne valident pas encore de façon suffisante les 41 MIDI effectivement committés, les durées MIDI, ni la compatibilité avec un lecteur externe. Le prototype de relations couvre également un sous-ensemble des opérations décrites par la spécification.

**Avis :** bon dossier de recherche et de diagnostic, mais validation technique à renforcer avant de considérer les fichiers MIDI comme des artefacts certifiés ou le prototype comme une implémentation générale des règles R1–R7.

## 2. Constats vérifiés dans le code

### V-01 — Les MIDI committés ne sont pas ceux que le test relit

**Sévérité : élevée.**

Dans `tools/validate.py`, les fichiers MIDI de contrôle sont écrits dans un `TemporaryDirectory` à partir de `PATS` et `RESOLVED`, puis relus immédiatement par `G.read_midi()` (lignes 29–41). Le test ne lit pas les fichiers `patterns/*.mid` du dépôt.

Conséquence : un MIDI committé absent, périmé, tronqué ou différent du générateur peut coexister avec un test vert. Le test prouve une cohérence writer→reader sur des fichiers fraîchement produits, pas l'intégrité des 41 livrables versionnés.

**Correction proposée :** ouvrir et vérifier chaque MIDI committé ; comparer son contenu décodé aux événements JSON de référence ; vérifier le nombre exact de fichiers et leurs noms attendus.

### V-02 — La durée des notes est décodée, mais pas comparée

**Sévérité : élevée.**

Le lecteur MIDI retourne les tuples `(on, off, pitch, velocity)` (ligne 241 de `gen_patterns.py`). Pourtant, l'assertion de round-trip dans `validate.py` compare uniquement `(tick de départ, hauteur, vélocité)` (lignes 38–40). Le temps de note-off est ignoré.

Conséquence : une erreur sur les durées, les raccourcissements `gate`, les queues de basse ou les recouvrements de slide peut passer le contrôle MIDI. C'est particulièrement important puisque plusieurs constats du dossier portent précisément sur les durées.

**Correction proposée :** comparer aussi `off - on` à `durTicks`, avec une règle spécifique documentée pour les notes 303 prolongées par `slideIn`. Ajouter des tests de note-off au même tick qu'un nouveau note-on.

### V-03 — Le contrôle des JSON committés est seulement nominal

**Sévérité : moyenne à élevée.**

Le contrôle des fichiers JSON publiés vérifie que chaque identifiant lu appartient à `BY` et que le nombre de fichiers est égal au nombre de motifs (lignes 44–47 de `validate.py`). Il ne compare pas le contenu des JSON versionnés aux JSON fraîchement générés. Il ne vérifie pas non plus que l'ensemble des identifiants attendus est présent exactement une fois.

Conséquence : un fichier JSON ancien ou modifié peut passer si son identifiant reste valide et si le compte total reste identique.

**Correction proposée :** comparer les JSON canoniques (tri des clés, sérialisation stable) aux sorties régénérées ; comparer les ensembles d'identifiants attendus et observés, avec unicité explicite.

### V-04 — Le prototype de relations ne couvre pas toutes les opérations qu'il annonce

**Sévérité élevée pour toute réutilisation comme moteur ; limitée pour les motifs actuels.**

`relations_proto.resolve()` sélectionne les relations `kind` mask/move/modify, mais son exécution ne traite explicitement que les `type` `alternate` et `gate` dans cette phase (lignes 43–74). Les dérivations `derive` sont traitées séparément. Les formes générales `modify` et les autres variantes de déplacement/masquage ne sont pas implémentées ; elles peuvent donc ne produire aucun effet sans erreur explicite.

La spécification V0.1.1 décrit pourtant les catégories `modify`, `move`, `mask`, `derive`, `request` et des exemples de paramètres associés (§5.4, §6.5).

**Correction proposée :** soit borner explicitement le prototype à son sous-ensemble actuellement utilisé par les motifs et le tester comme tel, soit implémenter chaque opération normative avec un test positif, un test négatif et un test de rapport. Une opération inconnue doit être rejetée ou signalée, jamais ignorée silencieusement.

### V-05 — Identité des événements dérivés : collision possible non testée

**Sévérité moyenne ; risque conditionnel.**

Les événements dérivés sont créés avec `ev(targetLayer, "derived", tick, ..., idx=cnt)` et `cnt` est réinitialisé à zéro pour chaque source (lignes 83–106 de `relations_proto.py`). L'identifiant est construit à partir de couche, clip, tick et index (fonction `ev`, lignes 11–15).

Deux relations distinctes pouvant produire des événements au même tick et sur la même couche, mais avec des hauteurs différentes, peuvent donc fabriquer le même `eventId`. Les contrôles actuels vérifient les identifiants uniques des motifs, pas l'unicité de tous les `eventId` d'un résultat résolu.

**Correction proposée :** inclure un identifiant de relation et un index stable dans l'identité dérivée, puis tester l'unicité globale des `eventId` après résolution.

### V-06 — Compatibilité Python annoncée trop basse

**Sévérité moyenne.**

Le README annonce Python ≥ 3.8. Or `gen_patterns.py` utilise l'union de dictionnaires avec l'opérateur `|` dans la construction des événements JSON (ligne 255), fonctionnalité disponible à partir de Python 3.9.

**Correction proposée :** annoncer Python ≥ 3.9, ou remplacer cette expression par une construction compatible Python 3.8 et ajouter une vérification de version dans le script.

### V-07 — Le contrôle CI du dépôt ne couvre pas ce dossier

**Sévérité moyenne.**

Le workflow `.github/workflows/higts-dev4.yml` déclenche sur `workbench/higts-dev4/**`, `build.js`, `tests/**` et le workflow lui-même. Il ne surveille pas `03-SYNTH/specs/validation-v0.1.1/**`.

Conséquence : les 89 fichiers et leurs scripts ne déclenchent pas ce workflow sur PR. Le rapport « 32 contrôles / 0 échec » est donc un résultat local documenté, pas une preuve d'exécution CI indépendante sur cette branche.

**Correction proposée :** ajouter un workflow dédié, ciblé sur ce dossier, exécutant les scripts dans une matrice Python supportée et publiant le résultat.

## 3. Risques à couvrir par des tests ciblés

Ces points sont des risques de couverture déduits de la lecture du code ; ils ne sont pas présentés comme des défauts observés dans les 33 motifs existants.

- **Bouclage d'`alternate` :** le masque compare `abs(tickA - tickB)` sur les ticks absolus. Il ne calcule pas la distance circulaire entre la fin et le début de boucle. Ajouter un cas où une note cible proche de la fin doit être masquée par un kick au début du cycle suivant, si la sémantique voulue est cyclique.
- **Source vide pour `gate` ou `derive` :** `next_onset_after()` indexe `ticks[0]` si aucun onset n'existe. Une couche source vide peut provoquer une exception ; définir le comportement attendu (no-op avec rapport, ou erreur de validation explicite).
- **`maxPerSource` :** le prototype expose ce paramètre mais ne teste pas les valeurs supérieures à 1 ni les cas où une relation produit plusieurs événements par source.
- **Ordre R7 :** l'ordre « modifications puis dérivations » est bien testé comme règle globale. Si une relation doit pouvoir agir sur une couche dérivée, cela exige une extension normative explicite (phase/stage) et des tests de désactivation/provenance ; ce n'est pas à ajouter implicitement au prototype.

## 4. Ce qui est solide dans le dossier

- La branche est isolée : les 89 fichiers se trouvent sous `03-SYNTH/specs/validation-v0.1.1/`; l'audit n'a constaté aucune modification des fichiers V0, V0.1 ou V0.1.1 eux-mêmes.
- Les documents distinguent explicitement motifs de conception, hypothèses et faits documentés ; ils ne prétendent pas à une écoute ou à un corpus absent.
- Les constats de lacunes sont associés à des exemples et à des métriques calculées, et les propositions sont déclarées non appliquées.
- Le rapport signale clairement que les sources S1–S21 n'ont pas été relues indépendamment dans cette étape.
- Le nombre de fichiers sous le dossier de validation est bien de 89 : 9 Markdown, 34 JSON, 41 MIDI, 1 TXT et 4 scripts Python.

## 5. Plan de correction recommandé

1. **V0.1.1-validation-1 :** vérifier les 41 MIDI committés, comparer les durées, vérifier tous les JSON committés par contenu et identité.
2. **V0.1.1-validation-2 :** rendre le sous-ensemble de relations explicite ou couvrir réellement toutes les opérations annoncées ; rejeter les types inconnus.
3. **V0.1.1-validation-3 :** garantir l'unicité des `eventId` dérivés ; ajouter les cas de source vide, de boucle et de `maxPerSource`.
4. **CI :** workflow indépendant Python 3.9+ (ou 3.8 si le code est rendu compatible), reproductible depuis un clone propre.
5. **Écoute humaine :** conserver séparément l'arbitrage musical Nano. Aucun test de code ne peut certifier l'authenticité d'un style ou le résultat sonore.

## 6. Limites de cet audit

- Revue statique des sources à la tête `a707b27c389bc339e86e4d3fb1f9e6e76912a1ff`.
- Pas d'exécution locale des scripts pendant cette mission.
- Pas de validation avec Ableton, MPC, autre DAW ou lecteur MIDI externe.
- Pas d'écoute, d'analyse audio, de corpus ni de benchmark.
- Aucun changement apporté aux spécifications, aux motifs, aux MIDI ou aux outils audités.
