"""Popular dosha checks: Manglik, Kaal Sarp, Sade Sati, with classical Parihara (cancellations)."""
from __future__ import annotations

from datetime import datetime

from . import ephemeris as eph
from .chart import sign_index
from .constants import EXALTATION, MOOLATRIKONA, SIGN_LORDS, SIGNS

MANGLIK_HOUSES = {1, 2, 4, 7, 8, 12}

KAAL_SARP_TYPES = [
    ("Anant", "अनंत"),
    ("Kulik", "कुलिक"),
    ("Vasuki", "वासुकि"),
    ("Shankhpal", "शंखपाल"),
    ("Padma", "पद्म"),
    ("Mahapadma", "महापद्म"),
    ("Takshak", "तक्षक"),
    ("Karkotak", "कर्कोटक"),
    ("Shankhachood", "शंखचूड़"),
    ("Ghatak", "घातक"),
    ("Vishdhar", "विषधर"),
    ("Sheshnag", "शेषनाग"),
]

_OWN_SIGNS: dict[str, set[int]] = {}
for _si, _lord in enumerate(SIGN_LORDS):
    _OWN_SIGNS.setdefault(_lord, set()).add(_si)


def _is_strong_dignity(chart: dict, planet: str) -> bool:
    p = chart["planets"][planet]
    dig = p.get("dignity")
    if dig in ("exalted", "own", "moolatrikona"):
        return True
    s = p["sign_index"] - 1
    return planet in EXALTATION and (s == EXALTATION[planet][0] or s in _OWN_SIGNS.get(planet, set()))


def _is_debilitated(chart: dict, planet: str) -> bool:
    if chart["planets"][planet].get("dignity") == "debilitated":
        return True
    if planet not in EXALTATION:
        return False
    return (chart["planets"][planet]["sign_index"] - 1) == (EXALTATION[planet][0] + 6) % 12


def _sep_deg(a: float, b: float) -> float:
    d = abs(a - b) % 360.0
    return 360.0 - d if d > 180.0 else d


def manglik(chart: dict) -> dict:
    """Evaluate Manglik (Kuja) Dosha from Lagna, Moon, Venus with classical Parihara rules."""
    P = chart["planets"]
    mars_sign = P["Mars"]["sign_index"] - 1
    lagna_sign = chart["lagna"]["sign_index"] - 1
    moon_sign = P["Moon"]["sign_index"] - 1
    jup_sign = P["Jupiter"]["sign_index"] - 1
    ven_sign = P["Venus"]["sign_index"] - 1

    refs = {"lagna": lagna_sign, "moon": moon_sign, "venus": ven_sign}
    result = {}
    for ref, s in refs.items():
        h = (mars_sign - s) % 12 + 1
        result[ref] = {"mars_house": h, "manglik": h in MANGLIK_HOUSES}

    raw_present = result["lagna"]["manglik"]
    h_lagna = result["lagna"]["mars_house"]
    cancellations: list[dict[str, str]] = []

    if raw_present:
        if mars_sign in (0, 7, 9):
            cancellations.append({
                "id": "mars_own_exalted",
                "en": f"Mars is in its own or exaltation sign ({SIGNS[mars_sign]}).",
                "hi": f"मंगल स्वराशि या उच्च राशि ({SIGNS[mars_sign]}) में स्थित है।",
            })
        elif (
            (h_lagna == 2 and mars_sign in (2, 5))
            or (h_lagna == 12 and mars_sign in (1, 6))
            or (h_lagna == 7 and mars_sign == 3)
            or (h_lagna == 8 and mars_sign in (8, 11))
        ):
            cancellations.append({
                "id": "sign_house_exception",
                "en": f"Classical house–sign exception: Mars in house {h_lagna} in {SIGNS[mars_sign]}.",
                "hi": f"शास्त्रीय भाव–राशि अपवाद: मंगल {h_lagna}वें भाव में {SIGNS[mars_sign]} राशि में है।",
            })

        if lagna_sign in (3, 4):
            cancellations.append({
                "id": "yogakaraka_lagna",
                "en": f"Mars is Yogakaraka for {SIGNS[lagna_sign]} Ascendant.",
                "hi": f"{SIGNS[lagna_sign]} लग्न के लिए मंगल योगकारक है।",
            })

        jup_to_mars = (mars_sign - jup_sign) % 12 + 1
        if jup_sign == mars_sign or jup_to_mars in (5, 7, 9):
            cancellations.append({
                "id": "jupiter_grace",
                "en": "Jupiter conjoins or aspects Mars (benefic Guru Drishti/Yuti).",
                "hi": "बृहस्पति की मंगल से युति या शुभ दृष्टि है।",
            })

        if (jup_sign == lagna_sign and not _is_debilitated(chart, "Jupiter")) or (
            ven_sign == lagna_sign and not _is_debilitated(chart, "Venus")
        ):
            who_en = "Jupiter" if jup_sign == lagna_sign else "Venus"
            who_hi = "गुरु" if jup_sign == lagna_sign else "शुक्र"
            cancellations.append({
                "id": "benefic_in_lagna",
                "en": f"Strong {who_en} occupies the Ascendant (1st house).",
                "hi": f"लग्न (प्रथम भाव) में बलवान {who_hi} स्थित है।",
            })

        if _sep_deg(P["Mars"]["longitude"], P["Sun"]["longitude"]) <= 17.0:
            cancellations.append({
                "id": "mars_combust",
                "en": "Mars is combust near the Sun, reducing Kuja Dosha intensity.",
                "hi": "मंगल सूर्य के निकट अस्त होने से दोष का प्रभाव शांत है।",
            })
        elif mars_sign == moon_sign:
            elong = (P["Moon"]["longitude"] - P["Sun"]["longitude"]) % 360.0
            if 72.0 < elong < 288.0:
                cancellations.append({
                    "id": "chandra_mangala",
                    "en": "Chandra–Mangala Yoga with a well-lit Moon mitigates Kuja Dosha.",
                    "hi": "बलवान चंद्र के साथ चंद्र-मंगल योग दोष को शांत करता है।",
                })

    cancelled = bool(raw_present and cancellations)
    present = bool(raw_present and not cancelled)
    note = (
        "Counted from Lagna (primary), Moon and Venus; classical Parihara cancellations applied."
        if cancelled
        else "Counted from Lagna (primary), Moon and Venus, with classical Parihara checks applied."
    )
    return {
        "present": present,
        "raw_present": raw_present,
        "cancelled": cancelled,
        "cancellations": cancellations,
        "from": result,
        "note": note,
    }


def manglik_compatibility(groom_chart: dict, bride_chart: dict) -> dict:
    """Evaluate partner-level Manglik compatibility (including mutual & malefic cancellation)."""
    mg = manglik(groom_chart)
    mb = manglik(bride_chart)
    g_eff, b_eff = mg["present"], mb["present"]

    def _has_balancing_malefic(chart: dict) -> str | None:
        P = chart["planets"]
        for mal in ("Saturn", "Rahu", "Ketu"):
            if P[mal]["house"] in (1, 4, 7, 8, 12):
                return mal
        return None

    if not g_eff and not b_eff:
        if mg["cancelled"] or mb["cancelled"]:
            return {
                "groom": False,
                "bride": False,
                "groom_detail": mg,
                "bride_detail": mb,
                "compatible": True,
                "mutual_cancellation": True,
                "status": "parihara",
                "reason_en": "Individual Kuja Dosha is cancelled by classical Parihara rules.",
                "reason_hi": "शास्त्रीय परिहार नियमों से व्यक्तिगत मांगलिक दोष भंग है।",
            }
        return {
            "groom": False,
            "bride": False,
            "groom_detail": mg,
            "bride_detail": mb,
            "compatible": True,
            "mutual_cancellation": False,
            "status": "none",
            "reason_en": "Neither chart carries active Manglik Dosha.",
            "reason_hi": "दोनों में से किसी भी कुंडली में सक्रिय मांगलिक दोष नहीं है।",
        }

    if g_eff and b_eff:
        return {
            "groom": True,
            "bride": True,
            "groom_detail": mg,
            "bride_detail": mb,
            "compatible": True,
            "mutual_cancellation": True,
            "status": "mutual",
            "reason_en": "Both partners are Manglik — Kuja Dosha cancels out mutually.",
            "reason_hi": "वर व वधू दोनों मांगलिक हैं — आपसी मिलान से दोष भंग होता है।",
        }

    other = bride_chart if g_eff else groom_chart
    bal = _has_balancing_malefic(other)
    if bal:
        return {
            "groom": g_eff,
            "bride": b_eff,
            "groom_detail": mg,
            "bride_detail": mb,
            "compatible": True,
            "mutual_cancellation": True,
            "status": "balanced_malefic",
            "reason_en": f"Balanced by {bal} placed in a sensitive house (1/4/7/8/12) of the partner's chart.",
            "reason_hi": f"जीवनसाथी की कुंडली के संवेदनशील भाव (1/4/7/8/12) में {bal} की स्थिति से संतुलित।",
        }

    return {
        "groom": g_eff,
        "bride": b_eff,
        "groom_detail": mg,
        "bride_detail": mb,
        "compatible": False,
        "mutual_cancellation": False,
        "status": "mismatch",
        "reason_en": "Only one partner carries active uncancelled Manglik Dosha.",
        "reason_hi": "केवल एक कुंडली में सक्रिय (अपरिहृत) मांगलिक दोष है।",
    }


def kaal_sarp(chart: dict) -> dict:
    """Evaluate Kaal Sarp Yoga/Dosha and classical Bhanga (cancellation) rules."""
    P = chart["planets"]
    rahu = P["Rahu"]["longitude"]
    rel = [(P[p]["longitude"] - rahu) % 360 for p in ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn")]
    fwd = all(0 < r < 180 for r in rel)
    rev = all(180 < r < 360 for r in rel)
    one_side = fwd or rev

    rahu_h = int(P["Rahu"]["house"])
    ks_en, ks_hi = KAAL_SARP_TYPES[(rahu_h - 1) % 12] if one_side else (None, None)
    direction = ("descending" if fwd else "ascending") if one_side else None

    cancellations: list[dict[str, str]] = []
    if one_side:
        panch = [
            pl for pl in ("Mars", "Mercury", "Jupiter", "Venus", "Saturn")
            if P[pl]["house"] in (1, 4, 7, 10) and _is_strong_dignity(chart, pl)
        ]
        if panch:
            cancellations.append({
                "id": "panchamahapurusha",
                "en": f"Panchamahapurusha Yoga formed by {', '.join(panch)} in Kendra breaks Kaal Sarp Dosha.",
                "hi": f"केंद्र में {', '.join(panch)} से बना पंचमहापुरुष योग कालसर्प दोष भंग करता है।",
            })

        rahu_sign = P["Rahu"]["sign_index"]
        ketu_sign = P["Ketu"]["sign_index"]
        if (
            P["Jupiter"]["house"] in (1, 4, 5, 7, 9, 10)
            and not _is_debilitated(chart, "Jupiter")
            and P["Jupiter"]["sign_index"] not in (rahu_sign, ketu_sign)
        ):
            cancellations.append({
                "id": "strong_jupiter",
                "en": "Unafflicted Jupiter in a Kendra or Trikona house neutralizes nodal hemming.",
                "hi": "केंद्र या त्रिकोण में निर्दोष बृहस्पति की स्थिति कालसर्प दोष को शांत करती है।",
            })

        lagna_lord = SIGN_LORDS[chart["lagna"]["sign_index"] - 1]
        if P[lagna_lord]["house"] in (1, 4, 5, 7, 9, 10) and _is_strong_dignity(chart, lagna_lord):
            cancellations.append({
                "id": "strong_lagna_lord",
                "en": f"Ascendant lord ({lagna_lord}) is in its own or exalted sign in a Kendra/Trikona.",
                "hi": f"लग्नेश ({lagna_lord}) केंद्र/त्रिकोण में स्वराशि या उच्च राशि में बलवान है।",
            })

        strong_planets = [
            pl for pl in ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn")
            if _is_strong_dignity(chart, pl)
        ]
        if len(strong_planets) >= 2:
            cancellations.append({
                "id": "multi_strong_planets",
                "en": f"Multiple strong planets in own/exalted sign ({', '.join(strong_planets)}) override Kaal Sarp.",
                "hi": f"एक से अधिक स्वराशि/उच्च ग्रह ({', '.join(strong_planets)}) कालसर्प प्रभाव को भंग करते हैं।",
            })

    cancelled = bool(one_side and cancellations)
    present = bool(one_side and not cancelled)
    return {
        "present": present,
        "raw_present": one_side,
        "cancelled": cancelled,
        "cancellations": cancellations,
        "type": ks_en,
        "type_hi": ks_hi,
        "direction": direction,
        "note": "All seven planets hemmed on one side of the Rahu–Ketu axis, with classical Bhanga (cancellation) rules applied.",
    }


def sade_sati_periods(dt_birth: datetime, tz: str, moon_sign: int, years: int = 100,
                      settings: eph.Settings = eph.Settings()) -> list[dict]:
    """Saturn's transits through the 12th, 1st and 2nd signs from natal Moon (day resolution)."""
    target = {(moon_sign - 1) % 12, moon_sign, (moon_sign + 1) % 12}
    phase_name = {(moon_sign - 1) % 12: "rising (12th)", moon_sign: "peak (1st)", (moon_sign + 1) % 12: "setting (2nd)"}
    jd0 = eph.local_to_jd(dt_birth, tz)
    periods, cur = [], None
    for d in range(int(years * 365.25) + 1):
        jd = jd0 + d
        s = sign_index(eph.body_longitude(jd, "Saturn", settings))
        inside = s in target
        if inside and cur is None:
            cur = {"start": jd, "phases": []}
        if inside:
            if not cur["phases"] or cur["phases"][-1]["sign"] != SIGNS[s]:
                cur["phases"].append({"sign": SIGNS[s], "phase": phase_name[s], "from": jd})
        if not inside and cur is not None:
            cur["end"] = jd
            periods.append(cur)
            cur = None
    if cur is not None:
        cur["end"] = None
        periods.append(cur)

    # Merge brief exits caused by retrograde motion (gaps < 1 year) into one period.
    merged = []
    for p in periods:
        if merged and merged[-1]["end"] is not None and p["start"] - merged[-1]["end"] < 365:
            merged[-1]["end"] = p["end"]
            for ph in p["phases"]:
                if merged[-1]["phases"][-1]["sign"] != ph["sign"]:
                    merged[-1]["phases"].append(ph)
        else:
            merged.append(p)
    fmt = lambda jd: None if jd is None else eph.jd_to_datetime(jd, tz).date().isoformat()
    return [{"start": fmt(p["start"]), "end": fmt(p["end"]),
             "phases": [{"sign": ph["sign"], "phase": ph["phase"], "from": fmt(ph["from"])} for ph in p["phases"]]}
            for p in merged]


def sade_sati_status(moon_sign: int, at: datetime, tz: str, settings: eph.Settings = eph.Settings()) -> dict:
    s = sign_index(eph.body_longitude(eph.local_to_jd(at, tz), "Saturn", settings))
    rel = (s - moon_sign) % 12
    phase = {11: "rising (12th)", 0: "peak (1st)", 1: "setting (2nd)"}.get(rel)
    dhaiya = {3: "Kantaka/Ardhashtama (4th)", 7: "Ashtama (8th)"}.get(rel)
    return {"saturn_sign": SIGNS[s], "sade_sati": phase is not None, "phase": phase, "dhaiya": dhaiya}
