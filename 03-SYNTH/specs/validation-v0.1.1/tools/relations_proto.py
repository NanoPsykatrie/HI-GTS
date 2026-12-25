#!/usr/bin/env python3
"""Prototype de VALIDATION (pas du moteur) : applique LITTÉRALEMENT les règles de la spec V0.1.1
(§5.4 relations, §5.4b règles R1-R7) à des événements, pour vérifier qu'elles sont implémentables et cohérentes.
Aucune dépendance au code GTS/GHI. Bibliothèque standard uniquement."""
import copy

PPQ = 480
STEP = 120  # une double croche


def ev(layer, clip, tick, dur, pitch, vel=100, accent=False, slide_in=False, idx=0):
    """NoteEvent minimal conforme à §6.2 (origin='pattern')."""
    return {"eventId": f"{layer}:{clip}:{tick}:{idx}", "layerId": layer, "clipId": clip, "tick": tick,
            "offsetTicks": 0, "durTicks": dur, "pitch": {"midi": pitch}, "vel": vel, "accent": accent,
            "slideIn": slide_in, "prob": 1.0, "origin": "pattern", "provenance": None}


def onsets(events, layer):
    return sorted(e["tick"] for e in events if e["layerId"] == layer)


def next_onset_after(ticks, t, loop_len):
    """Prochain onset strictement après t (avec bouclage)."""
    after = [x for x in ticks if x > t]
    return after[0] if after else ticks[0] + loop_len


def _layer_match(e, ref):
    return e["layerId"] == ref.get("layerId")


def resolve(events, relations, ctx, strict_margin=True):
    """events: liste NoteEvent sources. relations: liste Relation (§6.5).
    Ordre = R7 : relations par priorité décroissante ; modifications (mask/move/modify) PUIS dérivations.
    strict_margin : True => masque si |dt| < marginTicks ; False => si |dt| <= marginTicks (la spec ne tranche pas : §6.5)."""
    work = copy.deepcopy(events)
    report = []
    loop_len = ctx["loopTicks"]
    rels = sorted([r for r in relations if r.get("enabled", True)], key=lambda r: -r["priority"])
    for r in relations:
        if not r.get("enabled", True):
            report.append({"relation": r["id"], "action": "disabled", "n": 0})
    mods = [r for r in rels if r["kind"] in ("mask", "move", "modify")]
    ders = [r for r in rels if r["kind"] == "derive"]

    for r in mods:
        src_layer = r["source"]["layerId"]; tgt_layer = r["target"]["layerId"]
        src_ticks = onsets(work, src_layer)
        if r["type"] == "alternate":
            m = r["params"]["marginTicks"]; n = 0; keep = []
            for e in work:
                if e["layerId"] != tgt_layer:
                    keep.append(e); continue
                hit = any((abs(e["tick"] - s) < m) if strict_margin else (abs(e["tick"] - s) <= m) for s in src_ticks)
                if hit:
                    n += 1
                else:
                    keep.append(e)
            work = keep
            report.append({"relation": r["id"], "action": "mask", "n": n})
        elif r["type"] == "gate":
            gap = r["params"].get("minGapTicks", 0); n = 0
            for e in list(work):
                if e["layerId"] != tgt_layer:
                    continue
                nxt = next_onset_after(src_ticks, e["tick"], loop_len)
                maxd = nxt - e["tick"] - gap
                if e["durTicks"] > maxd:
                    if maxd <= 0:
                        work.remove(e)
                    else:
                        e["durTicks"] = maxd
                    n += 1
            report.append({"relation": r["id"], "action": "shorten", "n": n})

    for r in ders:
        src_layer = r["source"]["layerId"]; tgt_layer = r["target"]["layerId"]
        p = r["params"]; maxps = p.get("maxPerSource", 1)
        sources = [e for e in work if e["layerId"] == src_layer]
        src_ticks = sorted(e["tick"] for e in sources)
        rejected_r3 = sum(1 for e in sources if e["origin"] == "relation")
        sources = [e for e in sources if e["origin"] == "pattern"]   # R3 : un dérivé ne peut pas être source
        made = 0; dropped_dup = 0; seen = set()
        for s in sources:
            cnt = 0
            key = (r["id"], s["eventId"], tgt_layer)                  # R4
            if key in seen:
                dropped_dup += 1; continue
            seen.add(key)
            if cnt >= maxps:
                continue
            if p["durRule"] == "untilNextKickMinus":
                nxt = next_onset_after(src_ticks, s["tick"], loop_len)
                dur = nxt - s["tick"] - p.get("gapTicks", 0)
            else:
                dur = int(p["durRule"].split(":")[1])
            if dur <= 0:
                continue
            pitch = ctx["kickRoot"] if p["pitchSource"] == "kickRoot" else s["pitch"]["midi"] + p.get("semis", 0)
            t = s["tick"] + p.get("offsetTicks", 0)
            if any(e["layerId"] == tgt_layer and e["tick"] == t and e["pitch"]["midi"] == pitch for e in work):
                dropped_dup += 1; continue                           # R4 : doublon écarté et journalisé
            d = ev(tgt_layer, "derived", t, dur, pitch, vel=int(s["vel"] * p.get("velFactor", 1.0)), idx=cnt)
            d["origin"] = "relation"                                  # R2
            d["provenance"] = {"relationId": r["id"], "sourceEventId": s["eventId"], "depth": 1}
            work.append(d); made += 1; cnt += 1
        report.append({"relation": r["id"], "action": "derive", "n": made, "droppedDuplicates": dropped_dup, "rejectedAsSource(R3)": rejected_r3})
    work.sort(key=lambda e: (e["tick"], e["layerId"]))
    return work, report
