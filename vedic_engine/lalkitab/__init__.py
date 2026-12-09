"""Lal Kitab (Arun Sanhita, Hare Krishna Trust edition) data: planet-in-house titles, themes and upay.

data/titles.yaml – the book's own one-line title for each of the 108 planet-house sections (exact,
                   from the table of contents) with the book page.
data/upay.yaml   – per planet-house: short theme (en/hi) and the book's upay, paraphrased in our own
                   words (en/hi), each with its book page so a reviewer can check it.
"""
from __future__ import annotations

import functools
import pathlib

import yaml

DATA = pathlib.Path(__file__).parent / "data"
PAKKA_GHAR = {"Sun": [1], "Moon": [4], "Mars": [3, 8], "Mercury": [7], "Jupiter": [2],
              "Venus": [7], "Saturn": [8], "Rahu": [12], "Ketu": [6]}
TITLE_EN_HINT = "Book title of this placement (Hindi, from the table of contents)"

TEVA_PLANETS = ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu")
LK_EXALTED = {"Sun": [1], "Moon": [2], "Mars": [10], "Mercury": [6], "Jupiter": [4],
              "Venus": [12], "Saturn": [7], "Rahu": [3, 6], "Ketu": [9, 12]}
LK_DEBILITATED = {"Sun": [7], "Moon": [8], "Mars": [4], "Mercury": [12], "Jupiter": [10],
                  "Venus": [6], "Saturn": [1], "Rahu": [9, 12], "Ketu": [3, 6]}
# Kaal Purush house lords (in Lal Kitab House == fixed sign 1..12)
HOUSE_LORD = {1: "Mars", 2: "Venus", 3: "Mercury", 4: "Moon", 5: "Sun", 6: "Mercury",
              7: "Venus", 8: "Mars", 9: "Jupiter", 10: "Saturn", 11: "Saturn", 12: "Jupiter"}
LK_FRIENDS = {
    "Sun":     {"friends": {"Moon", "Mars", "Jupiter"},        "enemies": {"Venus", "Saturn", "Rahu", "Ketu"}},
    "Moon":    {"friends": {"Sun", "Mercury"},                 "enemies": {"Rahu", "Ketu"}},
    "Mars":    {"friends": {"Sun", "Moon", "Jupiter"},        "enemies": {"Mercury", "Ketu"}},
    "Mercury": {"friends": {"Sun", "Venus", "Rahu"},           "enemies": {"Moon"}},
    "Jupiter": {"friends": {"Sun", "Moon", "Mars"},           "enemies": {"Mercury", "Venus"}},
    "Venus":   {"friends": {"Mercury", "Saturn", "Rahu", "Ketu"}, "enemies": {"Sun", "Moon", "Jupiter"}},
    "Saturn":  {"friends": {"Mercury", "Venus", "Rahu"},       "enemies": {"Sun", "Moon", "Mars"}},
    "Rahu":    {"friends": {"Mercury", "Venus", "Saturn"},     "enemies": {"Sun", "Mars"}},
    "Ketu":    {"friends": {"Venus", "Rahu"},                  "enemies": {"Sun", "Moon", "Mars"}},
}
# Classic Lal Kitab house-to-house Drishti (independent of signs)
LK_DRISHTI = {
    1: [7], 2: [6], 3: [9, 11], 4: [10], 5: [9], 6: [12],
    7: [1], 8: [2], 9: [3, 5], 10: [4], 11: [3], 12: [6],
}
_MASNUI_MAP = {
    ("Sun", "Venus"):   ("Artificial Saturn (मस्नुई शनि)", "सूर्य + शुक्र = मस्नुई शनि"),
    ("Sun", "Mercury"): ("Artificial Mars (मस्नुई मंगल)", "सूर्य + बुध = मस्नुई मंगल"),
    ("Sun", "Saturn"):  ("Artificial Venus (मस्नुई शुक्र)", "सूर्य + शनि = मस्नुई शुक्र"),
    ("Sun", "Rahu"):    ("Solar Eclipse / Grahan Yoga", "सूर्य + राहु = ग्रहण योग"),
    ("Moon", "Jupiter"): ("Gajakesari / High Benefic Grace", "चन्द्र + गुरु = गजकेसरी योग"),
    ("Moon", "Mars"):   ("Chandra-Mangal Lakshmi Yoga", "चन्द्र + मंगल = चन्द्र-मंगल योग"),
    ("Moon", "Saturn"): ("Clouded Moon / Artificial Ketu", "चन्द्र + शनि = विष / मस्नुई केतु"),
    ("Mars", "Mercury"): ("Artificial Rahu (मस्नुई राहु)", "मंगल + बुध = मस्नुई राहु"),
    ("Mercury", "Venus"): ("Artificial Sun (मस्नुई सूर्य)", "बुध + शुक्र = मस्नुई सूर्य"),
    ("Jupiter", "Rahu"): ("Guru-Chandal Combination", "गुरु + राहु = गुरु-चांडाल योग"),
    ("Saturn", "Ketu"): ("Artificial Exalted Mars (उच्च मंगल)", "शनि + केतु = मस्नुई उच्च मंगल"),
    ("Venus", "Rahu"):  ("Artificial Mercury-Mars Blend", "शुक्र + राहु = मस्नुई बुध-मंगल"),
}
_MASNUI_BY_PAIR = {frozenset(k): v for k, v in _MASNUI_MAP.items()}


@functools.lru_cache(maxsize=None)
def titles() -> dict:
    try:
        p = DATA / "titles.yaml"
        return yaml.safe_load(p.read_text(encoding="utf-8")) if p.exists() else {}
    except Exception:
        return {}


@functools.lru_cache(maxsize=None)
def upay_data() -> dict:
    try:
        p = DATA / "upay.yaml"
        return yaml.safe_load(p.read_text(encoding="utf-8")) if p.exists() else {}
    except Exception:
        return {}


@functools.lru_cache(maxsize=None)
def section_pages() -> dict:
    import json
    try:
        p = DATA / "section_pages.json"
        return json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}
    except Exception:
        return {}


def entry(planet: str, house: int, lang: str = "en") -> dict:
    t = titles().get(planet, {}).get(house, {})
    u = upay_data().get(planet, {}).get(house, {})
    hi = lang == "hi"
    sec = section_pages().get(planet, {}).get(str(house), [])
    return {
        "planet": planet, "house": house, "title_hi": t.get("title_hi", ""), "book_page": t.get("book_page", 0),
        "theme": (u.get("theme_hi") if hi else u.get("theme_en")) or "",
        "upay": [x["hi" if hi else "en"] for x in u.get("upay", []) if isinstance(x, dict) and ("hi" in x or "en" in x)],
        "pakka_ghar": house in PAKKA_GHAR.get(planet, []),
        "status": u.get("status", "pending" if not u else "draft"),
        "pdf_pages": sec,
    }


def upay_for(planet: str, annual_house: int, natal_house: int, lang: str = "en") -> list[dict]:
    """Remedies for an issue's key planet: this year's annual-house upay first, then natal-house upay."""
    out = []
    for kind, h in (("annual", annual_house), ("natal", natal_house)):
        e = entry(planet, h, lang)
        if e["upay"]:
            out.append({"system": "lal_kitab", "kind": kind, "planet": planet, "house": h,
                        "title_hi": e["title_hi"], "upay": e["upay"],
                        "source": f"Lal Kitab (Arun Sanhita), book p. {e['book_page']}"})
        if kind == "annual" and annual_house == natal_house:
            break
    return out


def _normalize_houses(houses: dict[str, int]) -> dict[str, int]:
    """Normalize a {planet: house} mapping into valid Lal Kitab houses 1..12."""
    clean: dict[str, int] = {}
    for p in TEVA_PLANETS:
        if p in houses and houses[p] is not None:
            clean[p] = ((int(houses[p]) - 1) % 12) + 1
    return clean


def _house_lord_relation(planet: str, house: int) -> str:
    lord = HOUSE_LORD[house]
    if lord == planet:
        return "own"
    rel = LK_FRIENDS.get(planet, {"friends": set(), "enemies": set()})
    if lord in rel["friends"]:
        return "friend"
    if lord in rel["enemies"]:
        return "enemy"
    return "neutral"


def teva_analysis(houses_map: dict[str, int], lang: str = "en") -> dict:
    """Compute full Lal Kitab Teva sheet metrics (Pakka Ghar, Drishti, Masnui, Sleeping houses)."""
    houses = _normalize_houses(houses_map)
    k = "hi" if lang == "hi" else "en"
    by_house: dict[int, list[str]] = {h: [] for h in range(1, 13)}
    for p, h in houses.items():
        by_house[h].append(p)

    # Awakened houses: occupied directly or aspected via Lal Kitab house Drishti
    aspected_by: dict[int, list[str]] = {h: [] for h in range(1, 13)}
    for p, h in houses.items():
        for th in LK_DRISHTI.get(h, []):
            aspected_by[th].append(p)

    rows = []
    for p, h in houses.items():
        targets = LK_DRISHTI.get(h, [])
        drishti_planets = [op for th in targets for op in by_house[th]]
        in_pakka = h in PAKKA_GHAR.get(p, [])
        if h in LK_EXALTED.get(p, []):
            dignity = "exalted"
        elif h in LK_DEBILITATED.get(p, []):
            dignity = "debilitated"
        elif in_pakka:
            dignity = "pakka_ghar"
        elif HOUSE_LORD[h] == p:
            dignity = "own"
        else:
            dignity = "normal"

        rows.append({
            "planet": p,
            "house": h,
            "rashi_lord": HOUSE_LORD[h],
            "pakka_ghar": PAKKA_GHAR.get(p, []),
            "in_pakka_ghar": in_pakka,
            "exalted_houses": LK_EXALTED.get(p, []),
            "debilitated_houses": LK_DEBILITATED.get(p, []),
            "dignity": dignity,
            "lord_relation": _house_lord_relation(p, h),
            "drishti_houses": targets,
            "drishti_planets": drishti_planets,
            "received_from": aspected_by[h],
        })

    # Masnui Grah compound yogas in multi-planet houses
    masnui = []
    for h, ps in by_house.items():
        for i in range(len(ps)):
            for j in range(i + 1, len(ps)):
                pair = frozenset((ps[i], ps[j]))
                desc = _MASNUI_BY_PAIR.get(pair)
                if desc:
                    masnui.append({
                        "house": h,
                        "planets": [ps[i], ps[j]],
                        "name": desc[1 if k == "hi" else 0],
                    })

    sleeping = [h for h in range(1, 13) if not by_house[h]]
    awakened = [h for h in range(1, 13) if by_house[h] or aspected_by[h]]
    truly_asleep = [h for h in range(1, 13) if not by_house[h] and not aspected_by[h]]

    # Classic Lal Kitab Teva Type classification (Dharmi / Andha / Balanced)
    malefics_10 = [p for p in by_house[10] if p in {"Saturn", "Rahu", "Ketu"}]
    benefics_dharma = [p for h in (1, 2, 4, 5, 9, 12) for p in by_house[h] if p in {"Jupiter", "Sun", "Moon"}]
    if houses.get("Saturn") == 10 and (by_house[4] or len(malefics_10) >= 2):
        teva_code = "andha"
        teva_label = {
            "en": "Andha Teva pattern (10th-house Saturn/malefic focus — prudence and steady remedies advised)",
            "hi": "अंधा टेवा योग (दसवें भाव में शनि/पाप ग्रह का प्रभाव — धैर्य और नियमित उपाय लाभकारी)",
        }[k]
    elif len(benefics_dharma) >= 2 and houses.get("Jupiter") in {1, 2, 4, 5, 9, 11, 12}:
        teva_code = "dharmi"
        teva_label = {
            "en": "Dharmi Teva (Jupiter & benefics support moral resilience and timely protection)",
            "hi": "धर्मी टेवा (गुरु व शुभ ग्रहों की स्थिति से नैतिक बल और समयोचित रक्षा)",
        }[k]
    else:
        teva_code = "samanya"
        teva_label = {
            "en": "Balanced Teva (results depend on annual Varshphal and house awakening)",
            "hi": "सामान्य / संतुलित टेवा (फल वार्षिक वर्षफल और भाव जागरण पर निर्भर)",
        }[k]

    return {
        "rows": rows,
        "by_house": {str(h): by_house[h] for h in range(1, 13)},
        "masnui": masnui,
        "sleeping_houses": sleeping,
        "awakened_houses": awakened,
        "truly_asleep_houses": truly_asleep,
        "teva_type": {"code": teva_code, "label": teva_label},
    }


def _detect_rin_from_houses(houses: dict[str, int], lang: str = "en") -> list[dict]:
    """Karmic debts (rin pitri) evaluated from any {planet: house} placement map."""
    k = "hi" if lang == "hi" else "en"
    out = []
    for planet, r in general()["rin"].items():
        hits = [p for p in r["when"]["planets"] if houses.get(p) in r["when"]["houses"]]
        if hits:
            out.append({"rin_of": planet, "name": r["name"][k], "trigger": hits,
                        "houses": r["when"]["houses"], "sign": r["sign"][k], "upay": r["upay"][k],
                        "source": f"Lal Kitab (Arun Sanhita), book p. {r['page']}"})
    return out


def worksheet_report(houses_map: dict[str, int], lang: str = "en") -> dict:
    """Interactive Lal Kitab Worksheet calculation for any custom planet-house placement."""
    clean = _normalize_houses(houses_map)
    planets = [entry(p, h, lang) for p, h in clean.items()]
    occupied = set(clean.values())
    return {
        "houses": clean,
        "planets": planets,
        "teva": teva_analysis(clean, lang),
        "empty_houses": [h for h in range(1, 13) if h not in occupied],
        "rin": _detect_rin_from_houses(clean, lang),
        "quick": [quick_upay(p, lang) for p in clean],
        "rules": upay_rules(lang),
        "source": "Lal Kitab (Arun Sanhita), Hare Krishna Trust edition",
    }


def report(chart: dict, age: int, lang: str = "en", dt_birth: datetime | None = None,
           at: datetime | None = None) -> dict:
    from ..annual import lal_kitab_month_charts, lal_kitab_varshphal
    vp = lal_kitab_varshphal(chart, age)
    months = lal_kitab_month_charts(chart, age, dt_birth=dt_birth, at=at)
    planets = []
    for p, h in vp["natal_houses"].items():
        e = entry(p, h, lang)
        e["annual_house"] = vp["annual_houses"][p]
        e["annual"] = entry(p, vp["annual_houses"][p], lang)
        planets.append(e)
    # sleeping houses: houses with no planet (Lal Kitab treats empty houses as "asleep")
    occupied = set(vp["natal_houses"].values())
    return {"planets": planets, "varshphal": vp, "month_charts": months,
            "teva": teva_analysis(vp["natal_houses"], lang),
            "empty_houses": [h for h in range(1, 13) if h not in occupied],
            "rin": _detect_rin_from_houses(vp["natal_houses"], lang),
            "quick": [quick_upay(p, lang) for p in vp["natal_houses"]],
            "rules": upay_rules(lang),
            "source": "Lal Kitab (Arun Sanhita), Hare Krishna Trust edition"}


# ---------------- remedies from the general chapters ----------------

@functools.lru_cache(maxsize=None)
def general() -> dict:
    try:
        p = DATA / "remedies.yaml"
        return yaml.safe_load(p.read_text(encoding="utf-8")) if p.exists() else {"rules": [], "quick": {}, "planet": {}, "rin": {}}
    except Exception:
        return {"rules": [], "quick": {}, "planet": {}, "rin": {}}


def detect_rin(chart: dict, lang: str = "en") -> list[dict]:
    """Karmic debts (rin pitri) from the birth chart (book pp. 33-38)."""
    houses = {p: v["house"] for p, v in chart["planets"].items()}
    return _detect_rin_from_houses(houses, lang)


def quick_upay(planet: str, lang: str = "en", afflicted: bool = False) -> dict | None:
    q = general()["quick"]
    key = "Mars_bad" if planet == "Mars" and afflicted else planet
    if key not in q:
        return None
    k = "hi" if lang == "hi" else "en"
    return {"planet": planet, "text": q[key][k], "source": "Lal Kitab (Arun Sanhita), book p. 44 – remedies that act within hours"}


def planet_help(planet: str, lang: str = "en") -> dict | None:
    p = general()["planet"].get(planet)
    if not p:
        return None
    return {"planet": planet, "text": p["hi" if lang == "hi" else "en"], "source": f"Lal Kitab (Arun Sanhita), book p. {p['page']}"}


def upay_rules(lang: str = "en") -> list[dict]:
    k = "hi" if lang == "hi" else "en"
    return [{"text": r[k], "source": f"Lal Kitab (Arun Sanhita), book p. {r['page']}"} for r in general()["rules"]]
