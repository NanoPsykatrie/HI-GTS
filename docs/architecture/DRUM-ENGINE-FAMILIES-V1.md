# HI-GTS — familles de moteurs de batterie V1

Statut : **spécification de conception**, non implémentée. Cette note ne revendique aucune boîte à rythmes 808/909/Analog Rytm opérationnelle.

## Objectif
Ajouter de véritables moteurs de batterie sélectionnables, indépendants du séquenceur et du mixer. Une piste garde son pattern lorsqu'on change de moteur. Un DrumKit peut combiner plusieurs technologies, y compris moteur différent par voix.

## Modèle de données
Séparer strictement :
- **Drum Role** : fonction musicale (Kick, Snare/Clap, Closed Hat, Open Hat, Tom, Cymbal, Percussion).
- **Drum Voice** : emplacement jouable dans un kit.
- **Machine Definition** : algorithme sonore réutilisable (808 Kick, 909 Snare, FM Tom, Noise Hat…).
- **Voice Instance** : état vivant et indépendant d'une voix.
- **DrumKit Definition** : assemblage de voix et de leurs machines.
- **DrumKit Instance** : kit actif possédé par une instance d'instrument.
- **Pattern / Track** : événements musicaux, indépendants de la technologie sonore.
- **Mixer Channel / Bus** : gain, pan, inserts, sends et routage hors du moteur.

Ne pas confondre un preset avec un moteur. Le choix du moteur change la méthode de synthèse, pas la séquence.

## Familles à construire

### 1. 808-style — synthèse analogique modélisée
- Kick : oscillateur sinusoïdal, chute de pitch exponentielle, enveloppe d'amplitude, click/transient optionnel.
- Snare : deux composantes tonales + bruit filtré, decay indépendant.
- Hats/cymbals : banque de partiels métalliques + bruit, enveloppes fermée/ouverte et choke.
- Toms/congas : oscillateur accordable, pitch envelope, bruit/transient dosable.
- Paramètres continus et musicalement utiles ; pas de copie d'interface d'une machine commerciale.

### 2. 909-style — architecture hybride
- Kick et toms synthétiques avec transient réglable.
- Snare/clap/hat/cymbal pouvant combiner tonalité, bruit et couche sample.
- Accent par voix et accent global, decay, tuning, snap/noise, tone, niveau.
- Architecture prête à recevoir des samples utilisateur, mais aucun sample obligatoire dans le premier jalon.

### 3. Analog Rytm-inspired — kit multi-machines
- Choix d'une machine par voix : synthèse analog-style, FM, noise, sample playback, ou hybride.
- Layer synth + sample par voix, balance et enveloppes séparées.
- Traitements par voix : filtre, drive/saturation, transient et enveloppe.
- Paramètres et état indépendants par voix ; possibilité de remplacer une machine sans perdre le pattern.
- Les effets de kit, sends et sorties sont routés vers le mixer commun, jamais vers un master caché dans chaque voix.

Le terme « inspiré » décrit une famille fonctionnelle, pas une émulation exacte ni une affiliation à Elektron.

## Contrat commun d'une Drum Voice
Entrée événement : voiceId, velocity, accent, note/tune, duration, probability, offset, ratchet, chokeGroup.

API moteur minimale : trigger(event, when), setParam(key,value,when), allNotesOff(when), dispose(when), getParams().

Chaque moteur déclare ses paramètres et capacités. Paramètres inconnus doivent être signalés ou conservés comme données non interprétées ; jamais supprimés silencieusement.

## Ressources et efficacité
- Allocation lazy : ne créer les oscillateurs, buffers et nœuds d'une voix qu'à son activation.
- Réutiliser les générateurs continus et banques de partiels quand c'est moins coûteux que leur recréation.
- Éviter un moteur complet par voix : une instance de kit possède ses voix, mais chaque voix n'embarque pas son propre master, delay et reverb.
- Pas de master FX dans les moteurs de voix. Les traitements communs sont sur les bus mixer.
- Préallouer les objets très sollicités si les mesures montrent un gain réel ; limiter les pools et le voice stealing de façon explicite.
- Profils de qualité adaptatifs possibles, mais aucune baisse de qualité automatique non annoncée.

## Jalons proposés
1. **DRUM-0 — contrat et mesure** : API, identité des voix, métriques CPU/latence/mémoire, tests de cycle de vie.
2. **DRUM-1 — 808 core** : kick, snare, closed/open hat, tom ; paramètres ; choke ; test OfflineAudioContext.
3. **DRUM-2 — 909 hybrid** : voix hybrides et points d'extension sample.
4. **DRUM-3 — multi-machine kit** : machine sélectionnable par voix, layering et routage.
5. **DRUM-4 — UI** : navigateur de kits, choix machine par voix, contrôles adaptés au moteur, persistance.
6. **DRUM-5 — intégration mixer/GI** : sorties séparées, bus, contrôles d'intelligence de groove indépendants du DSP.

## Critères d'acceptation
- Deux instances du même kit ont des états, patterns et paramètres indépendants.
- Changer une machine ne modifie pas les événements/patterns.
- Choke open/closed hat déterministe.
- Panic/Stop libère toutes les voix et sources.
- Pas de master ou d'effet global caché dans une voix.
- Test audio hors-ligne : absence de NaN/Infinity, enveloppes bornées, crête contrôlée, silence après release.
- Mesures CPU/mémoire sur bureau et mobile ; seuils définis après benchmark, pas inventés.
- Écoute humaine requise avant d'affirmer la qualité musicale.

## État actuel vérifié
Le synth3.js existant contient des fonctions de voix Kick/Clap/Hat/Perc, mais elles appartiennent au synthé monolithique GTS Synth et ne constituent pas encore des familles de kits 808/909/Analog Rytm sélectionnables. Le runtime Factory P0/P1 ne prend actuellement en charge que le rôle Acid (instrument-factory.js). Les moteurs de batterie décrits ici sont donc **à construire**.
