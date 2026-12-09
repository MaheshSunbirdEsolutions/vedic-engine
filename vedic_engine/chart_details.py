"""Extended Chart Tab helpers: Aspect on Bhav Madhya, Western System (Sayana), and Transit Today."""
from __future__ import annotations

from datetime import datetime, time, timedelta
from typing import Any

from . import ephemeris as eph, kp
from .chart import dms, nakshatra, sign_index
from .constants import ENEMIES, FRIENDS, PLANETS, SIGN_LORDS, SIGNS, VARA_NAMES
from .predictions import GOOD_FROM_MOON

_SEVEN_PLANETS = ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn")
_TEMP_FRIEND_HOUSES = {2, 3, 4, 10, 11, 12}
_PANCHADHA_CODES = {
    2: "great_friend",
    1: "friend",
    0: "neutral",
    -1: "enemy",
    -2: "great_enemy",
}


def friendship_table(c: dict) -> dict[str, Any]:
    """Compute Permanent (Naisargika), Temporary (Tatkalika), and 5-Fold (Panchadha) Maitri matrices."""
    natural: dict[str, dict[str, str]] = {}
    temporary: dict[str, dict[str, str]] = {}
    panchadha: dict[str, dict[str, str]] = {}
    signs = {p: c["planets"][p]["sign_index"] - 1 for p in _SEVEN_PLANETS}

    for p1 in _SEVEN_PLANETS:
        natural[p1] = {}
        temporary[p1] = {}
        panchadha[p1] = {}
        for p2 in _SEVEN_PLANETS:
            if p1 == p2:
                natural[p1][p2] = "self"
                temporary[p1][p2] = "self"
                panchadha[p1][p2] = "self"
                continue
            nat_val = 1 if p2 in FRIENDS[p1] else (-1 if p2 in ENEMIES[p1] else 0)
            diff_h = (signs[p2] - signs[p1]) % 12 + 1
            tmp_val = 1 if diff_h in _TEMP_FRIEND_HOUSES else -1
            natural[p1][p2] = "friend" if nat_val == 1 else ("enemy" if nat_val == -1 else "neutral")
            temporary[p1][p2] = "friend" if tmp_val == 1 else "enemy"
            panchadha[p1][p2] = _PANCHADHA_CODES[nat_val + tmp_val]

    return {
        "planets": list(_SEVEN_PLANETS),
        "natural": natural,
        "temporary": temporary,
        "panchadha": panchadha,
    }


def _ang_diff(a: float, b: float) -> float:
    return abs(((a - b) + 180.0) % 360.0 - 180.0)


def _orb_match(a: float, b: float, aspects: tuple[tuple[float, str, float, str], ...] = kp._ORB_ASPECTS) -> tuple[str, float, float, str] | None:
    d = _ang_diff(a, b)
    for angle, name, max_orb, nature in aspects:
        orb = abs(d - angle)
        if orb <= max_orb:
            return name, angle, round(orb, 3), nature
    return None


def aspect_on_bhav_madhya(c: dict, madhya: list[float]) -> list[dict[str, Any]]:
    """Compute both Western/KP orb aspects and Vedic Drishti from natal planets onto the 12 Sripati Bhav Madhyas."""
    hits: list[dict[str, Any]] = []
    for h_idx in range(12):
        house = h_idx + 1
        m_lon = madhya[h_idx]
        m_sign = SIGNS[sign_index(m_lon)]
        m_deg = dms(m_lon % 30.0)
        for p in PLANETS:
            pdata = c["planets"][p]
            p_lon = pdata["longitude"]
            orb_hit = _orb_match(p_lon, m_lon)
            vedic_hit = kp._vedic_aspects_house(p, pdata.get("chalit_house", pdata["house"]), house)
            if not orb_hit and not vedic_hit:
                continue
            if orb_hit:
                asp_name, angle, orb, nature = orb_hit
                hits.append({
                    "house": house,
                    "madhya_sign": m_sign,
                    "madhya_deg": m_deg,
                    "planet": p,
                    "planet_sign": pdata["sign"],
                    "planet_house": pdata.get("chalit_house", pdata["house"]),
                    "aspect": asp_name,
                    "angle": angle,
                    "orb": orb,
                    "orb_dms": dms(orb),
                    "nature": nature,
                    "system": "western_orb",
                })
            if vedic_hit and (not orb_hit or orb_hit[0] not in ("Conjunction", "Opposition")):
                hits.append({
                    "house": house,
                    "madhya_sign": m_sign,
                    "madhya_deg": m_deg,
                    "planet": p,
                    "planet_sign": pdata["sign"],
                    "planet_house": pdata.get("chalit_house", pdata["house"]),
                    "aspect": "Vedic Drishti",
                    "angle": None,
                    "orb": None,
                    "orb_dms": "—",
                    "nature": "favorable" if p in ("Jupiter", "Venus", "Mercury", "Moon") else "mixed",
                    "system": "vedic_drishti",
                })
    hits.sort(key=lambda x: (x["house"], 0 if x["system"] == "western_orb" else 1, x["orb"] if x["orb"] is not None else 999.0))
    return hits


_WESTERN_ASPECTS: tuple[tuple[float, str, float, str], ...] = (
    (0.0, "Conjunction", 6.0, "neutral"),
    (60.0, "Sextile", 5.0, "favorable"),
    (90.0, "Square", 6.0, "challenging"),
    (120.0, "Trine", 6.0, "favorable"),
    (180.0, "Opposition", 6.0, "challenging"),
)


_ELEMENTS = ("Fire", "Earth", "Air", "Water")
_MODALITIES = ("Cardinal", "Fixed", "Mutable")


def western_system(dt_local: datetime, tz: str, lat: float, lon: float,
                   settings: eph.Settings = eph.Settings()) -> dict[str, Any]:
    """Tropical (Sayana) positions for Sun..Pluto + Nodes, Placidus cusps, balances & aspects."""
    jd = eph.local_to_jd(dt_local, tz)
    tr = eph.tropical_chart(jd, lat, lon, settings)
    cusps = tr["cusps"]

    planets_out = {}
    el_counts = {e: 0 for e in _ELEMENTS}
    mod_counts = {m: 0 for m in _MODALITIES}
    hem_counts = {"eastern": 0, "western": 0, "northern": 0, "southern": 0}

    for pname, pval in tr["planets"].items():
        plon = pval["lon"]
        s = sign_index(plon)
        h = kp.house_of_lon(plon, cusps)
        el = _ELEMENTS[s % 4]
        mod = _MODALITIES[s % 3]
        planets_out[pname] = {
            "longitude": round(plon, 6),
            "sign": SIGNS[s],
            "sign_index": s + 1,
            "degree_in_sign": dms(plon % 30.0),
            "house": h,
            "element": el,
            "modality": mod,
            "retrograde": pval["speed"] < 0 and pname not in ("North Node", "South Node"),
            "speed": round(pval["speed"], 4),
        }
        if pname not in ("North Node", "South Node"):
            el_counts[el] += 1
            mod_counts[mod] += 1
            if h in (10, 11, 12, 1, 2, 3):
                hem_counts["eastern"] += 1
            else:
                hem_counts["western"] += 1
            if 1 <= h <= 6:
                hem_counts["northern"] += 1
            else:
                hem_counts["southern"] += 1

    cusp_rows = []
    for i, clon in enumerate(cusps):
        s = sign_index(clon)
        cusp_rows.append({
            "house": i + 1,
            "sign": SIGNS[s],
            "degree": dms(clon % 30.0),
            "longitude": round(clon, 4),
            "lord": SIGN_LORDS[s],
            "planets": [p for p, pv in planets_out.items() if pv["house"] == i + 1],
        })

    names = [p for p in planets_out if p != "South Node"]
    aspects = []
    for i, p1 in enumerate(names):
        for p2 in names[i + 1:]:
            hit = _orb_match(planets_out[p1]["longitude"], planets_out[p2]["longitude"], _WESTERN_ASPECTS)
            if hit:
                asp_name, angle, orb, nature = hit
                aspects.append({
                    "planet1": p1,
                    "planet2": p2,
                    "aspect": asp_name,
                    "angle": angle,
                    "orb": orb,
                    "orb_dms": dms(orb),
                    "nature": nature,
                })

    asc_s = sign_index(tr["asc"])
    mc_s = sign_index(tr["mc"])
    dc_lon = (tr["asc"] + 180.0) % 360.0
    ic_lon = (tr["mc"] + 180.0) % 360.0
    dc_s, ic_s = sign_index(dc_lon), sign_index(ic_lon)
    dom_el = max(el_counts.items(), key=lambda x: x[1])[0]
    dom_mod = max(mod_counts.items(), key=lambda x: x[1])[0]
    return {
        "zodiac": "Tropical (Sayana)",
        "house_system": "Placidus",
        "ascendant": {"sign": SIGNS[asc_s], "sign_index": asc_s + 1, "degree": dms(tr["asc"] % 30.0), "longitude": round(tr["asc"], 4)},
        "mc": {"sign": SIGNS[mc_s], "sign_index": mc_s + 1, "degree": dms(tr["mc"] % 30.0), "longitude": round(tr["mc"], 4)},
        "dc": {"sign": SIGNS[dc_s], "sign_index": dc_s + 1, "degree": dms(dc_lon % 30.0), "longitude": round(dc_lon, 4)},
        "ic": {"sign": SIGNS[ic_s], "sign_index": ic_s + 1, "degree": dms(ic_lon % 30.0), "longitude": round(ic_lon, 4)},
        "elements": el_counts,
        "modalities": mod_counts,
        "hemispheres": hem_counts,
        "dominant_element": dom_el,
        "dominant_modality": dom_mod,
        "planets": planets_out,
        "cusps": cusp_rows,
        "aspects": aspects,
    }


def transit_today(natal_chart: dict, tz: str, settings: eph.Settings = eph.Settings(),
                  at: datetime | None = None, bav: dict[str, list[int]] | None = None) -> dict[str, Any]:
    """Live sidereal planetary transits (Gochara) relative to natal Lagna and natal Moon."""
    now = (at or datetime.now()).replace(tzinfo=None)
    jd = eph.local_to_jd(now, tz)
    pos = eph.planet_longitudes(jd, settings)
    natal_lagna = natal_chart["lagna"]["sign_index"] - 1
    natal_moon = natal_chart["planets"]["Moon"]["sign_index"] - 1

    rows = []
    for p in PLANETS:
        L = pos[p]["lon"]
        spd = pos[p]["speed"]
        si = sign_index(L)
        hl = (si - natal_lagna) % 12 + 1
        hm = (si - natal_moon) % 12 + 1
        nak = nakshatra(L)
        rows.append({
            "planet": p,
            "longitude": round(L, 6),
            "sign": SIGNS[si],
            "sign_index": si + 1,
            "degree_in_sign": dms(L % 30.0),
            "nakshatra": nak["name"],
            "pada": nak["pada"],
            "nakshatra_lord": nak["lord"],
            "retrograde": spd < 0 and p not in ("Rahu", "Ketu"),
            "house_from_lagna": hl,
            "house_from_moon": hm,
            "favourable": hm in GOOD_FROM_MOON[p],
            "bindus": bav[p][si] if bav and p in bav else None,
        })

    return {
        "as_of": now.isoformat(timespec="seconds"),
        "natal_lagna": natal_chart["lagna"]["sign"],
        "natal_moon": natal_chart["planets"]["Moon"]["sign"],
        "planets": rows,
    }


_UPAGRAHA_META = [
    ("Dhuma", "धूम", "Dh", "धू", "aprakasha", "Sun + 133°20′", "challenging",
     "Fiery obstacles, heat, sharp hurdles; spiritual purification in trikonas.", "अग्नि/बाधा का कारक; त्रिकोण में आध्यात्मिक शुद्धि।"),
    ("Vyatipata", "व्यतिपात", "Vy", "व्य", "aprakasha", "360° − Dhuma", "challenging",
     "Sudden reversals, accidents, or unexpected shifts; demands patience.", "अचानक परिवर्तन और उलटफेर; धैर्य आवश्यक।"),
    ("Parivesha", "परिवेश", "Pa", "प", "aprakasha", "Vyatipata + 180°", "mixed",
     "Protective halo, counsel, and wealth in kendras/trikonas.", "सुरक्षा घेरा व प्रतिष्ठा; शुभ भावों में धन-यश।"),
    ("Indrachapa", "इन्द्रचाप", "In", "इं", "aprakasha", "360° − Parivesha", "favorable",
     "Rainbow omen (Kodanda): optimism, artistic flair, royal grace.", "इन्द्रधनुष तुल्य शुभ उपग्रह; कला, उत्साह व सम्मान।"),
    ("Upaketu", "उपकेतु", "Uk", "उ", "aprakasha", "Indrachapa + 16°40′", "challenging",
     "Sub-Ketu: detaches or obscures house matters; sharp insight.", "उपकेतु: विषय में विरक्ति या धुंधलापन; गूढ़ अंतर्दृष्टि।"),
    ("Gulika", "गुलिक", "Gu", "गु", "kalavela", "Saturn part start", "challenging",
     "Saturn's son (mandi-suta): heavy karmic blockages; shines in houses 3, 6, 11.", "शनि का उपग्रह; गहन कर्मफल, 3/6/11 भाव में अत्यंत बलवान।"),
    ("Mandi", "मांदी", "Md", "मां", "kalavela", "Saturn part mid", "challenging",
     "Marks sensitivity, persistence, and longevity checkpoints.", "संवेदनशीलता, दीर्घायु व कर्म-परीक्षा का सूचक।"),
    ("Kala", "काल", "Ka", "का", "kalavela", "Sun part mid", "challenging",
     "Sun's Kalavela: timing pressure, authority friction, hard effort.", "सूर्य का कालवेला; समय का दबाव व कड़ा परिश्रम।"),
    ("Mrityu", "मृत्यु", "Mr", "मृ", "kalavela", "Mars part mid", "challenging",
     "Mars's Kalavela: haste, conflict, or surgical/physical vulnerability.", "मंगल का कालवेला; उतावलेपन, संघर्ष व आकस्मिक सावधानी।"),
    ("Ardhaprahara", "अर्धप्रहर", "Ar", "अ", "kalavela", "Mercury part mid", "challenging",
     "Mercury's Kalavela: restless speech, nervousness, scrutiny.", "बुध का कालवेला; वाणी/निर्णय में सजगता की आवश्यकता।"),
    ("Yamaghantaka", "यमघंटक", "Ya", "य", "kalavela", "Jupiter part mid", "favorable",
     "Jupiter's Kalavela: auspicious protection, wisdom, ethical support.", "गुरु का शुभ कालवेला; ज्ञान, संरक्षण और पुण्य सहायता।"),
]


def upagraha_chart(natal_chart: dict, dt_local: datetime, tz: str, lat: float, lon: float,
                   settings: eph.Settings = eph.Settings()) -> dict[str, Any]:
    """Compute all 11 BPHS Upagrahas: 5 Sun-based Aprakasha + 6 Day/Night Kalavela points."""
    sun_lon = float(natal_chart["planets"]["Sun"]["longitude"])
    natal_lagna = natal_chart["lagna"]["sign_index"] - 1
    natal_moon = natal_chart["planets"]["Moon"]["sign_index"] - 1

    dhuma = (sun_lon + 133.0 + 1.0 / 3.0) % 360.0
    vyatipata = (360.0 - dhuma) % 360.0
    parivesha = (vyatipata + 180.0) % 360.0
    indrachapa = (360.0 - parivesha) % 360.0
    upaketu = (indrachapa + 16.0 + 2.0 / 3.0) % 360.0
    lons: dict[str, float] = {
        "Dhuma": dhuma,
        "Vyatipata": vyatipata,
        "Parivesha": parivesha,
        "Indrachapa": indrachapa,
        "Upaketu": upaketu,
    }

    jd_birth = eph.local_to_jd(dt_local, tz)
    date_cal = dt_local.date()
    jd_mid = eph.local_to_jd(datetime.combine(date_cal, time(0, 0)), tz)
    rise_today, sett_today = eph.sunrise_sunset(jd_mid, lat, lon)
    if jd_birth < rise_today:
        _, span_start = eph.sunrise_sunset(jd_mid - 1.0, lat, lon)
        span_end = rise_today
        is_day = False
        vedic_date = date_cal - timedelta(days=1)
    elif jd_birth < sett_today:
        span_start, span_end = rise_today, sett_today
        is_day = True
        vedic_date = date_cal
    else:
        rise_next, _ = eph.sunrise_sunset(jd_mid + 1.0, lat, lon)
        span_start, span_end = sett_today, rise_next
        is_day = False
        vedic_date = date_cal

    sun_wd = (vedic_date.weekday() + 1) % 7  # Sun=0..Sat=6
    start_ruler = sun_wd if is_day else (sun_wd + 4) % 7
    yama = (span_end - span_start) / 8.0
    kalavela_specs = {
        "Gulika": (6, 0.0),
        "Mandi": (6, 0.5),
        "Kala": (0, 0.5),
        "Mrityu": (2, 0.5),
        "Ardhaprahara": (3, 0.5),
        "Yamaghantaka": (4, 0.5),
    }
    times: dict[str, str] = {}
    for uname, (ruler_idx, offset) in kalavela_specs.items():
        part_idx = (ruler_idx - start_ruler) % 7
        jd_u = span_start + (part_idx + offset) * yama
        lons[uname] = eph.ascendant(jd_u, lat, lon, settings)
        times[uname] = eph.jd_to_datetime(jd_u, tz).isoformat(timespec="minutes")

    rows = []
    by_sign: dict[int, list[str]] = {i: [] for i in range(12)}
    conjunctions = []
    natal_planets = natal_chart["planets"]
    for name, name_hi, abbr_en, abbr_hi, cat, formula, nature, note_en, note_hi in _UPAGRAHA_META:
        L = lons[name]
        si = sign_index(L)
        hl = (si - natal_lagna) % 12 + 1
        hm = (si - natal_moon) % 12 + 1
        nak = nakshatra(L)
        conj = [p for p, pv in natal_planets.items() if pv["sign_index"] == si + 1]
        by_sign[si].append(name)
        if conj:
            conjunctions.append({"upagraha": name, "upagraha_hi": name_hi, "house": hl, "sign": SIGNS[si], "planets": conj, "nature": nature})
        rows.append({
            "name": name,
            "name_hi": name_hi,
            "abbr_en": abbr_en,
            "abbr_hi": abbr_hi,
            "category": cat,
            "formula": formula,
            "time": times.get(name),
            "longitude": round(L, 6),
            "sign": SIGNS[si],
            "sign_index": si + 1,
            "degree_in_sign": dms(L % 30.0),
            "nakshatra": nak["name"],
            "pada": nak["pada"],
            "nakshatra_lord": nak["lord"],
            "house_from_lagna": hl,
            "house_from_moon": hm,
            "conjunct_planets": conj,
            "nature": nature,
            "note_en": note_en,
            "note_hi": note_hi,
        })

    return {
        "birth_period": "day" if is_day else "night",
        "vedic_vara": VARA_NAMES[vedic_date.weekday()],
        "span_start": eph.jd_to_datetime(span_start, tz).isoformat(timespec="minutes"),
        "span_end": eph.jd_to_datetime(span_end, tz).isoformat(timespec="minutes"),
        "upagrahas": rows,
        "by_sign": by_sign,
        "conjunctions": conjunctions,
        "source": "BPHS Ch. 3–4 (Aprakasha Grahas & Kalavela Upagrahas · Jagannatha Hora conventions)",
    }
