# Cycle de vie des instances GTS Synth

**Statut :** API de destruction explicite ajoutée à `GTS3.synth.create()`.  
**Validation attendue :** rendu hors-ligne Chromium / OfflineAudioContext et CI intégrée.  
**Non revendiqué :** validation sonore à l'écoute, mesure CPU multi-instance en temps réel, DAW ou matériel.

## API

Chaque appel à `GTS3.synth.create(audioContext, options)` produit une instance avec son propre état de paramètres, ses voix, ses banques persistantes, son bus de mixage et ses effets.

`engine.dispose(at?)` :
- envoie All Notes Off aux voix tenues ;
- arrête les oscillateurs persistants de l'ACID, du HAT et du chorus LEAD s'ils ont été créés ;
- arrête/déconnecte les voix polyphoniques LEAD et déconnecte le graphe de mixage/effets ;
- est idempotent ;
- expose `engine.disposed` ;
- ferme les méthodes de mutation/déclenchement après destruction avec une erreur explicite.

Les moteurs sont indépendants même lorsqu'ils partagent le même AudioContext. Détruire l'un ne doit pas rendre les autres inutilisables.

## Ownership

Le registre d'instruments V3 (#38) détruit un moteur seulement si l'inscription utilise `owned: true`. Sans cette option, l'appelant reste propriétaire et doit appeler `dispose()` lui-même. Cette séparation évite qu'un registre détruise un moteur partagé ou appartenant à l'interface.

## Limites

Le moteur construit encore une architecture complète (strips, FX et master) par instance ; ce travail ne prétend pas encore à une architecture économique par voix/role. La prochaine étape doit mesurer le coût de plusieurs moteurs dans un vrai AudioContext et envisager de séparer moteur de voix, channel strip, bus FX et master. Ne pas annoncer une capacité illimitée sans benchmark.
