# HI-GTS → Ableton Live 12 — protocole de test MIDI

**But :** tester les séquences HI-GTS dans les instruments d'Ableton, sans confondre cela avec une validation audio du moteur interne ou du matériel MIDI physique.

## Ce que cette voie permet

- HI-GTS envoie les notes MIDI live par Web MIDI vers un port MIDI de sortie.
- Un port MIDI virtuel Windows relie le navigateur à Ableton Live.
- Ableton reçoit les notes et les joue dans un instrument/plug-in chargé sur une piste MIDI.
- L'export ZIP permet aussi d'importer les fichiers MIDI séparément dans Live.

**Important :** le serveur local résout le contexte sécurisé requis par Web MIDI. Il ne crée pas le port virtuel MIDI. Il faut installer/configurer un port virtuel, par exemple loopMIDI, ou utiliser une interface MIDI dont la sortie est exposée au navigateur. Le serveur écoute uniquement sur 127.0.0.1.

## 1. Démarrer le candidat

1. Extraire/cloner le dépôt et se placer dans le dossier workbench/higts-dev4.
2. Double-cliquer sur LANCER-ABLETON.bat.
3. Le script reconstruit index.html depuis src/, puis démarre le serveur local.
4. Ouvrir dans **Chrome ou Edge** : http://127.0.0.1:8765/.
5. Garder la fenêtre noire du serveur ouverte pendant le test.

Le build est local : le script ne modifie aucun fichier du dépôt. Si node build.js échoue, ne pas utiliser un ancien index.html comme s'il venait du build courant.

## 2. Créer le pont MIDI Windows

1. Installer et lancer un port MIDI virtuel (par exemple loopMIDI).
2. Créer un port nommé exactement **HI-GTS Ableton**.
3. Laisser loopMIDI actif.

Ne pas sélectionner directement une sortie matérielle qui pilote déjà un synthé si le but est uniquement de tester Ableton : cela évite les doubles déclenchements.

## 3. Préparer Ableton Live 12

1. Ouvrir **Settings / Preferences → Link, Tempo & MIDI**.
2. Dans **MIDI Ports**, repérer l'entrée **HI-GTS Ableton** (c'est la sortie de loopMIDI vue par Live).
3. Activer **Track** pour cette entrée. Sync n'est pas nécessaire pour ce premier test de notes.
4. Créer une piste MIDI.
5. Dans **MIDI From**, choisir **HI-GTS Ableton**, puis **All Channels**.
6. Régler **Monitor = In** (ou Auto avec la piste armée).
7. Charger un instrument Ableton sur cette piste et monter son volume à un niveau prudent.

## 4. Préparer HI-GTS

1. Dans HI-GTS, cliquer sur le bouton **Sortie MIDI live** (panneau MIDI live de l'interface).
2. Autoriser l'accès MIDI si le navigateur le demande.
3. Dans la liste **Port**, choisir **HI-GTS Ableton**.
4. Décocher **Son interne** pour isoler le chemin MIDI → Ableton.
5. Les canaux initiaux du projet sont : KICK/CLAP/HAT/PERC = canal 10, ACID = canal 1, LEAD = canal 2. Vérifie les valeurs réelles dans **Routage MIDI** avant le test ; elles sont modifiables.
6. Cliquer sur Lecture.

Si Live ne reçoit rien : vérifier que le port est présent dans les deux applications, que Track est activé dans Live, que le port choisi dans HI-GTS est celui de loopMIDI, et que la piste Live est sur Monitor In.

## 5. Test minimal reproductible

1. Générer un pattern simple et noter le BPM/seed.
2. Dans Live, vérifier l'activité MIDI d'entrée (indicateur de piste).
3. Vérifier séparément Kick, Acid et Lead en mettant les autres pistes en Mute dans HI-GTS.
4. Vérifier les canaux et les hauteurs de notes dans un clip MIDI enregistré dans Live.
5. Tester Stop dans HI-GTS : aucune note ne doit rester bloquée.
6. Refaire le test après sauvegarde/rechargement du projet HI-GTS.

**Consigner :** SHA du candidat, navigateur/version, port choisi, BPM/seed, canaux, activité MIDI, notes bloquées oui/non, observations de latence. Ne pas conclure sur la qualité audio du synthé interne à partir du son d'un instrument Ableton.

## 6. Alternative : import MIDI hors temps réel

Dans HI-GTS, cliquer **Exporter les MIDI (.zip)**, décompresser l'archive, puis glisser les fichiers .mid dans Live. L'archive contient les pistes séparées et le MIDI multipiste. Cette voie permet de vérifier notes, durées, vélocités et arrangement sans Web MIDI ni port virtuel.

## Limites connues de cette première voie

- C'est une preview navigateur, pas un VST/AU/CLAP ni un périphérique autonome.
- Le MIDI live actuel est envoyé sur **un seul port de sortie sélectionné** ; la séparation des pistes se fait par canal MIDI, pas par plusieurs ports indépendants.
- Point important pour Dual Acid : le MIDI live de `audio.js` est encore produit par `tickEvents(S, PS.P, PS.B, tk)` (chemin legacy). Il ne prouve pas que les deux instances du moteur audio Dual Acid V3 sont exportées comme deux flux MIDI indépendants. Avec Évolution, l'écart de synchronisation V3 identifié par audit statique reste à traiter séparément.
- La preuve de réception par Ableton doit être faite sur la machine de test. Les tests navigateur automatisés avec faux ports MIDI ne prouvent pas la réception réelle par Live.
- Cette procédure ne valide pas encore l'horloge MIDI Sync, le jitter matériel, l'audio interne Dual Acid, ni la qualité sonore.
- Si l'Acid Dual V3 produit deux voix indépendantes dans le moteur audio, cela ne signifie pas automatiquement que deux flux MIDI indépendants A/B sont exportés : le chemin MIDI doit être évalué séparément.

## Résultat attendu du premier essai

On veut d'abord confirmer **HI-GTS → port virtuel → Ableton → instrument** avec des notes qui arrivent, des canaux identifiables et un Stop propre. Ensuite seulement, on corrigera les problèmes de registre/octave, de durée, de timing ou de routage révélés par le test.
