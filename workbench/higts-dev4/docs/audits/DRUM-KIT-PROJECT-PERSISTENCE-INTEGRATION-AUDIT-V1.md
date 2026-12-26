# Audit — intégration projet et persistance des DrumKit V1

**Date :** 2026-12-26
**Base auditée :** PR #55, commit cd9c918cc0242b89e652a8f559aa89c26ba91d49
**Nature :** audit source-level indépendant ; aucun code runtime modifié.
**Portée :** PR #55, TrackModel, InstanceModel, serialize.js, InstrumentRegistry, InstrumentFactory et contrat mixer PR #53.

## 1. Conclusion exécutive

La PR #55 établit un chemin audio indépendant par piste pour un DrumKit partagé. Elle expose aussi deux primitives utiles : kit.describe() et createDrumKitFromDescriptor(), avec hydratation atomique.

Mais ce kit n'est pas encore un objet de projet HI-GTS de première classe. Il n'est pas inclus dans le schéma de persistance, il n'est pas relié au modèle d'instance actuel et il n'existe pas encore de contrat de restauration du graphe complet projet → pistes → kits → bindings → mixer.

**Décision recommandée :** garder PR #55 comme jalon audio autonome ; ouvrir ensuite un jalon dédié de persistance et d'intégration, sans modifier immédiatement le moteur audio ni élargir les familles de machines.

## 2. Constats vérifiés dans les sources

### P-01 — Le descripteur DrumKit n'est pas dans le format projet
**Sévérité : bloquante pour la sauvegarde de projet.**

La PR #55 fournit kit.describe() : {kitId, definitionId, tracks:[{trackId,instrumentId,roleId,mixer,params}]} et createDrumKitFromDescriptor() pour recréer le kit.

Mais serialize.js ne lit, ne valide, ne sauvegarde ni ne restaure aucune propriété v3drumkits (ou équivalent). Les champs V3 actuellement traités sont v3tracks, v3instances, v3midi, v3ghi, DNA et les métadonnées v3. exportV2() ne connaît pas non plus de champ DrumKit à retirer.

**Conséquence :** un état contenant uniquement un descripteur DrumKit ajouté par l'appelant n'est pas garanti d'être conservé par le canon de persistance ; le round-trip projet complet n'est pas démontré.

### P-02 — InstanceModel est structurellement Acid-only et 1:1
**Sévérité : bloquante pour l'intégration via le chemin d'instances actuel.**

InstanceModel.ENGINES ne déclare que gts-synth, avec rôle Acid. bind() refuse tout rôle différent de acid, et refuse qu'une même instance soit liée à plusieurs pistes.

Ce contrat est explicitement documenté comme P0/P1 Dual Acid 1:1. Le DrumKit V1 est un autre objet : une instance de kit contient plusieurs voix et plusieurs pistes, chacune avec son propre instrumentId de binding. Il ne faut donc pas forcer le DrumKit dans InstanceModel comme s'il était un synth Acid, ni supprimer globalement le garde-fou 1:1 sans migration et tests Acid.

### P-03 — TrackModel connaît les rôles drum, mais pas la référence au kit
**Sévérité : élevée.**

TrackModel accepte les rôles kick, clap, hat, perc, les instrumentId sont uniques par piste, et le mixer de piste persiste gain/pan/mute/solo/groupId/sends.

Mais son schéma normalisé ne contient pas de kitId, de drumKitId ni de référence de définition de kit. Tout champ supplémentaire fourni par un appelant n'est pas conservé dans l'objet normalisé retourné.

**Conséquence :** la relation d'appartenance piste → DrumKit est seulement reconstructible si le projet stocke et valide un mapping complet séparé. Ce mapping doit être explicite, non ambigu et vérifié dans les deux sens.

### P-04 — Le routage PR #55 n'est pas encore le mixer général
**Sévérité : élevée pour l'architecture à long terme ; pas un défaut du jalon audio.**

Le canal PR #55 gère gain, pan, mute et solo dans le périmètre d'un kit. Il ne gère pas encore group/subgroup, sends/returns, inserts, bus, sidechain, automation ou snapshots. Le contrat de PR #53 distingue justement les contrôles d'une piste, les MixerChannels et le graphe MixerBus.

**Conséquence :** ne pas présenter DrumTrackChannel comme l'implémentation finale du mixer HI-GTS. Il doit devenir un chemin/adapter de sortie compatible avec le futur MixerChannel, ou être remplacé par celui-ci sans doubler les contrôles gain/pan.

### P-05 — La frontière registre/kit doit être spécifiée au chargement

Dans PR #55, chaque piste est enregistrée individuellement dans InstrumentRegistry avec un instrumentId distinct et un trackId distinct. Le kit possède les VoiceHandles et canaux, et l'adaptateur registre délègue au kit.

Cette stratégie est compatible avec l'unicité actuelle des instrumentId dans TrackModel. Elle ne signifie pas que chaque piste possède un DrumKit complet, ni que chaque instrumentId est une instance de moteur indépendante. Il faut nommer ce concept comme un binding/endpoint de piste, pas comme une DrumKitInstance.

## 3. Contrat de données recommandé

Ne pas coder avant arbitrage explicite des identifiants et de la propriété des données. Proposition de séparation :

1. **DrumKitDefinition** (code immuable) : definitionId, schéma de voix/rôles, factory et capacités. Non sérialisée comme du code.
2. **DrumKitDescriptor / DrumKitInstance** (projet) : kitId, definitionId, paramètres globaux réellement nécessaires, politique de choke et paramètres de kit éventuels.
3. **DrumTrackBinding** (projet) : kitId, trackId, instrumentId, roleId, paramètres propres à la voix.
4. **TrackModel** reste propriétaire du pattern, générateur, activation, mixer de piste et route MIDI.
5. **MixerChannel** devient propriétaire du gain/pan/mute/solo définitifs et de la future connexion aux groupes/bus. Tant que ce mixer n'existe pas, un adaptateur de compatibilité doit éviter les doubles valeurs contradictoires.
6. **DrumKitRuntime** (mémoire) possède les VoiceHandles, AudioNodes, canaux temporaires et cycle de vie. Aucun AudioNode n'est sérialisé.

### Option de format à étudier

Un champ de projet dédié, par exemple v3drumkits: [{kitId, definitionId, ...}], avec bindings piste → kit explicitement stockés dans les pistes ou dans une collection dédiée v3drumBindings.

Ne pas choisir arbitrairement entre ces deux formes : l'équipe doit déterminer si les bindings appartiennent au DrumKitDescriptor ou au TrackModel. Dans tous les cas, un validateur global doit garantir :
- chaque binding référence un kit existant ;
- chaque trackId et instrumentId sont uniques selon le contrat actuel ;
- aucune piste n'est liée à deux kits ;
- aucune entrée de kit ne référence une piste absente ;
- le rôle est supporté par la définition de kit ;
- les paramètres sont validés par le schéma de voix approprié ;
- les kits non utilisés et pistes orphelines ont une politique explicite (erreur ou conservation avec avertissement, jamais perte silencieuse).

## 4. Contrat de restauration / runtime

Ordre recommandé, avec rollback global si une étape échoue :
1. Charger et assainir le projet V2/V3 sans créer de nœud audio.
2. Valider les TrackModels, DrumKitDescriptors et tous les bindings globalement.
3. Résoudre chaque definitionId dans le registre des définitions disponibles.
4. Construire le MixerGraph ou l'adaptateur de mixage transitoire.
5. Créer chaque DrumKitRuntime une seule fois.
6. Binder toutes les pistes du kit avec leur instrumentId unique et leurs paramètres indépendants.
7. Vérifier que chaque binding est enregistré exactement une fois.
8. Publier le runtime uniquement si tout le projet est prêt ; sinon détruire les kits, canaux et entrées de registre créés pendant cette tentative.
9. Au stop/panic : couper les voix sans détruire les définitions ou les données persistées.
10. À la suppression d'une piste : retirer son binding ; à la suppression du dernier binding, appliquer la politique explicite de suppression du kit.

Ne jamais reconstruire un kit complet par piste. Ne jamais sérialiser AudioContext, AudioNode, VoiceHandle ou état temporel vivant.

## 5. Tests d'acceptation indispensables avant une intégration

### Persistance
- projet V3 avec 1 kit et 4 pistes : export → JSON → import → descripteur et bindings identiques ;
- projet V2 avec métadonnées V3 dormantes : conservation sans bascule involontaire en V3 ;
- export compatible V2 : retrait explicite de toutes les métadonnées DrumKit ;
- clé inconnue, définition inconnue, paramètres hors plage, kitId dupliqué : refus ou normalisation documentée ;
- ordre des objets différent : JSON canonique stable ;
- aucun AudioNode/VoiceHandle dans le JSON.

### Cohérence des relations
- binding manquant, binding dupliqué, piste référencée absente, kit inutilisé ;
- deux kits indépendants avec mêmes rôles ;
- deux pistes hat dans un même kit ;
- une piste ne peut appartenir à deux kits ;
- instrumentId reste unique par piste et cohérent entre TrackModel, registry et descriptor.

### Runtime / rollback
- échec au bind de la 3e piste : aucun registre, nœud ou kit orphelin ;
- échec à la création du deuxième kit : le premier kit créé pendant cette hydratation est détruit ;
- stop/panic, retrait d'une piste, retrait du dernier binding et dispose global idempotents ;
- rechargement répété du même projet ne double pas les entrées registre ni les sorties audio.

### Mixer
- gain/pan/mute/solo de TrackModel et du runtime ne peuvent pas diverger ;
- solo reste de portée définie (kit, groupe ou projet) et cohérente avec le futur MixerGraph ;
- les futurs sends/groupes/bus ne sont pas simulés par des propriétés locales qui n'acheminent pas réellement le signal.

### Non-régression
- Acid P0/P1 inchangé (contrat 1:1 conservé) ;
- projets V2/V3 historiques et export V2 inchangés ;
- 808 audio tests de PR #55 inchangés ;
- TrackModel, InstrumentRegistry, scheduler et identité d'événements inchangés hors extension testée.

## 6. Découpage proposé

- **DRUM-PERSIST-0 — Décision de schéma :** choisir l'emplacement des descriptors et bindings, les règles de migration et le propriétaire du mixer.
- **DRUM-PERSIST-1 — Modèles purs :** sanitizer DrumKit + binding global, sans Web Audio.
- **DRUM-PERSIST-2 — Canon projet :** intégrer export/import V2/V3, canonical JSON et tests de round-trip.
- **DRUM-PERSIST-3 — Hydratation runtime :** factory projet orchestrant les kits, registry, mixer et rollback.
- **DRUM-PERSIST-4 — Mixer bridge :** brancher les canaux de piste vers le MixerChannel général, sans doubler gain/pan.
- **DRUM-PERSIST-5 — UI / navigateur :** affichage kit/pistes et test de workflow utilisateur.

Aucun travail 909/707/Analog Rytm/DRM1 avant validation de DRUM-PERSIST-0 à 4.

## 7. Limites de cet audit

- Revue statique des sources à la tête PR #55.
- Aucun test d'exécution ou de persistance ajouté par cet audit.
- Pas de mesure audio, écoute, CPU/RAM ou test matériel.
- Aucun fichier runtime, TrackModel, InstanceModel ou serialize.js modifié.
- Ce document est une proposition de contrat, pas une décision de schéma déjà adoptée.