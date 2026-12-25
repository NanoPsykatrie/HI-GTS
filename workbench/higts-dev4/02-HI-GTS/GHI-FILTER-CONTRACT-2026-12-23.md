# GHI — filtre indépendant par instance (étape 2)

Date : 23/12/2026
Branche de travail : `core/ghi-filter-2026-12-23` (empilée sur `core/event-pipeline-foundation-2026-12-23`)
Statut : **implémenté et testé en Node VM sans DOM sur une branche isolée ; non fusionné, non promu, non validé navigateur pour la fabrique elle-même, non validé matériellement.**

## Portée

- `src/v3/ghi-filter.js` expose `GTS3.createGhiFilter(config, options)` (alias `GTS3.ghiFilter.create`).
  Chaque instance possède sa configuration, son cache de progression (`Map`), sa faute et son cycle de vie.
  Le fichier n'accède à aucun DOM, ne modifie rien à l'import, ne patche pas `tickEvents` et ne touche à aucun état global `GTS3`.
- `src/v3/ghi-core.js` accepte une `Map` de cache optionnelle dans `prog()` / `context()`.
  Sans cache explicite, le cache historique (`MEMO`) et son seuil d'éviction (24) restent le comportement par défaut :
  les mathématiques harmoniques ne sont pas modifiées.
- `src/v3/ghi-adapter.js` devient l'adaptateur de compatibilité :
  il crée une instance via `GTS3.createGhiFilter`, expose l'API historique `GTS3.ghi` (`DEF`, `get`, `set`, `replace`, `rebase`,
  `clearAnchor`, `sane`, `filter`, `compare`, `ctxAt`, `params`) et installe **une seule** passerelle de compatibilité sur le
  `tickEvents` historique (garde-fou `_rawTick` de `core3.js`). Les consommateurs live/export ne sont pas migrés.
- `ghi-filter.js` est chargé avant `ghi-adapter.js` dans `build.js` et `tests/v3/load.js`.

## Contrat vérifié

- GHI OFF ou intensité 0 : le tableau d'événements brut est rendu **par identité** (`===`), sans copie.
- GHI ON : seuls `note` et `prev` des événements `acid` / `lead` peuvent changer.
  `prev` n'est calculé que s'il était déjà présent et que `tick > 0`.
  Piste verrouillée sans `lockToo` : aucune hauteur modifiée.
  Identifiant, canal, piste, vélocité, durée, accent, slide, tick, percussions et transport restent strictement identiques.
- Les événements et le tableau reçus ne sont jamais mutés (vérifié avec `Object.freeze` et comparaison JSON avant/après).
- Plusieurs instances créées côte à côte ont des configurations et des caches indépendants.
- Appels répétés et ordre d'appel des ticks : sortie déterministe.
- Une exception du noyau ou du callback de panne est absorbée : le tableau brut est rendu, l'instance fautive est désactivée,
  sa faute est exposée (`getFault()`) et les autres instances continuent de fonctionner.
- `dispose()` est idempotent, vide le cache et rend l'instance inerte sans affecter les autres.
- Intégration Event Pipeline : `pipeline.use('ghi', instance.filter, priorité)` ; la sortie est identique à un filtrage unique
  et les appels répétés au pipeline ne filtrent pas deux fois.
- Compatibilité historique : `GTS3.ghi` et la passerelle `tickEvents` restent opérationnels (67 assertions historiques),
  sans double filtrage ni double installation.

## Tests

| Commande | Résultat local (Node 22.24.0, Windows) | Niveau |
|---|---|---|
| `node tests/v3/test-ghi-contract.js` | 49/49 | U/S + intégration en VM sans DOM |
| `node tests/ghi/test-ghi.js` | 67/67 depuis la racine du workbench, `tests/ghi` et la racine du dépôt | U/S + intégration |
| `node tests/v3/test-event-pipeline.js` | 10/10 | U/S en VM sans DOM |
| `node build.js` (deux fois) | artefacts identiques | reproductibilité du build |

Le test historique `tests/ghi/test-ghi.js` lisait `src/v3/ghi-core.js` et `build.js` par chemins relatifs au répertoire courant ;
il échouait en `ENOENT` lancé depuis `tests/ghi`. Les chemins sont désormais résolus depuis `__dirname` ; le contrôle F6
« DSP pure synth5 absente du runtime dev.4 » est conservé.

## Limites explicites (non fermées par cette étape)

- La passerelle de compatibilité sur `tickEvents` subsiste pour l'audio, l'export MIDI, l'interface, la sérialisation et les tests
  historiques. Le patch global n'est donc pas supprimé du produit ; il est retiré du **filtre** et isolé dans l'adaptateur.
- Aucun consommateur live/offline n'est encore routé vers `GTS3.events` ; l'intégration pipeline est prouvée par les tests.
- `event-pipeline.js` ne fournit pas encore de gel profond/snapshot brut ni de rollback transactionnel.
- GHI reste inclus dans le bundle portable (`dist/gts3-engine.js`) ; les cibles de build séparées core-only / core+GHI restent à faire.
- Pas de benchmark du cache ; le seuil d'éviction de 24 est conservé (désormais par instance).
- Pas d'écoute humaine, pas de validation Ableton Live 12, Chrome bureau réel ou matériel MIDI réel.
