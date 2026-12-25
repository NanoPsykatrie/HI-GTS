#!/usr/bin/env python3
"""Génère des motifs d'AUDITION (JSON + MIDI) pour valider la spec V0.1.1. Bibliothèque standard uniquement.
TOUS les motifs sont des PROPOSITIONS DE CONCEPTION [N] ou des HYPOTHÈSES [H] illustrant les règles de la spec.
Ce ne sont PAS des transcriptions de morceaux réels et rien n'y a été écouté.
Usage : python3 gen_patterns.py [--out ../patterns] [--root 31]   (kickRoot MIDI ; défaut 31 = G1)"""
import json, os, sys, random, struct, argparse
sys.path.insert(0, os.path.dirname(__file__))
from relations_proto import ev, resolve, PPQ, STEP

BAR = 4 * PPQ  # 1920 ticks
SEED = 303
BASS = 43      # G2 (98 Hz) : exemple de la source S17 pour la ligne de basse
CH = {"K": 9, "PERC": 9, "B1": 0, "B2": 1, "A1": 2, "A2": 3, "TEX": 4}


def kick4(bars, dur=120, extra=()):
    return [ev("K", "main", b * BAR + q * PPQ + x, dur, 36, 110) for b in range(bars) for q in range(4) for x in (0,) + tuple(extra)]


def rows(layer, bars, bar_rows, pitch, dur_steps=1, vel=100, vel_curve=None, clip="main"):
    """bar_rows : liste de chaînes de 16 caractères ('x' note, '.' silence), répétée cycliquement sur `bars`."""
    out = []; k = 0
    for b in range(bars):
        row = bar_rows[b % len(bar_rows)]
        n_in_beat = 0
        for s, c in enumerate(row):
            if c in "xX":
                p = pitch(b, s, k) if callable(pitch) else pitch
                v = vel_curve[n_in_beat % len(vel_curve)] if vel_curve else vel
                out.append(ev(layer, clip, b * BAR + s * STEP, dur_steps * STEP, p, v, accent=(c == "X"), idx=0)); k += 1
                n_in_beat += 1
            if s % 4 == 3:
                n_in_beat = 0
    return out


def ticks_events(layer, ticks, dur, pitch, vel=100, clip="main"):
    return [ev(layer, clip, t, dur, pitch(i) if callable(pitch) else pitch, vel) for i, t in enumerate(ticks)]


def acid(layer, bars, cells, base=BASS, clip="main"):
    """DSL 303 : jetons par pas ; '.' silence ; 'n' note (demi-tons au-dessus de base) ; suffixe 'A' accent ; 's' slideIn (glissé DEPUIS la note précédente)."""
    out = []
    for b in range(bars):
        toks = cells[b % len(cells)].split()
        assert len(toks) == 16, toks
        for s, t in enumerate(toks):
            if t == ".":
                continue
            acc = "A" in t; sl = "s" in t; n = int(t.replace("A", "").replace("s", ""))
            out.append(ev(layer, clip, b * BAR + s * STEP, STEP, base + n, 127 if acc else 90, accent=acc, slide_in=sl))
    return out


def mutate_rows(events, rng, entropy, shifts=(-5, 7, 12, 0)):
    """Improvisation contrôlée [H] : à chaque événement, avec probabilité `entropy`, silence ou décalage de hauteur. Déterministe (graine)."""
    out = []
    for e in events:
        if entropy and rng.random() < entropy:
            if rng.random() < 0.35:
                continue
            e = dict(e); e["pitch"] = {"midi": e["pitch"]["midi"] + rng.choice(shifts)}
        out.append(e)
    return out


def arrange(events, arr, bars):
    """Arrangement [N] : arr = [{layerId, bars:[idx], keepBeats:[0..3]}] ; keepBeats=[] => couche muette sur ces mesures."""
    out = []
    for e in events:
        b = e["tick"] // BAR; beat = (e["tick"] % BAR) // PPQ; keep = True
        for a in arr:
            if a["layerId"] == e["layerId"] and b in a["bars"] and beat not in a["keepBeats"]:
                keep = False
        if keep:
            out.append(e)
    return out


LAYER_INFO = {
    "K": ("kick", "kick"), "PERC": ("percussion", "perc"), "B1": ("kick-support/low-foundation", "sub"),
    "B2": ("low-independent", "bass"), "A1": ("independent-line", "acid303"), "A2": ("low-foundation|independent-line", "acid303"),
    "TEX": ("texture", "fx"),
}
SUPPORT = lambda dur, gap=0, vf=1.0: {"offsetTicks": 0, "durRule": dur, "gapTicks": gap, "pitchSource": "kickRoot", "maxPerSource": 1, "velFactor": vf}
R_DERIVE = lambda i, dur, gap=0, vf=1.0, pr=10: {"id": f"r{i}", "type": "reinforce", "kind": "derive", "source": {"layerId": "K"}, "target": {"layerId": "B1"}, "params": SUPPORT(dur, gap, vf), "priority": pr, "enabled": True}
R_ALT = lambda i, tgt, m=120, pr=8: {"id": f"r{i}", "type": "alternate", "kind": "mask", "source": {"layerId": "K"}, "target": {"layerId": tgt}, "params": {"marginTicks": m}, "priority": pr, "enabled": True}
R_GATE = lambda i, tgt, gap=0, pr=7: {"id": f"r{i}", "type": "gate", "kind": "move", "source": {"layerId": "K"}, "target": {"layerId": tgt}, "params": {"minGapTicks": gap, "untilNextKick": True}, "priority": pr, "enabled": True}
R_DUCK = lambda i, tgt, pr=5: {"id": f"r{i}", "type": "duck", "kind": "request", "source": {"layerId": "K"}, "target": {"layerId": tgt}, "params": {"depthDb": -9, "releaseMs": 120}, "priority": pr, "enabled": True}

P_STEPS_KBBB = [".xxx" * 4]
VEL_ROLL = [78, 100, 100]   # [P S6] : premier son de basse après le kick atténué (« rolling »). Valeurs [N].


def pat(id, profile, title, tags, bars, layers, events, relations, bpms, note="", arrangement=None, mix=None):
    return {"id": id, "profile": profile, "title": title, "evidence": tags, "bars": bars, "layers": layers, "events": events,
            "relations": relations, "bpm_audition": bpms, "note": note, "arrangement": arrangement or [], "ctx": {"loopTicks": bars * BAR, "kickRoot": ROOT[0]}}


ROOT = [31]


def build_all():
    P = []
    zig = lambda b, s, k: BASS + (12 if k % 2 else 0)
    # ---------- D. Relations kick/basse (showcase) ----------
    K2 = kick4(2)
    P.append(pat("D01-support", "relations", "Soutien du kick : sous dérivé du kick (reinforce)", ["[N] règle R1-R7", "[P] kick=sinus+sweep (S6)"], 2, ["K", "B1"], K2, [R_DERIVE(1, "fixed:240")], [145], "Sub dérivé : un événement par kick, hauteur kickRoot."))
    P.append(pat("D02-tail", "relations", "Prolongement de la queue du kick (durée jusqu'au prochain kick - marge)", ["[N]", "[P] sub=queue du kick (S17)"], 2, ["K", "B1"], K2, [R_DERIVE(1, "untilNextKickMinus", gap=60)], [145], "Dérivé dont la durée dépend du kick suivant."))
    P.append(pat("D03-alternate", "relations", "Alternance : source dense (toutes doubles croches) masquée aux ticks du kick", ["[P] 1re double croche de chaque temps vide (S17)", "[N] marge stricte"], 2, ["K", "B2"], K2 + rows("B2", 2, ["xxxxxxxxxxxxxxxx"], BASS, 1, vel_curve=VEL_ROLL), [R_ALT(1, "B2", 120)], [140], "Le masque retire uniquement les notes tombant sur le kick."))
    P.append(pat("D04-offbeat", "relations", "Contretemps : une croche après le kick", ["[P] basse en contretemps (S6, S15)"], 2, ["K", "B2"], K2 + rows("B2", 2, ["..x...x...x...x."], BASS, 1), [R_GATE(1, "B2", 0)], [138], ""))
    P.append(pat("D05-syncope", "relations", "Syncope : onsets décalés hors temps (pas 2,5,10,13)", ["[N]", "[H] pas de source de genre"], 2, ["K", "B2"], K2 + rows("B2", 2, ["..x..x....x..x.."], BASS, 1), [R_GATE(1, "B2", 0)], [140], ""))
    P.append(pat("D06-rolling", "relations", "Roulement : 3 doubles croches après chaque kick, 1re atténuée", ["[P] 3 notes de double croche après le kick, rolling (S6)", "[P] G=98 Hz, 1re double croche vide (S17)"], 2, ["K", "B2"], K2 + rows("B2", 2, P_STEPS_KBBB, BASS, 1, vel_curve=VEL_ROLL), [R_ALT(1, "B2", 120), R_GATE(2, "B2", 0), R_DUCK(3, "B2")], [145], ""))
    P.append(pat("D07-independent", "relations", "Motif indépendant : cellule de 5 pas sur grille de 16 (polymétrie, boucle = 5 mesures)", ["[N]"], 5, ["K", "B2"], kick4(5) + [ev("B2", "main", i * STEP, STEP, BASS + (7 if (i % 5) == 3 else 0), 100) for i in range(5 * 16) if (i % 5) in (0, 2, 3)], [R_ALT(1, "B2", 120)], [140], "Cycle 5 pas vs mesure de 16 pas : la basse dérive par rapport au kick."))
    trip = [b * BAR + q * PPQ + o for b in range(2) for q in range(4) for o in (160, 320)]
    P.append(pat("D08-triplet", "relations", "Triolets : notes à +160 et +320 par temps", ["[P] triolets (S6)"], 2, ["K", "B2"], K2 + ticks_events("B2", trip, 120, BASS, 100), [R_GATE(1, "B2", 0)], [145], ""))
    P.append(pat("D09-gate-pedal", "relations", "Pédale tenue trouée : notes longues, raccourcies avant chaque kick", ["[P] note tenue + sidechain (S15)", "[P] pas de chevauchement (S6)"], 2, ["K", "B2"], K2 + [ev("B2", "main", b * BAR, 2 * PPQ * 2, BASS, 100) for b in range(2)], [R_GATE(1, "B2", 60), R_DUCK(2, "B2")], [135], "Source = 1 note de 4 temps par mesure ; la relation gate la coupe avant le kick suivant (1 note, donc coupée avant le 2e temps)."))
    # ---------- C. Psytrance et sous-familles ----------
    P.append(pat("PSY-generic-kbbb", "psytrance", "Psytrance générique : kick à chaque noire + 3 doubles croches", ["[P] S6", "[F] kick à chaque temps (S6)"], 4, ["K", "B2"], kick4(4) + rows("B2", 4, P_STEPS_KBBB, BASS, 1, vel_curve=VEL_ROLL), [R_ALT(1, "B2", 120), R_GATE(2, "B2", 0), R_DUCK(3, "B2")], [145]))
    P.append(pat("PSY-generic-offbeat", "psytrance", "Psytrance générique : variante contretemps", ["[P] S6"], 4, ["K", "B2"], kick4(4) + rows("B2", 4, ["..x...x...x...x."], BASS, 1), [R_GATE(1, "B2", 0)], [145]))
    P.append(pat("PSY-generic-triplet", "psytrance", "Psytrance générique : variante triolets", ["[P] S6"], 4, ["K", "B2"], kick4(4) + ticks_events("B2", [b * BAR + q * PPQ + o for b in range(4) for q in range(4) for o in (160, 320)], 120, BASS), [R_GATE(1, "B2", 0)], [145]))
    mv = [0, 12, 0, 12, 0, 12, 7, 12, 7, 12, 10, 12]
    P.append(pat("FULLON-moving", "full-on", "Full-On : même squelette rolling, ligne mobile sur plusieurs octaves", ["[F] basse sur plusieurs notes/octaves (S8)", "[N] séquence de hauteurs illustrative"], 4, ["K", "B2"], kick4(4) + rows("B2", 4, P_STEPS_KBBB, lambda b, s, k: BASS + mv[k % len(mv)], 1, vel_curve=VEL_ROLL), [R_ALT(1, "B2", 120), R_GATE(2, "B2", 0), R_DUCK(3, "B2")], [144], "Le rythme est identique à PSY-generic-kbbb : seule la hauteur diffère."))
    bar8 = [".xxx" * 4] * 7 + [".x.x.xx.x.xx.x.x"]
    P.append(pat("PROGPSY-onenote", "progressive-psytrance", "Progressive Psytrance : rolling à note unique, boucle longue (8 mesures)", ["[F] ligne roulante hypnotique (S7), boucles longues (S14)", "[P] note unique (S13 forum)", "[N] dernière mesure variée"], 8, ["K", "B2"], kick4(8) + rows("B2", 8, bar8, BASS, 1, vel_curve=VEL_ROLL), [R_ALT(1, "B2", 120), R_GATE(2, "B2", 0), R_DUCK(3, "B2")], [135], "Squelette rythmique identique au full-on ; différence = durée du cycle, absence de variation de hauteur, moindre densité d'événements."))
    P.append(pat("PROGPSY-offbass", "progressive-psytrance", "Progressive Psytrance : variante offbass (contretemps long)", ["[P] offbass (S13 forum)", "[P] contretemps (S6)"], 8, ["K", "B2"], kick4(8) + rows("B2", 8, ["..x...x...x...x."], BASS, 2), [R_GATE(1, "B2", 30)], [135]))
    P.append(pat("DARKPSY-zigzag", "darkpsy", "Darkpsy : rolling rapide, zigzag d'octave", ["[H] zigzag", "[F] basse lourde distordue (S7)"], 4, ["K", "B2"], kick4(4) + rows("B2", 4, P_STEPS_KBBB, zig, 1, vel_curve=VEL_ROLL), [R_ALT(1, "B2", 120), R_GATE(2, "B2", 0), R_DUCK(3, "B2")], [152], "Variante a/b ci-dessous : « doubled-up bass kicks » (S7) est ambigu."))
    P.append(pat("DARKPSY-layered(a)", "darkpsy", "Darkpsy variante (a) : sub superposé au kick + rolling", ["[F] « doubled-up bass kicks » (S7), lecture (a) = superposition", "[H]"], 4, ["K", "B1", "B2"], kick4(4) + rows("B2", 4, P_STEPS_KBBB, zig, 1, vel_curve=VEL_ROLL), [R_DERIVE(1, "fixed:180"), R_ALT(2, "B2", 120), R_GATE(3, "B2", 0)], [152]))
    kk = [b * BAR + q * PPQ + o for b in range(4) for q in range(4) for o in (0, 240)]
    P.append(pat("DARKPSY-doublekick(b)", "darkpsy", "Darkpsy variante (b) : kick doublé (deux frappes par temps)", ["[F] « doubled-up bass kicks » (S7), lecture (b) = double frappe", "[H]"], 4, ["K", "B2"], ticks_events("K", kk, 120, 36, 110) + rows("B2", 4, [".x.x.x.x.x.x.x.x"], BASS, 1), [R_ALT(1, "B2", 120), R_GATE(2, "B2", 0)], [152], "Les basses sont placées entre les frappes (+120, +360) ; marge stricte 120."))
    # structure darkpsy vs forest (arrangement) : 16 mesures
    base16 = kick4(16) + rows("B2", 16, P_STEPS_KBBB, zig, 1, vel_curve=VEL_ROLL)
    brk = [{"layerId": "K", "bars": [8, 9], "keepBeats": []}, {"layerId": "B2", "bars": [8, 9], "keepBeats": []}]
    rng = random.Random(SEED)
    tex = [ev("TEX", "main", b * BAR + rng.choice(range(0, BAR, 120)), 240, 60 + rng.choice([0, 3, 7, 10]), 70) for b in range(16) for _ in range(2)]
    P.append(pat("DARKPSY-structure", "darkpsy", "Darkpsy : 16 mesures avec breakdown (mesures 9-10 sans kick ni basse)", ["[H] breakdown dans le darkpsy (S8 : « forest presque sans breakdowns »)"], 16, ["K", "B2"], arrange(base16, brk, 16), [R_ALT(1, "B2", 120), R_GATE(2, "B2", 0)], [152], "Différence structurelle illustrée par l'ARRANGEMENT, pas par les paramètres de basse."))
    P.append(pat("FOREST-structure", "forest", "Forest : mêmes 16 mesures sans breakdown + couche de texture ambiante", ["[F] presque pas de breakdowns, bruits ambiants, effets grouillants (S8, S12)", "[H] la basse forest n'est pas documentée : squelette darkpsy repris"], 16, ["K", "B2", "TEX"], base16 + tex, [R_ALT(1, "B2", 120), R_GATE(2, "B2", 0)], [155], "Seul le jeu de couches et la continuité changent."))
    # ---------- A/B. Acid ----------
    c1 = "0 . 0A 12 . 0 3s . 0A . 7 . 0 12s . 0"
    c2 = "0 . 0 . 0A 10 . 12s 0 . 0A . 7s 5 . 0"
    P.append(pat("ACIDTECHNO-303", "acid-techno", "Acid techno : 303 seule (grave + mélodie), pas de basse séparée", ["[F] la 303 joue mélodie et basse (S9)", "[F] accent/slide/octave (S2, S19)", "[N] motif illustratif"], 4, ["K", "A1"], kick4(4) + acid("A1", 4, [c1, c2]), [R_DUCK(1, "A1")], [135]))
    P.append(pat("ACIDTECHNO-303+support", "acid-techno", "Acid techno : 303 + basse de soutien dérivée du kick", ["[H] basse de soutien optionnelle", "[N] R1-R7"], 4, ["K", "B1", "A1"], kick4(4) + acid("A1", 4, [c1, c2]), [R_DERIVE(1, "untilNextKickMinus", gap=60), R_DUCK(2, "A1")], [135]))
    d1 = "0 0 0A 12 0 0 3s 0 0A 0 7 0 0 12s 0 3"
    d2 = "0A . 0 12 0A . 10s 0 0 3 0A 7 . 0 12s 0"
    e1 = ". . 12 . . 12A 15s . . 12 . . 19 . 12A ."
    P.append(pat("ACIDCORE-coexist", "acidcore", "Acidcore : kick + basse de soutien + 303 indépendante + 2e 303 (coexistence)", ["[N] coexistence basse de soutien / 303 (décision D6)", "[F] kick distordu, plus rapide que l'acid tekno (S5)", "[N] motifs illustratifs"], 4, ["K", "B1", "A1", "A2"], kick4(4, dur=180) + acid("A1", 4, [d1, d2]) + acid("A2", 4, [e1], base=BASS), [R_DERIVE(1, "untilNextKickMinus", gap=60), R_DUCK(2, "A1"), R_DUCK(3, "A2")], [150, 170, 190], "Aucun tempo imposé : trois tempos d'audition pour comparer le comportement."))

    # Acidcore breakbeat : le kick N'EST PAS 4x4 (cycle de 2 mesures irrégulier) ; la basse de soutien reste dérivée du kick
    kb = [0, 6, 10, 16 + 0, 16 + 6, 16 + 8, 16 + 14]  # pas de 16e sur un cycle de 2 mesures
    P.append(pat("ACIDCORE-break", "acidcore", "Acidcore breakbeat : kick irrégulier (cycle de 2 mesures) + soutien dérivé + 303", ["[F] acid-breakbeat de Spiral Tribe (S3)", "[N] cycle de kick illustratif, pas une transcription"], 4, ["K", "B1", "A1"], ticks_events("K", [(c * 2 * BAR) + st * STEP for c in range(2) for st in kb], 180, 36, 110) + acid("A1", 4, [d1, d2]), [R_DERIVE(1, "untilNextKickMinus", gap=60), R_DUCK(2, "A1")], [170], "Teste la dérivation sur un kick non régulier : durée jusqu'au prochain kick, y compris par-dessus la barre de mesure."))
    # ---------- Hardtek / Mental Tribe ----------
    hat = lambda bars: [ev("PERC", "hat", b * BAR + q * PPQ + 240, 60, 42, 80) for b in range(bars) for q in range(4)]
    P.append(pat("HARDTEK-basic", "hardtek", "Hardtek : kick martelant + soutien court + contretemps simple", ["[F] kick répétitif martelant (S4, S5)", "[H] basse courte de soutien"], 4, ["K", "B1", "B2", "PERC"], kick4(4, dur=180) + rows("B2", 4, ["..x...x...x...x."], BASS, 1) + hat(4), [R_DERIVE(1, "fixed:180"), R_GATE(2, "B2", 0)], [160]))
    toms = lambda bars: [ev("PERC", "tom", i * 3 * STEP, 90, 45, 85) for i in range(int(bars * 16 / 3))]
    def mental(cfg, entropy):
        bars = 8; rng = random.Random(SEED + int(entropy * 100) + ord(cfg))
        K = kick4(bars, dur=180); events = list(K) + hat(bars) + mutate_rows(toms(bars), rng, entropy)
        rel = []; layers = ["K", "PERC"]
        arr = [{"layerId": "K", "bars": [3], "keepBeats": [0, 1]}, {"layerId": "K", "bars": [7], "keepBeats": [0]}]
        if cfg in "AC":
            rel.append(R_DERIVE(1, "untilNextKickMinus", gap=60)); layers.append("B1")
        if cfg in "BC":
            ind = rows("B2", bars, ["x..x..x...x..x..", "x..x..x..x..x...", "x.x...x..x..x.x.", "x..x..x..x..x..."], lambda b, s, k: BASS + [0, 0, 7, 0, 3][k % 5], 1)
            events += mutate_rows(ind, rng, entropy); rel += [R_ALT(2, "B2", 120), R_GATE(3, "B2", 0)]; layers.append("B2")
        if cfg == "C":
            events += mutate_rows(acid("A1", bars, [d1, d2]), rng, entropy); layers.append("A1"); rel.append(R_DUCK(4, "A1"))
        events = arrange(events, arr, bars)
        names = {"A": "soutien du kick seul", "B": "ligne indépendante seule", "C": "soutien + ligne indépendante + 303 optionnelle"}
        return pat(f"MENTALTRIBE-{cfg}-e{int(entropy*100):02d}", "mental-tribe", f"Mental Tribe, configuration {cfg} ({names[cfg]}), entropie {entropy}", ["[N] configuration de basse laissée au choix (D3)", "[F] tribe tek : kick+basse simples, motifs simples (S5)", "[H] entropie, ruptures, toms polymétriques"], bars, layers, events, rel, [150, 170], "Aucun BPM imposé. Ruptures : mesure 4 (kick sur 2 temps), mesure 8 (1 temps).", arrangement=arr)
    for cfg in "ABC":
        for ent in (0.0, 0.25):
            P.append(mental(cfg, ent))
    # ---------- trance / références ----------
    P.append(pat("PROGTRANCE-offbeat", "progressive-trance", "Progressive Trance : basse en contretemps (+240) + ducking", ["[P] basse en contretemps entre les kicks (S15)", "[P] sidechain ghost kick (S16)", "[H] tempo non sourcé"], 4, ["K", "B2"], kick4(4) + rows("B2", 4, ["..x...x...x...x."], BASS, 2), [R_GATE(1, "B2", 30), R_DUCK(2, "B2")], [128]))
    P.append(pat("REF-rollingtechno", "référence S17", "Référence : rolling techno (S17) : note répétée sauf 1re double croche du temps", ["[P] S17 (1re double croche vide, note à presque chaque double croche)"], 4, ["K", "B2"], kick4(4) + rows("B2", 4, P_STEPS_KBBB, BASS, 1, vel_curve=VEL_ROLL), [R_ALT(1, "B2", 120), R_DUCK(2, "B2")], [130], "Squelette rythmique IDENTIQUE à PSY-generic-kbbb : prouve que la grille seule ne distingue pas ces profils."))
    return P


# ---------------------------- MIDI ----------------------------
def vlq(n):
    b = [n & 0x7F]; n >>= 7
    while n:
        b.append((n & 0x7F) | 0x80); n >>= 7
    return bytes(reversed(b))


def midi_tracks(final, layers, arrangement_note=""):
    tr = {}
    for L in layers:
        es = sorted([e for e in final if e["layerId"] == L], key=lambda e: e["tick"])
        notes = []
        for i, e in enumerate(es):
            off = e["tick"] + e["durTicks"]
            notes.append([e["tick"], off, e["pitch"]["midi"], 127 if e["accent"] else min(e["vel"], 126)])
        if L.startswith("A"):      # slide 303 : légato = chevauchement de 12 ticks avec la note suivante
            for i in range(len(es) - 1):
                if es[i + 1].get("slideIn"):
                    notes[i][1] = max(notes[i][1], es[i + 1]["tick"] + 12)
        tr[L] = notes
    return tr


def write_midi(path, final, layers, bpm, name):
    tracks = midi_tracks(final, layers)
    out = [b"MThd" + struct.pack(">IHHH", 6, 1, len(layers) + 1, PPQ)]
    mt = vlq(0) + b"\xff\x03" + bytes([len(name)]) + name.encode() + vlq(0) + b"\xff\x51\x03" + struct.pack(">I", int(60000000 / bpm))[1:] + vlq(0) + b"\xff\x58\x04\x04\x02\x18\x08" + vlq(0) + b"\xff\x2f\x00"
    out.append(b"MTrk" + struct.pack(">I", len(mt)) + mt)
    for L in layers:
        ch = CH.get(L, 0); data = vlq(0) + b"\xff\x03" + bytes([len(L)]) + L.encode()
        evs = []
        for on, off, n, v in tracks[L]:
            evs.append((on, 1, 0x90 | ch, n, v)); evs.append((off, 0, 0x80 | ch, n, 0))
        evs.sort(key=lambda x: (x[0], x[1]))
        last = 0
        for t, _, st, n, v in evs:
            data += vlq(t - last) + bytes([st, n, v]); last = t
        data += vlq(0) + b"\xff\x2f\x00"
        out.append(b"MTrk" + struct.pack(">I", len(data)) + data)
    open(path, "wb").write(b"".join(out))


def read_midi(path):
    d = open(path, "rb").read(); assert d[:4] == b"MThd"
    ntr = struct.unpack(">H", d[10:12])[0]; ppq = struct.unpack(">H", d[12:14])[0]; p = 14; res = {}; bpm = None
    for _ in range(ntr):
        assert d[p:p + 4] == b"MTrk"; ln = struct.unpack(">I", d[p + 4:p + 8])[0]; q = p + 8; end = q + ln; t = 0; name = None; open_ = {}; notes = []
        while q < end:
            v = 0
            while True:
                b = d[q]; q += 1; v = (v << 7) | (b & 0x7F)
                if not b & 0x80: break
            t += v; st = d[q]
            if st == 0xFF:
                typ = d[q + 1]; l = d[q + 2]; payload = d[q + 3:q + 3 + l]; q += 3 + l
                if typ == 3: name = payload.decode()
                if typ == 0x51: bpm = round(60000000 / int.from_bytes(payload, "big"), 3)
            else:
                n, vel = d[q + 1], d[q + 2]; q += 3
                if st & 0xF0 == 0x90 and vel: open_.setdefault(n, []).append((t, vel))
                else:
                    on, vl = open_[n].pop(0); notes.append((on, t, n, vl))
        res[name] = sorted(notes); p = end
    return ppq, bpm, res


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "patterns")); ap.add_argument("--root", type=int, default=31)
    a = ap.parse_args(); ROOT[0] = a.root; os.makedirs(a.out, exist_ok=True)
    pats = build_all(); index = []
    for p in pats:
        final, report = resolve(p["events"], p["relations"], p["ctx"])
        layers = [l for l in p["layers"] if any(e["layerId"] == l for e in final)]
        doc = {"id": p["id"], "profile": p["profile"], "title": p["title"], "evidence": p["evidence"], "note": p["note"], "bars": p["bars"], "ppq": PPQ,
               "bpm_audition": p["bpm_audition"], "ctx": p["ctx"], "relations": p["relations"], "arrangement": p["arrangement"], "relationReport": report,
               "events": [{k: e[k] for k in ("eventId", "layerId", "tick", "durTicks", "vel", "accent", "origin", "provenance")} | {"pitch": e["pitch"]["midi"], "slideIn": e["slideIn"]} for e in final]}
        json.dump(doc, open(os.path.join(a.out, p["id"] + ".json"), "w"), ensure_ascii=False, indent=1, sort_keys=True)
        for bpm in p["bpm_audition"]:
            write_midi(os.path.join(a.out, f"{p['id']}_{bpm}bpm.mid"), final, layers, bpm, p["id"])
        index.append((p["id"], len(final), p["bpm_audition"]))
    print(f"{len(pats)} motifs, kickRoot={ROOT[0]}"); [print(f"  {i:28s} {n:4d} événements  bpm={b}") for i, n, b in index]


if __name__ == "__main__":
    main()
