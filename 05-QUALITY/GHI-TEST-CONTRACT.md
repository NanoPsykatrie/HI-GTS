# GHI — Contrats de test

Chaque contrat doit être couvert par au moins un test automatisé dans la vraie suite CI. Le fichier `hi-gts-demo-v2.html` fournit un démonstrateur autonome avec huit tests simplifiés ; il ne constitue pas à lui seul une validation du code de production.

## T1 — GHI OFF = legacy
Avec GHI désactivé, le batch sortant est strictement égal au batch brut généré par le CORE. Le test doit appeler le chemin de sortie GHI OFF réel, et pas seulement comparer une copie au batch source.

## T2 — Pitch-only
Avec GHI activé, sur Acid/Lead, seuls `note` et `prev_note` peuvent différer. Sur les autres pistes, tous les champs doivent rester identiques. Partout, `tick`, `velocity`, `duration_ticks`, `accent`, `slide_in` et `extensions` sont invariants.

## T3 — peekEvents pure
`peekEvents(state)` ne modifie aucun champ de `state`. Deux appels successifs sur le même état retournent des batches identiques.

## T4 — advanceState mutation
`advanceState(state)` modifie explicitement l'état (au moins `pattern_offset` lorsque `evolution_enabled` est vrai). `tickEvents(state)` doit être équivalent à `peekEvents(state)` suivi de `advanceState(state)`, en comparant à la fois le batch et l'état final.

## T5 — Rollback du pipeline
Si un filtre lève une exception, le pipeline retourne un batch strictement égal au snapshot brut d'entrée. Le batch brut fourni au pipeline ne doit pas être muté ; aucune mutation partielle ne doit être visible dans la sortie ou dans l'entrée.

## T6 — Déterminisme par seed
Deux exécutions avec le même `(behavior, amount, seed, contexte)` produisent des sorties identiques. Tester également l'indépendance vis-à-vis de l'ordre d'exécution des instances. Documenter que le démonstrateur actuel utilise l'index du batch comme composante du seed : un réordonnancement du batch change donc potentiellement le résultat.

## T7 — Idempotence
`filter.apply(filter.apply(batch))` doit être égal à `filter.apply(batch)`, y compris pour les chemins de copie du batch utilisés entre filtres. Définir explicitement la durée de vie du marqueur d'idempotence et son comportement après sérialisation.

## T8 — Cohérence prev_note
Si `prev_note` est non-null, il est transformé par la même fonction que `note`. S'il est null, il reste null. Ajouter une assertion d'intervalle si la préservation de l'intervalle de slide est une exigence musicale ; elle n'est pas garantie par les interpolations STABLE/TENSION actuelles.

## État du démonstrateur v2

Les huit tests affichés dans le HTML ont été exécutés dans un harness JavaScript avec DOM simulé : **8/8 réussis** après correction du pipeline pour travailler sur une copie d'entrée. Ce résultat n'est pas un test Chromium, ni un test de la suite CI HI-GTS, ni une validation audio/matérielle.
