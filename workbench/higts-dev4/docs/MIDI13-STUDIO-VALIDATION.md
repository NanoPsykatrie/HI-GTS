# HI-GTS — protocole de validation studio MIDI-first 13 parties

**Statut :** procédure de test préparatoire pour le build M2b.  
**Build de référence :** noter le SHA du commit et le SHA-256 de l'archive fournie avec chaque session.  
**Ce document ne constitue pas une preuve de réception physique.** Les tests fake-output et Playwright valident le code et l'interface ; seule la session Ableton/loopMIDI valide la réception réelle.

## 1. Préparer le build

1. Extraire l'archive du build M2b dans un dossier propre.
2. Lancer `LANCER-ABLETON.bat` depuis le dossier du projet si le paquet contient ce lanceur ; ouvrir l'adresse locale affichée dans Chrome ou Edge.
3. Ne pas utiliser l'ancien artefact #85 pour ce test : il valide Dual Acid/V2, pas l'éditeur MIDI13.
4. Dans HI-GTS, ouvrir le panneau **Projet MIDI-first — V3 · 13 parties**.
5. Cliquer **Connecter MIDI**, autoriser l'accès, puis choisir la sortie virtuelle `HI-GTS-Out` (loopMIDI).

Si le panneau MIDI13 ou la sortie n'apparaît pas, arrêter le test et noter le SHA du build, le navigateur et le message affiché.

## 2. Configurer Ableton Live 12

1. Créer 13 pistes MIDI distinctes.
2. Pour chacune, régler **MIDI From** sur `HI-GTS-Out`.
3. Choisir le canal d'entrée correspondant au tableau ci-dessous.
4. Régler **Monitor** sur `In` pour voir/entendre les messages sans dépendre de l'armement.
5. Placer un instrument ou un dispositif MIDI adapté sur chaque piste, ou observer les notes MIDI dans l'éditeur/clip.
6. Ne pas fusionner les canaux : conserver une piste Ableton par rôle.

| Canal MIDI | Rôle HI-GTS | Nom conseillé dans Ableton |
|---:|---|---|
| 1 | KICK | 01 KICK |
| 2 | BASS | 02 BASS |
| 3 | SNARE | 03 SNARE |
| 4 | CLAP | 04 CLAP |
| 5 | CLOSED HAT | 05 CLOSED HAT |
| 6 | OPEN HAT | 06 OPEN HAT |
| 7 | SHAKER | 07 SHAKER |
| 8 | TOM | 08 TOM |
| 9 | PERCUSSION | 09 PERCUSSION |
| 10 | ACID 1 | 10 ACID 1 |
| 11 | ACID 2 | 11 ACID 2 |
| 12 | LEAD 1 | 12 LEAD 1 |
| 13 | LEAD 2 | 13 LEAD 2 |

## 3. Vérifier les 13 sorties

1. Dans HI-GTS, activer uniquement le premier pas de KICK ; lancer **Lecture MIDI 13**.
2. Vérifier que seule la piste Ableton du canal 1 reçoit une note.
3. Arrêter, puis répéter rôle par rôle pour les canaux 2 à 13.
4. Faire ensuite un test simultané avec un premier pas actif sur chacune des 13 pistes.
5. Vérifier qu'Ableton reçoit bien 13 canaux séparés et que les noms/notes restent sur les pistes attendues.

**Critère de réussite :** les 13 canaux sont reçus, chacun sur sa piste Ableton, sans cross-routing. Une réception globale sur un seul canal ne suffit pas.

## 4. Indépendance des patterns

1. Activer deux pas distincts sur KICK et BASS.
2. Modifier le pas 2 de KICK ; vérifier que BASS ne change pas.
3. Activer un pas sur ACID 1, puis un autre sur ACID 2.
4. Vérifier que les deux séquences restent distinctes et arrivent respectivement sur les canaux 10 et 11.
5. Modifier LEAD 1 sans toucher LEAD 2, puis inverser.

Noter les éventuelles modifications croisées, même si elles semblent temporaires.

## 5. Deux Acid et deux Leads

### ACID 1 / ACID 2
- Activer des motifs différents.
- Vérifier les canaux 10 et 11 dans Ableton.
- Changer une note ou un pas de ACID 1 ; ACID 2 doit rester inchangé.
- Refaire le test dans l'autre sens.

### LEAD 1 / LEAD 2
- Dans la zone Polyphonie de LEAD 1, saisir `60,64,67`, puis **Appliquer accord**.
- Pour LEAD 2, saisir `62,65,69,72`.
- Activer le premier pas des deux pistes.
- Vérifier respectivement trois et quatre Note-On simultanés sur les canaux 12 et 13.
- Vérifier les Note-Off correspondants.

## 6. Note-Off, répétitions et Stop

1. Faire jouer une note courte, puis une séquence avec la même note sur deux pas consécutifs.
2. Vérifier que la première note est relâchée avant la nouvelle attaque et qu'aucune note ne reste bloquée.
3. Laisser jouer plusieurs mesures, puis appuyer sur **Stop MIDI** pendant une note.
4. Vérifier l'arrêt de la lecture et l'absence de notes persistantes.
5. Relancer, puis arrêter à nouveau.

Le lecteur envoie des Note-Off et un CC123 (All Notes Off) sur les canaux actifs. Le comportement exact des instruments récepteurs peut varier ; noter tout son bloqué ou relâchement anormal.

## 7. Déconnexion MIDI

1. Lancer la lecture.
2. Déconnecter ou désactiver le port virtuel `HI-GTS-Out` depuis loopMIDI.
3. Vérifier que HI-GTS signale la déconnexion et arrête le transport MIDI13.
4. Vérifier qu'Ableton ne conserve pas de note bloquée.
5. Reconnecter le port, sélectionner à nouveau la sortie et vérifier qu'une nouvelle lecture peut démarrer.

Ne pas conclure à la robustesse matérielle sur la seule simulation de déconnexion du test navigateur.

## 8. Export MIDI

1. Cliquer **Exporter MIDI (.mid)**.
2. Importer le fichier dans un nouveau projet Ableton.
3. Vérifier 14 pistes dans le fichier : une piste tempo/conducteur et 13 pistes instrumentales.
4. Vérifier les noms de pistes, les canaux 1 à 13, le tempo, les accords Lead et les Note-Off.
5. Comparer les patterns importés aux pas HI-GTS.

L'export est SMF type 1, PPQ 480, quatre mesures par défaut. Les probabilités non nulles sont exportées comme événements actifs déterministes ; le fichier ne simule pas les tirages aléatoires de la lecture live.

## 9. Sauvegarde et rechargement JSON

1. Créer des pas distincts sur plusieurs rôles, dont ACID 1/2.
2. Saisir un accord sur chaque Lead.
3. Cliquer **Sauver projet JSON**.
4. Créer un nouveau projet, puis charger le JSON sauvegardé.
5. Vérifier les 13 rôles, les pas, les accords, les canaux et le tempo.
6. Refaire une lecture MIDI pour vérifier que le projet rechargé émet les mêmes parties.

## 10. Rapport de session à conserver

Pour chaque session, conserver :
- SHA du commit du build ;
- SHA-256 de l'archive ;
- navigateur/version et OS ;
- version Ableton Live ;
- nom exact du port loopMIDI ;
- résultat de chaque étape (PASS/FAIL/NON TESTÉ) ;
- capture de la configuration des 13 canaux Ableton ;
- capture/clip MIDI de réception, si possible ;
- description des notes bloquées, erreurs, retards ou cross-routing.

## Niveaux de preuve

- **CI / tests unitaires :** logique simulée et régressions automatisées.
- **Test navigateur fake Web MIDI :** branchement UI et appels Web MIDI simulés.
- **Test Ableton + loopMIDI :** réception réelle sur l'ordinateur et routage des 13 canaux.
- **Test matériel :** réception physique par les appareils externes.
- **Audio :** écoute et/ou mesure audio séparée ; elle n'est pas établie par la réception MIDI seule.

Ne pas marquer les niveaux Ableton, matériel ou audio comme validés avant les essais correspondants.
