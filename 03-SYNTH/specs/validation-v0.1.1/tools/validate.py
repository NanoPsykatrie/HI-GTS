#!/usr/bin/env python3
"""Tests reproductibles de la validation V0.1.1. Bibliothèque standard uniquement.
Usage (depuis ce dossier) : python3 validate.py        -> écrit ../results/metrics.json et ../results/comparison.md, code de sortie != 0 si un test échoue.
« OK » signifie : la propriété testée est vérifiée sur les motifs générés. Les tests marqués [CONSTAT] vérifient qu'un défaut/une lacune de la spec EXISTE (ils passent quand le constat est confirmé)."""
import os, sys, json, re, hashlib, copy, glob
from fractions import Fraction as F
sys.path.insert(0, os.path.dirname(__file__))
import gen_patterns as G
from relations_proto import ev, resolve, onsets, PPQ, STEP

HERE = os.path.dirname(os.path.abspath(__file__)); RES = os.path.join(HERE, "..", "results"); PAT = os.path.join(HERE, "..", "patterns")
SPEC = os.path.join(HERE, "..", "..", "BASS-ENGINES-AND-STYLE-ENGINES-SPEC-V0.1.1.md")
CONTRACT = os.path.join(HERE, "..", "..", "..", "..", "00-START-HERE", "ARCHITECTURE-CONTRACTS-V1.md")
n = 0; bad = 0
def ok(c, m):
    global n, bad; n += 1
    if not c: bad += 1
    print(("OK     " if c else "ÉCHEC  ") + m)
h = lambda x: hashlib.sha256(json.dumps(x, sort_keys=True).encode()).hexdigest()[:12]

G.ROOT[0] = 31
PATS = G.build_all(); BY = {p["id"]: p for p in PATS}
RESOLVED = {p["id"]: resolve(p["events"], p["relations"], p["ctx"]) for p in PATS}

print("== 1. Génération, déterminisme, MIDI")
ok(len(PATS) == len({p['id'] for p in PATS}), f"{len(PATS)} motifs, identifiants uniques")
again = {p["id"]: resolve(p["events"], p["relations"], p["ctx"])[0] for p in G.build_all()}
ok(all(h(again[i]) == h(RESOLVED[i][0]) for i in RESOLVED), "déterminisme : deux constructions complètes donnent des événements identiques (empreintes égales)")
import tempfile
bad_rt = 0; files = 0
with tempfile.TemporaryDirectory() as td:
    for p in PATS:
        final, _ = RESOLVED[p["id"]]; layers = [l for l in p["layers"] if any(e["layerId"] == l for e in final)]
        for bpm in p["bpm_audition"]:
            f = os.path.join(td, "x.mid"); G.write_midi(f, final, layers, bpm, p["id"]); ppq, b, tr = G.read_midi(f); files += 1
            if ppq != PPQ or abs(b - bpm) > 0.01: bad_rt += 1; continue
            for L in layers:
                exp = sorted((e["tick"], e["pitch"]["midi"], 127 if e["accent"] else min(e["vel"], 126)) for e in final if e["layerId"] == L)
                got = sorted((t0, nn, v) for (t0, t1, nn, v) in tr[L])
                if exp != got: bad_rt += 1
ok(bad_rt == 0, f"aller-retour MIDI : {files} fichiers relus, début/hauteur/vélocité identiques aux événements, PPQ=480, tempo correct ({bad_rt} écarts)")
empty = [(p["id"], r["target"]["layerId"]) for p in PATS for r in p["relations"] if r["kind"] in ("derive", "mask", "move") and not any(e["layerId"] == r["target"]["layerId"] for e in RESOLVED[p["id"]][0])]
ok(not empty, f"garde-fou : aucune couche ciblée par une relation ne se retrouve vide après résolution ({empty})")
committed = sorted(glob.glob(os.path.join(PAT, "*.json")))
if committed:
    same = all(json.load(open(f))["id"] in BY for f in committed) and len(committed) == len(PATS)
    ok(same, f"les {len(committed)} fichiers JSON publiés correspondent aux {len(PATS)} motifs générés")

print("== 2. Règles R1-R7 (implémentation littérale de la spec)")
viol = {"prov": 0, "depth": 0, "dup": 0, "src": 0, "cnt": 0}; nder = 0
for pid, (final, rep) in RESOLVED.items():
    src_ids = {e["eventId"]: e for e in BY[pid]["events"]}; seen = {}
    for e in final:
        if e["origin"] == "relation":
            nder += 1; pv = e["provenance"]
            if not pv or not {"relationId", "sourceEventId", "depth"} <= set(pv): viol["prov"] += 1; continue
            if pv["depth"] != 1: viol["depth"] += 1
            if pv["sourceEventId"] not in src_ids or src_ids[pv["sourceEventId"]]["origin"] != "pattern": viol["src"] += 1
            k = (pv["relationId"], pv["sourceEventId"]); seen[k] = seen.get(k, 0) + 1
            if seen[k] > 1: viol["cnt"] += 1
    keys = [(e["layerId"], e["tick"], e["pitch"]["midi"]) for e in final if e["origin"] == "relation"]
    viol["dup"] += len(keys) - len(set(keys))
ok(nder > 0 and sum(viol.values()) == 0, f"R1-R4 : {nder} événements dérivés, provenance complète, profondeur 1, source = événement d'origine, aucun doublon, ≤ maxPerSource ({viol})")
# R1 sources intactes : seules les couches CIBLÉES par une relation de modification (mask/gate/move/modify) peuvent changer
def _targets(p): return {r['target']['layerId'] for r in p['relations'] if r['kind'] in ('mask', 'gate', 'move', 'modify')}
intact = all(h([e for e in RESOLVED[p["id"]][0] if e["origin"] == "pattern" and e["layerId"] not in _targets(p)]) == h([e for e in sorted(copy.deepcopy(p["events"]), key=lambda e: (e["tick"], e["layerId"])) if e["layerId"] not in _targets(p)]) for p in PATS)
ok(intact, "R1 : les événements d'origine des couches non ciblées par mask/gate/move/modify sont strictement inchangés après résolution (même empreinte)")
# R5
bad5 = 0; tested5 = 0
for p in PATS:
    ders = [r for r in p["relations"] if r["kind"] == "derive"]
    for r in ders:
        rels = [dict(x, enabled=False) if x["id"] == r["id"] else x for x in p["relations"]]
        f2, rep2 = resolve(p["events"], rels, p["ctx"]); tested5 += 1
        base = [e for e in RESOLVED[p["id"]][0] if not (e["origin"] == "relation" and e["provenance"]["relationId"] == r["id"])]
        if h(f2) != h(base): bad5 += 1
ok(tested5 > 0 and bad5 == 0, f"R5 : désactiver chacune des {tested5} relations de dérivation retire exactement ses dérivés et rien d'autre ({bad5} écarts)")
# R3 négatif
K = G.kick4(2); chain = [{"id": "a", "type": "reinforce", "kind": "derive", "source": {"layerId": "K"}, "target": {"layerId": "B1"}, "params": G.SUPPORT("fixed:240"), "priority": 10, "enabled": True},
                         {"id": "b", "type": "reinforce", "kind": "derive", "source": {"layerId": "B1"}, "target": {"layerId": "B3"}, "params": {"offsetTicks": 0, "durRule": "fixed:120", "pitchSource": "sourcePitch", "semis": 12, "maxPerSource": 1}, "priority": 9, "enabled": True}]
f3, rep3 = resolve(K, chain, {"loopTicks": 2 * G.BAR, "kickRoot": 31})
ok(not any(e["layerId"] == "B3" for e in f3) and rep3[1]["rejectedAsSource(R3)"] > 0, f"R3 (test négatif) : dériver depuis une couche déjà dérivée est refusé ({rep3[1]['rejectedAsSource(R3)']} sources rejetées, 0 événement créé)")
# R4 doublon explicite
dup = G.kick4(1) + [ev("B1", "main", 0, 240, 31, 100)]
f4, rep4 = resolve(dup, [chain[0]], {"loopTicks": G.BAR, "kickRoot": 31})
ok(sum(1 for e in f4 if e["layerId"] == "B1" and e["tick"] == 0) == 1 and rep4[0]["droppedDuplicates"] == 1, "R4 (test négatif) : un dérivé identique à un événement existant est écarté et journalisé")

print("== 3. Relations kick/basse : propriétés musicales mesurables (en ticks)")
def kick_ticks(final): return sorted(e["tick"] for e in final if e["layerId"] == "K")
def low_layers(p): return [l for l in p["layers"] if l in ("B1", "B2")]
overlap = 0; checked = 0
for p in PATS:
    final = RESOLVED[p["id"]][0]; kt = kick_ticks(final); loop = p["ctx"]["loopTicks"]
    gated = {r["target"]["layerId"] for r in p["relations"] if r["type"] == "gate"} | {r["target"]["layerId"] for r in p["relations"] if r["type"] == "reinforce" and r["params"]["durRule"] == "untilNextKickMinus"}
    for e in final:
        if e["layerId"] in gated:
            checked += 1; nxt = next((t for t in kt if t > e["tick"]), kt[0] + loop)
            if e["tick"] + e["durTicks"] > nxt: overlap += 1
ok(checked > 0 and overlap == 0, f"aucune note gatée/dérivée-jusqu'au-kick ne recouvre l'attaque du kick suivant ({checked} notes, {overlap} chevauchements)")
alt_bad = 0; alt_n = 0
for p in PATS:
    for r in p["relations"]:
        if r["type"] == "alternate":
            final = RESOLVED[p["id"]][0]; kt = kick_ticks(final); m = r["params"]["marginTicks"]
            for e in final:
                if e["layerId"] == r["target"]["layerId"]:
                    alt_n += 1
                    if any(abs(e["tick"] - t) < m for t in kt): alt_bad += 1
ok(alt_n > 0 and alt_bad == 0, f"alternate : aucune note masquée-cible à moins de marginTicks (strict) d'un kick ({alt_n} notes, {alt_bad} violations)")
d06 = BY["D06-rolling"]
fs, _ = resolve(d06["events"], d06["relations"], d06["ctx"], strict_margin=True); fi, _ = resolve(d06["events"], d06["relations"], d06["ctx"], strict_margin=False)
nb = lambda f: sum(1 for e in f if e["layerId"] == "B2")
ok(nb(fs) != nb(fi), f"[CONSTAT G-06] marginTicks=120 est ambigu : bornes strictes → {nb(fs)} notes de basse ; bornes inclusives → {nb(fi)} (la spec §6.5/§6.7 ne tranche pas)")
# R7 ordre : gate sur couche dérivée
K = G.kick4(2); rels = [{"id": "g", "type": "gate", "kind": "move", "source": {"layerId": "K"}, "target": {"layerId": "B1"}, "params": {"minGapTicks": 0, "untilNextKick": True}, "priority": 20, "enabled": True},
                        {"id": "d", "type": "reinforce", "kind": "derive", "source": {"layerId": "K"}, "target": {"layerId": "B1"}, "params": G.SUPPORT("fixed:700"), "priority": 10, "enabled": True}]
f7, _ = resolve(K, rels, {"loopTicks": 2 * G.BAR, "kickRoot": 31}); kt = kick_ticks(f7)
ov = sum(1 for e in f7 if e["layerId"] == "B1" and e["tick"] + e["durTicks"] > next((t for t in kt if t > e["tick"]), kt[0] + 2 * G.BAR))
ok(ov > 0, f"[CONSTAT G-05] R7 (modifications puis dérivations) : un `gate` de priorité supérieure ciblant la couche dérivée ne s'applique pas ({ov} dérivés recouvrent le kick suivant)")

# G-14 : durée « jusqu'au prochain kick » à travers une rupture (kick absent)
_d = sorted({e["durTicks"] for e in RESOLVED["MENTALTRIBE-A-e00"][0] if e["layerId"] == "B1"})
_normal = min(_d)
ok(len(_d) == 3 and _d[-1] > 4 * _normal, f"[CONSTAT G-14] untilNextKickMinus à travers une rupture : le sub dérivé dure {_d} ticks (normal {_normal}) : un bourdon de {_d[-1]*60000//(480*150)} ms à 150 BPM apparaît là où le kick s'arrête ; la spec ne dit pas si c'est voulu")
print("== 4. Différenciation des profils (grille seule vs structure)")
onset_sig = lambda pid, L: [e["tick"] for e in RESOLVED[pid][0] if e["layerId"] == L]
ok(onset_sig("REF-rollingtechno", "B2") == onset_sig("PSY-generic-kbbb", "B2") == onset_sig("FULLON-moving", "B2") == onset_sig("DARKPSY-zigzag", "B2"), "[CONSTAT G-08] rolling techno (S17), psytrance générique, full-on et darkpsy partagent exactement les mêmes onsets de basse : la grille rythmique seule ne les distingue pas")
pitch_sig = lambda pid: [e["pitch"]["midi"] for e in RESOLVED[pid][0] if e["layerId"] == "B2"]
ok(len({tuple(pitch_sig(i)) for i in ("PSY-generic-kbbb", "FULLON-moving", "DARKPSY-zigzag")}) == 3, "les trois profils diffèrent par la hauteur (note unique / sauts multi-octaves / zigzag), pas par le rythme")
dp, fr = RESOLVED["DARKPSY-structure"][0], RESOLVED["FOREST-structure"][0]
kb = lambda f: {e["tick"] // G.BAR for e in f if e["layerId"] == "K"}
ok(len(kb(dp)) == 14 and len(kb(fr)) == 16 and any(e["layerId"] == "TEX" for e in fr), "darkpsy : kick présent sur 14/16 mesures (breakdown 2 mesures) ; forest : 16/16 + couche de texture : différence structurelle, pas paramétrique")

print("== 5. Mental Tribe : configurations, entropie, ruptures")
fa, fb = RESOLVED["MENTALTRIBE-A-e00"][0], RESOLVED["MENTALTRIBE-B-e00"][0]
ok(any(e["layerId"] == "B1" for e in fa) and not any(e["layerId"] == "B2" for e in fa) and any(e["layerId"] == "B2" for e in fb) and not any(e["layerId"] == "B1" for e in fb), "mêmes données, deux organisations de basse exclusives (A soutien seul, B ligne indépendante seule) sans changer de moteur")
ok(any(e["layerId"] == "B1" for e in RESOLVED["MENTALTRIBE-C-e00"][0]) and any(e["layerId"] == "B2" for e in RESOLVED["MENTALTRIBE-C-e00"][0]) and any(e["layerId"] == "A1" for e in RESOLVED["MENTALTRIBE-C-e00"][0]), "configuration C : soutien + ligne indépendante + 303 coexistent")
ok(h(RESOLVED["MENTALTRIBE-C-e25"][0]) != h(RESOLVED["MENTALTRIBE-C-e00"][0]) and h(G.build_all() and resolve(*[BY['MENTALTRIBE-C-e25'][k] for k in ('events', 'relations', 'ctx')])[0]) == h(RESOLVED["MENTALTRIBE-C-e25"][0]), "entropie 0,25 ≠ entropie 0 ; même graine → même résultat (improvisation reproductible)")
k_bars = {b: sum(1 for e in RESOLVED["MENTALTRIBE-A-e00"][0] if e["layerId"] == "K" and e["tick"] // G.BAR == b) for b in range(8)}
ok(k_bars[3] == 2 and k_bars[7] == 1 and k_bars[0] == 4, f"ruptures : kick à 4, 2, 1 frappes selon la mesure ({k_bars})")

print("== 6. Cohérence de la spec V0.1.1 (contrôles documentaires)")
spec = open(SPEC, encoding="utf8").read(); contract = open(CONTRACT, encoding="utf8").read() if os.path.exists(CONTRACT) else ""
ok("slideTo" in spec and "slideIn" in contract, "[CONSTAT G-02] la spec définit `slideTo` (glissé sortant) alors que le contrat V1 / le moteur historique utilisent `slideIn` (glissé entrant)")
ok(not re.search(r"cutoff|resonance|ParamEvent|automation", spec.split("## 6. Mod")[1].split("## 7.")[0], re.I), "[CONSTAT G-01] le modèle de données §6 ne contient aucun événement d'automatisation de paramètres (cutoff, résonance, env mod) alors que §4.1/4.2 les jugent centraux pour la 303")
ok("Section" not in spec.split("## 6. Mod")[1] and "Arrangement" not in spec.split("## 6. Mod")[1], "[CONSTAT G-03] aucune structure d'arrangement (sections, ruptures, fills) dans le modèle de données §6, alors que §4.4 demande ruptures/improvisation")
ok(len(re.findall(r"\| F\d+ \|", spec)) >= 10 and "kick-support" in spec and not re.search(r"F\d+\s*(↔|=|→)\s*`?(kick-support|low-foundation)", spec), "[CONSTAT G-04] deux vocabulaires de fonctions (F1-F10 et rôles `kick-support`, `low-foundation`…) sans table de correspondance")
ok("**[S]** | Affirmation lue dans une source" in spec and "[F]" in spec, "[CONSTAT G-07] collision d'étiquettes : dans la spec [S]=source, [F]=forum, [G]=connaissance générale non sourcée, [N]=Nano ; la mission de validation les redéfinit autrement ([F]=fait documenté, [N]=proposition de conception)")
ok(len(re.findall(r"kickRoot", spec)) >= 6 and not re.search(r"kickRoot\s*(=|est défini|provient|vient de)", spec), "[CONSTAT G-09] `kickRoot` est utilisé 6+ fois sans définir qui le possède (moteur de kick ? racine CORE ? contexte GHI ?)")
frac = lambda *a: sum(F(x) * F(y) for x, y in a)
w = (F(6, 10), F(25, 100), F(15, 100)); tr = [F(5, 10), F(1, 10), F(2, 10), F(2, 10)]; dk = [F(1, 10), F(6, 10), F(1, 10), F(2, 10)]; ac = [F(6, 10), F(0), F(1, 10), F(3, 10)]
mix = [w[0] * a + w[1] * b + w[2] * c for a, b, c in zip(tr, dk, ac)]; ren = [F(5, 8) * b + F(3, 8) * c for b, c in zip(dk, ac)]
fmt = lambda x: f"{float(x):.4f}".rstrip("0").replace(".", ",") if x != x.__floor__() else str(int(x))
ok(sum(mix) == 1 and sum(ren) == 1 and [float(x) for x in mix] == [0.415, 0.21, 0.16, 0.215] and [float(x) for x in ren] == [0.2875, 0.375, 0.1, 0.2375], "exemples numériques §5.5a recalculés (fractions exactes) : (0,415 ; 0,21 ; 0,16 ; 0,215) et (0,2875 ; 0,375 ; 0,1 ; 0,2375), sommes = 1")
ok(all(s in spec for s in ("0,415", "0,21", "0,16", "0,215", "0,2875", "0,375", "0,2375")), "ces valeurs figurent bien dans la spec publiée")
ok(F(15000, 150) == 100 and round(15000 / 130, 2) == 115.38 and round(15000 / 180, 2) == 83.33, "durée d'une double croche = 15000/BPM ms (100 ms à 150 BPM, 115,38 à 130, 83,33 à 180)")

print("== 7. Métriques de comparaison")
def metrics(p):
    final = RESOLVED[p["id"]][0]; bars = p["bars"]; loop = p["ctx"]["loopTicks"]; kt = kick_ticks(final); out = {"id": p["id"], "profile": p["profile"], "bars": bars}
    lows = [e for e in final if e["layerId"] in ("B1", "B2")]; b2 = [e for e in final if e["layerId"] == "B2"]; a = [e for e in final if e["layerId"] in ("A1", "A2")]
    out["kicks"] = len(kt); out["kick_bars_active"] = len({t // G.BAR for t in kt})
    out["low_onsets_per_beat"] = round(len(lows) / (bars * 4), 2)
    if lows:
        t = [e["tick"] for e in lows]
        out["low_offbeat_pct"] = round(100 * sum(1 for x in t if x % PPQ == 240) / len(t))
        out["low_on_kick_pct"] = round(100 * sum(1 for x in t if x in kt) / len(t))
        out["low_syncopated_pct"] = round(100 * sum(1 for x in t if x % 240 != 0) / len(t))
        gaps = [(next((k for k in kt if k > e["tick"]), kt[0] + loop) - (e["tick"] + e["durTicks"])) for e in lows]
        out["min_gap_to_next_kick_ticks"] = min(gaps)
        out["distinct_pitches"] = len({e["pitch"]["midi"] for e in lows}); out["pitch_span_semitones"] = max(e["pitch"]["midi"] for e in lows) - min(e["pitch"]["midi"] for e in lows)
        sig = {}
        for e in lows: sig.setdefault(e["tick"] // G.BAR, []).append((e["layerId"], e["tick"] % G.BAR, e["pitch"]["midi"], e["durTicks"]))
        per = next((q for q in range(1, bars + 1) if bars % q == 0 and all(sig.get(b, []) == sig.get(b % q, []) for b in range(bars))), bars)
        out["low_period_bars"] = per
    if a:
        out["acid_notes"] = len(a); out["acid_accent_pct"] = round(100 * sum(1 for e in a if e["accent"]) / len(a)); out["acid_slides"] = sum(1 for e in a if e.get("slideIn"))
    out["layers"] = sorted({e["layerId"] for e in final}); out["derived"] = sum(1 for e in final if e["origin"] == "relation")
    return out
M = [metrics(p) for p in PATS]
os.makedirs(RES, exist_ok=True)
json.dump(M, open(os.path.join(RES, "metrics.json"), "w"), indent=1, ensure_ascii=False)
cols = [("id", "motif"), ("bars", "mes."), ("low_onsets_per_beat", "basse/temps"), ("low_offbeat_pct", "% contretemps"), ("low_on_kick_pct", "% sur kick"), ("low_syncopated_pct", "% hors croche"), ("min_gap_to_next_kick_ticks", "écart min. au kick (ticks)"), ("distinct_pitches", "hauteurs"), ("pitch_span_semitones", "ambitus (demi-tons)"), ("low_period_bars", "période (mes.)"), ("kick_bars_active", "mes. avec kick"), ("derived", "dérivés")]
L = ["| " + " | ".join(c[1] for c in cols) + " |", "|" + "---|" * len(cols)]
for m in M: L.append("| " + " | ".join(str(m.get(c[0], "—")) for c in cols) + " |")
open(os.path.join(RES, "comparison.md"), "w", encoding="utf8").write("# Comparaison calculée des motifs d'audition (généré par validate.py)\n\nChiffres calculés sur des motifs **de conception [N]/[H]**, pas sur des morceaux réels. Ticks à PPQ 480.\n\n" + "\n".join(L) + "\n")
ok(len(M) == len(PATS), f"métriques calculées pour {len(M)} motifs → results/metrics.json, results/comparison.md")
print(f"\n== Résumé : {bad} échec(s) sur {n} contrôles"); sys.exit(1 if bad else 0)
