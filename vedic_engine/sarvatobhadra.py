"""Sarvatobhadra Chakra (9x9 grid, 28 Nakshatras incl. Abhijit, 16 Swaras,
20 Vyanjanas, 12 Rashis, 5 Tithi/Vara groups) and Front/Left/Right Vedha analysis.
"""
from __future__ import annotations

from datetime import datetime
from typing import Any

from . import annual as _annual, ephemeris as eph, panchang as _pan
from .chart import dms, nakshatra as _nak27, sign_index
from .constants import NAKSHATRAS, NAKSHATRA_SPAN, PLANETS, SIGNS

# 28 Nakshatras clockwise around the 9x9 perimeter starting at East (0, 1) Krittika.
_OUTER_NAKSHATRAS: list[tuple[int, int, str, str]] = [
    (0, 1, "Krittika", "कृत्तिका"), (0, 2, "Rohini", "रोहिणी"), (0, 3, "Mrigashira", "मृगशिरा"),
    (0, 4, "Ardra", "आर्द्रा"), (0, 5, "Punarvasu", "पुनर्वसु"), (0, 6, "Pushya", "पुष्य"), (0, 7, "Ashlesha", "आश्लेषा"),
    (1, 8, "Magha", "मघा"), (2, 8, "Purva Phalguni", "पू.फाल्गुनी"), (3, 8, "Uttara Phalguni", "उ.फाल्गुनी"),
    (4, 8, "Hasta", "हस्त"), (5, 8, "Chitra", "चित्रा"), (6, 8, "Swati", "स्वाती"), (7, 8, "Vishakha", "विशाखा"),
    (8, 7, "Anuradha", "अनुराधा"), (8, 6, "Jyeshtha", "ज्येष्ठा"), (8, 5, "Mula", "मूल"),
    (8, 4, "Purva Ashadha", "पू.आषाढ़ा"), (8, 3, "Uttara Ashadha", "उ.आषाढ़ा"), (8, 2, "Abhijit", "अभिजित"), (8, 1, "Shravana", "श्रवण"),
    (7, 0, "Dhanishta", "धनिष्ठा"), (6, 0, "Shatabhisha", "शतभिषा"), (5, 0, "Purva Bhadrapada", "पू.भाद्रपद"),
    (4, 0, "Uttara Bhadrapada", "उ.भाद्रपद"), (3, 0, "Revati", "रेवती"), (2, 0, "Ashwini", "अश्विनी"), (1, 0, "Bharani", "भरणी"),
]

# 16 Sanskrit vowels on the diagonal corners of rings 0..3.
_SWARAS: list[tuple[int, int, str, str]] = [
    (0, 0, "अ", "A"), (0, 8, "आ", "Aa"), (8, 8, "इ", "I"), (8, 0, "ई", "Ee"),
    (1, 1, "उ", "U"), (1, 7, "ऊ", "Oo"), (7, 7, "ऋ", "Ri"), (7, 1, "ॠ", "Ree"),
    (2, 2, "ऌ", "Lri"), (2, 6, "ॡ", "Lree"), (6, 6, "ए", "E"), (6, 2, "ऐ", "Ai"),
    (3, 3, "ओ", "O"), (3, 5, "औ", "Au"), (5, 5, "अं", "Am"), (5, 3, "अः", "Ah"),
]

# 20 consonants along Ring 1.
_VYANJANAS: list[tuple[int, int, str, str]] = [
    (1, 2, "व", "Va"), (1, 3, "क", "Ka"), (1, 4, "ह", "Ha"), (1, 5, "द", "Da"), (1, 6, "म", "Ma"),
    (2, 7, "ट", "Ta"), (3, 7, "प", "Pa"), (4, 7, "र", "Ra"), (5, 7, "त", "Tha"), (6, 7, "न", "Na"),
    (7, 6, "य", "Ya"), (7, 5, "भ", "Bha"), (7, 4, "ज", "Ja"), (7, 3, "ख", "Kha"), (7, 2, "ग", "Ga"),
    (6, 1, "स", "Sa"), (5, 1, "ध", "Dha"), (4, 1, "च", "Cha"), (3, 1, "ल", "La"), (2, 1, "ब", "Ba"),
]

# 12 zodiac signs along Ring 2.
_RASHIS: list[tuple[int, int, str, str]] = [
    (2, 3, "Taurus", "वृषभ"), (2, 4, "Gemini", "मिथुन"), (2, 5, "Cancer", "कर्क"),
    (3, 6, "Leo", "सिंह"), (4, 6, "Virgo", "कन्या"), (5, 6, "Libra", "तुला"),
    (6, 5, "Scorpio", "वृश्चिक"), (6, 4, "Sagittarius", "धनु"), (6, 3, "Capricorn", "मकर"),
    (5, 2, "Aquarius", "कुंभ"), (4, 2, "Pisces", "मीन"), (3, 2, "Aries", "मेष"),
]

# 5 inner cells: Tithi groups (Nanda..Purna) paired with weekday lords.
_TITHI_VARA: list[tuple[int, int, str, str, list[int], list[str]]] = [
    (3, 4, "Nanda", "नन्दा", [1, 6, 11], ["Sun", "Mars"]),
    (4, 5, "Bhadra", "भद्रा", [2, 7, 12], ["Moon", "Mercury"]),
    (5, 4, "Jaya", "जया", [3, 8, 13], ["Jupiter"]),
    (4, 3, "Rikta", "रिक्ता", [4, 9, 14], ["Venus"]),
    (4, 4, "Purna", "पूर्णा", [5, 10, 15], ["Saturn"]),
]

# 108 Janma Nakshatra pada syllables (27 x 4) -> (Devanagari, Latin, Sarvatobhadra letter key).
_PADA_SYLLABLES: list[tuple[str, str, str]] = [
    ("चू", "Chu", "Cha"), ("चे", "Che", "Cha"), ("चो", "Cho", "Cha"), ("ला", "La", "La"),
    ("ली", "Li", "La"), ("लू", "Lu", "La"), ("ले", "Le", "La"), ("लो", "Lo", "La"),
    ("आ", "Aa", "Aa"), ("ई", "Ee", "Ee"), ("उ", "U", "U"), ("ए", "E", "E"),
    ("ओ", "O", "O"), ("वा", "Va", "Va"), ("वी", "Vi", "Va"), ("वू", "Vu", "Va"),
    ("वे", "Ve", "Va"), ("वो", "Vo", "Va"), ("का", "Ka", "Ka"), ("की", "Ki", "Ka"),
    ("कू", "Ku", "Ka"), ("घ", "Gha", "Kha"), ("ङ", "Nga", "Ka"), ("छ", "Chha", "Cha"),
    ("के", "Ke", "Ka"), ("को", "Ko", "Ka"), ("हा", "Ha", "Ha"), ("ही", "Hi", "Ha"),
    ("हू", "Hu", "Ha"), ("हे", "He", "Ha"), ("हो", "Ho", "Ha"), ("डा", "Da", "Da"),
    ("डी", "Di", "Da"), ("डू", "Du", "Da"), ("डे", "De", "Da"), ("डो", "Do", "Da"),
    ("मा", "Ma", "Ma"), ("मी", "Mi", "Ma"), ("मू", "Mu", "Ma"), ("मे", "Me", "Ma"),
    ("मो", "Mo", "Ma"), ("टा", "Ta", "Ta"), ("टी", "Ti", "Ta"), ("टू", "Tu", "Ta"),
    ("टे", "Te", "Ta"), ("टो", "To", "Ta"), ("पा", "Pa", "Pa"), ("पी", "Pi", "Pa"),
    ("पू", "Pu", "Pa"), ("ष", "Sha", "Sa"), ("ण", "Na", "Na"), ("ठ", "Tha", "Ta"),
    ("पे", "Pe", "Pa"), ("पो", "Po", "Pa"), ("रा", "Ra", "Ra"), ("री", "Ri", "Ra"),
    ("रू", "Ru", "Ra"), ("रे", "Re", "Ra"), ("रो", "Ro", "Ra"), ("ता", "Ta", "Tha"),
    ("ती", "Ti", "Tha"), ("तू", "Tu", "Tha"), ("ते", "Te", "Tha"), ("तो", "To", "Tha"),
    ("ना", "Na", "Na"), ("नी", "Ni", "Na"), ("नू", "Nu", "Na"), ("ने", "Ne", "Na"),
    ("नो", "No", "Na"), ("या", "Ya", "Ya"), ("यी", "Yi", "Ya"), ("यू", "Yu", "Ya"),
    ("ये", "Ye", "Ya"), ("यो", "Yo", "Ya"), ("भा", "Bha", "Bha"), ("भी", "Bhi", "Bha"),
    ("भू", "Bhu", "Bha"), ("धा", "Dha", "Dha"), ("फा", "Pha", "Pa"), ("ढा", "Dha", "Ta"),
    ("भे", "Bhe", "Bha"), ("भो", "Bho", "Bha"), ("जा", "Ja", "Ja"), ("जी", "Ji", "Ja"),
    ("खी", "Khi", "Kha"), ("खू", "Khu", "Kha"), ("खे", "Khe", "Kha"), ("खो", "Kho", "Kha"),
    ("गा", "Ga", "Ga"), ("गी", "Gi", "Ga"), ("गू", "Gu", "Ga"), ("गे", "Ge", "Ga"),
    ("गो", "Go", "Ga"), ("सा", "Sa", "Sa"), ("सी", "Si", "Sa"), ("सू", "Su", "Sa"),
    ("से", "Se", "Sa"), ("सो", "So", "Sa"), ("दा", "Da", "Da"), ("दी", "Di", "Da"),
    ("दू", "Du", "Da"), ("थ", "Tha", "Tha"), ("झ", "Jha", "Ja"), ("ञ", "Nya", "Cha"),
    ("दे", "De", "Da"), ("दो", "Do", "Da"), ("चा", "Cha", "Cha"), ("ची", "Chi", "Cha"),
]
_ABHIJIT_PADA = [("जू", "Ju", "Ja"), ("जे", "Je", "Ja"), ("जो", "Jo", "Ja"), ("खा", "Kha", "Kha")]

_VARA_ENGLISH = {
    "Sun": ("Sunday", "रविवार", "Ravivara"),
    "Moon": ("Monday", "सोमवार", "Somavara"),
    "Mars": ("Tuesday", "मंगलवार", "Mangalavara"),
    "Mercury": ("Wednesday", "बुधवार", "Budhavara"),
    "Jupiter": ("Thursday", "गुरुवार", "Guruvara"),
    "Venus": ("Friday", "शुक्रवार", "Shukravara"),
    "Saturn": ("Saturday", "शनिवार", "Shanivara"),
}

_ABHIJIT_START = 276.0 + 40.0 / 60.0
_ABHIJIT_END = 280.0 + 53.0 / 60.0 + 20.0 / 3600.0


def _build_grid_lookup() -> tuple[list[dict[str, Any]], dict[tuple[int, int], dict[str, Any]], dict[str, tuple[int, int]]]:
    cells_by_coord: dict[tuple[int, int], dict[str, Any]] = {}
    coord_by_key: dict[str, tuple[int, int]] = {}

    for r, c, en, hi in _OUTER_NAKSHATRAS:
        cells_by_coord[(r, c)] = {"row": r, "col": c, "kind": "nakshatra", "key": en, "en": en, "hi": hi}
        coord_by_key[f"nak:{en}"] = (r, c)
    for r, c, hi, en in _SWARAS:
        cells_by_coord[(r, c)] = {"row": r, "col": c, "kind": "swara", "key": en, "en": en, "hi": hi}
        coord_by_key[f"let:{en}"] = (r, c)
    for r, c, hi, en in _VYANJANAS:
        cells_by_coord[(r, c)] = {"row": r, "col": c, "kind": "vyanjana", "key": en, "en": en, "hi": hi}
        coord_by_key[f"let:{en}"] = (r, c)
    for r, c, en, hi in _RASHIS:
        cells_by_coord[(r, c)] = {"row": r, "col": c, "kind": "rashi", "key": en, "en": en, "hi": hi}
        coord_by_key[f"sign:{en}"] = (r, c)
    for r, c, key, hi, t_nums, v_lords in _TITHI_VARA:
        t_lbl = "/".join(str(x) for x in t_nums) + ("/30" if key == "Purna" else "")
        v_en = "/".join(_VARA_ENGLISH[v][0][:3] for v in v_lords)
        v_hi = "/".join(_VARA_ENGLISH[v][1].replace("वार", "") for v in v_lords)
        cells_by_coord[(r, c)] = {
            "row": r, "col": c, "kind": "tithi_vara", "key": key,
            "en": key, "hi": hi, "sub_en": f"{t_lbl} · {v_en}", "sub_hi": f"{t_lbl} · {v_hi}",
        }
        coord_by_key[f"tv:{key}"] = (r, c)

    grid = [cells_by_coord[(r, c)] for r in range(9) for c in range(9)]
    return grid, cells_by_coord, coord_by_key


_GRID, _CELLS_BY_COORD, _COORD_BY_KEY = _build_grid_lookup()


def lon_to_nak28(lon: float) -> str:
    """Map sidereal longitude [0, 360) to 28-Nakshatra name including Abhijit."""
    L = lon % 360.0
    if _ABHIJIT_START <= L < _ABHIJIT_END:
        return "Abhijit"
    return NAKSHATRAS[int(L / NAKSHATRA_SPAN) % 27]


def _akshara_for_lon(lon: float) -> dict[str, Any]:
    L = lon % 360.0
    if _ABHIJIT_START <= L < _ABHIJIT_END:
        idx = min(3, int(((L - _ABHIJIT_START) / (_ABHIJIT_END - _ABHIJIT_START)) * 4))
        syl_hi, syl_en, cell_key = _ABHIJIT_PADA[idx]
    else:
        pada_idx = int(L / (360.0 / 108.0)) % 108
        syl_hi, syl_en, cell_key = _PADA_SYLLABLES[pada_idx]
    cell = _CELLS_BY_COORD[_COORD_BY_KEY[f"let:{cell_key}"]]
    return {
        "syllable_hi": syl_hi, "syllable_en": syl_en,
        "letter_hi": cell["hi"], "letter_en": cell["en"],
        "cell": [cell["row"], cell["col"]],
    }


def _ray_cells(start_r: int, start_c: int, dr: int, dc: int) -> list[tuple[int, int]]:
    out: list[tuple[int, int]] = []
    r, c = start_r + dr, start_c + dc
    while 0 <= r < 9 and 0 <= c < 9:
        out.append((r, c))
        r += dr
        c += dc
    return out


def vedha_rays(r: int, c: int) -> dict[str, list[tuple[int, int]]]:
    """Return Front (Sammukha), Left (Vama), and Right (Dakshina) Vedha cell paths from outer cell (r, c)."""
    in_dr = 1 if r == 0 else (-1 if r == 8 else 0)
    in_dc = 1 if c == 0 else (-1 if c == 8 else 0)
    return {
        "front": _ray_cells(r, c, in_dr, in_dc),
        "left": _ray_cells(r, c, in_dr - in_dc, in_dc + in_dr),
        "right": _ray_cells(r, c, in_dr + in_dc, in_dc - in_dr),
    }


def _tithi_group(tithi_num_1_30: int) -> tuple[str, str, list[int]]:
    n15 = ((tithi_num_1_30 - 1) % 15) + 1
    for r, c, key, hi, nums, _ in _TITHI_VARA:
        if n15 in nums:
            return key, hi, [r, c]
    return "Purna", "पूर्णा", [4, 4]


def _vara_group(vara_lord: str) -> tuple[str, str, list[int]]:
    for r, c, key, hi, _, lords in _TITHI_VARA:
        if vara_lord in lords:
            return key, hi, [r, c]
    return "Purna", "पूर्णा", [4, 4]


def _is_benefic(planet: str, moon_waxing: bool) -> bool:
    if planet in ("Jupiter", "Venus", "Mercury"):
        return True
    if planet == "Moon":
        return moon_waxing
    return False


def _analyze_snapshot(
    pos: dict[str, dict[str, float]],
    target_coords: dict[str, tuple[int, int]],
) -> dict[str, Any]:
    elong = (pos["Moon"]["lon"] - pos["Sun"]["lon"]) % 360.0
    moon_waxing = elong <= 180.0

    pillars_at: dict[tuple[int, int], list[str]] = {}
    for pname, coord in target_coords.items():
        pillars_at.setdefault(coord, []).append(pname)

    pillar_hits: dict[str, list[dict[str, Any]]] = {k: [] for k in target_coords}
    planet_rows: list[dict[str, Any]] = []

    for p in PLANETS:
        L = pos[p]["lon"] % 360.0
        spd = pos[p]["speed"]
        retro = (spd < 0) or (p in ("Rahu", "Ketu"))
        si = sign_index(L)
        nak28 = lon_to_nak28(L)
        r, c = _COORD_BY_KEY[f"nak:{nak28}"]
        rays = vedha_rays(r, c)
        ben = _is_benefic(p, moon_waxing)

        vedha_out: dict[str, Any] = {}
        planet_hit_pillars: set[str] = set()
        for dir_name in ("left", "front", "right"):
            path = rays[dir_name]
            hits_dir: list[str] = []
            for pr, pc in path:
                for pt in pillars_at.get((pr, pc), []):
                    if pt not in hits_dir:
                        hits_dir.append(pt)
                    planet_hit_pillars.add(pt)
                    pillar_hits[pt].append({
                        "planet": p,
                        "direction": dir_name,
                        "benefic": ben,
                        "retrograde": retro,
                        "nakshatra": nak28,
                    })
            end_cell = _CELLS_BY_COORD[path[-1]] if path else None
            vedha_out[dir_name] = {
                "cells": [[x, y] for x, y in path],
                "end_en": end_cell["en"] if end_cell else None,
                "end_hi": end_cell["hi"] if end_cell else None,
                "end_kind": end_cell["kind"] if end_cell else None,
                "hits": hits_dir,
            }

        occupied_pillars = list(pillars_at.get((r, c), []))
        for pt in occupied_pillars:
            planet_hit_pillars.add(pt)
            pillar_hits[pt].append({
                "planet": p,
                "direction": "occupies",
                "benefic": ben,
                "retrograde": retro,
                "nakshatra": nak28,
            })

        planet_rows.append({
            "planet": p,
            "longitude": round(L, 4),
            "sign": SIGNS[si],
            "degree_in_sign": dms(L % 30.0),
            "nakshatra": nak28,
            "cell": [r, c],
            "retrograde": retro,
            "benefic": ben,
            "vedha": vedha_out,
            "occupies": occupied_pillars,
            "hits_pillars": sorted(planet_hit_pillars),
        })

    pillars_status: dict[str, Any] = {}
    ben_total = 0
    mal_total = 0
    for pname, items in pillar_hits.items():
        b_cnt = sum(1 for x in items if x["benefic"])
        m_cnt = sum(1 for x in items if not x["benefic"])
        ben_total += b_cnt
        mal_total += m_cnt
        status = "clear" if not items else ("benefic" if m_cnt == 0 else ("afflicted" if b_cnt == 0 else "mixed"))
        pillars_status[pname] = {"status": status, "benefic_count": b_cnt, "malefic_count": m_cnt, "vedhas": items}

    overall = "clear" if (ben_total + mal_total) == 0 else (
        "favorable" if mal_total == 0 else ("challenging" if ben_total == 0 else ("favorable" if ben_total > mal_total else ("challenging" if mal_total > ben_total else "mixed")))
    )
    return {
        "planets": planet_rows,
        "pillars": pillars_status,
        "summary": {"benefic_vedhas": ben_total, "malefic_vedhas": mal_total, "overall": overall},
    }


def compute_sarvatobhadra(
    dt_birth: datetime,
    tz: str,
    lat: float,
    lon: float,
    settings: eph.Settings = eph.Settings(),
    at: datetime | None = None,
) -> dict[str, Any]:
    """Compute Sarvatobhadra Chakra grid, 5 native Panchanga targets, and Natal + Transit Vedhas."""
    birth_naive = dt_birth.replace(tzinfo=None)
    at_naive = (at or datetime.now()).replace(tzinfo=None)

    jd_birth = eph.local_to_jd(birth_naive, tz)
    jd_at = eph.local_to_jd(at_naive, tz)

    pos_birth = eph.planet_longitudes(jd_birth, settings)
    pos_at = eph.planet_longitudes(jd_at, settings)

    moon_lon = pos_birth["Moon"]["lon"] % 360.0
    sun_lon = pos_birth["Sun"]["lon"] % 360.0

    janma_nak28 = lon_to_nak28(moon_lon)
    janma_nak27 = _nak27(moon_lon)
    nak_coord = _COORD_BY_KEY[f"nak:{janma_nak28}"]

    janma_rashi = SIGNS[sign_index(moon_lon)]
    rashi_coord = _COORD_BY_KEY[f"sign:{janma_rashi}"]

    ak = _akshara_for_lon(moon_lon)
    ak_coord = (ak["cell"][0], ak["cell"][1])

    tithi_idx = int(((moon_lon - sun_lon) % 360.0) // 12.0)
    tithi_info = _pan.tithi_name(tithi_idx)
    t_grp_en, t_grp_hi, t_coord_l = _tithi_group(tithi_info["number"])
    tithi_coord = (t_coord_l[0], t_coord_l[1])

    hl = _annual.hora_lord(jd_birth, lat, lon, tz)
    vara_lord = hl["vara_lord"]
    v_grp_en, v_grp_hi, v_coord_l = _vara_group(vara_lord)
    vara_coord = (v_coord_l[0], v_coord_l[1])
    vara_en, vara_hi, vara_sans = _VARA_ENGLISH[vara_lord]

    target_coords = {
        "nakshatra": nak_coord,
        "rashi": rashi_coord,
        "akshara": ak_coord,
        "tithi": tithi_coord,
        "vara": vara_coord,
    }

    return {
        "grid": _GRID,
        "native": {
            "nakshatra": {"name": janma_nak28, "nak27": janma_nak27["name"], "pada": janma_nak27["pada"], "cell": list(nak_coord)},
            "rashi": {"sign": janma_rashi, "cell": list(rashi_coord)},
            "akshara": ak,
            "tithi": {**tithi_info, "group_en": t_grp_en, "group_hi": t_grp_hi, "cell": list(tithi_coord)},
            "vara": {"lord": vara_lord, "name_en": vara_en, "name_hi": vara_hi, "sanskrit": vara_sans, "group_en": v_grp_en, "group_hi": v_grp_hi, "cell": list(vara_coord)},
        },
        "as_of": at_naive.isoformat(timespec="seconds"),
        "transit": _analyze_snapshot(pos_at, target_coords),
        "natal": _analyze_snapshot(pos_birth, target_coords),
    }

