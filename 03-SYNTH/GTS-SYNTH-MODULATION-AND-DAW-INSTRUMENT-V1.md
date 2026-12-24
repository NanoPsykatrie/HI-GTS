# GTS Synth — mode instrument et matrice de modulation V1

**Statut : spécification de conception complémentaire à la feuille de route GTS Synth V0.**  
**Date : 2026-12-24**  
**Périmètre :** SYNTH / instrument MIDI externe / modulation / automatisation.  
**Aucun fichier runtime, CORE, GHI ou format de projet n'est modifié par cette spécification.**

> Direction demandée : le panneau GTS Synth dev.3 est une bonne base à récupérer, mais son mode Instrument ne doit pas rester limité à ACID, LEAD et un groupe BATTERIE. L'objectif est un véritable instrument multi-voix, pilotable depuis un DAW, avec une modulation assignable sur chacune des pistes.

## 1. Objectif produit

Réintégrer le GTS Synth dev.3 en conservant ses acquis :

- moteurs GTS Synth et Simple V2 sélectionnables indépendamment de la version du générateur ;
- six voix actuelles : KICK, CLAP, HAT, PERC, ACID, LEAD ;
- skins dev.3 : Atelier, Free Party, Darkpsy, Industriel, Labo et LCD ;
- presets JSON, contrôles en temps réel, MIDI Learn, Note On/Off, vélocité, accent, pitch bend et prise de contrôle ;
- FX et routage déjà présents dans le moteur dev.3.

Mais il faut étendre le mode Instrument et la modulation à toutes les voix. Le résultat recherché est un instrument jouable et automatisable depuis Ableton ou un autre DAW, aussi bien en composition qu'en performance. La cible comporte **au minimum huit rôles instrumentaux** : KICK, CLAP, HAT, PERC, ACID, LEAD, BASS et POLY SYNTH. Huit n'est pas un plafond : l'utilisateur doit pouvoir ajouter et dupliquer librement des pistes/instances, y compris plusieurs instances du même instrument. Les contrôles doivent être plus expressifs qu'une liste de CC affectés individuellement à quelques paramètres.

## 2. Limites observées dans la référence dev.3

Les sources consultées de dev.3 (synth3.js, ui5.js et docs/26-V3-DEV3-SON-INSTRUMENT-SKINS.md) montrent les limites suivantes :

1. Le routage MIDI par canal propose ACID, LEAD ou BATTERIE. Le canal batterie déclenche un ensemble de sons GM ; KICK, CLAP, HAT et PERC ne sont pas quatre cibles autonomes dans ce sélecteur.
2. Le mapping CC pilote des paramètres connus du synthé. Ce n'est pas encore une matrice générale qui relie librement plusieurs sources à plusieurs destinations.
3. Acid et Lead possèdent des fonctions de modulation intégrées, mais ce n'est pas un système cohérent disponible sur les six voix dev.3, et encore moins sur les deux nouvelles pistes BASS et POLY SYNTH à concevoir.
4. Le MIDI externe est rapporté comme testé avec un faux Web MIDI, pas avec un vrai DAW ni loopMIDI/Ableton.
5. Le document dev.3 indique explicitement que la qualité sonore n'a pas été évaluée par écoute.

Ces limites décrivent la référence examinée ; elles ne prouvent pas que chaque comportement est défectueux. Elles déterminent ce qui manque pour atteindre l'objectif V1.

## 3. Mode Instrument MIDI — huit pistes autonomes

### 3.1 Cibles à proposer

Le menu de destination d'un canal MIDI doit au minimum proposer :

- KICK
- CLAP
- HAT
- PERC
- ACID
- LEAD
- BASS (instrument de basse indépendant de l'Acid)
- POLY SYNTH (instrument polyphonique généraliste, distinct du Lead dev.3)
- DRUM KIT (compatibilité avec le mapping batterie GM dev.3)
- Cymbal voices (crash, ride, splash, china, selon la bibliothèque implémentée)
- Tom voices (low/mid/high, accordables)
- Bell voices (cowbell et autres timbres métalliques)
- autres voix de percussion disponibles dans la bibliothèque
- Rien

Les 16 canaux MIDI doivent pouvoir être configurés individuellement. Plusieurs canaux peuvent piloter la même cible si l'utilisateur le souhaite. Le mapping par défaut dev.3 peut être conservé comme préréglage, mais ne doit plus être la limite de l'architecture.

Les cibles doivent être déclarées dans un registre de voix, et non dans une série de conditions codées en dur dans l'interface. Les huit rôles ci-dessus constituent le socle initial, pas une limite. Le registre doit permettre d'ajouter d'autres types de voix et autant d'instances de pistes que nécessaire. La voix HAT de dev.3 ne constitue pas à elle seule une bibliothèque complète de hi-hats/charleys, cymbales, toms et cloches.

### 3.2 Sémantique des notes

- **ACID :** hauteur MIDI, vélocité, accent, Note Off et legato/slide selon le chevauchement des notes.
- **LEAD :** hauteur MIDI, vélocité, Note On/Off, polyphonie et pitch bend ; il conserve son identité de Lead supersaw dev.3.
- **BASS :** hauteur MIDI, vélocité, Note On/Off, pitch bend et comportement monophonique/polyphonique à définir ; cette voix produit un instrument de basse et non une bassline Acid préprogrammée. Elle doit convenir à plusieurs fonctions de basse, sans imposer une seule articulation ou un motif.
- **POLY SYNTH :** hauteur MIDI, vélocité, Note On/Off, accords et polyphonie indépendante du Lead ; paramètres propres au moteur polyphonique et gestion correcte des voix simultanées.
- **KICK / CLAP / HAT / PERC :** Note On déclenche la voix sélectionnée ; vélocité et contrôles de modulation agissent sur son caractère. Les sons one-shot gardent leur enveloppe propre. Note Off ne coupe pas brutalement un coup de batterie, sauf si un mode gate explicite est ajouté.
- **DRUM KIT :** conserve le décodage GM de dev.3 (kick, clap/snare, hats fermés/ouverts, percussion), afin de ne pas casser les usages existants.

Le pitch bend doit avoir une sémantique définie par voix : hauteur réelle pour les voix accordées, comportement documenté pour les percussions. Ne pas appliquer silencieusement le même comportement à tous les instruments.

### 3.3 Prise de contrôle

La prise de contrôle doit être réglable par cible :

- le séquenceur peut se taire uniquement sur les voix pilotées de l'extérieur ;
- les autres pistes continuent normalement ;
- les sorties MIDI du séquenceur ne sont pas supprimées ;
- désactiver le mode Instrument ou perdre l'entrée MIDI doit libérer les notes actives avec un All Notes Off sûr ;
- aucun doublon de Note On/Off ne doit être créé par deux gestionnaires d'entrée.

### 3.4 Modèle de pistes et duplication

Distinguer le rôle instrumental, le type de voix et l'instance de piste. Plusieurs pistes peuvent utiliser le même type de voix en même temps, avec des identifiants, paramètres, notes/patterns, presets, mappings MIDI, automations, modulations, sends et états de lecture indépendants.

La commande Dupliquer crée une nouvelle piste/instance à partir d'une copie de la piste source. Elle doit copier les données musicales et les réglages choisis, mais attribuer un nouvel ID et isoler tous les états modifiables ensuite. L'utilisateur doit pouvoir remplacer l'instrument de la copie sans altérer la piste originale ; les données non compatibles doivent être converties de façon explicite et non destructive.

Cas de test obligatoires : deux pistes Acid indépendantes avec motifs qui se répondent ; deux pistes de hats différentes simultanées ; hats et cymbale simultanés ; deux pistes de basse ou deux instances de Poly Synth simultanées. Le mixer et la matrice de modulation doivent créer un strip et une matrice par instance, et non par seul type d'instrument.

### 3.5 Profils de drumkit et voix de percussion

Le mode Instrument doit permettre de sélectionner un profil de drumkit sans enfermer le projet dans un kit monolithique. Le profil initialise une palette de voix et leurs réglages sonores ; chaque voix reste ensuite une piste/instance indépendante, duplicable et remplaçable. Le choix du kit ne modifie pas les patterns ou les événements musicaux.

Familles de profil à prévoir :
- TR-707-inspired : voix numériques/sample-based ;
- TR-808-inspired : approche synthétique analog-style ;
- TR-909-inspired : approche hybride ;
- Analog Rytm-inspired : machines/algorithmes sélectionnables par voix, sample layer et traitements ;
- Vermona DRM1-inspired : huit canaux analog-style spécialisés ;
- Custom/Hybrid : choix libre du moteur et du preset pour chaque voix.

Chaque voix doit déclarer un moteur possible (synthèse analog-style, synthèse numérique/FM, sample ou hybride), un contrat de paramètres, des sources/destinations de modulation et, si nécessaire, un groupe de choke. Le même kit peut contenir des hats, cymbales, toms, cloches et autres percussions provenant de familles de synthèse différentes.

Le preset de kit ne doit pas masquer les réglages par voix : l'utilisateur doit pouvoir remplacer un kick 808-inspired par un kick de type DRM1-inspired, ajouter deux hats différents, empiler plusieurs cymbales ou utiliser deux voix Drum/Multi pour des toms accordés.

Pour les voix échantillonnées, les paramètres modulables pourront inclure start/end, pitch, decay, envelope, filter, sample layer balance et drive, selon le moteur retenu. Pour les voix synthétiques, prévoir les paramètres pertinents de pitch contour, oscillateur, noise, FM, transient, decay, filter et drive. Ne déclarer comme modulable qu'un paramètre réellement relié au moteur audio et validé par test d'écoute.

La conception des voix de percussion et des profils de drumkit est détaillée dans [GTS-DRUMKIT-ENGINE-ARCHITECTURE-V0.md](GTS-DRUMKIT-ENGINE-ARCHITECTURE-V0.md). Cette spécification fixe le registre de moteurs/Machines compatibles, les couches synthèse/sample/bruit, les familles de voix spécialisées et les destinations de modulation propres à chaque moteur.

## 4. Architecture de modulation

### 4.1 Une matrice par voix, un système commun

Créer un Modulation Engine indépendant de l'interface et de chaque moteur de génération musicale. Il expose un contrat commun, mais chaque voix déclare ses sources et destinations disponibles.

Chaque instance de piste possède sa propre matrice de modulation. Les huit rôles instrumentaux de base (KICK, CLAP, HAT, PERC, ACID, LEAD, BASS, POLY SYNTH), toutes leurs copies et toute voix ajoutée dans le registre reçoivent le même contrat, avec des destinations propres à leur type.

Une matrice globale peut également piloter des destinations partagées (FX, retours, master), sous contrôle explicite de l'utilisateur.

La modulation ne doit pas être réservée à ACID/LEAD. Chaque voix doit pouvoir être modulée sur ses paramètres pertinents, ses paramètres de mixage et ses sends FX.

### 4.2 Sources de modulation V1

| Source | Portée | Utilité |
|---|---|---|
| Vélocité | note/événement | Intensité, accent, timbre |
| Gate / enveloppe de note | note/voix | Attaque, tenue et relâchement |
| Enveloppe de modulation | voix ou événement | Mouvement déclenché par une note ou un coup |
| LFO 1 et LFO 2 | piste ou voix | Mouvement périodique indépendant |
| Random / Sample & Hold | note, pas ou cycle | Variation contrôlée |
| Key tracking / hauteur | note | Variation dépendante de la hauteur |
| Pitch bend | canal MIDI | Variation de hauteur ou destination assignée |
| Mod wheel et CC Learn | canal MIDI | Contrôle en direct |
| Channel pressure / expression | canal MIDI | Expression en temps réel lorsque disponible |
| Macros | globale ou piste | Contrôle de plusieurs destinations en un geste |
| Automation DAW | paramètre | Automation dessinée dans le DAW |
| Automation de séquenceur | piste/pas | Mouvement synchronisé avec le pattern |

Les sources non disponibles sur un contrôleur donné restent simplement inactives. Ne jamais prétendre qu'un DAW ou périphérique transmet l'aftertouch, le MPE ou un message particulier sans l'avoir testé.

### 4.3 LFO

Chaque piste doit pouvoir disposer de plusieurs LFO indépendants. Cible fonctionnelle initiale : au moins deux LFO assignables par piste, sous réserve de validation CPU.

Formes à prévoir en V1 : sinus, triangle, carré, rampe montante et descendante, aléatoire / sample & hold.

Réglages : fréquence libre en Hz ou synchronisation au BPM ; divisions rythmiques ; profondeur ; phase ; polarité unipolaire/bipolaire ; redémarrage à chaque note, à chaque pattern ou fonctionnement libre ; lissage lorsqu'une forme ou un changement de valeur pourrait provoquer un clic.

Un LFO doit pouvoir viser plusieurs destinations simultanément. Un même paramètre peut recevoir plusieurs sources.

### 4.4 Enveloppes de modulation

Ne pas confondre l'enveloppe audio interne d'une voix et une source d'enveloppe affectable à d'autres paramètres.

Prévoir des enveloppes de modulation assignables, déclenchées par Note On, gate, événement du séquenceur ou trigger externe. Une enveloppe one-shot convient aux percussions ; une enveloppe ADSR convient aux notes tenues.

Le relâchement d'une note ne doit pas arrêter arbitrairement une modulation qui doit continuer, et un coup de batterie ne doit pas nécessiter un Note Off pour terminer son enveloppe.

### 4.5 Routage des modulations

Chaque route comporte : source ; destination ; profondeur/amount ; polarité ; courbe ou réponse ; inversion éventuelle ; lissage ; activation/bypass.

Plusieurs routes peuvent viser la même destination et une source peut viser plusieurs destinations.

Modèle conceptuel : la valeur de base du paramètre reste intacte ; les modulations sont calculées séparément dans un espace normalisé, additionnées, puis limitées à la plage déclarée du paramètre. Les éventuels modes multiplicatifs ou composés seront ajoutés seulement s'ils apportent un bénéfice démontré.

La modulation ne doit jamais écraser la valeur de preset ni déplacer silencieusement le potard de base. L'interface doit distinguer valeur de base, modulation instantanée et valeur effective.

## 5. Destinations disponibles sur chacune des voix

La première version doit rendre modulables les paramètres pertinents de toutes les voix. Liste de départ, à valider au cours des tests sonores :

| Voix | Destinations sonores principales |
|---|---|
| KICK | Accord, punch, decay, click, drive |
| CLAP | Timbre, decay |
| HAT | Timbre, durée fermé, durée ouvert |
| PERC | Accord, decay, FM |
| ACID | Cutoff, résonance, env mod, decay, onde, slide, drive, accent |
| LEAD | Cutoff, résonance, env mod, attaque, decay, sustain, release, detune, sub, chorus |
| BASS | Hauteur/accord, forme ou mélange d'oscillateurs, filtre/cutoff, résonance, enveloppe, decay/release, drive/saturation, sub ou octave selon le design retenu |
| POLY SYNTH | Oscillateurs/ondes, mélange, filtre/cutoff, résonance, enveloppes, release, detune/unison, largeur/stéréo et paramètres de voix/polyphonie selon le design retenu |

Sur chaque instance de piste, ajouter aussi les destinations communes pertinentes : niveau ; pan ; envoi delay ; envoi reverb. Les mêmes types de voix dupliqués doivent pouvoir avoir des modulations totalement différentes. Les paramètres détaillés de BASS et POLY SYNTH sont des propositions de conception, pas des paramètres déjà implémentés.

Destinations globales à prévoir dans une matrice FX / Master séparée : temps, feedback, tonalité et retour du delay ; retour de reverb ; saturation et glue master ; volume master avec garde-fous de gain et de sécurité.

Un paramètre n'est modulable que si le graphe audio sait réellement appliquer sa variation sans discontinuité. La présence d'un potard ou d'un identifiant dans SCHEMA ne suffit pas à prouver que la modulation fonctionne.

## 6. Macros et contrôle de performance

Prévoir huit macros globales comme première disposition candidate, plus des macros locales par piste si l'usage le justifie.

Une macro peut piloter plusieurs destinations à la fois, avec une profondeur définie par route. Exemples de concepts, sans imposer de presets sonores : mouvement de filtre ; intensité/agressivité ; espace (sends delay et reverb) ; mouvement rythmique ; ouverture/fermeture ; mouvement timbral lorsqu'une destination correspondante existe.

Chaque macro doit être assignable à un contrôleur physique ou à un CC via Learn. Les conflits doivent être visibles et configurables. Les macros ne doivent pas être codées comme des raccourcis cachés vers une seule voix.

L'architecture détaillée des moteurs BASS, basslines, POLY SYNTH et LEAD est précisée dans [GTS-TONAL-SYNTH-ENGINE-ARCHITECTURE-V0.md](GTS-TONAL-SYNTH-ENGINE-ARCHITECTURE-V0.md). Elle complète la Mod Matrix avec les Machines et destinations propres aux synthés tonals.

La console et le routage audio sont décrits dans [GTS-MIXER-ROUTING-FX-MASTER-ARCHITECTURE-V0.md](GTS-MIXER-ROUTING-FX-MASTER-ARCHITECTURE-V0.md). La Mod Matrix est distincte de la matrice de routage audio, mais peut piloter les destinations de mixage/FX/Master déclarées modulables.

## 7. Automatisation DAW et séquenceur

Séparer trois chemins qui peuvent coexister :

1. **MIDI Instrument :** les notes du DAW déclenchent les voix du GTS Synth.
2. **MIDI CC / expression :** les contrôleurs du DAW ou matériels pilotent les modulations et paramètres assignés.
3. **Automation de paramètres :** dans une future version plugin, les paramètres stables sont exposés à l'hôte pour l'automation native.

Dans la version Web, MIDI CC est le premier moyen de contrôle externe. L'automation native de paramètres dépendra du futur hôte/plugin ; ne pas la déclarer disponible dans le navigateur sans preuve.

L'automation de pattern doit passer par des événements de paramètres explicites, synchronisés au transport. Le SYNTH ne doit pas lire directement les structures internes mutables du CORE ou l'état global du séquenceur.

La modulation et les changements de paramètres doivent être programmés à l'avance dans la timeline audio lorsque possible. Éviter un timer JavaScript imprécis qui modifie chaque paramètre au dernier instant.

## 8. Interface attendue

Conserver la façade instrument et les skins dev.3. Ajouter :

- une destination MIDI indépendante pour chaque voix ;
- une page ou un onglet MOD sur chaque instrument ;
- un affichage matriciel lisible Source → Destination ;
- une vue des LFO et enveloppes avec forme et vitesse visibles ;
- une vue Macros ;
- une valeur de base, une valeur modulée et un indicateur d'activité ;
- des états clairement visibles : désactivé, actif, modulation bipolaire, modulation synchronisée ;
- Learn pour les CC et assignations macro ;
- presets par instrument et presets de modulation, puis snapshot sonore global versionné.

L'ergonomie doit permettre de créer une modulation simple rapidement, sans devoir programmer. Le routage avancé peut rester replié dans une vue détaillée.

## 9. Paramètres, presets et compatibilité

- Conserver les identifiants SCHEMA déjà publiés comme base de compatibilité.
- Ajouter des métadonnées explicites : modulable ou non, unité, plage, échelle normalisée, lissage et sécurité.
- Ajouter un schéma versionné pour les modulations : sources, routes, macros, synchronisation et assignations MIDI.
- Les presets dev.3 sans matrice s'importent avec une matrice vide et le son historique préservé.
- L'absence d'une nouvelle source ou destination dans un ancien preset ne doit pas provoquer d'erreur.
- Export/import doit conserver les routes, les valeurs, le mapping CC et les macros.
- Les préférences de skin restent distinctes des données sonores.

## 10. Sécurité audio et budget CPU

- Limiter chaque destination à sa plage autorisée ; protéger en particulier les gains, feedback et paramètres résonants.
- Lisser les paramètres continus et éviter les changements brusques de topologie audio pendant la lecture.
- Préserver headroom, limiteur et comportement All Notes Off.
- Ne pas créer un ensemble de nœuds audio coûteux à chaque pas si une source persistante peut être réutilisée.
- Synchroniser les LFO avec le tempo sans dépendre de la précision d'un timer d'interface.
- Mesurer le coût avec les huit pistes actives, les modulations simultanées et les effets.
- Si une route est désactivée, elle ne doit plus consommer inutilement de ressources significatives.

La cible exacte du nombre de modulateurs et de routes simultanées sera arrêtée après un benchmark. Le minimum de deux LFO assignables par piste/instance est une cible produit, pas une capacité déjà démontrée. Le moteur doit gérer des nombres dynamiques de pistes et de routes, avec des limites de ressources mesurées plutôt qu'un plafond fonctionnel fixé à huit.

## 11. Plan de réintégration accéléré

| Étape | Livrable | Critère de sortie |
|---|---|---|
| **A — Restaurer la base dev.3** | Retrouver les fichiers modulaires, conserver skins, deux moteurs, presets et panneau Instrument | Build reproductible ; tests de référence passés ; ancienne configuration et presets conservés |
| **B — Instrument sur huit pistes** | KICK, CLAP, HAT, PERC, ACID, LEAD, BASS et POLY SYNTH comme destinations MIDI autonomes + DRUM KIT rétrocompatible | Huit pistes pilotables depuis les canaux MIDI ; pas de doublon ; prise de contrôle par piste |
| **C — Contrat de modulation** | IDs stables, registre de sources/destinations, base + valeur modulée | Tests unitaires source, destination, limites, cumul et smoothing |
| **D — MVP Mod Matrix** | Deux LFO par piste, enveloppe assignable, random, routes multiples et macros sur les huit pistes | Démonstration audible sur chacune des huit pistes ; presets conservés |
| **E — DAW et automation** | CC Learn étendu, expression, automation synchronisée et vérification loopMIDI/Ableton | Test avec vrai DAW, captures/messages bruts et automation vérifiée |
| **F — FX/Mixer et extension** | Appliquer la modulation aux sends/FX/Master puis mixer extensible | Routes audio et mixage vérifiés individuellement et ensemble |
| **G — Préparation plugin** | Paramètres exposables à l'hôte et backend audio découplé | Prototype hôte/standalone reproductible, sans prétendre qu'un wrapper Web Audio est un DSP natif |

**Chemin rapide recommandé : A → B → C → D.** Cela restaure d'abord le bon instrument, rend les huit pistes pilotables, puis apporte la différence principale recherchée : une modulation réellement assignable sur chacune des huit pistes. E, F et G progressent ensuite sans bloquer cette première version utile.

## 12. Tests obligatoires

### MIDI
- routage de chacune des huit cibles instrumentales ;
- DRUM KIT GM rétrocompatible ;
- Note On/Off, vélocité, accent, pitch bend et All Notes Off ;
- plusieurs canaux simultanés ;
- prise de contrôle activée/désactivée par piste ;
- entrée absente, déconnexion et reconnexion ;
- aucun doublon de gestionnaire ou de note.

### Modulation
- chaque source vers au moins deux destinations ;
- plusieurs sources vers une destination ;
- chaque destination pertinente de chacune des huit pistes, y compris BASS et POLY SYNTH ;
- profondeur zéro, polarité, inversion, courbe, smoothing et limites ;
- LFO libre et synchronisé, redémarrage et phase libre ;
- enveloppe de note et enveloppe one-shot ;
- valeur de base inchangée ;
- preset export/import et migration des presets dev.3 ;
- activation/désactivation pendant la lecture.

### Réalité audio / DAW
- vérifier par mesure que chaque route agit sur le bon AudioParam ou traitement ;
- écouter le résultat, sur chaque voix séparément puis en arrangement ;
- comparer modulation désactivée/activée au même niveau ;
- tester les huit pistes et plusieurs modulations simultanées ;
- tester un DAW réel, pas seulement un faux Web MIDI ;
- conserver les logs, SHA, navigateur, interface audio et limites du test.

Les tests hors-ligne ne remplacent pas l'écoute. Les faux messages MIDI ne remplacent pas loopMIDI/Ableton. Les mesures CPU d'un navigateur headless ne garantissent pas la stabilité sur la machine de l'utilisateur.

## 13. Hors périmètre du MVP

À ne pas laisser retarder la première réintégration : MPE complet et MIDI 2.0 ; sidechain audio externe ; modulations audio-rate complexes sur toutes les destinations ; moteur DSP natif VST3/CLAP ; nombre illimité de modulateurs.

Ces fonctions peuvent être étudiées après validation du socle huit pistes + matrice V1.

## 14. Garde-fous d'architecture

- Le GTS Synth reste dans SYNTH ; il ne devient pas propriétaire de la génération musicale.
- Le CORE fournit des événements musicaux et des événements de paramètres explicites ; le synthé ne lit pas les structures internes de génération.
- GHI reste une couche musicale optionnelle en amont et n'est pas requise pour le son.
- La version de génération V2/V3 et le moteur audio Simple/GTS Synth restent deux sélecteurs indépendants.
- Les skins ne changent ni les presets ni le son.
- Le mapping MIDI et les modulations ne doivent pas modifier le pattern source ou les exports MIDI.
- Toute capacité annoncée doit être reliée à un test et, pour le son, à une écoute.
- Aucun merge n'est implicite ; les travaux sont livrés sur une branche dédiée avec SHA, diff, tests et limites.

---

**Priorité pour la suite :** réintégrer le panneau et le moteur dev.3, construire BASS et POLY SYNTH, puis établir un système de pistes/instances dynamiques et duplicables avec une bibliothèque de percussions élargie. Les huit rôles initiaux sont un minimum ; chaque instance doit pouvoir recevoir son instrument, ses patterns, son routage MIDI et sa matrice de modulation indépendants.