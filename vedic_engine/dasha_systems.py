"""Additional Dasha & Condition systems:
1. Chara Dasha (Jaimini)
2. Yogini Dasha (36-year cycle)
3. Lal Kitab Conditions (Pakka Ghar, Uchch/Neech, Soya/Jaga, Nek/Bad, Varshphal & 35-yr Chakra)
"""
from __future__ import annotations

from datetime import datetime
from typing import Any

from . import annual as _annual, dasha as _dasha, ephemeris as eph, jaimini as _jai, lalkitab as _lk
from .constants import EXALTATION, NAKSHATRA_SPAN, PLANETS, SIGNS, SIGNS_SANSKRIT

# ---------------- 1. Chara Dasha (Jaimini) ----------------

def _is_odd_footed(sign_idx: int) -> bool:
    """Aries, Taurus, Gemini, Libra, Scorpio, Sagittarius are odd-footed (direct)."""
    return (sign_idx % 6) < 3


def chara_dasha(chart: dict, dt_birth: datetime, tz: str,
                settings: eph.Settings = eph.Settings(),
                at: datetime | None = None) -> dict[str, Any]:
    """Jaimini Chara Dasha (KN Rao convention) with 12-sign Mahadashas and 12 equal Antardashas."""
    planets = chart["planets"]
    lagna = chart["lagna"]["sign_index"] - 1
    ninth = (lagna + 8) % 12
    step_sign = 1 if _is_odd_footed(ninth) else -1
    yd = settings.year_days
    jd = eph.local_to_jd(dt_birth, tz)
    at_jd = eph.local_to_jd((at or datetime.now()).replace(tzinfo=None), tz)

    def sign_years(s: int) -> tuple[int, str, str | None]:
        lord = _jai.lord_of_sign(planets, s)
        ls = planets[lord]["sign_index"] - 1
        steps = (ls - s) % 12 if _is_odd_footed(s) else (s - ls) % 12
        dignity_note = None
        if steps == 0:
            yrs = 12
        else:
            yrs = steps
            if lord in EXALTATION:
                ex_s = EXALTATION[lord][0]
                if ls == ex_s:
                    yrs = min(12, yrs + 1)
                    dignity_note = "exalted (+1)"
                elif ls == (ex_s + 6) % 12:
                    yrs = max(1, yrs - 1)
                    dignity_note = "debilitated (-1)"
        return yrs, lord, dignity_note

    sign_seq = [(lagna + step_sign * i) % 12 for i in range(12)]
    mahadashas: list[dict[str, Any]] = []
    t = jd
    target_end = jd + 105 * yd
    cycle = 0
    while t < target_end and cycle < 3:
        cycle += 1
        for s in sign_seq:
            yrs, lord, note = sign_years(s)
            end = t + yrs * yd
            # 12 equal Antardashas of `yrs` months each; order follows MD sign's foot
            ad_dir = 1 if _is_odd_footed(s) else -1
            ad_seq = [(s + ad_dir * k) % 12 for k in range(1, 13)]
            ad_dur = (yrs * yd) / 12.0
            subs = []
            at_t = t
            for ad_s in ad_seq:
                ad_e = at_t + ad_dur
                subs.append({
                    "sign": SIGNS[ad_s],
                    "sign_sanskrit": SIGNS_SANSKRIT[ad_s],
                    "sign_index": ad_s + 1,
                    "start": eph.jd_to_datetime(at_t, tz).isoformat(),
                    "end": eph.jd_to_datetime(ad_e, tz).isoformat(),
                    "_s": at_t, "_e": ad_e,
                })
                at_t = ad_e
            mahadashas.append({
                "sign": SIGNS[s],
                "sign_sanskrit": SIGNS_SANSKRIT[s],
                "sign_index": s + 1,
                "lord": lord,
                "years": yrs,
                "dignity_note": note,
                "cycle": cycle,
                "start": eph.jd_to_datetime(t, tz).isoformat(),
                "end": eph.jd_to_datetime(end, tz).isoformat(),
                "sub": subs,
                "_s": t, "_e": end,
            })
            t = end

    current: list[str] = []
    for m in mahadashas:
        if m["_s"] <= at_jd < m["_e"]:
            current.append(m["sign"])
            for ad in m["sub"]:
                if ad["_s"] <= at_jd < ad["_e"]:
                    current.append(ad["sign"])
                    break
            break

    for m in mahadashas:
        m.pop("_s"), m.pop("_e")
        for ad in m["sub"]:
            ad.pop("_s"), ad.pop("_e")

    return {
        "system": "Chara Dasha (Jaimini)",
        "direction": "direct" if step_sign == 1 else "reverse",
        "karakas": _jai.chara_karakas(planets),
        "current": current,
        "mahadashas": mahadashas,
    }


# ---------------- 2. Yogini Dasha (36-year cycle) ----------------

YOGINI_ORDER: tuple[tuple[str, str, int], ...] = (
    ("Mangala", "Moon", 1),
    ("Pingala", "Sun", 2),
    ("Dhanya", "Jupiter", 3),
    ("Bhramari", "Mars", 4),
    ("Bhadrika", "Mercury", 5),
    ("Ulka", "Saturn", 6),
    ("Siddha", "Venus", 7),
    ("Sankata", "Rahu", 8),
)
YOGINI_YEARS = {name: yrs for name, _, yrs in YOGINI_ORDER}
YOGINI_LORDS = {name: lord for name, lord, _ in YOGINI_ORDER}
YOGINI_NAMES = [name for name, _, _ in YOGINI_ORDER]


def _yogini_sub(start_jd: float, yogini: str, total_years: float, year_days: float,
                depth: int, levels: int, tz: str) -> list[dict]:
    i = YOGINI_NAMES.index(yogini)
    seq = YOGINI_NAMES[i:] + YOGINI_NAMES[:i]
    out = []
    t = start_jd
    for sub in seq:
        yrs = total_years * YOGINI_YEARS[sub] / 36.0
        end = t + yrs * year_days
        node: dict[str, Any] = {
            "yogini": sub,
            "lord": YOGINI_LORDS[sub],
            "years": round(yrs, 4),
            "start": eph.jd_to_datetime(t, tz).isoformat(),
            "end": eph.jd_to_datetime(end, tz).isoformat(),
            "_s": t, "_e": end,
        }
        if depth + 1 < levels:
            node["sub"] = _yogini_sub(t, sub, yrs, year_days, depth + 1, levels, tz)
        out.append(node)
        t = end
    return out


def yogini_dasha(dt_birth: datetime, tz: str, settings: eph.Settings = eph.Settings(),
                 levels: int = 3, at: datetime | None = None) -> dict[str, Any]:
    """Full Yogini Dasha timeline across 3x36=108 years (1=MD, 2=+AD, 3=+PD)."""
    jd = eph.local_to_jd(dt_birth, tz)
    moon = eph.body_longitude(jd, "Moon", settings)
    nak_idx_1 = int(moon // NAKSHATRA_SPAN) % 27 + 1
    rem = (nak_idx_1 + 3) % 8
    start_idx = (rem - 1) % 8  # remainder 1 -> 0 (Mangala), 0 -> 7 (Sankata)
    start_yogini = YOGINI_NAMES[start_idx]
    elapsed_frac = (moon % NAKSHATRA_SPAN) / NAKSHATRA_SPAN
    yd = settings.year_days
    bal_years = (1.0 - elapsed_frac) * YOGINI_YEARS[start_yogini]

    # Anchor start at the true beginning of the birth Yogini period
    t = jd - elapsed_frac * YOGINI_YEARS[start_yogini] * yd
    seq = YOGINI_NAMES[start_idx:] + YOGINI_NAMES[:start_idx]
    mahadashas: list[dict[str, Any]] = []
    for cycle in range(1, 4):
        for yname in seq:
            yrs = YOGINI_YEARS[yname]
            end = t + yrs * yd
            md: dict[str, Any] = {
                "yogini": yname,
                "lord": YOGINI_LORDS[yname],
                "years": yrs,
                "cycle": cycle,
                "start": eph.jd_to_datetime(t, tz).isoformat(),
                "end": eph.jd_to_datetime(end, tz).isoformat(),
                "_s": t, "_e": end,
            }
            if levels > 1:
                md["sub"] = _yogini_sub(t, yname, yrs, yd, 1, levels, tz)
            mahadashas.append(md)
            t = end

    at_jd = eph.local_to_jd((at or datetime.now()).replace(tzinfo=None), tz)
    current: list[dict[str, str]] = []
    layer: list[dict] | None = mahadashas
    while layer:
        hit = next((p for p in layer if p["_s"] <= at_jd < p["_e"]), None)
        if not hit:
            break
        current.append({"yogini": hit["yogini"], "lord": hit["lord"]})
        layer = hit.get("sub")

    def clean(ps: list[dict]) -> list[dict]:
        for p in ps:
            p.pop("_s", None)
            p.pop("_e", None)
            if "sub" in p:
                clean(p["sub"])
        return ps

    return {
        "system": "Yogini Dasha",
        "birth_dasha": {
            "yogini": start_yogini,
            "lord": YOGINI_LORDS[start_yogini],
            "balance_years": round(bal_years, 4),
        },
        "current": current,
        "mahadashas": clean(mahadashas),
    }


# ---------------- 3. Lal Kitab Conditions & 35-Year Cycle ----------------

# Classical Lal Kitab house exaltation & debilitation houses
_LK_EXALTED_HOUSES: dict[str, set[int]] = {
    "Sun": {1}, "Moon": {2}, "Mars": {10}, "Mercury": {6},
    "Jupiter": {4}, "Venus": {12}, "Saturn": {7}, "Rahu": {3, 6}, "Ketu": {9, 12},
}
_LK_DEBILITATED_HOUSES: dict[str, set[int]] = {
    "Sun": {7}, "Moon": {8}, "Mars": {4}, "Mercury": {12},
    "Jupiter": {10}, "Venus": {6}, "Saturn": {1}, "Rahu": {8, 9, 12}, "Ketu": {3, 6},
}
# Natural Lal Kitab house owners (Kalpurusha houses 1..12)
_LK_HOUSE_LORD = {
    1: "Mars", 2: "Jupiter", 3: "Mars", 4: "Moon", 5: "Sun", 6: "Mercury",
    7: "Venus", 8: "Mars", 9: "Jupiter", 10: "Saturn", 11: "Saturn", 12: "Jupiter",
}
_LK_FRIENDS: dict[str, set[str]] = {
    "Sun": {"Moon", "Mars", "Jupiter"},
    "Moon": {"Sun", "Jupiter"},
    "Mars": {"Sun", "Moon", "Jupiter"},
    "Mercury": {"Sun", "Venus", "Rahu"},
    "Jupiter": {"Sun", "Moon", "Mars"},
    "Venus": {"Mercury", "Saturn", "Ketu"},
    "Saturn": {"Mercury", "Venus", "Rahu"},
    "Rahu": {"Mercury", "Saturn", "Ketu"},
    "Ketu": {"Venus", "Rahu", "Jupiter"},
}
_LK_ENEMIES: dict[str, set[str]] = {
    "Sun": {"Venus", "Saturn", "Rahu", "Ketu"},
    "Moon": {"Rahu", "Ketu"},
    "Mars": {"Mercury", "Ketu"},
    "Mercury": {"Moon"},
    "Jupiter": {"Mercury", "Venus", "Rahu"},
    "Venus": {"Sun", "Moon", "Rahu"},
    "Saturn": {"Sun", "Moon", "Mars"},
    "Rahu": {"Sun", "Moon", "Mars"},
    "Ketu": {"Sun", "Moon"},
}
# Standard 35-year Lal Kitab Maha Cycle
_LK_CYCLE_35: tuple[tuple[str, int], ...] = (
    ("Saturn", 6),
    ("Rahu", 6),
    ("Ketu", 3),
    ("Jupiter", 6),
    ("Sun", 2),
    ("Moon", 1),
    ("Venus", 3),
    ("Mars", 6),
    ("Mercury", 2),
)


def _lk_house_receives_aspect(natal_houses: dict[str, int], target_h: int) -> list[str]:
    """Houses receiving 100% Lal Kitab drishti from another house."""
    # Lal Kitab drishti pairs: 1->7, 2->6, 3->11, 4->10, 5->9, 6->12, 7->1, 8->2, 9->5, 10->4, 11->3, 12->8
    lk_drishti = {1: 7, 2: 6, 3: 11, 4: 10, 5: 9, 6: 12, 7: 1, 8: 2, 9: 5, 10: 4, 11: 3, 12: 8}
    aspecting = []
    for p, h in natal_houses.items():
        if lk_drishti.get(h) == target_h:
            aspecting.append(p)
    return aspecting


def _add_years_iso(dt_birth: datetime, years_offset: int) -> str:
    try:
        return dt_birth.replace(year=dt_birth.year + years_offset).isoformat()
    except ValueError:
        return dt_birth.replace(year=dt_birth.year + years_offset, day=28).isoformat()


def lal_kitab_condition(chart: dict, dt_birth: datetime, at: datetime | None = None,
                        lang: str = "en") -> dict[str, Any]:
    """Lal Kitab Planetary Conditions (Pakka Ghar, Uchch/Neech, Soya/Jaga, Nek/Bad) & 35-Yr Chakra."""
    hi = lang == "hi"
    now = (at or datetime.now()).replace(tzinfo=None)
    age = max(1, min(120, _annual.age_running(dt_birth, now)))
    lk_rep = _lk.report(chart, age, lang)
    natal_h = lk_rep["varshphal"]["natal_houses"]
    annual_h = lk_rep["varshphal"]["annual_houses"]

    planets_out: list[dict[str, Any]] = []
    for entry in lk_rep["planets"]:
        p = entry["planet"]
        nh = entry["house"]
        ah = entry["annual_house"]
        pakka = entry["pakka_ghar"]
        aspected_by = _lk_house_receives_aspect(natal_h, nh)
        sleeping = len(aspected_by) == 0 and not pakka
        hlord = _LK_HOUSE_LORD[nh]

        if nh in _LK_EXALTED_HOUSES[p]:
            dignity_lk = "exalted"
        elif nh in _LK_DEBILITATED_HOUSES[p]:
            dignity_lk = "debilitated"
        elif pakka:
            dignity_lk = "pakka"
        elif hlord == p or hlord in _LK_FRIENDS[p]:
            dignity_lk = "friend"
        elif hlord in _LK_ENEMIES[p]:
            dignity_lk = "enemy"
        else:
            dignity_lk = "neutral"

        if dignity_lk in ("exalted", "pakka", "friend") and not sleeping:
            nature = "benefic"
        elif dignity_lk in ("debilitated", "enemy"):
            nature = "malefic"
        else:
            nature = "mixed"

        dig_label = {
            "exalted": ("उच्च" if hi else "Exalted"),
            "debilitated": ("नीच (बद)" if hi else "Debilitated (Manda)"),
            "pakka": ("पक्का घर" if hi else "Pakka Ghar"),
            "friend": ("मित्र भाव (नेक)" if hi else "Friendly House (Nek)"),
            "enemy": ("शत्रु भाव (बद)" if hi else "Enemy House (Bad)"),
            "neutral": ("सम भाव" if hi else "Neutral"),
        }[dignity_lk]

        state_label = (
            ("सोया हुआ" if hi else "Sleeping (Soya)")
            if sleeping
            else ("जागा हुआ" if hi else "Awake (Jaga)")
        )

        planets_out.append({
            "planet": p,
            "natal_house": nh,
            "annual_house": ah,
            "pakka_ghar": pakka,
            "dignity_lk": dignity_lk,
            "dignity_label": dig_label,
            "sleeping": sleeping,
            "state_label": state_label,
            "aspected_by": aspected_by,
            "status": nature,
            "theme": entry["theme"],
            "upay": entry["upay"],
        })

    # Chart-level Lal Kitab conditions
    special: list[dict[str, str]] = []
    occupied_counts = {h: sum(1 for v in natal_h.values() if v == h) for h in range(1, 13)}
    if occupied_counts[10] == 0 and occupied_counts[4] > 0:
        # Check classic Andhaa/Ardh-Andhaa Kundli condition indicators
        if natal_h["Sun"] == 4 and natal_h["Saturn"] == 7:
            special.append({
                "id": "andha",
                "name": "अंधी कुंडली संकेत" if hi else "Andha (Blind) Kundli Indicator",
                "note": "सूर्य भाव 4 व शनि भाव 7 में होने से दृष्टि अवरोध योग।" if hi else "Sun in house 4 with Saturn in house 7 blocks solar sight.",
            })
    if not special and sum(1 for row in planets_out if row["status"] == "benefic") >= 5:
        special.append({
            "id": "dharmi",
            "name": "नेक व सुदृढ़ ग्रह स्थिति" if hi else "Strong Benefic (Nek) Balance",
            "note": "अधिकांश ग्रह अपने पक्के या मित्र भाव में सक्रिय हैं।" if hi else "Majority of planets occupy Pakka, exalted, or friendly Lal Kitab houses.",
        })
    if lk_rep["rin"]:
        special.append({
            "id": "rin",
            "name": "पितृ ऋण उपस्थित" if hi else "Karmic Debt (Rin) Active",
            "note": ", ".join(r["name"] for r in lk_rep["rin"]),
        })

    # Build 35-year Lal Kitab Chakra (cycles 1..3 = 105 years)
    chakra: list[dict[str, Any]] = []
    yr_acc = 0
    current_cycle_planet = None
    now_iso = now.isoformat()
    for cyc in range(1, 4):
        for p, dur in _LK_CYCLE_35:
            s_iso = _add_years_iso(dt_birth, yr_acc)
            e_iso = _add_years_iso(dt_birth, yr_acc + dur)
            is_cur = s_iso <= now_iso < e_iso
            if is_cur:
                current_cycle_planet = p
            chakra.append({
                "planet": p,
                "years": dur,
                "cycle": cyc,
                "age_from": yr_acc,
                "age_to": yr_acc + dur,
                "natal_house": natal_h[p],
                "annual_house": annual_h[p],
                "start": s_iso,
                "end": e_iso,
                "current": is_cur,
            })
            yr_acc += dur

    return {
        "system": "Lal Kitab Condition",
        "age": age,
        "empty_houses": lk_rep["empty_houses"],
        "rin": lk_rep["rin"],
        "special": special,
        "summary": {
            "benefic": sum(1 for x in planets_out if x["status"] == "benefic"),
            "malefic": sum(1 for x in planets_out if x["status"] == "malefic"),
            "sleeping": [x["planet"] for x in planets_out if x["sleeping"]],
            "pakka": [x["planet"] for x in planets_out if x["pakka_ghar"]],
            "current_chakra": current_cycle_planet,
        },
        "planets": planets_out,
        "cycle_35": chakra,
        "rules": lk_rep["rules"],
    }
