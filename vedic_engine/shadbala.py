"""Classical Parashari Shad Bala (6-fold Planetary Strength) and Bhava Bala (12-House Strength).

All strength values are expressed in Shashtiamshas (60 Shashtiamshas = 1 Rupa).
"""
from __future__ import annotations

import math
from datetime import datetime
from typing import Any

import swisseph as swe

from . import ephemeris as eph
from .chart import sign_index, varga_sign
from .chart_details import friendship_table
from .constants import ENEMIES, EXALTATION, FRIENDS, MOOLATRIKONA, SIGN_LORDS, SIGNS

SEVEN_PLANETS = ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn")

NAISARGIKA_BALA = {
    "Sun": 60.0,
    "Moon": 51.43,
    "Venus": 42.86,
    "Jupiter": 34.29,
    "Mercury": 25.71,
    "Mars": 17.14,
    "Saturn": 8.57,
}

# BPHS minimum required Shadbala in Shashtiamshas (6.5, 6.0, 5.0, 7.0, 6.5, 5.5, 5.0 Rupas)
REQUIRED_SHADBALA = {
    "Sun": 390.0,
    "Moon": 360.0,
    "Mars": 300.0,
    "Mercury": 420.0,
    "Jupiter": 390.0,
    "Venus": 330.0,
    "Saturn": 300.0,
}

# Average daily sidereal longitudes/speeds (deg/day) for outer/inner Cheshta estimation
_MEAN_SPEED = {
    "Mars": 0.524,
    "Mercury": 1.383,
    "Jupiter": 0.083,
    "Venus": 1.202,
    "Saturn": 0.0335,
}

# Python weekday (Mon=0..Sun=6) -> Hora/Vara weekday lord
_WEEKDAY_LORD = ["Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Sun"]
_HORA_ORDER = ["Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars"]
_SAPTAVARGA_DIVS = (1, 2, 3, 7, 9, 12, 30)
_VARGABALA_SCORE = {
    "moolatrikona": 45.0,
    "own": 30.0,
    "great_friend": 22.5,
    "friend": 15.0,
    "neutral": 7.5,
    "enemy": 3.75,
    "great_enemy": 1.875,
}


def _ang_dist(a: float, b: float) -> float:
    return abs(((a - b) + 180.0) % 360.0 - 180.0)


def _vedic_drishti_virupa(planet: str, diff_deg: float) -> float:
    """BPHS continuous Drishti value (0..60 Virupas) cast by `planet` at forward angle `diff_deg`."""
    d = diff_deg % 360.0
    if d < 30.0 or d >= 300.0:
        return 0.0
    if d < 60.0:
        base = (d - 30.0) * 0.5
    elif d < 90.0:
        base = 15.0 + (d - 60.0)
    elif d < 120.0:
        base = 45.0 - (d - 90.0) * 0.5
    elif d < 150.0:
        base = 30.0 + (d - 120.0)
    elif d < 180.0:
        base = 60.0 - (d - 150.0) * 2.0
    elif d < 210.0:
        base = 60.0 - (d - 180.0) * 2.0
    else:
        base = 0.0

    # 7th (180°) is full 60 for all planets
    if 150.0 <= d <= 210.0:
        base = 60.0 - abs(d - 180.0) * 2.0

    # Special aspects per BPHS
    if planet == "Mars" and (90.0 <= d <= 120.0 or 210.0 <= d <= 240.0):
        base = 60.0
    elif planet == "Jupiter" and (120.0 <= d <= 150.0 or 240.0 <= d <= 270.0):
        base = 60.0
    elif planet == "Saturn" and (60.0 <= d <= 90.0 or 270.0 <= d <= 300.0):
        base = 60.0
    return max(0.0, min(60.0, base))


def _solar_declinations(jd: float, settings: eph.Settings) -> dict[str, float]:
    """Tropical declination (-24..+24 deg) per planet for Ayana Bala."""
    swe.set_sid_mode(eph.AYANAMSAS[settings.ayanamsa])
    fl = swe.FLG_SWIEPH | swe.FLG_EQUATORIAL
    bodies = {
        "Sun": swe.SUN, "Moon": swe.MOON, "Mars": swe.MARS, "Mercury": swe.MERCURY,
        "Jupiter": swe.JUPITER, "Venus": swe.VENUS, "Saturn": swe.SATURN,
    }
    out = {}
    for name, body in bodies.items():
        xx = swe.calc_ut(jd, body, fl)[0]
        out[name] = xx[1]
    return out


def compute_shadbala(chart: dict, dt_local: datetime, tz: str, lat: float, lon: float,
                     madhya: list[float], settings: eph.Settings = eph.Settings()) -> dict[str, Any]:
    """Compute BPHS Shad Bala (6-fold planetary strength) and Bhava Bala for all 12 houses."""
    jd = chart["julian_day_ut"]
    planets = chart["planets"]
    fr = friendship_table(chart)
    panchadha = fr["panchadha"]

    asc_lon = chart["lagna"]["longitude"]
    mc_lon = madhya[9]  # 10th house Sripati Bhav Madhya ~ MC
    ic_lon = madhya[3]  # 4th cusp
    dsc_lon = madhya[6] # 7th cusp

    moon_lon = planets["Moon"]["longitude"]
    sun_lon = planets["Sun"]["longitude"]
    elong = (moon_lon - sun_lon) % 360.0
    paksha_deg = elong if elong <= 180.0 else 360.0 - elong
    moon_waxing = elong <= 180.0

    # Sunrise & Sunset around birth for Natonnata, Tribhaga, Vara & Hora
    try:
        rise_jd, set_jd = eph.sunrise_sunset(jd - 1.0, lat, lon)
        if rise_jd > jd:
            rise_jd, set_jd = eph.sunrise_sunset(jd - 2.0, lat, lon)
    except Exception:
        rise_jd, set_jd = jd - 0.25, jd + 0.25

    is_day = rise_jd <= jd < set_jd
    next_rise = rise_jd + 1.0
    day_len = max(0.05, set_jd - rise_jd)
    night_len = max(0.05, next_rise - set_jd)

    # Hour from local mean/solar noon fraction for Natonnata Bala (0..60)
    noon_jd = (rise_jd + set_jd) / 2.0
    noon_dist = abs(jd - noon_jd) % 1.0
    if noon_dist > 0.5:
        noon_dist = 1.0 - noon_dist
    nata_frac = 1.0 - (noon_dist * 2.0)  # 1 at solar noon, 0 at solar midnight

    # Tribhaga ruler
    if is_day:
        third = min(2, int(((jd - rise_jd) / day_len) * 3))
        tribhaga_lord = ("Mercury", "Sun", "Saturn")[third]
    else:
        el = (jd - set_jd) if jd >= set_jd else (jd - (set_jd - 1.0))
        third = min(2, max(0, int((el / night_len) * 3)))
        tribhaga_lord = ("Moon", "Venus", "Mars")[third]

    # Vara, Masa, Varsha & Hora lords
    wday = dt_local.weekday()
    vara_lord = _WEEKDAY_LORD[wday]
    hora_start_idx = _HORA_ORDER.index(vara_lord)
    hours_since_rise = max(0, int(((jd - rise_jd) % 1.0) * 24))
    hora_lord = _HORA_ORDER[(hora_start_idx + hours_since_rise) % 7]
    # Simplified Ahargana-based Varsha/Masa lord from birth year/month weekday
    varsha_lord = _WEEKDAY_LORD[(datetime(dt_local.year, 1, 1).weekday()) % 7]
    masa_lord = _WEEKDAY_LORD[(datetime(dt_local.year, dt_local.month, 1).weekday()) % 7]

    decls = _solar_declinations(jd, settings)

    # First pass: determine natural benefic/malefic polarity for Drik & Paksha
    def _is_benefic(p: str) -> bool:
        if p in ("Jupiter", "Venus"):
            return True
        if p == "Moon":
            return moon_waxing
        if p == "Mercury":
            return True
        return False

    shadbala_rows: list[dict[str, Any]] = []
    totals_by_planet: dict[str, float] = {}

    for p in SEVEN_PLANETS:
        pdata = planets[p]
        lon_p = pdata["longitude"]

        # 1. STHANA BALA
        ex_sign, ex_deg = EXALTATION[p]
        ex_lon = ex_sign * 30.0 + ex_deg
        debil_lon = (ex_lon + 180.0) % 360.0
        uchcha_bala = (180.0 - _ang_dist(lon_p, ex_lon)) / 3.0

        saptavargaja = 0.0
        for div in _SAPTAVARGA_DIVS:
            v_sign = varga_sign(lon_p, div)
            v_lord = SIGN_LORDS[v_sign]
            if div == 1:
                mt_s, mt_a, mt_b = MOOLATRIKONA[p]
                if v_sign == mt_s and mt_a <= (lon_p % 30.0) < mt_b:
                    saptavargaja += _VARGABALA_SCORE["moolatrikona"]
                    continue
            if v_lord == p:
                saptavargaja += _VARGABALA_SCORE["own"]
            else:
                rel = panchadha[p].get(v_lord, "neutral")
                saptavargaja += _VARGABALA_SCORE.get(rel, 7.5)

        d1_odd = (pdata["sign_index"] - 1) % 2 == 0
        d9_odd = SIGNS.index(pdata["vargas"]["D9"]) % 2 == 0
        wants_even = p in ("Moon", "Venus")
        oja_bala = 0.0
        if (d1_odd != wants_even):
            oja_bala += 15.0
        if (d9_odd != wants_even):
            oja_bala += 15.0

        ch_h = pdata.get("chalit_house", pdata["house"])
        if ch_h in (1, 4, 7, 10):
            kendradi = 60.0
        elif ch_h in (2, 5, 8, 11):
            kendradi = 30.0
        else:
            kendradi = 15.0

        decan = int((lon_p % 30.0) // 10.0)
        drekkana = 15.0 if (
            (p in ("Sun", "Jupiter", "Mars") and decan == 0)
            or (p in ("Saturn", "Mercury") and decan == 1)
            or (p in ("Moon", "Venus") and decan == 2)
        ) else 0.0

        sthana_bala = round(uchcha_bala + saptavargaja + oja_bala + kendradi + drekkana, 2)

        # 2. DIG BALA
        if p in ("Sun", "Mars"):
            zero_pt = ic_lon
        elif p in ("Jupiter", "Mercury"):
            zero_pt = dsc_lon
        elif p in ("Moon", "Venus"):
            zero_pt = mc_lon
        else:
            zero_pt = asc_lon
        dig_bala = round(_ang_dist(lon_p, zero_pt) / 3.0, 2)

        # 3. KALA BALA
        if p == "Mercury":
            natonnata = 60.0
        elif p in ("Sun", "Jupiter", "Venus"):
            natonnata = 60.0 * nata_frac
        else:
            natonnata = 60.0 * (1.0 - nata_frac)

        paksha_val = paksha_deg / 3.0
        if _is_benefic(p):
            paksha_bala = paksha_val
        else:
            paksha_bala = 60.0 - paksha_val
        if p == "Moon":
            paksha_bala *= 2.0  # BPHS Moon paksha doubling

        tribhaga = 60.0 if (p == "Jupiter" or p == tribhaga_lord) else 0.0
        v_m_v_h = (
            (15.0 if p == varsha_lord else 0.0)
            + (30.0 if p == masa_lord else 0.0)
            + (45.0 if p == vara_lord else 0.0)
            + (60.0 if p == hora_lord else 0.0)
        )
        decl = decls[p]
        if p == "Mercury":
            ayana = 30.0 + (abs(decl) / 23.45) * 30.0
        elif p in ("Moon", "Saturn"):
            ayana = 30.0 - (decl / 23.45) * 30.0
        else:
            ayana = 30.0 + (decl / 23.45) * 30.0
        ayana = max(0.0, min(60.0, ayana))
        if p == "Sun":
            ayana *= 2.0

        kala_bala = round(natonnata + paksha_bala + tribhaga + v_m_v_h + ayana, 2)

        # 4. CHESHTA BALA
        spd = pdata.get("speed", 0.0)
        if p == "Sun":
            cheshta_bala = round(ayana / 2.0, 2)
        elif p == "Moon":
            cheshta_bala = round(paksha_bala / 2.0, 2)
        else:
            ms = _MEAN_SPEED[p]
            if spd < 0:
                cheshta_bala = 60.0
            elif abs(spd) < ms * 0.25:
                cheshta_bala = 15.0
            elif spd > ms * 1.15:
                cheshta_bala = 45.0
            elif spd >= ms * 0.75:
                cheshta_bala = 30.0
            else:
                cheshta_bala = 20.0

        # 5. NAISARGIKA BALA
        naisargika = NAISARGIKA_BALA[p]

        # 6. DRIK BALA
        drik = 0.0
        for other in SEVEN_PLANETS:
            if other == p:
                continue
            o_lon = planets[other]["longitude"]
            v = _vedic_drishti_virupa(other, (lon_p - o_lon) % 360.0)
            drik += (v / 4.0) if _is_benefic(other) else (-v / 4.0)
        drik_bala = round(drik, 2)

        total = round(sthana_bala + dig_bala + kala_bala + cheshta_bala + naisargika + drik_bala, 2)
        req = REQUIRED_SHADBALA[p]
        rupas = round(total / 60.0, 2)
        req_rupas = round(req / 60.0, 2)
        totals_by_planet[p] = total

        ishta = round(math.sqrt(max(0.0, uchcha_bala) * max(0.0, cheshta_bala)), 2)
        kashta = round(math.sqrt(max(0.0, 60.0 - uchcha_bala) * max(0.0, 60.0 - cheshta_bala)), 2)

        shadbala_rows.append({
            "planet": p,
            "sthana": sthana_bala,
            "dig": dig_bala,
            "kala": kala_bala,
            "cheshta": cheshta_bala,
            "naisargika": naisargika,
            "drik": drik_bala,
            "total": total,
            "rupas": rupas,
            "required": req,
            "required_rupas": req_rupas,
            "ratio": round(total / req, 2),
            "strong": total >= req,
            "ishta": ishta,
            "kashta": kashta,
        })

    # Assign Shadbala ranks (1 = strongest)
    ranked_p = sorted(shadbala_rows, key=lambda x: -x["total"])
    for idx, row in enumerate(ranked_p, start=1):
        row["rank"] = idx

    # BHAVA BALA for Houses 1..12
    bhava_rows: list[dict[str, Any]] = []
    # Sign classification for Bhava Dig Bala
    # Nara (Gemini, Virgo, Libra, Aquarius) strongest at 1st (cusp offset 0 -> 60, 7th -> 0)
    # Jalacara (Cancer, Pisces) strongest at 4th
    # Chatushpada (Aries, Taurus, Leo, Sagittarius, Capricorn) strongest at 10th
    # Keeta (Scorpio) strongest at 7th
    _NARA = {2, 5, 6, 10}
    _JALA = {3, 11}
    _KEETA = {7}
    for h_idx in range(12):
        house = h_idx + 1
        m_lon = madhya[h_idx]
        s_idx = sign_index(m_lon)
        lord = SIGN_LORDS[s_idx]
        adhipati = round(totals_by_planet[lord], 2)

        if s_idx in _NARA:
            ideal_h = 1
        elif s_idx in _JALA:
            ideal_h = 4
        elif s_idx in _KEETA:
            ideal_h = 7
        else:
            ideal_h = 10
        h_dist = abs(((house - ideal_h + 6) % 12) - 6)
        bhava_dig = round((6 - h_dist) * 10.0, 2)  # 60 at ideal house, 0 opposite

        bhava_drik = 0.0
        for other in SEVEN_PLANETS:
            o_lon = planets[other]["longitude"]
            v = _vedic_drishti_virupa(other, (m_lon - o_lon) % 360.0)
            if other in ("Jupiter", "Mercury"):
                bhava_drik += v  # BPHS 100% benefic drishti onto house
            else:
                bhava_drik += (v / 4.0) if _is_benefic(other) else (-v / 4.0)
        bhava_drik = round(bhava_drik, 2)

        b_total = round(adhipati + bhava_dig + bhava_drik, 2)
        bhava_rows.append({
            "house": house,
            "sign": SIGNS[s_idx],
            "lord": lord,
            "bhavadhipati": adhipati,
            "bhava_dig": bhava_dig,
            "bhava_drik": bhava_drik,
            "total": b_total,
            "rupas": round(b_total / 60.0, 2),
        })

    ranked_h = sorted(bhava_rows, key=lambda x: -x["total"])
    for idx, row in enumerate(ranked_h, start=1):
        row["rank"] = idx

    return {
        "shadbala": shadbala_rows,
        "bhavabala": bhava_rows,
        "strongest_planet": ranked_p[0]["planet"],
        "strongest_house": ranked_h[0]["house"],
    }
