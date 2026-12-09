"""Ashtakoota (36 guna) kundli matching, North Indian convention.

Inputs are each person's Moon longitude (sidereal). Uses full classical
matrices for Varna, Vashya, Tara, Yoni (14x14), Graha Maitri, Gana, Bhakoot,
and Nadi, along with classical Parihara (dosha cancellation) rules.
"""
from __future__ import annotations

from .chart import nakshatra, sign_index, varga_sign
from .constants import ENEMIES, FRIENDS, SIGN_LORDS, SIGNS

# --- Varna (1) ---  rank: Brahmin 4 > Kshatriya 3 > Vaishya 2 > Shudra 1
VARNA_BY_SIGN = [3, 2, 1, 4, 3, 2, 1, 4, 3, 2, 1, 4]
VARNA_NAMES = {4: "Brahmin", 3: "Kshatriya", 2: "Vaishya", 1: "Shudra"}


# --- Vashya (2) ---
def vashya_group(lon: float) -> str:
    s, deg = sign_index(lon), lon % 30
    if s in (0, 1):
        return "Chatushpada"
    if s in (2, 5, 6, 10):
        return "Manava"
    if s in (3, 11):
        return "Jalachara"
    if s == 4:
        return "Vanachara"
    if s == 7:
        return "Keeta"
    if s == 8:
        return "Manava" if deg < 15 else "Chatushpada"
    if s == 9:
        return "Chatushpada" if deg < 15 else "Jalachara"
    raise AssertionError


VASHYA_ORDER = ["Chatushpada", "Manava", "Jalachara", "Vanachara", "Keeta"]
# Full classical Muhurta Chintamani Vashya matrix (rows = groom, cols = bride)
VASHYA_TABLE = [
    [2, 1, 1, 0, 1],     # Chatushpada
    [1, 2, 0.5, 0, 1],   # Manava
    [1, 0.5, 2, 1, 1],   # Jalachara
    [0, 0, 1, 2, 0],     # Vanachara
    [1, 1, 1, 0, 2],     # Keeta
]

# --- Yoni (4) --- animal by nakshatra index + full 14x14 classical matrix
YONI = [
    "Horse", "Elephant", "Sheep", "Serpent", "Serpent", "Dog", "Cat", "Sheep", "Cat",
    "Rat", "Rat", "Cow", "Buffalo", "Tiger", "Buffalo", "Tiger", "Deer", "Deer",
    "Dog", "Monkey", "Mongoose", "Monkey", "Lion", "Horse", "Lion", "Cow", "Elephant",
]
YONI_ORDER = [
    "Horse", "Elephant", "Sheep", "Serpent", "Dog", "Cat", "Rat",
    "Cow", "Buffalo", "Tiger", "Deer", "Monkey", "Mongoose", "Lion",
]
YONI_MATRIX = [
    [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1],  # Horse
    [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0],  # Elephant
    [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1],  # Sheep
    [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2],  # Serpent
    [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1],  # Dog
    [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1],  # Cat
    [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 3, 2],  # Rat
    [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 2, 2, 2, 3],  # Cow
    [0, 3, 3, 1, 2, 2, 2, 3, 4, 2, 2, 2, 1, 2],  # Buffalo
    [1, 1, 1, 2, 1, 1, 2, 0, 2, 4, 1, 1, 2, 3],  # Tiger
    [3, 2, 2, 2, 0, 3, 2, 2, 2, 1, 4, 2, 2, 2],  # Deer
    [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2],  # Monkey
    [2, 2, 3, 0, 1, 2, 3, 2, 1, 2, 2, 3, 4, 2],  # Mongoose
    [1, 0, 1, 2, 1, 1, 2, 3, 2, 3, 2, 2, 2, 4],  # Lion
]
YONI_ENEMIES = {frozenset(p) for p in [
    ("Horse", "Buffalo"), ("Elephant", "Lion"), ("Sheep", "Monkey"), ("Serpent", "Mongoose"),
    ("Dog", "Deer"), ("Cat", "Rat"), ("Cow", "Tiger"),
]}

# --- Gana (6) --- 0 Deva, 1 Manushya, 2 Rakshasa
GANA = [0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0]
GANA_NAMES = ["Deva", "Manushya", "Rakshasa"]
GANA_TABLE = [  # rows = bride, cols = groom
    [6, 6, 0],
    [5, 6, 0],
    [1, 0, 6],
]

# --- Nadi (8) --- pattern Aadi, Madhya, Antya, Antya, Madhya, Aadi repeating
NADI_NAMES = ["Aadi", "Madhya", "Antya"]


def nadi(nak_index0: int) -> int:
    return [0, 1, 2, 2, 1, 0][nak_index0 % 6]


def _relation(a: str, b: str) -> str:
    if a == b or b in FRIENDS[a]:
        return "friend"
    if b in ENEMIES[a]:
        return "enemy"
    return "neutral"


def graha_maitri_score(lord_g: str, lord_b: str) -> float:
    if lord_g == lord_b:
        return 5
    pair = sorted([_relation(lord_g, lord_b), _relation(lord_b, lord_g)])
    return {
        ("friend", "friend"): 5, ("friend", "neutral"): 4, ("neutral", "neutral"): 3,
        ("enemy", "friend"): 1, ("enemy", "neutral"): 0.5, ("enemy", "enemy"): 0,
    }[tuple(pair)]


def _tara_ok(from_nak: int, to_nak: int) -> bool:
    count = (to_nak - from_nak) % 27 + 1
    return count % 9 not in (3, 5, 7)


def _bhakoot_cancellations(gs: int, bs: int, gl: str, bl: str, maitri: float,
                           d9_gl: str, d9_bl: str, d9_maitri: float) -> list[dict[str, str]]:
    out: list[dict[str, str]] = []
    if gl == bl:
        out.append({
            "id": "same_rashi_lord",
            "en": f"Both Moon signs are ruled by the same planet ({gl}) — Ekadhipatya cancels Bhakoot.",
            "hi": f"दोनों चंद्र राशियों के स्वामी एक ही ग्रह ({gl}) होने से भकूट दोष भंग होता है।",
        })
    elif maitri == 5:
        out.append({
            "id": "mutual_friends",
            "en": f"Moon sign lords ({gl} and {bl}) are mutual friends — Maitri cancels Bhakoot.",
            "hi": f"दोनों राशियों के स्वामी ({gl} व {bl}) परस्पर मित्र होने से भकूट दोष भंग होता है।",
        })
    elif frozenset((gs, bs)) == frozenset((3, 8)):
        out.append({
            "id": "shubha_shadashtaka",
            "en": "Cancer–Sagittarius (Moon–Jupiter) is a classical Shubha Shadashtaka exception.",
            "hi": "कर्क–धनु (चंद्र–गुरु) शास्त्रीय शुभ षडाष्टक अपवाद है।",
        })
    elif maitri >= 3 and (d9_gl == d9_bl or d9_maitri == 5):
        out.append({
            "id": "navamsha_maitri",
            "en": f"Navamsha Moon lords ({d9_gl} & {d9_bl}) share unity/friendship without D1 enmity.",
            "hi": f"नवांश चंद्रेश ({d9_gl} व {d9_bl}) में एकत्व/मित्रता होने से भकूट दोष शांत होता है।",
        })
    return out


def _nadi_cancellations(gs: int, bs: int, gn: int, bn: int, gp: int, bp: int,
                        gl: str, bl: str, maitri: float, d9_maitri: float) -> list[dict[str, str]]:
    out: list[dict[str, str]] = []
    if gs == bs and gn != bn:
        out.append({
            "id": "same_rashi_diff_nak",
            "en": "Same Moon sign (Rashi) with different Nakshatras cancels Nadi Dosha.",
            "hi": "समान चंद्र राशि परंतु भिन्न नक्षत्र होने से नाड़ी दोष भंग होता है।",
        })
    elif gn == bn and gs != bs:
        out.append({
            "id": "same_nak_diff_rashi",
            "en": "Same Nakshatra across different Moon signs cancels Nadi Dosha.",
            "hi": "समान नक्षत्र परंतु भिन्न चंद्र राशि होने से नाड़ी दोष भंग होता है।",
        })
    elif gn == bn and gs == bs and gp != bp:
        out.append({
            "id": "same_nak_diff_pada",
            "en": f"Different Nakshatra Padas (Pada {gp} vs {bp}) mitigate Nadi Dosha.",
            "hi": f"नक्षत्र के भिन्न चरण (चरण {gp} व {bp}) होने से नाड़ी दोष का परिहार होता है।",
        })
    elif gs != bs and gl == bl:
        out.append({
            "id": "diff_rashi_same_lord",
            "en": f"Different Moon signs share the same lord ({gl}) — Rashi-adhipa Ekata cancels Nadi Dosha.",
            "hi": f"भिन्न चंद्र राशियों के एक ही स्वामी ({gl}) होने से नाड़ी दोष भंग होता है।",
        })
    elif gs != bs and maitri == 5 and d9_maitri >= 4:
        out.append({
            "id": "friendly_lords_d9",
            "en": f"Mutual friendship of Moon sign lords ({gl} & {bl}) reinforced in Navamsha neutralizes Nadi Dosha.",
            "hi": f"राशि स्वामी ({gl} व {bl}) की परस्पर मित्रता एवं नवांश बल से नाड़ी दोष शांत होता है।",
        })
    return out


def ashtakoota(groom_moon: float, bride_moon: float) -> dict:
    """Compute Ashtakoota (36 Guna) matching with full Vashya/Yoni tables & Bhakoot/Nadi Parihara."""
    gs, bs = sign_index(groom_moon), sign_index(bride_moon)
    nak_g, nak_b = nakshatra(groom_moon), nakshatra(bride_moon)
    gn, bn = nak_g["index"] - 1, nak_b["index"] - 1
    gp, bp = int(nak_g["pada"]), int(nak_b["pada"])
    gl, bl = SIGN_LORDS[gs], SIGN_LORDS[bs]
    d9_gl, d9_bl = SIGN_LORDS[varga_sign(groom_moon, 9)], SIGN_LORDS[varga_sign(bride_moon, 9)]

    varna = 1 if VARNA_BY_SIGN[gs] >= VARNA_BY_SIGN[bs] else 0
    vg, vb = vashya_group(groom_moon), vashya_group(bride_moon)
    vashya = VASHYA_TABLE[VASHYA_ORDER.index(vg)][VASHYA_ORDER.index(vb)]
    tara = 1.5 * _tara_ok(bn, gn) + 1.5 * _tara_ok(gn, bn)
    yg, yb = YONI[gn], YONI[bn]
    yoni = YONI_MATRIX[YONI_ORDER.index(yg)][YONI_ORDER.index(yb)]
    maitri = graha_maitri_score(gl, bl)
    d9_maitri = graha_maitri_score(d9_gl, d9_bl)
    gana = GANA_TABLE[GANA[bn]][GANA[gn]]

    dist = (gs - bs) % 12 + 1  # bride -> groom
    bhakoot_kind = (
        "Dwi-Dwadasha (2/12)" if dist in (2, 12)
        else "Nava-Panchama (5/9)" if dist in (5, 9)
        else "Shadashtaka (6/8)" if dist in (6, 8)
        else None
    )
    bhakoot_raw = 0 if bhakoot_kind is not None else 7
    bhakoot_cancels = _bhakoot_cancellations(gs, bs, gl, bl, maitri, d9_gl, d9_bl, d9_maitri) if bhakoot_raw == 0 else []
    bhakoot_cancelled = bhakoot_raw == 0 and bool(bhakoot_cancels)
    bhakoot_score = 7 if bhakoot_cancelled else bhakoot_raw

    nadi_raw = 0 if nadi(gn) == nadi(bn) else 8
    nadi_cancels = _nadi_cancellations(gs, bs, gn, bn, gp, bp, gl, bl, maitri, d9_maitri) if nadi_raw == 0 else []
    nadi_cancelled = nadi_raw == 0 and bool(nadi_cancels)
    nadi_score = 8 if nadi_cancelled else nadi_raw

    kootas = {
        "varna": {"score": varna, "max": 1, "groom": VARNA_NAMES[VARNA_BY_SIGN[gs]], "bride": VARNA_NAMES[VARNA_BY_SIGN[bs]]},
        "vashya": {"score": vashya, "max": 2, "groom": vg, "bride": vb},
        "tara": {"score": tara, "max": 3, "groom": nak_g["name"], "bride": nak_b["name"]},
        "yoni": {"score": yoni, "max": 4, "groom": yg, "bride": yb},
        "graha_maitri": {"score": maitri, "max": 5, "groom": gl, "bride": bl},
        "gana": {"score": gana, "max": 6, "groom": GANA_NAMES[GANA[gn]], "bride": GANA_NAMES[GANA[bn]]},
        "bhakoot": {
            "score": bhakoot_score,
            "raw_score": bhakoot_raw,
            "max": 7,
            "groom": SIGNS[gs],
            "bride": SIGNS[bs],
            "dosha_type": bhakoot_kind,
            "cancelled": bhakoot_cancelled,
            "cancellations": bhakoot_cancels,
        },
        "nadi": {
            "score": nadi_score,
            "raw_score": nadi_raw,
            "max": 8,
            "groom": NADI_NAMES[nadi(gn)],
            "bride": NADI_NAMES[nadi(bn)],
            "cancelled": nadi_cancelled,
            "cancellations": nadi_cancels,
        },
    }
    raw_total = sum(k.get("raw_score", k["score"]) for k in kootas.values())
    total = sum(k["score"] for k in kootas.values())
    return {
        "total": total,
        "raw_total": raw_total,
        "max": 36,
        "kootas": kootas,
        "verdict": "acceptable (18+)" if total >= 18 else "below 18",
        "doshas": {
            "nadi_dosha": nadi_raw == 0 and not nadi_cancelled,
            "nadi_raw": nadi_raw == 0,
            "nadi_cancelled": nadi_cancelled,
            "nadi_cancellations": nadi_cancels,
            "bhakoot_dosha": bhakoot_raw == 0 and not bhakoot_cancelled,
            "bhakoot_raw": bhakoot_raw == 0,
            "bhakoot_cancelled": bhakoot_cancelled,
            "bhakoot_cancellations": bhakoot_cancels,
        },
        "note": "Full classical Ashtakoota matrices (Vashya & Yoni) and Parihara (dosha cancellation) rules applied.",
    }
