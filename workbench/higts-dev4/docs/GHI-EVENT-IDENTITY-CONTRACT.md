# Contrat d'identité des événements — V3

**Statut :** contrat et adaptateur V3 opt-in, automatisé ; non branché au scheduler live.  
**Aucune modification de `src/engine.js` ou `src/audio.js` V2.**  
**Aucune validation DAW, écoute ou hardware.**

## 1. Trois identités qui ne doivent pas être confondues

| Champ | Sens | Exemple |
|---|---|---|
| `roleId` | rôle/fonction musicale de l'événement | `acid`, `lead`, `kick` |
| `trackId` | piste/générateur source stable | `track:acid-main` |
| `instrumentId` | instance sonore ciblée | `instrument:mb33-1` |

`id` reste un alias de compatibilité de `roleId` pour les consommateurs historiques. Les futurs dispatchers audio/MIDI devront résoudre les instances à partir de `instrumentId`, et non déduire une instance du rôle.

## 2. API V3

`GTS3.eventIdentity.normalize(events, resolver?)` :
- valide le tableau et les rôles ;
- renseigne `roleId`, maintient `id === roleId`, et ajoute les deux IDs stables ;
- ne mute jamais les événements source ;
- préserve les références et le tableau d'origine si tout est déjà normalisé ;
- refuse les IDs partiels, les alias contradictoires et les résolutions incomplètes.

`GTS3.eventIdentity.assert(events)` valide le contrat complet.

Un resolver hôte peut être une fonction `(event, index, roleId) => ({ trackId, instrumentId })` ou un objet qui expose `resolve()`. Il permet d'identifier deux événements du même rôle comme deux instances distinctes, à condition que l'hôte fournisse une vraie identité source.

## 3. Compatibilité legacy

`GTS3.eventIdentity.legacyResolver` attribue :
- `legacy-track:<roleId>`
- `legacy-instrument:<roleId>`

Ce fallback est uniquement correct pour le modèle V2 actuel, qui a une piste fixe par rôle. Il ne représente **pas** plusieurs instances Acid/Lead et ne doit pas devenir la stratégie d'identité du futur générateur multi-pistes.

`GTS3.tickEventsWithPipeline(S,P,B,tick,pipeline,resolver)` applique l'enrichissement uniquement si le sixième argument resolver est fourni. Sans resolver, la sortie garde le schéma historique et le pipeline vide reste strictement équivalent au générateur brut.

## 4. Ce qui n'est pas encore implémenté

- `engine.js` ne produit pas encore ces IDs ; il reste protégé et inchangé.
- Aucun identifiant track/instrument n'est encore sauvegardé dans le projet.
- Les dispatchers `voice()` et MIDI utilisent toujours `e.id` dans le chemin live.
- Le scheduler audio et `renderEvents()` ne consomment pas encore le pipeline explicite.
- L'adaptateur legacy ne permet qu'une instance par rôle.

L'intégration live attend donc les étapes suivantes : modèle de piste/instrument sauvegardable, registres de voix audio et destinations MIDI par ID, rendu hors-ligne partageant le pipeline, puis branchement scheduler opt-in. Ne pas contourner ces dépendances en patchant globalement `tickEvents`.
