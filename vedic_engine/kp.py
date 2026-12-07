"""Krishnamurti Paddhati (KP) Astrology Engine.

Computes:
- KP Ayanamsa & Placidus (Nirayana Bhava Chalit) house cusps
- 249 Sub-Lord & Sub-Sub-Lord chain (Sign / Star / Sub / Sub-Sub)
- House & Planet Significators (Levels A-D + Rahu/Ketu agent rules)
- KP Ruling Planets (RPs) at birth or any moment
- 4-Step Significator (Planet, NL, SL, NL of SL)
- Cuspal Interlink (SUB) & Cuspal Interlink (SUB-SUB)
- Nakshatra Nadi (3-Line Hit Theory) & View 2 matrix
- Aspects on KP Cusps (Western/KP orb aspects + Vedic Drishti)
- My KP Today (KP Dasha MD/AD/PD/Sookshma + RPs + KP Transit on natal cusps)
"""
from __future__ import annotations

from datetime import datetime
from typing import Any

from . import dasha as _dasha, ephemeris as eph
from .chart import dms, nakshatra, sign_index
from .constants import DASHA_ORDER, DASHA_YEARS, NAKSHATRA_SPAN, PLANETS, SIGN_LORDS, SIGNS, SIGNS_SANSKRIT

_WEEKDAY_LORDS = ["Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Sun"]

_CUSPAL_GROUPS: dict[int, tuple[tuple[int, ...], tuple[int, ...]]] = {
    1: ((1, 5, 9, 11), (6, 8, 12)),
    2: ((2, 6, 10, 11), (5, 8, 12)),
    3: ((3, 9, 11), (2, 8, 12)),
    4: ((4, 11, 12), (3, 8)),
    5: ((2, 5, 9, 11), (4, 8, 12)),
    6: ((1, 6, 10, 11), (5, 8, 12)),
    7: ((2, 7, 11), (1, 6, 10, 12)),
    8: ((8, 11), (7, 12)),
    9: ((5, 9, 11), (6, 8, 12)),
    10: ((2, 6, 10, 11), (5, 8, 9, 12)),
    11: ((1, 2, 6, 10, 11), (5, 8, 12)),
    12: ((3, 9, 12), (1, 6, 11)),
}

_ORB_ASPECTS: tuple[tuple[float, str, float, str], ...] = (
    (0.0, "Conjunction", 5.0, "neutral"),
    (60.0, "Sextile", 4.0, "favorable"),
    (90.0, "Square", 5.0, "challenging"),
    (120.0, "Trine", 5.0, "favorable"),
    (180.0, "Opposition", 5.0, "challenging"),
)


def kp_settings(settings: eph.Settings = eph.Settings()) -> eph.Settings:
    """Return Settings locked to Krishnamurti Ayanamsa while preserving node/year_days."""
    return eph.Settings(ayanamsa="krishnamurti", node=settings.node, year_days=settings.year_days)


def _subdiv_lord(start_lord: str, frac: float) -> tuple[str, float]:
    """Pick Vimshottari sub-lord inside `[0, 1)` starting from `start_lord` and remaining fraction."""
    idx = DASHA_ORDER.index(start_lord)
    seq = DASHA_ORDER[idx:] + DASHA_ORDER[:idx]
    f = min(max(frac, 0.0), 1.0 - 1e-12)
    acc = 0.0
    for lord in seq:
        span = DASHA_YEARS[lord] / 120.0
        if f < acc + span - 1e-14:
            return lord, (f - acc) / span
        acc += span
    last = seq[-1]
    return last, 1.0 - 1e-9


def kp_lords(lon: float) -> dict[str, Any]:
    """Return full KP lord chain (Sign, Star, Sub, Sub-Sub) for a sidereal longitude."""
    L = lon % 360.0
    s = sign_index(L)
    nak = nakshatra(L)
    star_lord = nak["lord"]
    nak_frac = (L % NAKSHATRA_SPAN) / NAKSHATRA_SPAN
    sub_lord, sub_frac = _subdiv_lord(star_lord, nak_frac)
    sub_sub_lord, _ = _subdiv_lord(sub_lord, sub_frac)
    return {
        "longitude": round(L, 6),
        "sign": SIGNS[s],
        "sign_sanskrit": SIGNS_SANSKRIT[s],
        "sign_index": s + 1,
        "degree_in_sign": dms(L % 30.0),
        "nakshatra": nak["name"],
        "nakshatra_index": nak["index"],
        "pada": nak["pada"],
        "sign_lord": SIGN_LORDS[s],
        "star_lord": star_lord,
        "sub_lord": sub_lord,
        "sub_sub_lord": sub_sub_lord,
    }


def house_of_lon(lon: float, cusps: list[float]) -> int:
    """Locate a longitude inside Placidus house cusps `cusps[0..11]` -> house `1..12`."""
    L = lon % 360.0
    for i in range(12):
        c0 = cusps[i]
        c1 = cusps[(i + 1) % 12]
        span = (c1 - c0) % 360.0
        off = (L - c0) % 360.0
        if span > 0 and off < span:
            return i + 1
    return 1


def _vedic_aspects_house(planet: str, from_house: int, to_house: int) -> bool:
    diff = (to_house - from_house) % 12 + 1
    if diff == 7:
        return True
    if planet == "Mars" and diff in (4, 8):
        return True
    if planet == "Jupiter" and diff in (5, 9):
        return True
    if planet == "Saturn" and diff in (3, 10):
        return True
    return False


def _ordered_unique(seq: list[Any]) -> list[Any]:
    seen = set()
    out = []
    for item in seq:
        if item not in seen:
            seen.add(item)
            out.append(item)
    return out


def ruling_planets(dt_local: datetime, tz: str, lat: float, lon: float,
                   settings: eph.Settings = eph.Settings()) -> dict[str, Any]:
    """Compute KP Ruling Planets (Day, Moon RL/NL/SL, Asc RL/NL/SL) for `dt_local`."""
    ks = kp_settings(settings)
    jd = eph.local_to_jd(dt_local, tz)
    midnight = eph.local_to_jd(datetime.combine(dt_local.date(), datetime.min.time()), tz)
    rise, _ = eph.sunrise_sunset(midnight, lat, lon)
    wd = dt_local.weekday()
    if rise and jd < rise:
        wd = (wd - 1) % 7
    day_lord = _WEEKDAY_LORDS[wd]

    cusps, asc_lon = eph.placidus_cusps(jd, lat, lon, ks)
    pos = eph.planet_longitudes(jd, ks)
    moon_lon = pos["Moon"]["lon"]
    asc_k = kp_lords(asc_lon)
    moon_k = kp_lords(moon_lon)
    retro = {
        p: (pos[p]["speed"] < 0 if p not in ("Rahu", "Ketu") else True)
        for p in PLANETS
    }

    rp_slots = [
        ("day_lord", day_lord),
        ("moon_sign_lord", moon_k["sign_lord"]),
        ("moon_star_lord", moon_k["star_lord"]),
        ("moon_sub_lord", moon_k["sub_lord"]),
        ("asc_sign_lord", asc_k["sign_lord"]),
        ("asc_star_lord", asc_k["star_lord"]),
        ("asc_sub_lord", asc_k["sub_lord"]),
    ]
    counts: dict[str, int] = {}
    for _, p in rp_slots:
        counts[p] = counts.get(p, 0) + 1
    priority = _ordered_unique([
        asc_k["sub_lord"], asc_k["star_lord"], asc_k["sign_lord"],
        moon_k["sub_lord"], moon_k["star_lord"], moon_k["sign_lord"],
        day_lord,
    ])
    return {
        "at": dt_local.isoformat(timespec="minutes"),
        "day_lord": day_lord,
        "ascendant": asc_k,
        "moon": moon_k,
        "lagna_house_1": round(cusps[0], 6),
        "ruling_planets": [
            {"planet": p, "weight": counts[p], "retrograde": retro[p]}
            for p in priority
        ],
        "retrograde_rps": [p for p in priority if retro[p] and p not in ("Rahu", "Ketu")],
        "strong_rps": [p for p in priority if counts[p] >= 2],
    }


def _evaluate_interlink(cusp_house: int, houses: list[int]) -> str:
    fav, chal = _CUSPAL_GROUPS[cusp_house]
    hs = set(houses)
    f_hits = len(hs.intersection(fav))
    c_hits = len(hs.intersection(chal))
    if f_hits > 0 and c_hits == 0:
        return "favorable"
    if f_hits > c_hits and cusp_house in hs:
        return "favorable"
    if c_hits > f_hits:
        return "challenging"
    return "mixed"


def _chart_snapshot(jd: float, lat: float, lon: float, ks: eph.Settings) -> dict[str, Any]:
    """Compute KP Placidus cusps, Ascendant, and 9 planet placements for Julian Day `jd`."""
    cusps_lon, asc_lon = eph.placidus_cusps(jd, lat, lon, ks)
    pos = eph.planet_longitudes(jd, ks)

    cusps_list: list[dict[str, Any]] = []
    for h_idx in range(12):
        k = kp_lords(cusps_lon[h_idx])
        cusps_list.append({"house": h_idx + 1, **k, "planets": []})

    planets_map: dict[str, dict[str, Any]] = {}
    for p in PLANETS:
        info = pos[p]
        k = kp_lords(info["lon"])
        h = house_of_lon(info["lon"], cusps_lon)
        cusps_list[h - 1]["planets"].append(p)
        retro = info["speed"] < 0 if p not in ("Rahu", "Ketu") else True
        owned = [c["house"] for c in cusps_list if c["sign_lord"] == p]
        planets_map[p] = {
            "planet": p,
            "house": h,
            "owned_houses": owned,
            "retrograde": retro,
            "speed": round(info["speed"], 5),
            **k,
        }

    return {
        "cusps_lon": cusps_lon,
        "ascendant": {**kp_lords(asc_lon)},
        "cusps": cusps_list,
        "planets_map": planets_map,
    }


def _build_base_chart_kp(dt_birth: datetime, tz: str, lat: float, lon: float,
                         settings: eph.Settings = eph.Settings()) -> dict[str, Any]:
    """Build core KP planets, Placidus cusps, significators, 4-step, interlinks, nadi, and cusp aspects."""
    ks = kp_settings(settings)
    jd = eph.local_to_jd(dt_birth, tz)
    aya_val = eph.ayanamsa(jd, ks)
    snap = _chart_snapshot(jd, lat, lon, ks)
    cusps_lon = snap["cusps_lon"]
    cusps_list = snap["cusps"]
    planets_map = snap["planets_map"]

    starred_lords = {planets_map[p]["star_lord"] for p in PLANETS}
    for p in PLANETS:
        planets_map[p]["untenanted"] = p not in starred_lords

    node_agents: dict[str, dict[str, Any]] = {}
    for node in ("Rahu", "Ketu"):
        np = planets_map[node]
        nh = np["house"]
        nlon = np["longitude"]
        conjunct = [
            o for o in PLANETS
            if o not in ("Rahu", "Ketu")
            and (planets_map[o]["house"] == nh or abs((planets_map[o]["longitude"] - nlon + 180) % 360 - 180) <= 6.0)
        ]
        aspected = [
            o for o in PLANETS
            if o not in ("Rahu", "Ketu") and _vedic_aspects_house(o, planets_map[o]["house"], nh)
        ]
        agents = _ordered_unique([*conjunct, *aspected, np["sign_lord"], np["star_lord"]])
        rep_houses: list[int] = [nh, *np["owned_houses"]]
        for ag in agents:
            rep_houses.append(planets_map[ag]["house"])
            rep_houses.extend(planets_map[ag]["owned_houses"])
        node_agents[node] = {
            "sign_lord": np["sign_lord"],
            "star_lord": np["star_lord"],
            "conjunct": conjunct,
            "aspected_by": aspected,
            "represented_planets": agents,
            "represented_houses": sorted(set(rep_houses)),
        }

    def own_occ(p: str) -> list[int]:
        if p in node_agents:
            return node_agents[p]["represented_houses"]
        return sorted({planets_map[p]["house"], *planets_map[p]["owned_houses"]})

    def direct_occ_own(p: str) -> list[int]:
        return sorted({planets_map[p]["house"], *planets_map[p]["owned_houses"]})

    house_significators: list[dict[str, Any]] = []
    planet_houses_grade: dict[str, list[int]] = {p: [] for p in PLANETS}
    for c in cusps_list:
        h = c["house"]
        occ = list(c["planets"])
        owner = c["sign_lord"]
        lvl1 = [p for p in PLANETS if planets_map[p]["star_lord"] in occ]
        lvl2 = list(occ)
        lvl3 = [p for p in PLANETS if planets_map[p]["star_lord"] == owner]
        lvl4 = [owner]
        combined = _ordered_unique([*lvl1, *lvl2, *lvl3, *lvl4])
        for p in combined:
            planet_houses_grade[p].append(h)
        house_significators.append({
            "house": h,
            "sign": c["sign"],
            "owner": owner,
            "level_a": lvl1,
            "level_b": lvl2,
            "level_c": lvl3,
            "level_d": lvl4,
            "significators": combined,
        })

    planet_significators = [
        {
            "planet": p,
            "house": planets_map[p]["house"],
            "owned_houses": planets_map[p]["owned_houses"],
            "star_lord": planets_map[p]["star_lord"],
            "sub_lord": planets_map[p]["sub_lord"],
            "star_lord_houses": own_occ(planets_map[p]["star_lord"]),
            "own_houses": own_occ(p),
            "signified_houses": sorted(set(planet_houses_grade[p])),
            "untenanted": planets_map[p]["untenanted"],
        }
        for p in PLANETS
    ]

    four_step: list[dict[str, Any]] = []
    for p in PLANETS:
        pl = planets_map[p]
        nl = pl["star_lord"]
        sl = pl["sub_lord"]
        sl_nl = planets_map[sl]["star_lord"]
        s1 = direct_occ_own(p) if p not in node_agents else own_occ(p)
        s2 = own_occ(nl)
        s3 = own_occ(sl)
        s4 = own_occ(sl_nl)
        four_step.append({
            "planet": p,
            "untenanted": pl["untenanted"],
            "step_1": {"lord": p, "occupied": [pl["house"]], "owned": pl["owned_houses"], "houses": s1},
            "step_2": {"lord": nl, "occupied": [planets_map[nl]["house"]], "owned": planets_map[nl]["owned_houses"], "houses": s2},
            "step_3": {"lord": sl, "occupied": [planets_map[sl]["house"]], "owned": planets_map[sl]["owned_houses"], "houses": s3},
            "step_4": {"lord": sl_nl, "occupied": [planets_map[sl_nl]["house"]], "owned": planets_map[sl_nl]["owned_houses"], "houses": s4},
            "all_houses": sorted({*s1, *s2, *s3, *s4}),
        })

    interlink_sub: list[dict[str, Any]] = []
    interlink_sub_sub: list[dict[str, Any]] = []
    for c in cusps_list:
        h = c["house"]
        csl = c["sub_lord"]
        csl_nl = planets_map[csl]["star_lord"]
        csl_sl = planets_map[csl]["sub_lord"]
        cssl = c["sub_sub_lord"]
        cssl_nl = planets_map[cssl]["star_lord"]

        inv_houses = sorted({*own_occ(csl), *own_occ(csl_nl)})
        commit_houses = sorted({*own_occ(csl_sl), *own_occ(planets_map[csl_sl]["star_lord"])})
        sub_all = sorted({*inv_houses, *commit_houses})

        interlink_sub.append({
            "house": h,
            "sign": c["sign"],
            "sign_lord": c["sign_lord"],
            "star_lord": c["star_lord"],
            "sub_lord": csl,
            "sub_star_lord": csl_nl,
            "involvement": inv_houses,
            "sub_sub_lord": csl_sl,
            "commitment": commit_houses,
            "combined": sub_all,
            "verdict": _evaluate_interlink(h, sub_all),
        })

        cssl_houses = own_occ(cssl)
        cssl_nl_houses = own_occ(cssl_nl)
        ss_final = sorted({*sub_all, *cssl_houses, *cssl_nl_houses})
        interlink_sub_sub.append({
            "house": h,
            "sign_lord": c["sign_lord"],
            "star_lord": c["star_lord"],
            "sub_lord": csl,
            "sub_sub_lord": cssl,
            "cssl_star_lord": cssl_nl,
            "sub_houses": own_occ(csl),
            "sub_sub_houses": cssl_houses,
            "cssl_star_houses": cssl_nl_houses,
            "final_houses": ss_final,
            "verdict": _evaluate_interlink(h, ss_final),
        })

    nadi_rows: list[dict[str, Any]] = []
    for fs in four_step:
        p = fs["planet"]
        pl_hs = fs["step_1"]["houses"]
        nl_hs = fs["step_2"]["houses"]
        sl_hs = fs["step_3"]["houses"]
        comb = sorted({*pl_hs, *nl_hs, *sl_hs})
        nadi_rows.append({
            "planet": p,
            "untenanted": fs["untenanted"],
            "retrograde": planets_map[p]["retrograde"],
            "line_pl": {"lord": p, "houses": pl_hs},
            "line_nl": {"lord": fs["step_2"]["lord"], "houses": nl_hs},
            "line_sl": {"lord": fs["step_3"]["lord"], "houses": sl_hs},
            "combined": comb,
            "strong_houses": sorted({*pl_hs, *nl_hs}),
            "supporting_houses": sorted(set(sl_hs) | set(fs["step_4"]["houses"])),
        })

    nadi_view2_houses = [
        {
            "house": h,
            "cusp_sub_lord": cusps_list[h - 1]["sub_lord"],
            "strong_planets": [r["planet"] for r in nadi_rows if h in r["strong_houses"]],
            "sub_level_planets": [r["planet"] for r in nadi_rows if h not in r["strong_houses"] and h in r["combined"]],
            "all_planets": [r["planet"] for r in nadi_rows if h in r["combined"]],
        }
        for h in range(1, 13)
    ]

    aspects_by_cusp: list[dict[str, Any]] = []
    aspect_hits: list[dict[str, Any]] = []
    for c in cusps_list:
        h = c["house"]
        clon = c["longitude"]
        orb_hits = []
        vedic_hits = []
        for p in PLANETS:
            pl = planets_map[p]
            sep = abs((pl["longitude"] - clon + 180.0) % 360.0 - 180.0)
            for target_deg, asp_name, max_orb, nature in _ORB_ASPECTS:
                orb = abs(sep - target_deg)
                if orb <= max_orb:
                    hit = {
                        "cusp": h,
                        "cusp_sign": c["sign"],
                        "planet": p,
                        "planet_house": pl["house"],
                        "aspect": asp_name,
                        "angle": int(target_deg),
                        "orb_deg": round(orb, 3),
                        "orb_dms": dms(orb),
                        "nature": nature,
                    }
                    orb_hits.append(hit)
                    aspect_hits.append(hit)
            if p not in ("Rahu", "Ketu") and _vedic_aspects_house(p, pl["house"], h):
                diff_h = (h - pl["house"]) % 12 + 1
                vedic_hits.append({"planet": p, "from_house": pl["house"], "aspect_house": diff_h})
        orb_hits.sort(key=lambda x: x["orb_deg"])
        aspects_by_cusp.append({
            "house": h,
            "sign": c["sign"],
            "degree": c["degree_in_sign"],
            "sub_lord": c["sub_lord"],
            "orb_aspects": orb_hits,
            "vedic_drishti": vedic_hits,
        })
    aspect_hits.sort(key=lambda x: (x["cusp"], x["orb_deg"]))

    return {
        "ayanamsa": {"name": "krishnamurti", "value": round(aya_val, 6), "dms": dms(aya_val)},
        "ascendant": snap["ascendant"],
        "cusps": cusps_list,
        "planets": [planets_map[p] for p in PLANETS],
        "planets_map": planets_map,
        "cusps_lon": cusps_lon,
        "node_agents": node_agents,
        "house_significators": house_significators,
        "planet_significators": planet_significators,
        "four_step": four_step,
        "cuspal_interlink_sub": interlink_sub,
        "cuspal_interlink_sub_sub": interlink_sub_sub,
        "nadi": {"view1": nadi_rows, "view2_houses": nadi_view2_houses},
        "cusp_aspects": {"by_cusp": aspects_by_cusp, "hits": aspect_hits},
    }


def kp_today(dt_birth: datetime, tz: str, lat: float, lon: float,
             settings: eph.Settings = eph.Settings(), at: datetime | None = None,
             _base: dict[str, Any] | None = None) -> dict[str, Any]:
    """My KP Today: running KP Vimshottari (MD/AD/PD/Sookshma), RPs, and KP Transits."""
    base = _base or _build_base_chart_kp(dt_birth, tz, lat, lon, settings)
    ks = kp_settings(settings)
    now = (at or datetime.now()).replace(tzinfo=None)

    d3 = _dasha.vimshottari(dt_birth, tz, ks, levels=3, at=now)
    sookshma = None
    cur_lords = list(d3["current"])
    if len(cur_lords) == 3:
        jd_at = eph.local_to_jd(now, tz)
        for m in d3["mahadashas"]:
            if m["lord"] != cur_lords[0]:
                continue
            for ad in m.get("sub", []):
                if ad["lord"] != cur_lords[1]:
                    continue
                for pd in ad.get("sub", []):
                    pd_s = eph.local_to_jd(datetime.fromisoformat(pd["start"]), tz)
                    pd_e = eph.local_to_jd(datetime.fromisoformat(pd["end"]), tz)
                    if pd_s <= jd_at < pd_e:
                        sook_list = _dasha._periods(
                            pd_s, pd["lord"], (pd_e - pd_s) / ks.year_days, ks.year_days, 3, 4, tz,
                        )
                        for sk in sook_list:
                            if sk["_s"] <= jd_at < sk["_e"]:
                                sookshma = sk["lord"]
                                break
                        break

    fs_by_p = {r["planet"]: r["all_houses"] for r in base["four_step"]}
    rps = ruling_planets(now, tz, lat, lon, ks)
    rp_set = {r["planet"] for r in rps["ruling_planets"]}

    jd_now = eph.local_to_jd(now, tz)
    today_snap = _chart_snapshot(jd_now, lat, lon, ks)
    cusps_lon = base["cusps_lon"]
    dasha_set = set(cur_lords + ([sookshma] if sookshma else []))
    _lord_keys = (
        "sign", "sign_index", "degree_in_sign", "longitude",
        "nakshatra", "pada", "sign_lord", "star_lord", "sub_lord", "sub_sub_lord",
    )
    transits = []
    for p in PLANETS:
        pl_t = today_snap["planets_map"][p]
        natal_house = house_of_lon(pl_t["longitude"], cusps_lon)
        transits.append({
            "planet": p,
            "retrograde": pl_t["retrograde"],
            "natal_house": natal_house,
            "today_house": pl_t["house"],
            **{k_name: pl_t[k_name] for k_name in _lord_keys},
            "nl_in_rp": pl_t["star_lord"] in rp_set,
            "sl_in_rp": pl_t["sub_lord"] in rp_set,
            "dasha_sync": pl_t["star_lord"] in dasha_set or pl_t["sub_lord"] in dasha_set,
        })

    dasha_houses = sorted({h for p in dasha_set for h in fs_by_p.get(p, [])})
    matched_rps = [p for p in dasha_set if p in rp_set]
    moon_tr = next(t for t in transits if t["planet"] == "Moon")
    today_focus_houses = sorted({
        moon_tr["natal_house"],
        *fs_by_p.get(moon_tr["star_lord"], [])[:3],
        *(fs_by_p.get(cur_lords[1], []) if len(cur_lords) > 1 else ()),
    })

    return {
        "at": now.isoformat(timespec="minutes"),
        "ascendant": today_snap["ascendant"],
        "cusps": today_snap["cusps"],
        "dasha": {
            "current": cur_lords,
            "sookshma": sookshma,
            "lords_detail": [
                {"level": lbl, "planet": pl, "houses": fs_by_p.get(pl, [])}
                for lbl, pl in zip(("Mahadasha", "Antardasha", "Pratyantardasha", "Sookshma"),
                                   cur_lords + ([sookshma] if sookshma else []))
            ],
            "active_houses": dasha_houses,
        },
        "ruling_planets": rps,
        "transits": transits,
        "summary": {
            "dasha_rp_matches": matched_rps,
            "moon_transit": {
                "natal_house": moon_tr["natal_house"],
                "sign": moon_tr["sign"],
                "nakshatra": moon_tr["nakshatra"],
                "star_lord": moon_tr["star_lord"],
                "sub_lord": moon_tr["sub_lord"],
            },
            "focus_houses": today_focus_houses,
        },
    }


def report(dt_birth: datetime, tz: str, lat: float, lon: float,
           settings: eph.Settings = eph.Settings(), at: datetime | None = None) -> dict[str, Any]:
    """Full KP System report containing all natal KP tables, interlinks, aspects, RPs, and My KP Today."""
    base = _build_base_chart_kp(dt_birth, tz, lat, lon, settings)
    today = kp_today(dt_birth, tz, lat, lon, settings, at=at, _base=base)
    return {
        "ayanamsa": base["ayanamsa"],
        "ascendant": base["ascendant"],
        "cusps": base["cusps"],
        "planets": base["planets"],
        "node_agents": base["node_agents"],
        "house_significators": base["house_significators"],
        "planet_significators": base["planet_significators"],
        "ruling_planets": today["ruling_planets"],
        "four_step": base["four_step"],
        "cuspal_interlink_sub": base["cuspal_interlink_sub"],
        "cuspal_interlink_sub_sub": base["cuspal_interlink_sub_sub"],
        "nadi": base["nadi"],
        "cusp_aspects": base["cusp_aspects"],
        "today": today,
    }
