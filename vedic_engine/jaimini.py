"""PVR / Jaimini tools from 'Lessons on Vedic Astrology' (P.V.R. Narasimha Rao):
chara karakas, arudha padas, argala, and the 3rd/6th-from-AL attitude reading.

Conventions follow the lessons:
* 8 chara karakas including Rahu; Rahu's degree is counted as 30 - degree (Lesson 14).
* Arudha: count from the house to its lord, then the same count from the lord.
  If the result falls in the 1st or 7th from the house, take the 10th from it (Lesson 9).
* Dual lordship of Scorpio (Mars/Ketu) and Aquarius (Saturn/Rahu): use the stronger lord.
* Argala from the 2nd, 4th, 11th (and 5th), obstructed by the 12th, 10th, 3rd (and 9th);
  counting is reversed for Ketu (Lesson 9).
"""
from __future__ import annotations

from .constants import EXALTATION, SIGN_LORDS, SIGNS

KARAKA_NAMES = ["AK", "AmK", "BK", "MK", "PiK", "PK", "GK", "DK"]
KARAKA_MEANING = {
    "AK": "Atmakaraka – the soul, the chart's king", "AmK": "Amatyakaraka – career, advisers",
    "BK": "Bhratrikaraka – siblings, guru", "MK": "Matrikaraka – mother, education",
    "PiK": "Pitrikaraka – father", "PK": "Putrakaraka – children, creativity",
    "GK": "Gnatikaraka – rivals, obstacles, disease", "DK": "Darakaraka – spouse",
}


def chara_karakas(planets: dict) -> dict[str, str]:
    """planets: {name: {"longitude": deg}} -> {"AK": planet, ...} (8-karaka scheme)."""
    scores = []
    for p in ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu"):
        d = planets[p]["longitude"] % 30
        scores.append((30 - d if p == "Rahu" else d, p))
    scores.sort(reverse=True)
    return {KARAKA_NAMES[i]: p for i, (_, p) in enumerate(scores)}


def _sign(planets, p):
    return int(planets[p]["longitude"] // 30) % 12


def _occupants(planets, sign):
    return [p for p in planets if _sign(planets, p) == sign]


def lord_of_sign(planets: dict, sign: int) -> str:
    """Lord of a sign; for Scorpio/Aquarius pick the stronger co-lord (Jaimini rules)."""
    if sign == 7:
        a, b = "Mars", "Ketu"
    elif sign == 10:
        a, b = "Saturn", "Rahu"
    else:
        return SIGN_LORDS[sign]
    sa, sb = _sign(planets, a), _sign(planets, b)
    # 1. if one lord sits in the sign itself and the other outside, the other is stronger
    if sa == sign and sb != sign:
        return b
    if sb == sign and sa != sign:
        return a
    # 2. the one conjoined with more planets
    na, nb = len(_occupants(planets, sa)), len(_occupants(planets, sb))
    if na != nb:
        return a if na > nb else b
    # 3. exalted
    ex = {p: (p in EXALTATION and EXALTATION[p][0] == _sign(planets, p)) for p in (a, b)}
    if ex[a] != ex[b]:
        return a if ex[a] else b
    # 4. higher degree in sign
    return a if planets[a]["longitude"] % 30 >= planets[b]["longitude"] % 30 else b


def arudha_of_sign(planets: dict, sign: int) -> int:
    lord = lord_of_sign(planets, sign)
    ls = _sign(planets, lord)
    n = (ls - sign) % 12            # steps from house to lord
    ar = (ls + n) % 12              # same steps from lord
    if ar in (sign, (sign + 6) % 12):
        ar = (ar + 9) % 12          # 10th from the computed arudha
    return ar


def arudha_padas(planets: dict, lagna_sign: int) -> dict[str, int]:
    """A1 (AL) ... A12 (UL) as sign indices."""
    out = {}
    for h in range(1, 13):
        out["AL" if h == 1 else ("UL" if h == 12 else f"A{h}")] = arudha_of_sign(planets, (lagna_sign + h - 1) % 12)
    return out


def argala(planets: dict, ref_sign: int) -> dict:
    """Primary argala on a reference sign and what obstructs it."""
    pairs = {2: 12, 4: 10, 11: 3, 5: 9}
    res = {}
    for a, v in pairs.items():
        def occ(n):
            out = []
            for p in planets:
                if p == "Ketu":     # reverse count for Ketu
                    d = (ref_sign - _sign(planets, p)) % 12 + 1
                else:
                    d = (_sign(planets, p) - ref_sign) % 12 + 1
                if d == n:
                    out.append(p)
            return out
        ag, ob = occ(a), occ(v)
        if ag or ob:
            res[a] = {"argala": ag, "obstruction": ob,
                      "effective": len(ag) > len(ob) or (bool(ag) and not ob)}
    return res


BENEFICS = {"Jupiter", "Venus", "Mercury", "Moon"}


def al_attitude(planets: dict, al_sign: int) -> dict:
    """Lesson 9: malefics/benefics in the 3rd and 6th from AL (initiative vs follow-through)."""
    def kind(n):
        occ = [p for p in planets if (_sign(planets, p) - al_sign) % 12 + 1 == n]
        if not occ:
            return "empty", occ
        mal = [p for p in occ if p not in BENEFICS]
        return ("malefic" if mal else "benefic"), occ
    k3, o3 = kind(3)
    k6, o6 = kind(6)
    m3, m6 = k3 == "malefic", k6 == "malefic"
    if m3 and m6:
        key = "high_initiative_completes"
    elif m3 and not m6:
        key = "initiative_without_execution"
    elif not m3 and m6:
        key = "slow_start_but_finishes"
    else:
        key = "gentle_saintly"
    return {"third": {"kind": k3, "planets": o3}, "sixth": {"kind": k6, "planets": o6}, "pattern": key}


def _d9_sign_idx(chart: dict, planets: dict, planet: str) -> int:
    d9_name = chart.get("vargas", {}).get("D9", {}).get("planets", {}).get(planet)
    if d9_name in SIGNS:
        return SIGNS.index(d9_name)
    return int(planets[planet]["longitude"] // (30.0 / 9.0)) % 12


def _build_lagna_view(lagna_idx: int, sign_by_planet: dict[str, int], role_of: dict[str, str],
                      rashi_houses: dict[str, int] | None = None) -> dict:
    planets_out = {}
    for p, s in sign_by_planet.items():
        row = {
            "sign": SIGNS[s],
            "sign_index": s + 1,
            "house": (s - lagna_idx) % 12 + 1,
            "karaka": role_of.get(p),
        }
        if rashi_houses and p in rashi_houses:
            row["rashi_house"] = rashi_houses[p]
        planets_out[p] = row
    houses = [
        {
            "house": h + 1,
            "sign": SIGNS[(lagna_idx + h) % 12],
            "lord": SIGN_LORDS[(lagna_idx + h) % 12],
            "planets": [p for p, row in planets_out.items() if row["house"] == h + 1],
        }
        for h in range(12)
    ]
    return {
        "lagna_sign": SIGNS[lagna_idx],
        "lagna_sign_index": lagna_idx + 1,
        "planets": planets_out,
        "houses": houses,
    }


def summary(chart: dict) -> dict:
    planets = chart["planets"]
    lagna = chart["lagna"]["sign_index"] - 1
    ak = chara_karakas(planets)
    role_of = {p: k for k, p in ak.items()}
    ar = arudha_padas(planets, lagna)

    ak_planet = ak["AK"]
    ak_d9_idx = _d9_sign_idx(chart, planets, ak_planet)
    d1_signs = {p: _sign(planets, p) for p in planets}
    d9_signs = {p: _d9_sign_idx(chart, planets, p) for p in planets}
    rashi_houses = {p: (s - lagna) % 12 + 1 for p, s in d1_signs.items()}

    karakamsa = _build_lagna_view(ak_d9_idx, d1_signs, role_of, rashi_houses)
    karakamsa["atmakaraka"] = ak_planet
    karakamsa["argala"] = argala(planets, ak_d9_idx)

    swamsa = _build_lagna_view(ak_d9_idx, d9_signs, role_of)
    swamsa["atmakaraka"] = ak_planet
    twelfth_sw_sign = (ak_d9_idx + 11) % 12
    ishta_planets = [p for p, s in d9_signs.items() if s == twelfth_sw_sign]
    swamsa["ishta_sign"] = SIGNS[twelfth_sw_sign]
    swamsa["ishta_planets"] = ishta_planets or [SIGN_LORDS[twelfth_sw_sign]]

    al_idx = ar["AL"]
    pada_keys = ["AL", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "A10", "A11", "UL"]
    ar_rows = []
    for idx_h, pk in enumerate(pada_keys, start=1):
        s_idx = ar[pk]
        ar_rows.append({
            "pada": pk,
            "house": idx_h,
            "sign": SIGNS[s_idx],
            "sign_index": s_idx + 1,
            "house_from_lagna": (s_idx - lagna) % 12 + 1,
            "house_from_al": (s_idx - al_idx) % 12 + 1,
            "lord": lord_of_sign(planets, s_idx),
            "occupants": [p for p, ps in d1_signs.items() if ps == s_idx],
        })
    arudha_chart = {
        "al_sign": SIGNS[al_idx],
        "ul_sign": SIGNS[ar["UL"]],
        "by_sign": {SIGNS[s]: [pk for pk in pada_keys if ar[pk] == s] for s in range(12)},
        "rows": ar_rows,
        "planets_from_al": _build_lagna_view(al_idx, d1_signs, role_of, rashi_houses),
    }

    return {
        "karakas": {k: {"planet": v, "meaning": KARAKA_MEANING[k]} for k, v in ak.items()},
        "arudhas": {k: SIGNS[v] for k, v in ar.items()},
        "arudha_houses": {k: (v - lagna) % 12 + 1 for k, v in ar.items()},
        "argala_on_lagna": argala(planets, lagna),
        "argala_on_al": argala(planets, al_idx),
        "al_attitude": al_attitude(planets, al_idx),
        "karakamsa": karakamsa,
        "swamsa": swamsa,
        "arudha_chart": arudha_chart,
    }


def _d9_planet_strength_key(p: str, d9_sign: int, d1_lon: float) -> tuple[int, float]:
    ex = 1 if (p in EXALTATION and EXALTATION[p][0] == d9_sign) else 0
    deg = d1_lon % 30.0
    score = (30.0 - deg) if p == "Rahu" else deg
    return (ex, score)


def isht_devata_report(chart: dict, lang: str = "en") -> dict:
    """Calculate Jaimini Ishta Devata (12th from Karakamsa in D9), Dharma Devata (9th),
    Palana Devata (6th from AmK in D9), and Parashari 5th-house Mantra Devata."""
    from . import remedies as _rem

    hi = lang == "hi"
    hi_i = 1 if hi else 0
    planets = chart["planets"]
    lagna = chart["lagna"]["sign_index"] - 1
    ak = chara_karakas(planets)
    ak_p = ak["AK"]
    amk_p = ak["AmK"]

    ak_d9_idx = _d9_sign_idx(chart, planets, ak_p)
    amk_d9_idx = _d9_sign_idx(chart, planets, amk_p)
    d9_signs = {p: _d9_sign_idx(chart, planets, p) for p in planets}
    d1_signs = {p: _sign(planets, p) for p in planets}

    d9_fake = {p: {"longitude": float(d9_signs[p] * 30 + (planets[p]["longitude"] % 30.0))} for p in planets}

    def devata_card(key: str, title_en: str, title_hi: str, subtitle_en: str, subtitle_hi: str,
                    target_sign: int, occ_map: dict[str, int], planet_ref: dict, is_d9: bool) -> dict:
        occ = [p for p, s in occ_map.items() if s == target_sign]
        if occ:
            ranked = sorted(occ, key=lambda p: _d9_planet_strength_key(p, occ_map[p], planets[p]["longitude"]), reverse=True)
            primary = ranked[0]
            basis = "occupant"
        else:
            ranked = []
            primary = lord_of_sign(planet_ref, target_sign)
            basis = "lord"

        info = _rem.PLANET[primary]
        wday = _rem.WEEKDAY[primary]
        return {
            "key": key,
            "title": title_hi if hi else title_en,
            "subtitle": subtitle_hi if hi else subtitle_en,
            "house_sign": SIGNS[target_sign],
            "house_lord": lord_of_sign(planet_ref, target_sign),
            "chart_source": "D9" if is_d9 else "D1",
            "occupants": ranked,
            "basis": basis,
            "indicator_planet": primary,
            "deity": info["deity"][hi_i],
            "avatar": info["avatar"][hi_i],
            "mantra": info["mantra" if hi else "mantra_en"],
            "path": _rem.PATH[primary][hi_i],
            "shloka": _rem.SHLOKA[primary],
            "day": _rem.WEEKDAY_HI[wday] if hi else wday,
            "practice": info["practice"][hi_i],
            "karma": _rem.KARMA[primary][hi_i],
        }

    ishta = devata_card(
        "ishta", "Ishta Devata", "इष्ट देवता",
        "12th house from Karakamsa in Navamsa (D9) — personal guiding deity & Moksha path",
        "नवांश (D9) में कारकांश से 12वाँ भाव — आराध्य देव एवं आत्मिक मार्गदर्शन",
        (ak_d9_idx + 11) % 12, d9_signs, d9_fake, True,
    )
    dharma = devata_card(
        "dharma", "Dharma Devata", "धर्म देवता",
        "9th house from Karakamsa in Navamsa (D9) — deity protecting dharma, faith & fortune",
        "नवांश (D9) में कारकांश से 9वाँ भाव — धर्म, सद्बुद्धि व भाग्य रक्षक देवता",
        (ak_d9_idx + 8) % 12, d9_signs, d9_fake, True,
    )
    palana = devata_card(
        "palana", "Palana Devata", "पालन देवता",
        "6th house from Amatyakaraka (AmK) in Navamsa (D9) — deity sustaining work & livelihood",
        "नवांश (D9) में अमात्यकारक (AmK) से 6ठा भाव — आजीविका व पालन-पोषण रक्षक देवता",
        (amk_d9_idx + 5) % 12, d9_signs, d9_fake, True,
    )
    mantra_5th = devata_card(
        "panchama", "Mantra / Purva Punya Devata (5th House)", "मंत्र / पूर्व पुण्य देवता (पंचम भाव)",
        "5th house from Lagna in D1 Rashi chart — traditional mantra & Purva Punya upasana",
        "लग्न कुंडली (D1) का 5वाँ भाव — पारंपरिक मंत्र सिद्धि एवं पूर्व पुण्य आराध्य",
        (lagna + 4) % 12, d1_signs, planets, False,
    )

    swamsa_houses = [
        {
            "house": h + 1,
            "sign": SIGNS[(ak_d9_idx + h) % 12],
            "lord": lord_of_sign(d9_fake, (ak_d9_idx + h) % 12),
            "planets": [p for p, s in d9_signs.items() if s == (ak_d9_idx + h) % 12],
        }
        for h in range(12)
    ]

    return {
        "atmakaraka": ak_p,
        "amatyakaraka": amk_p,
        "karakamsa_sign": SIGNS[ak_d9_idx],
        "amk_d9_sign": SIGNS[amk_d9_idx],
        "ishta": ishta,
        "dharma": dharma,
        "palana": palana,
        "mantra_5th": mantra_5th,
        "swamsa_houses": swamsa_houses,
        "source": "Jaimini Sutras / P.V.R. Narasimha Rao, Lessons on Vedic Astrology (Lesson 14 & 2)",
    }
