# HI-GTS — Contrat de cycle de vie MIDI par piste (MIDI13)

**Statut :** DOCS ONLY — contrat proposé, non implémenté et non validé.  
**Base :** PR #110, HEAD 0d9dff9eb65aa147a28d6bd0941eb2bcf50aa87d.  
**Périmètre :** sorties MIDI des pistes canoniques MIDI13 dans le preview dev4.  
**Protection :** #109 et #110 restent inchangées ; aucune fusion ni promotion de baseline.

## 1. Problème

Le routage MIDI13 P0 sait produire des Note-On/Note-Off par piste, port et canal lorsque midi.enabled === true. Les tests P0 utilisent des ports factices et vérifient le chemin nominal. Ils ne démontrent pas la fermeture des notes actives quand l'état de la piste ou l'identité de la sortie change.

TrackModel filtre les nouveaux événements selon enabled, mixer.mute et mixer.solo. Ce filtrage ne libère pas les notes déjà émises. i5Midi13Send programme directement un Note-On et son Note-Off futur dans V4.q, sans ledger MIDI13 de possession des notes ni identité de génération de l'adaptateur.

## 2. Invariants non négociables

1. Chaque Note-On effectivement remis à l'adaptateur crée une entrée ledger identifiée au minimum par trackId, instrumentId, eventId, note, canal, port logique et session de l'adaptateur.
2. Le Note-Off correspondant ne peut partir que vers la même sortie physique/session et le même canal. Un remplacement sous le même nom ne reçoit jamais le Note-Off d'une ancienne session.
3. Piste désactivée, port absent ou invalide = aucun message MIDI13. Aucun fallback vers midiOut, __default__ ou V4.conf.routes.
4. Le cycle MIDI13 n'appelle jamais clear() sur un port partagé et n'envoie jamais CC123 sur les 16 canaux pour arrêter une seule piste.
5. Stop annule les messages MIDI13 encore en file et ferme uniquement les notes MIDI13 réellement ouvertes, sans interrompre V2 ni d'autres pistes partageant la sortie.
6. Désactivation, Mute, exclusion par Solo, suppression/remplacement de piste ou changement de route ferment les notes ouvertes avant application de la nouvelle configuration, si l'ancienne session est encore joignable.
7. Isolation V2 : le comportement historique V2 reste inchangé ; les arrêts MIDI13 et V2 ne purgent pas réciproquement leurs files.
8. Si l'adaptateur est déjà déconnecté, la fermeture est marquée non résolue. Ne jamais prétendre que la note est fermée ni envoyer son Note-Off à une autre sortie.

## 3. Identité de sortie et remplacement

Le nom affiché par Web MIDI n'est pas une identité suffisante. Distinguer le port logique choisi, l'identité de l'adaptateur (MIDIPort.id lorsqu'elle existe) et une génération de session créée à chaque installation/remplacement.

Toute mise à jour de port sous le même nom incrémente la génération. Les messages en attente et les entrées ledger conservent l'identité/génération d'origine. Une nouvelle génération ne peut ni hériter ni solder les notes de l'ancienne.

Si l'API ne permet pas de prouver que le périphérique reconnecté est le même, le système le traite comme une nouvelle session. Ne jamais déduire l'identité physique du seul nom.

## 4. Ledger et file

Le ledger représente les Note-On effectivement envoyés, pas les événements seulement générés ou mis en file.

Chaque message en attente porte une référence piste/événement et la génération de sortie. Avant émission, la file revalide : piste et instrument présents ; MIDI activé ; route inchangée ; génération identique ; événement non annulé.

Un Note-Off planifié et une fermeture anticipée sont idempotents. Les événements simultanés de même note/canal restent distinguables par eventId ; ne pas dédupliquer au seul couple canal/note si cela peut fermer la mauvaise occurrence.

## 5. Transitions à couvrir

| Transition | Action attendue |
|---|---|
| midi.enabled true → false | Annuler les Note-On en attente ; fermer les notes ouvertes sur l'ancienne route |
| Mute false → true | Fermer les notes ouvertes, puis filtrer les nouveaux événements |
| Solo activé sur une autre piste | Fermer les notes des pistes exclues ; conserver la piste solo |
| Port/canal modifié | Fermer sur l'ancienne sortie/session avant d'appliquer la nouvelle route |
| Piste supprimée/remplacée | Annuler sa file et solder son ledger avant destruction |
| Stop MIDI13 | Annuler les messages MIDI13 en attente et fermer les notes MIDI13 ouvertes, sans toucher V2/autres clients |
| Déconnexion | Marquer les notes de cette génération non résolues ; aucun envoi à l'adaptateur de remplacement |
| Reconnexion | Nouvelle génération ; aucune note ancienne ne migre automatiquement |

## 6. Partage des ports

Un port peut être utilisé par plusieurs pistes MIDI13, V2, horloge ou CC. Le nettoyage est donc ciblé par événement, jamais par port entier.

Les canaux identiques restent possibles si l'utilisateur les choisit. Le ledger préserve chaque occurrence et documente les limites MIDI 1.0 lorsqu'une même note est jouée simultanément sur le même canal.

## 7. Tests de régression obligatoires

Tests déterministes avec adaptateurs factices ; vérifier octets, port/session cible, ordre et état du ledger.

- L1 Note nominale : Note-On puis Note-Off une fois ; ledger soldé.
- L2 Annulation avant émission : Stop/Mute/disable avant l'horizon ; aucun message ultérieur.
- L3 Mute après Note-On : fermeture sur la session initiale ; aucune nouvelle note tant que mute.
- L4 Solo : fermer les notes des pistes exclues, conserver la piste solo.
- L5 Changement de route : fermeture sur ancien port/canal avant émission sur le nouveau.
- L6 Remplacement sous le même nom : le nouvel adaptateur ne reçoit aucun Note-Off ancien.
- L7 Déconnexion en note active : ledger non résolu ; aucune fuite vers un autre port.
- L8 Reconnexion même ID et ID différent : nouvelle génération dans les deux cas.
- L9 Stop/restart : aucune note fantôme ni message MIDI13 retardé après Stop.
- L10 Coexistence V2/V3 : Stop/Mute MIDI13 ne vide pas la file V2 ; arrêt V2 ne purge pas MIDI13.
- L11 CC123/clear : aucune invocation clear() ni CC123 global dans le cycle MIDI13.
- L12 Doublons : deux événements même note/canal se ferment sans perte ni fermeture croisée.
- L13 Transitions rapides : enable→disable→enable et route A→B→A avec messages en attente.
- L14 Panne adaptateur : exception send() ; ledger et résultat de fermeture restent exacts et observables.

## 8. Niveaux de preuve

- L0 CODE PRESENT : implémentation visible dans le code.
- L1 CALLED / RUNTIME TESTED : méthodes appelées et tests déterministes.
- L2 INTEGRATION TESTED : scheduler → queue → adaptateur factice, changements de session inclus.
- L3 AUDIO MEASURED / LISTENED : sans objet pour la seule fermeture MIDI ; ne pas revendiquer.
- L4 HARDWARE TESTED : test séparé sur interfaces et machines réelles.

Un port factice ne prouve pas le comportement d'un périphérique déconnecté ni la fermeture acoustique d'une voix sur synthétiseur externe.

## 9. Hors périmètre

- Création des 13 moteurs audio autonomes.
- Refonte du scheduler, moteur V2, mixer ou interface.
- Séquenceur manuel parallèle ou panneau MIDI13 séparé.
- Validation audio L2/L3 ou matériel L4.
- Fusion de #109/#110 ou promotion du preview.

## 10. Conditions de sortie

Le correctif ne peut être déclaré TESTED que si L1 à L14 passent, si les tests V2 restent verts et si un contre-audit indépendant examine les mêmes SHA et reproductions. Si une déconnexion empêche matériellement l'envoi d'un Note-Off, le résultat reste explicitement « non résolu », jamais « fermé ».

**Séquencement :** attendre la contre-vérification GHCp sur le SHA #110 avant l'implémentation du lifecycle MIDI. Ce document fixe le contrat sans anticiper le verdict de l'audit.
