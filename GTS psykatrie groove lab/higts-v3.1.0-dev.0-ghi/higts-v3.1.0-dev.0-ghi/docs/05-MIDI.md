# 05 — MIDI : canaux, vélocités, durées, PPQN, timing, synchronisation, Web MIDI

> **Version 1.** Ce document décrit la v1 ; les écarts de la v2 (moteurs Acidcore/Tribe, évolution pure, cycle, gates) sont dans `12-V2-CHANGEMENTS-ET-CALIBRAGE.md`.

## 1. Grille temporelle
- Mesure fixe **4/4**, 1 mesure = **16 pas** (doubles-croches). Pas de triolets, pas de changement de signature ni de tempo.
- **PPQN = 480** (`PPQ`) ; **1 pas = 120 ticks** (`ST = PPQ/4`).
- Durée d'un pas : `stepSec(bpm) = 60 / bpm / 4` (160 BPM → 93,75 ms).
- Durées d'export proposées : 4, 8, 16, 32, 64 mesures (= 7 680 × bars/4 ticks ; 8 mesures = 15 360 ticks).

## 2. Canaux et notes

| Piste | Canal (1-16) | Octet de statut note-on | Notes |
|---|---|---|---|
| KICK | 10 | `0x99` | 36 (Bass Drum 1 en General MIDI ; nommée C2 dans le reste de cette doc, convention C4 = 60) |
| CLAP | 10 | `0x99` | 39 (Hand Clap) |
| HAT | 10 | `0x99` | 42 (fermé) / 46 (ouvert) |
| PERC | 10 | `0x99` | 37 (Side Stick), 41 (Low Floor Tom), 45 (Low Tom), 50 (High Tom) — choisies par la « voix » 0..3 |
| ACID | 1 | `0x90` | `36 + tonique + degré + 12·octave` (ambitus mesuré 22..67) |
| LEAD | 2 | `0x91` | `60 + tonique + degré + 12·octave` (ambitus mesuré 62..92) |

Le mapping de batterie est le **General MIDI standard** ; il n'a **aucun lien avec le mapping réel de tes machines** (RS7000, Volca Sample 2, Crave…). Il est codé en dur dans `TRACK_DEFS` (`notes`, `ch`).

## 3. Vélocités
- Drums : `step.v`, borné 30..127 à la génération (kick 118 sur les temps forts, 70–95 sur les extras ; clap 110 ; hat 56–100 ; perc 64–104).
- Acid/Lead : `a ? 127 : min(v, 112)` (acid : 90..106 hors accent).
- Aucun humanize automatique (la variation vient de la génération et de la mutation).
- Pas d'aftertouch, de CC, de pitch bend, de program change, de bank select.

## 4. Durées (gate)
Voir doc 04 §4 : drums 30 ticks ; acid 60 ticks (134 si slide sortant) ; lead `max(60 ; 108·l)` ticks. En export, les durées sont `max(1, round(dur·120))` ticks et **bornées à la fin de la boucle**.

## 5. Swing et micro-timing
`swingOff(S, tk) = (tk%2) ? 2·swing/100 − 1 : 0` : seuls les **16es impairs** sont retardés (50 % → 0 ; 66,7 % ≈ triolet de 16e ; 75 % → retard d'un demi-pas). Le même décalage s'applique à **toutes** les pistes. En export, `t = tk + swingOff` puis `round(t·120)` : le swing est donc **quantifié au tick** (54 % → 10 ticks). En live, le décalage est en secondes flottantes.

## 6. Fichier MIDI standard (SMF) — `smf`, `midiTrack`
- En-tête `MThd` : longueur 6, **format 0** (un fichier par piste) ou **format 1** (multipiste), division = 480 (PPQN positif).
- Chaque piste : méta-événement **Track Name** (0x03) ; en format 0, la même piste porte aussi **Set Tempo** (0xFF 0x51 : `round(60 000 000 / bpm)` µs/noire) et **Time Signature** 4/4 (0xFF 0x58 : `04 02 24 08`). En format 1, une piste « Tempo » dédiée (piste 0) les porte et les 6 pistes instrumentales suivent.
- Événements note-on (`vel`) / note-off (vélocité 0, statut `0x8n`). Tri par tick ; à tick égal : méta → **note-off → note-on**.
- Chaque piste se termine par **End Of Track à exactement `bars·16·120` ticks** : toutes les pistes de tous les fichiers ont la même durée (vérifié) ; une note qui commencerait à ≥ cette durée est ignorée, une note qui déborde est tronquée.
- Pas de running status, pas de Key Signature, pas de marqueurs, pas de SysEx.
- Contenu du ZIP : `0-toutes-les-pistes.mid` (format 1), `1-kick.mid` … `6-lead.mid` (format 0 ; une piste **sans événement** — muette ou vide — n'est pas écrite), `LISEZMOI.txt` (style, tempo, tonalité, seed, durée, canaux). Nom de l'archive : `psykatrie-lab_<tonique>_<gamme>_<bpm>bpm.zip`.

## 7. Archive ZIP — `makeZip`
Écriture manuelle, méthode **stockée** (sans compression), CRC-32 calculé (`crc32`, polynôme 0xEDB88320, vérifié sur la valeur de référence « 123456789 » → 0xCBF43926), indicateur UTF-8 (bit 11), date fixe 1980-01-01, pas de ZIP64. Validé avec `zipfile` de Python (`testzip()` OK).

## 8. Lecture temps réel — `audio.js`

```
setInterval(sched, 25 ms)
sched : tant que nextT < ac.currentTime + 0,12 s :
          scheduleTick(tick, nextT) ; pq.push({t: nextT, tick}) ; nextT += stepSec(S.bpm) ; tick++
scheduleTick : [évolution si frontière] ; when = t0 + swingOff·stepSec ;
               pour chaque piste non mute : e = trackEvent(...) → voice(e, when) + midiSend(e, when)
```
- Horloge de référence : **`AudioContext.currentTime`** (créé au premier appui sur lecture, même si « Son interne » est décoché).
- Anticipation 120 ms, réveil toutes les 25 ms, sur le thread principal. Le tempo peut changer en cours de lecture (pris en compte au pas suivant).
- La lecture démarre au tick 0 à `currentTime + 60 ms` et **redémarre à 0 à chaque Lecture** (pas de reprise).

## 9. Sortie Web MIDI — `midiSend`, `stopPlay`, `ui2.js` (`midiBtn`)
- `navigator.requestMIDIAccess()` (sans SysEx). Le bouton liste les sorties, sélectionne la première, un menu permet d'en changer. Aucune entrée MIDI.
- Pour chaque événement : note-on au timestamp `performance.now() + (when − ac.currentTime)·1000` (ms, convention Web MIDI), note-off à ce timestamp + `dur·stepSec·1000` ms.
- À l'arrêt : **All Notes Off (CC 123)** envoyé sur les 16 canaux.
- **Pas d'horloge MIDI (0xF8), pas de Start/Stop/Continue (0xFA/0xFB/0xFC), pas de Song Position Pointer** : l'application est **maître sans transmettre d'horloge**. Les machines ne peuvent donc pas se caler sur son tempo ; elles doivent être pilotées uniquement par ses notes (ou on utilise le MIDI exporté dans un séquenceur qui, lui, enverra l'horloge).
- Aucune compensation de latence (voir doc 07, F6).

## 10. Synchronisation — état actuel
| Besoin | Statut |
|---|---|
| Lecture interne cohérente (audio + tête de lecture) | oui (même file `pq`) |
| Export calé sur la grille 480 PPQN | oui |
| Envoi d'horloge/transport aux machines | **non** |
| Réception d'horloge/transport | **non** |
| Compensation de latence audio ↔ MIDI | **non** |
| Jitter de la sortie Web MIDI | non mesuré |
