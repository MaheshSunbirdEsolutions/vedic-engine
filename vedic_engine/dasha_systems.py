"""Additional Dasha systems:
1. Char Dasha (Jaimini) - K.N. Rao style sign-based dasha with Antardashas
2. Yogini Dasha (36-year cycle)
3. Lal Kitab Dasha (35-year planetary Maha cycle x 3 = 105 years with Antardashas)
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


# ---------------- 3. Lal Kitab Dasha (35-Year Cycle with Antardashas) ----------------

# Standard 35-year Lal Kitab Maha Dasha cycle: Shani(6), Rahu(6), Ketu(3), Guru(6), Surya(2), Chandra(1), Shukra(3), Mangal(6), Budh(2)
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
_LK_PLANETS = [p for p, _ in _LK_CYCLE_35]
_LK_YEARS = dict(_LK_CYCLE_35)


def _lk_sub(start_jd: float, lord: str, total_years: float, year_days: float,
            natal_h: dict[str, int], annual_h: dict[str, int], tz: str,
            at_jd: float | None) -> tuple[list[dict[str, Any]], str | None]:
    """Subdivide a Lal Kitab Mahadasha proportionally across the 9-planet 35-year cycle."""
    idx = _LK_PLANETS.index(lord)
    seq = _LK_PLANETS[idx:] + _LK_PLANETS[:idx]
    out: list[dict[str, Any]] = []
    t = start_jd
    current_ad: str | None = None
    for sub_lord in seq:
        yrs = total_years * (_LK_YEARS[sub_lord] / 35.0)
        end = t + yrs * year_days
        is_cur = at_jd is not None and (t <= at_jd < end)
        if is_cur:
            current_ad = sub_lord
        out.append({
            "lord": sub_lord,
            "years": round(yrs, 3),
            "natal_house": natal_h.get(sub_lord),
            "annual_house": annual_h.get(sub_lord),
            "start": eph.jd_to_datetime(t, tz).isoformat(),
            "end": eph.jd_to_datetime(end, tz).isoformat(),
            "current": is_cur,
        })
        t = end
    return out, current_ad


def lal_kitab_dasha(chart: dict, dt_birth: datetime, tz: str,
                    settings: eph.Settings = eph.Settings(),
                    levels: int = 2, at: datetime | None = None) -> dict[str, Any]:
    """Full 105-year Lal Kitab Dasha (3 x 35-year cycles) with proportional Antardashas."""
    now = (at or datetime.now()).replace(tzinfo=None)
    age = max(1, min(120, _annual.age_running(dt_birth, now)))
    vp = _annual.lal_kitab_varshphal(chart, age)
    natal_h = vp["natal_houses"]
    annual_h = vp["annual_houses"]

    birth_jd = eph.local_to_jd(dt_birth, tz)
    at_jd = eph.local_to_jd(now, tz) if at is not None else eph.local_to_jd(datetime.now(), tz)
    yd = settings.year_days

    mahadashas: list[dict[str, Any]] = []
    t = birth_jd
    age_acc = 0
    current: list[str] = []
    current_cycle: int | None = None

    for cyc in range(1, 4):
        for p, dur in _LK_CYCLE_35:
            end = t + dur * yd
            is_cur = t <= at_jd < end
            md: dict[str, Any] = {
                "lord": p,
                "years": dur,
                "cycle": cyc,
                "age_from": age_acc,
                "age_to": age_acc + dur,
                "natal_house": natal_h[p],
                "annual_house": annual_h[p],
                "pakka_ghar": natal_h[p] in _lk.PAKKA_GHAR.get(p, []),
                "start": eph.jd_to_datetime(t, tz).isoformat(),
                "end": eph.jd_to_datetime(end, tz).isoformat(),
                "current": is_cur,
            }
            if levels > 1:
                subs, cur_ad = _lk_sub(t, p, float(dur), yd, natal_h, annual_h, tz, at_jd if is_cur else None)
                md["sub"] = subs
                if is_cur:
                    current = [p, cur_ad] if cur_ad else [p]
                    current_cycle = cyc
            elif is_cur:
                current = [p]
                current_cycle = cyc
            mahadashas.append(md)
            t = end
            age_acc += dur

    return {
        "system": "Lal Kitab Dasha",
        "cycle_years": 35,
        "age": age,
        "current_cycle": current_cycle,
        "current": current,
        "mahadashas": mahadashas,
    }
