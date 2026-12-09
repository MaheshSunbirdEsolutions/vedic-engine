"""HTTP API.  Run:  uvicorn vedic_engine.api:app --reload"""
from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from datetime import date, datetime, time
import html as _html
import math
import os
import pathlib
import sys
import time
from typing import Literal

import geonamescache
import httpx as _httpx
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import auth, doshas, emailer as _email, ephemeris as _eph, i18n, kp as _kp, matching, predictions as _pred, nakshatra as _nak, placements as _pl, remedies as _rem, subscriptions as _subs, tantra as _tantra, temples as _tmp
from .chart import build_chart, dms as _dms, sign_index as _sign_index
from .constants import SIGN_LORDS as _SIGN_LORDS, SIGNS as _SIGNS
from .dasha import vimshottari
from .ephemeris import Settings
from .panchang import panchang
from .rules import facts_from_chart, interpret

LangCode = Literal["en", "hi"]
DailyLangCode = Literal["en", "hi", "hinglish", "henglish"]


async def _subscription_scheduler_loop() -> None:
    while True:
        try:
            await asyncio.to_thread(_subs.process_due_subscriptions)
        except Exception:  # noqa: BLE001
            pass
        await asyncio.sleep(30)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    task: asyncio.Task | None = None
    if not os.environ.get("VERCEL") and "pytest" not in sys.modules:
        task = asyncio.create_task(_subscription_scheduler_loop())
    try:
        yield
    finally:
        if task is not None:
            task.cancel()
            try:
                await task
            except asyncio.CancelledError:
                pass


app = FastAPI(title="Vedic Engine", version="1.1.0", lifespan=lifespan)

from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
import os as _os  # noqa: E402
app.add_middleware(CORSMiddleware, allow_origins=_os.environ.get("JYOTISH_CORS", "http://localhost:3000,http://127.0.0.1:3000").split(","),
                   allow_methods=["*"], allow_headers=["*"])


class SettingsIn(BaseModel):
    ayanamsa: Literal["lahiri", "raman", "krishnamurti", "true_chitra"] = "lahiri"
    node: Literal["mean", "true"] = "mean"
    year_days: float = 365.25

    def to(self) -> Settings:
        return Settings(**self.model_dump())


class BirthIn(BaseModel):
    datetime_local: datetime = Field(..., examples=["1990-05-14T06:30:00"])
    tz: str = Field(..., examples=["Asia/Kolkata"])
    lat: float
    lon: float
    settings: SettingsIn = SettingsIn()


@app.post("/chart")
def chart(b: BirthIn):
    from . import chart_details as _cd
    s = b.settings.to()
    c = build_chart(b.datetime_local.replace(tzinfo=None), b.tz, b.lat, b.lon, s)
    c["doshas"] = {"manglik": doshas.manglik(c), "kaal_sarp": doshas.kaal_sarp(c)}

    moon_idx = c["planets"]["Moon"]["sign_index"]
    madhya, sandhi = _eph.sripati_cusps(c["julian_day_ut"], b.lat, b.lon, s)
    chalit_houses: dict[str, int] = {}
    shifted = []
    for pname, pdata in c["planets"].items():
        ch_h = _kp.house_of_lon(pdata["longitude"], sandhi)
        pdata["chandra_house"] = (pdata["sign_index"] - moon_idx) % 12 + 1
        pdata["chalit_house"] = ch_h
        chalit_houses[pname] = ch_h
        if ch_h != pdata["house"]:
            shifted.append({"planet": pname, "rashi_house": pdata["house"], "chalit_house": ch_h})

    cusp_rows = []
    for i in range(12):
        ms = _sign_index(madhya[i])
        ss = _sign_index(sandhi[i])
        cusp_rows.append({
            "house": i + 1,
            "madhya_sign": _SIGNS[ms],
            "madhya_deg": _dms(madhya[i] % 30.0),
            "madhya_lon": round(madhya[i], 4),
            "sandhi_sign": _SIGNS[ss],
            "sandhi_deg": _dms(sandhi[i] % 30.0),
            "lord": _SIGN_LORDS[ms],
            "planets": [p for p, h in chalit_houses.items() if h == i + 1],
        })
    c["chalit"] = {"system": "Sripati Bhava", "houses": chalit_houses, "shifted": shifted, "cusps": cusp_rows}
    c["ashtakavarga"] = _av.from_chart(c)
    c["bhav_madhya_aspects"] = _cd.aspect_on_bhav_madhya(c, madhya)
    c["friendship"] = _cd.friendship_table(c)
    from . import jaimini as _jai, shadbala as _sb
    c["jaimini"] = _jai.summary(c)
    c["bala"] = _sb.compute_shadbala(c, b.datetime_local.replace(tzinfo=None), b.tz, b.lat, b.lon, madhya, s)
    return c


class DashaIn(BirthIn):
    levels: int = Field(3, ge=1, le=4)
    at: datetime | None = None


@app.post("/dasha")
def dasha(b: DashaIn):
    at = (b.at or datetime.now()).replace(tzinfo=None)
    return vimshottari(b.datetime_local.replace(tzinfo=None), b.tz, b.settings.to(), b.levels, at)


class DashaSystemsIn(BirthIn):
    lang: LangCode = "en"
    at: datetime | None = None


@app.post("/chart/details")
def chart_details(b: DashaSystemsIn):
    """Extended Chart Tab sections: Western System, Transit Today, Char & Yogini Dasha, Lal Kitab Chart & Houses, KP Cusp & Bala."""
    from . import annual as _annual, chart_details as _cd, dasha_systems as _ds, kp as _kp, lalkitab as _lk, shadbala as _sb
    s = b.settings.to()
    birth = b.datetime_local.replace(tzinfo=None)
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = build_chart(birth, b.tz, b.lat, b.lon, s)
    madhya, _ = _eph.sripati_cusps(c["julian_day_ut"], b.lat, b.lon, s)
    av = _av.from_chart(c)
    lk_age = max(1, min(120, _annual.age_running(birth, now)))
    lk_rep = _lk.report(c, lk_age, b.lang)
    return {
        "western": _cd.western_system(birth, b.tz, b.lat, b.lon, s),
        "upagraha": _cd.upagraha_chart(c, birth, b.tz, b.lat, b.lon, s),
        "transit_today": _cd.transit_today(c, b.tz, s, at=now, bav=av["bav"]),
        "chara": _ds.chara_dasha(c, birth, b.tz, s, at=now),
        "yogini": _ds.yogini_dasha(birth, b.tz, s, levels=3, at=now),
        "lalkitab": {**lk_rep, "age": lk_age, "pakka_ghar_map": _lk.PAKKA_GHAR},
        "kp_cusp_aspects": _kp._build_base_chart_kp(birth, b.tz, b.lat, b.lon, s)["cusp_aspects"],
        "bala": _sb.compute_shadbala(c, birth, b.tz, b.lat, b.lon, madhya, s),
    }


@app.post("/dasha/systems")
def dasha_systems(b: DashaSystemsIn):
    """Additional Dasha systems: Char Dasha (Jaimini), Yogini Dasha, and Lal Kitab Dasha."""
    from . import dasha_systems as _ds
    s = b.settings.to()
    birth = b.datetime_local.replace(tzinfo=None)
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = build_chart(birth, b.tz, b.lat, b.lon, s)
    return {
        "chara": _ds.chara_dasha(c, birth, b.tz, s, at=now),
        "yogini": _ds.yogini_dasha(birth, b.tz, s, levels=3, at=now),
        "lal_kitab": _ds.lal_kitab_dasha(c, birth, b.tz, s, levels=2, at=now),
    }


@app.post("/sade-sati")
def sade_sati(b: BirthIn):
    s = b.settings.to()
    c = build_chart(b.datetime_local.replace(tzinfo=None), b.tz, b.lat, b.lon, s)
    moon_sign = c["planets"]["Moon"]["sign_index"] - 1
    return {
        "moon_sign": c["planets"]["Moon"]["sign"],
        "now": doshas.sade_sati_status(moon_sign, datetime.now(), b.tz, s),
        "periods": doshas.sade_sati_periods(b.datetime_local.replace(tzinfo=None), b.tz, moon_sign, 100, s),
    }


class PanchangIn(BaseModel):
    day: date
    tz: str
    lat: float
    lon: float
    settings: SettingsIn = SettingsIn()


@app.post("/panchang")
def panchang_ep(p: PanchangIn):
    return panchang(p.day, p.tz, p.lat, p.lon, p.settings.to())


class MatchIn(BaseModel):
    groom: BirthIn
    bride: BirthIn


@app.post("/match")
def match(m: MatchIn):
    g = build_chart(m.groom.datetime_local.replace(tzinfo=None), m.groom.tz, m.groom.lat, m.groom.lon, m.groom.settings.to())
    b = build_chart(m.bride.datetime_local.replace(tzinfo=None), m.bride.tz, m.bride.lat, m.bride.lon, m.bride.settings.to())
    res = matching.ashtakoota(g["planets"]["Moon"]["longitude"], b["planets"]["Moon"]["longitude"])
    res["manglik"] = doshas.manglik_compatibility(g, b)
    return res


class InterpretIn(BirthIn):
    include_draft: bool = True  # set False in production: only Jyotishi-reviewed rules
    lang: LangCode = "en"


@app.post("/interpret")
def interpret_ep(b: InterpretIn):
    c = chart(b)
    hits = interpret(facts_from_chart(c), include_draft=b.include_draft, lang=b.lang)
    return {
        "lagna": c["lagna"]["sign"], "moon_sign": c["planets"]["Moon"]["sign"],
        "moon_nakshatra": c["planets"]["Moon"]["nakshatra"]["name"],
        "findings": hits,
        "remedy_tags": sorted({t for h in hits for t in h["remedy_tags"]}),
    }


@app.get("/i18n/{lang}")
def i18n_bundle(lang: LangCode):
    """UI strings, term map and chart abbreviations for the web app."""
    d = i18n.load(lang)
    return {"lang": lang, "languages": i18n.LANG_NAMES, "ui": d["ui"], "terms": d["terms"], "abbr": d["abbr"]}


@app.get("/health")
def health():
    return {"ok": True}


# ---------- reports ----------
from . import afflictions as _aff, annual as _annual, ashtakavarga as _av, issues as _issues, jaimini as _jai, lifeareas as _life, lalkitab as _lk, numerology as _num  # noqa: E402
from .constants import SIGNS as _SIGNS  # noqa: E402


class ReportIn(BirthIn):
    name: str = ""
    lang: Literal["en", "hi"] = "en"
    year: int | None = None
    day: date | None = None
    at: datetime | None = None


def _birth(b):
    return b.datetime_local.replace(tzinfo=None)


def _remedy_plan(c: dict, affl: list[dict], age: int, lang: str) -> list[dict]:
    """Full remedy set for every planet named in an affliction, worst first."""
    vp = _annual.lal_kitab_varshphal(c, max(1, min(120, age)))
    worst: dict[str, dict] = {}
    for a in affl:
        for p in a["planets"]:
            if p in c["planets"] and (p not in worst or a["severity"] > worst[p]["severity"]):
                worst[p] = {"severity": a["severity"], "reasons": []}
            if p in worst:
                worst[p]["reasons"].append(_aff.describe(a, lang))
    out = []
    for p, w in sorted(worst.items(), key=lambda x: -x[1]["severity"]):
        fs = _rem.full_set(c, p, lang, lk_house=vp["natal_houses"][p], lk_annual_house=vp["annual_houses"][p],
                           house_for_arudha=c["planets"][p]["house"])
        out.append({**fs, "severity": w["severity"], "reasons": list(dict.fromkeys(w["reasons"]))})
    return out


@app.post("/report/full")
def report_full(b: ReportIn):
    s = b.settings.to()
    c = chart(b)
    d = vimshottari(_birth(b), b.tz, s, levels=2, at=(b.at or datetime.now()).replace(tzinfo=None))
    av = _av.from_chart(c)
    affl = _aff.analyse(c, {k: v["present"] for k, v in c["doshas"].items()})
    now = (b.at or datetime.now()).replace(tzinfo=None)
    return {
        "chart": c, "dasha": d, "jaimini": _jai.summary(c),
        "placements": _pl.all_planets(c, b.lang), "bhavas": _pl.houses(c, b.lang),
        "nakshatra_doshas": _nak.birth_doshas(c, _birth(b), b.tz, b.lat, b.lon, s, b.lang),
        "remedy_plan": _remedy_plan(c, affl, _annual.age_running(_birth(b), now), b.lang),
        "ashtakavarga": {"bav": av["bav"], "sav": av["sav"], "signs": _SIGNS},
        "afflictions": [{**a, "text": _aff.describe(a, b.lang)} for a in affl],
        "interpretation": interpret(facts_from_chart(c), lang=b.lang),
    }


@app.post("/report/life-areas")
def report_life(b: ReportIn):
    s = b.settings.to()
    c = build_chart(_birth(b), b.tz, b.lat, b.lon, s)
    now = (b.at or datetime.now()).replace(tzinfo=None)
    d = vimshottari(_birth(b), b.tz, s, levels=2, at=now)
    areas = _life.all_areas(c, d, b.lang, now)
    vp = _annual.lal_kitab_varshphal(c, max(1, min(120, _annual.age_running(_birth(b), now))))
    for a in areas:
        a["house_info"] = _pl.house_info(a["house"], b.lang)
        a["lord_placement"] = _pl.explain(c, a["lord"], b.lang)
        a["occupants"] = [_pl.explain(c, p, b.lang) for p, v in c["planets"].items() if v["house"] == a["house"]]
        if a["verdict_key"] != "strong":
            a["remedy"] = _rem.full_set(c, a["lord"], b.lang, lk_house=vp["natal_houses"][a["lord"]],
                                        lk_annual_house=vp["annual_houses"][a["lord"]], house_for_arudha=a["house"])
    return {"areas": areas, "dasha_now": d["current"]}


@app.post("/report/varshphal")
def report_varshphal(b: ReportIn):
    from . import tajika as _tajika
    s = b.settings.to()
    now = (b.at or datetime.now()).replace(tzinfo=None)
    year = b.year or now.year
    c = build_chart(_birth(b), b.tz, b.lat, b.lon, s)
    tp = _annual.tithi_pravesha(_birth(b), b.tz, b.lat, b.lon, year, s=s)
    age = year - _birth(b).year + 1   # Lal Kitab year of life that starts on the birthday in `year`
    lk = _lk.report(c, max(1, min(120, age)), b.lang, dt_birth=_birth(b), at=now)
    tp["placements"] = _pl.all_planets(tp["chart"], b.lang)
    _add_vedic(c, lk, b.lang, annual=True)
    tj = _tajika.report(_birth(b), b.tz, b.lat, b.lon, year, s=s, at=now, natal_chart=c)
    tj["chart"]["placements"] = _pl.all_planets(tj["chart"], b.lang)
    return {"year": year, "tithi_pravesha": tp, "lal_kitab": lk, "tajika": tj, "age": age,
            "bhav_names": {h: _pl.house_info(h, b.lang) for h in range(1, 13)}}


def _add_vedic(c: dict, lk: dict, lang: str, annual: bool = False) -> None:
    """Attach the Vedic placement explanation and the other systems' remedies to each Lal Kitab row."""
    for e in lk["planets"]:
        p = e["planet"]
        e["vedic"] = _pl.explain(c, p, lang)
        e["house_info"] = _pl.house_info(e["house"], lang)
        if annual:
            e["annual"]["house_info"] = _pl.house_info(e["annual"]["house"], lang)
        e["other_remedies"] = _rem.full_set(c, p, lang, lk_house=e["house"],
                                            lk_annual_house=e.get("annual_house"), house_for_arudha=c["planets"][p]["house"])


@app.post("/report/lal-kitab")
def report_lal_kitab(b: ReportIn):
    s = b.settings.to()
    now = (b.at or datetime.now()).replace(tzinfo=None)
    birth = _birth(b)
    c = build_chart(birth, b.tz, b.lat, b.lon, s)
    if b.year and b.year != now.year:
        age = max(1, min(120, b.year - birth.year + 1))
    else:
        age = max(1, min(120, _annual.age_running(birth, now)))
    lk = _lk.report(c, age, b.lang, dt_birth=birth, at=now)
    _add_vedic(c, lk, b.lang)
    return {"age": age, **lk, "bhav_names": {h: _pl.house_info(h, b.lang) for h in range(1, 13)}}


@app.post("/report/sarvatobhadra")
def report_sarvatobhadra(b: ReportIn):
    """Sarvatobhadra Chakra (9x9 grid, 28 Nakshatras incl. Abhijit, 5 native pillars, Natal & Transit Vedhas)."""
    from . import sarvatobhadra as _sbc
    s = b.settings.to()
    if b.at is not None:
        at_dt = b.at.replace(tzinfo=None)
    elif b.day is not None:
        at_dt = datetime.combine(b.day, time(12, 0))
    else:
        at_dt = datetime.now()
    return _sbc.compute_sarvatobhadra(_birth(b), b.tz, b.lat, b.lon, s, at=at_dt)


@app.post("/report/baby-names")
def report_baby_names(b: ReportIn):
    """Nakshatra & Pada syllable based Vedic Baby Names Suggestion."""
    from . import babynames as _bn
    c = build_chart(_birth(b), b.tz, b.lat, b.lon, b.settings.to())
    return _bn.suggest_baby_names(c)


@app.post("/report/isht-devata")
def report_isht_devata(b: ReportIn):
    """Classical Jaimini Isht Devata calculator (12th from Karakamsa in D9), Dharma & Palana Devatas."""
    from . import jaimini as _jai
    c = build_chart(_birth(b), b.tz, b.lat, b.lon, b.settings.to())
    return _jai.isht_devata_report(c, b.lang)


@app.post("/report/health-index")
def report_health_index(b: ReportIn):
    """Health Index (immunity, vitality, 6-pillar breakdown & Ayurvedic Tridosha balance)."""
    from . import health_index as _hi
    s = b.settings.to()
    birth = _birth(b)
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = build_chart(birth, b.tz, b.lat, b.lon, s)
    return _hi.compute_health_index(c, birth, b.tz, b.lat, b.lon, b.lang, s, at=now)


@app.post("/report/ascendant")
def report_ascendant(b: ReportIn):
    from . import focused_reports as _fr
    s = b.settings.to()
    birth = _birth(b)
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = build_chart(birth, b.tz, b.lat, b.lon, s)
    return _fr.ascendant_report(c, birth, b.tz, b.lat, b.lon, b.lang, s, now)


@app.post("/report/moon-sign")
def report_moon_sign(b: ReportIn):
    from . import focused_reports as _fr
    s = b.settings.to()
    birth = _birth(b)
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = build_chart(birth, b.tz, b.lat, b.lon, s)
    return _fr.moon_sign_report(c, birth, b.tz, b.lat, b.lon, b.lang, s, now)


@app.post("/report/love")
def report_love(b: ReportIn):
    from . import focused_reports as _fr
    s = b.settings.to()
    birth = _birth(b)
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = build_chart(birth, b.tz, b.lat, b.lon, s)
    d = vimshottari(birth, b.tz, s, levels=2, at=now)
    return _fr.love_report(c, d, birth, b.tz, b.lat, b.lon, b.lang, s, now)


@app.post("/report/career")
def report_career(b: ReportIn):
    from . import focused_reports as _fr
    s = b.settings.to()
    birth = _birth(b)
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = build_chart(birth, b.tz, b.lat, b.lon, s)
    d = vimshottari(birth, b.tz, s, levels=2, at=now)
    return _fr.career_report(c, d, birth, b.tz, b.lat, b.lon, b.lang, s, now)


@app.post("/report/nature")
def report_nature(b: ReportIn):
    from . import focused_reports as _fr
    c = build_chart(_birth(b), b.tz, b.lat, b.lon, b.settings.to())
    return _fr.nature_report(c, b.lang)


@app.post("/report/key-points")
def report_key_points(b: ReportIn):
    from . import focused_reports as _fr
    s = b.settings.to()
    birth = _birth(b)
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = chart(b)
    d = vimshottari(birth, b.tz, s, levels=2, at=now)
    return _fr.key_points_report(c, d, birth, b.tz, b.lat, b.lon, b.lang, s, now)


@app.post("/report/planets-consideration")
def report_planets_consideration(b: ReportIn):
    from . import focused_reports as _fr
    s = b.settings.to()
    birth = _birth(b)
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = chart(b)
    return _fr.planets_consideration_report(c, birth, b.tz, b.lat, b.lon, b.lang, s, now)


@app.post("/report/brihat-kundli")
def report_brihat_kundli(b: ReportIn):
    from . import focused_reports as _fr
    s = b.settings.to()
    birth = _birth(b)
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = chart(b)
    d = vimshottari(birth, b.tz, s, levels=2, at=now)
    return _fr.brihat_kundli_report(c, d, birth, b.tz, b.lat, b.lon, b.lang, s, now)
class LkWorksheetIn(BaseModel):
    houses: dict[str, int]
    lang: Literal["en", "hi"] = "en"


@app.post("/report/lal-kitab/worksheet")
def report_lal_kitab_worksheet(b: LkWorksheetIn):
    ws = _lk.worksheet_report(b.houses, b.lang)
    for e in ws["planets"]:
        e["house_info"] = _pl.house_info(e["house"], b.lang)
    return {**ws, "bhav_names": {h: _pl.house_info(h, b.lang) for h in range(1, 13)}}


@app.post("/report/numerology")
def report_numerology(b: ReportIn):
    """Vedic & Chaldean Numerology report (Mulank, Bhagyank, Namank, Place/Time, Health/Career, Fasts & Remedies)."""
    return _num.report(b.name, _birth(b), lang=b.lang)


@app.post("/report/issues")
def report_issues(b: ReportIn):
    now = (b.at or datetime.now()).replace(tzinfo=None)
    s = b.settings.to()
    r = _issues.report(_birth(b), b.tz, b.lat, b.lon, now=now, lang=b.lang, s=s, lk_upay=_lk.upay_for)
    c = build_chart(_birth(b), b.tz, b.lat, b.lon, s)
    keys = list(dict.fromkeys(i["key_planet"] for i in r["issues"][:4]))
    r["remedy_days"] = _nak.remedy_days(c, b.tz, b.lat, b.lon, s, now.date(), 60, keys, b.lang, limit=8)
    r["remedy_days_note"] = _nak.days_note(b.lang)
    r["nakshatra_doshas"] = _nak.birth_doshas(c, _birth(b), b.tz, b.lat, b.lon, s, b.lang)
    r["health_watch"] = _nak.health_for(c, b.lang, keys)
    return r


@app.post("/report/lifelong")
def report_lifelong(b: ReportIn):
    s = b.settings.to()
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = chart(b)
    birth = _birth(b)
    d = vimshottari(birth, b.tz, s, levels=2, at=now)
    affl = _aff.analyse(c, {k: v["present"] for k, v in c["doshas"].items()})
    moon_sign = c["planets"]["Moon"]["sign_index"] - 1
    r = _pred.lifelong(c, d, birth, b.tz, s, b.lang,
                       life_areas=_life.all_areas(c, d, b.lang, now),
                       interpretation=interpret(facts_from_chart(c), lang=b.lang),
                       sade_sati=doshas.sade_sati_periods(birth, b.tz, moon_sign, 100, s),
                       afflictions=[{**a, "text": _aff.describe(a, b.lang)} for a in affl], now=now)
    from . import story as _story
    r["story"] = _story.tell(c, r, birth, b.lang, now)
    return r


@app.post("/report/yearly")
def report_yearly(b: ReportIn):
    s = b.settings.to()
    now = (b.at or datetime.now()).replace(tzinfo=None)
    year = b.year or now.year
    c = chart(b)
    birth = _birth(b)
    d3 = vimshottari(birth, b.tz, s, levels=3, at=now)
    moon_sign = c["planets"]["Moon"]["sign_index"] - 1
    ss = lambda at: doshas.sade_sati_status(moon_sign, at, b.tz, s)  # noqa: E731
    try:
        tp = _annual.tithi_pravesha(birth, b.tz, b.lat, b.lon, year, s=s)
        tp_out = {k: tp[k] for k in ("moment", "valid_until", "vara_lord", "hora_lord")}
        tp_out["lagna"] = tp["chart"]["lagna"]["sign"]
        tp_out["vara_nature"] = _pl.explain(c, tp["vara_lord"], b.lang)["nature"]
        tp_out["hora_nature"] = _pl.explain(c, tp["hora_lord"], b.lang)["nature"]
    except Exception:  # noqa: BLE001
        tp_out = None
    age = year - birth.year + 1
    vp = _annual.lal_kitab_varshphal(c, max(1, min(120, age)))
    r = _pred.yearly(c, d3, birth, b.tz, b.lat, b.lon, s, year, b.lang, ss, tp_out,
                     {"age": age, "houses": vp["annual_houses"]})
    r["years"] = _pred.years_table(c, d3, birth, b.tz, s, now.year - 1, 12, b.lang, ss)
    return r


@app.post("/report/simple")
def report_simple(b: ReportIn):
    """Plain-language summary of the current period and the remedies to follow."""
    from . import simple as _simple
    s = b.settings.to()
    now = (b.at or datetime.now()).replace(tzinfo=None)
    b_now = b.model_copy(update={"year": now.year, "at": now})
    iss = report_issues(b_now)
    yr = report_yearly(b_now)
    c = chart(b)
    d3 = vimshottari(_birth(b), b.tz, s, levels=3, at=now)
    md, ad, nxt = _simple._current(d3, now)
    r_now = _pred.period_reading(c, md["lord"], ad["lord"], b.lang) if md else None
    r_next = _pred.period_reading(c, nxt[0]["lord"], nxt[1]["lord"], b.lang) if nxt else None
    months = [{**m, "label": f"{m['month']} {now.year}"} for m in yr["months"]][now.month - 1:]
    if len(months) < 6:
        nm = _pred._month_table(c, d3, now.year + 1, b.tz, s, b.lang)
        months += [{**m, "label": f"{m['month']} {now.year + 1}"} for m in nm]
    months = [{k: m[k] for k in ("label", "rating", "rating_label")} for m in months[:6]]
    return _simple.summary(c, d3, iss, yr, months, r_now, r_next, b.lang, now)


@app.post("/report/daily")
def report_daily(b: ReportIn):
    """Personalized daily horoscope (Chandrabala, Tarabala, daily Gochara, areas, 7-day strip)."""
    from . import daily as _daily
    s = b.settings.to()
    now = (b.at or datetime.now()).replace(tzinfo=None)
    day = b.day or now.date()
    c = chart(b)
    birth = _birth(b)
    d3 = vimshottari(birth, b.tz, s, levels=3, at=datetime.combine(day, datetime.min.time()).replace(hour=12))
    moon_sign = c["planets"]["Moon"]["sign_index"] - 1
    ss = lambda at: doshas.sade_sati_status(moon_sign, at, b.tz, s)  # noqa: E731
    return _daily.for_chart(c, d3, birth, b.tz, b.lat, b.lon, s, day, b.lang, ss_status=ss)


@app.post("/report/kp")
def report_kp(b: ReportIn):
    """Full KP System (Krishnamurti Paddhati) report: Placidus cusps, 4-step, interlinks, Nadi, aspects & My KP Today."""
    from . import kp as _kp
    now = (b.at or datetime.now()).replace(tzinfo=None)
    return _kp.report(_birth(b), b.tz, b.lat, b.lon, b.settings.to(), at=now)


@app.post("/report/kp/today")
def report_kp_today(b: ReportIn):
    """My KP Today snapshot for a chosen date/time."""
    from . import kp as _kp
    now = (b.at or datetime.now()).replace(tzinfo=None)
    return _kp.kp_today(_birth(b), b.tz, b.lat, b.lon, b.settings.to(), at=now)


class DailyHoroscopeIn(BaseModel):
    day: date | None = None
    tz: str = "Asia/Kolkata"
    lat: float = 28.6139
    lon: float = 77.2090
    lang: LangCode = "en"
    settings: SettingsIn = SettingsIn()


@app.post("/horoscope/daily")
def horoscope_daily_post(req: DailyHoroscopeIn):
    """12-Rashi (Moon sign) daily horoscope."""
    from . import daily as _daily
    day = req.day or date.today()
    return _daily.by_signs(day, req.tz, req.lat, req.lon, req.settings.to(), req.lang)


@app.get("/horoscope/daily")
def horoscope_daily_get(day: date | None = None, tz: str = "Asia/Kolkata", lat: float = 28.6139,
                        lon: float = 77.2090, lang: LangCode = "en"):
    """12-Rashi (Moon sign) daily horoscope (GET convenience endpoint)."""
    from . import daily as _daily
    return _daily.by_signs(day or date.today(), tz, lat, lon, Settings(), lang)


# ---------- SMTP email sharing for daily horoscope ----------
class EmailHoroscopeIn(BaseModel):
    to_email: str = ""
    kind: Literal["rashi", "kundli"] = "rashi"
    sign: str = "Aries"
    kundli_id: str = ""
    name: str | None = ""
    datetime_local: datetime | None = None
    tz: str = "Asia/Kolkata"
    lat: float = 28.6139
    lon: float = 77.2090
    settings: SettingsIn = SettingsIn()
    lang: DailyLangCode = "en"
    day: date | None = None
    preview_only: bool = False


@app.get("/email/status")
def email_status():
    return _email.status()


@app.post("/email/horoscope")
def email_horoscope(req: EmailHoroscopeIn, request: Request, user: auth.AuthUser | None = Depends(auth.optional_user)):
    if auth.auth_enabled():
        if user is None:
            raise HTTPException(401, "Sign in to email your daily horoscope.")
        if not req.to_email.strip():
            user_email = _email.resolve_user_email(user.user_id, user.claims, user.token)
            if not user_email:
                raise HTTPException(400, "Enter a recipient email address.")
            req = req.model_copy(update={"to_email": user_email})

    uid = user.user_id if user else "local"
    tok = user.token if user else None
    payload = req.model_dump()
    if req.datetime_local is not None:
        payload["datetime_local"] = req.datetime_local.replace(tzinfo=None).isoformat(timespec="seconds")
    raw_to = req.to_email.strip()
    if raw_to:
        first_to = raw_to.split(",")[0].strip()
        origin = (request.headers.get("origin") or "").strip().rstrip("/") or None
        payload["unsubscribe_url"] = _subs.unsubscribe_url(uid, first_to, base_url=origin)
    if req.preview_only:
        try:
            return _email.format_horoscope_email(payload, user_id=uid, token=tok)
        except ValueError as exc:
            raise HTTPException(400, str(exc)) from exc
    try:
        return _email.share_horoscope(payload, user_id=uid, token=tok)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(502, f"SMTP send failed: {exc}") from exc


# ---------- Custom-time Daily Horoscope Email Subscription System ----------
class SubscriptionIn(BaseModel):
    active: bool = True
    to_email: str = ""
    kind: Literal["rashi", "kundli"] = "kundli"
    sign: str = "Aries"
    kundli_id: str = ""
    name: str | None = ""
    datetime_local: datetime | None = None
    tz: str = "Asia/Kolkata"
    lat: float = 28.6139
    lon: float = 77.2090
    settings: SettingsIn = SettingsIn()
    lang: DailyLangCode = "en"
    send_time: str = "07:00"
    send_hour: int | None = Field(default=None, ge=0, le=23)
    send_minute: int | None = Field(default=None, ge=0, le=59)


@app.get("/subscriptions/horoscope")
def subscription_get(user: auth.AuthUser | None = Depends(auth.optional_user)):
    if auth.auth_enabled() and user is None:
        raise HTTPException(401, "Sign in to manage your daily horoscope subscription.")
    uid = user.user_id if user else "local"
    items = _subs.list_subscriptions(uid)
    saved = items[0] if items else None
    smtp_ready = _email.status()["configured"]
    if saved:
        return {**saved, "items": items, "smtp_configured": smtp_ready}
    email_addr = _email.resolve_user_email(user.user_id, user.claims, user.token) if user else ""
    return {
        "user_id": uid,
        "active": False,
        "to_email": email_addr or "",
        "kind": "kundli",
        "sign": "Aries",
        "kundli_id": "",
        "kundli_name": "",
        "tz": "Asia/Kolkata",
        "lang": "en",
        "send_time": "07:00",
        "send_hour": 7,
        "send_minute": 0,
        "last_sent_date": "",
        "last_error": "",
        "next_send_label": "",
        "items": [],
        "smtp_configured": smtp_ready,
    }


@app.put("/subscriptions/horoscope")
@app.post("/subscriptions/horoscope")
def subscription_put(req: SubscriptionIn, user: auth.AuthUser | None = Depends(auth.optional_user)):
    if auth.auth_enabled():
        if user is None:
            raise HTTPException(401, "Sign in to manage your daily horoscope subscription.")
        if not req.to_email.strip():
            user_email = _email.resolve_user_email(user.user_id, user.claims, user.token)
            if user_email:
                req = req.model_copy(update={"to_email": user_email})
            elif req.active:
                raise HTTPException(400, "Enter an email address to subscribe.")

    uid = user.user_id if user else "local"
    payload = req.model_dump()
    if req.datetime_local is not None:
        payload["datetime_local"] = req.datetime_local.replace(tzinfo=None).isoformat(timespec="seconds")
    try:
        saved = _subs.save_subscription(uid, payload)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    return {**saved, "items": _subs.list_subscriptions(uid), "smtp_configured": _email.status()["configured"]}


@app.delete("/subscriptions/horoscope")
def subscription_delete(to_email: str = "", user: auth.AuthUser | None = Depends(auth.optional_user)):
    if auth.auth_enabled() and user is None:
        raise HTTPException(401, "Sign in to manage your daily horoscope subscription.")
    uid = user.user_id if user else "local"
    return {"deleted": _subs.delete_subscription(uid, to_email=to_email or None)}


@app.post("/subscriptions/run")
def subscription_run(request: Request):
    secret = _os.environ.get("CRON_SECRET", "").strip()
    if secret:
        auth_hdr = request.headers.get("authorization", "")
        if auth_hdr != f"Bearer {secret}":
            raise HTTPException(401, "Invalid cron authorization token.")
    elif auth.auth_enabled():
        raise HTTPException(403, "Set CRON_SECRET to trigger scheduled subscriptions over HTTP.")
    return _subs.process_due_subscriptions()


@app.get("/subscriptions/unsubscribe")
@app.post("/subscriptions/unsubscribe")
def subscription_unsubscribe(token: str = "", format: str = ""):
    verified = _subs.verify_unsubscribe_token(token)
    if not verified:
        if format == "json":
            return JSONResponse({"unsubscribed": False, "error": "Invalid or expired unsubscribe link."}, status_code=400)
        return HTMLResponse(
            "<div style='font-family:system-ui,sans-serif;max-width:520px;margin:48px auto;padding:24px;"
            "background:#fff;border:1px solid #e8e0d6;border-radius:12px;color:#2b2420'>"
            "<h2 style='margin-top:0;color:#b23b3b'>Invalid unsubscribe link</h2>"
            "<p>This unsubscribe link is invalid or incomplete. Manage subscriptions from the Daily Horoscope page.</p>"
            "<a href='/horoscope' style='color:#c2571a;font-weight:600'>Open Daily Horoscope</a></div>",
            status_code=400,
        )
    uid, email_addr = verified
    removed = _subs.delete_subscription(uid, to_email=email_addr)
    if format == "json":
        return {"unsubscribed": True, "removed": removed, "to_email": email_addr}
    return HTMLResponse(
        "<div style='font-family:system-ui,sans-serif;max-width:520px;margin:48px auto;padding:24px;"
        "background:#faf7f2;border:1px solid #e8e0d6;border-radius:12px;color:#2b2420'>"
        "<div style='background:#fff;border-radius:10px;padding:20px;border:1px solid #e8e0d6'>"
        "<h2 style='margin-top:0;color:#2f7d4f'>Unsubscribed</h2>"
        f"<p>Daily horoscope emails to <b>{_html.escape(email_addr)}</b> have been stopped.</p>"
        "<p style='color:#7a6f66;font-size:13px'>You can re-subscribe anytime from your Daily Horoscope page.</p>"
        "<a href='/horoscope' style='display:inline-block;margin-top:8px;padding:8px 14px;background:#c2571a;"
        "color:#fff;border-radius:8px;text-decoration:none;font-weight:600'>Back to Daily Horoscope</a></div></div>"
    )


@app.post("/report/tirtha")
def report_tirtha(b: ReportIn):
    """Temples & tantra: temples ranked for this chart, the full directory, and the tantra layer."""
    s = b.settings.to()
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = chart(b)
    affl = _aff.analyse(c, {k: v["present"] for k, v in c["doshas"].items()})
    ss = doshas.sade_sati_status(c["planets"]["Moon"]["sign_index"] - 1, now, b.tz, s)
    d = vimshottari(_birth(b), b.tz, s, levels=2, at=now)
    cur = list(d.get("current") or [])[:2]
    life = _life.all_areas(c, d, b.lang, now)
    weak = [{"area": a["area"], "title": a["title"]} for a in life if a["verdict_key"] == "needs care"]
    planets = list(dict.fromkeys(cur + [p for a in affl if a["severity"] >= 2 for p in a["planets"] if p in c["planets"]]))
    ashlesha = _nak.next_days("Ashlesha", b.tz, b.lat, b.lon, s, now.date(), 3)
    return {
        "suggested": _tmp.suggest(c, affl, b.lang, ss, weak, cur),
        "directory": _tmp.directory(b.lang),
        "tantra": _tantra.report(planets, b.lang),
        "planets_considered": planets, "weak_areas": weak,
        "next_ashlesha": ashlesha,
        "note": ("समय, शुल्क व नियम बदलते रहते हैं – यात्रा से पहले मंदिर से पुष्टि करें। कोई उपाय परिणाम की गारंटी नहीं देता।"
                 if b.lang == "hi" else
                 "Timings, fees and rules change – confirm with the temple before travelling. No remedy guarantees an outcome."),
    }


@app.post("/report/nakshatra")
def report_nakshatra(b: ReportIn):
    s = b.settings.to()
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = chart(b)
    affl = _aff.analyse(c, {k: v["present"] for k, v in c["doshas"].items()})
    d = vimshottari(_birth(b), b.tz, s, levels=2, at=now)
    cur = list(d.get("current") or [])[:2]
    planets = list(dict.fromkeys(cur + [p for a in affl if a["severity"] >= 2 for p in a["planets"] if p in c["planets"]]))
    r = _nak.report(c, _birth(b), b.tz, b.lat, b.lon, s, b.lang, now.date(), planets)
    r["planets_considered"] = planets
    r["placements"] = [_pl.explain(c, p, b.lang) for p in planets]
    return r


@app.post("/report/bhrigu")
def report_bhrigu(b: ReportIn):
    from . import bhrigu
    c = build_chart(_birth(b), b.tz, b.lat, b.lon, b.settings.to())
    return bhrigu.report(c, lang=b.lang)


# ---------- questions & answers ----------
class AskIn(ReportIn):
    question: str = Field(..., min_length=2, max_length=1000)
    use_ai: bool = True


class AiKeyIn(BaseModel):
    api_key: str = ""
    model: str | None = None


@app.get("/ask/status")
def ask_status():
    from . import ask as _ask
    return _ask.ai_status()


@app.post("/ask/key")
def ask_key(k: AiKeyIn, _user: auth.AuthUser = Depends(auth.require_user)):
    """Save (or clear, with an empty key) the Anthropic API key in data/ai.json on this computer."""
    if auth.auth_enabled():
        raise HTTPException(
            403,
            "Shared AI key updates are disabled when multi-user authentication is enabled; "
            "set ANTHROPIC_API_KEY on the server instead.",
        )
    from . import ask as _ask
    return _ask.save_key(k.api_key, k.model)


@app.post("/ask")
def ask_question(b: AskIn, _user: auth.AuthUser = Depends(auth.require_user)):
    from . import ask as _ask
    s = b.settings.to()
    now = (b.at or datetime.now()).replace(tzinfo=None)
    c = build_chart(_birth(b), b.tz, b.lat, b.lon, s)
    d = vimshottari(_birth(b), b.tz, s, levels=2, at=now)
    age = now.year - _birth(b).year + 1
    vp = _annual.lal_kitab_varshphal(c, max(1, min(120, age)))
    moon_sign = c["planets"]["Moon"]["sign_index"] - 1
    return _ask.ask(b.question, c, d, _life.all_areas(c, d, b.lang, now), b.lang, now, b.tz, s,
                    vp["natal_houses"], doshas.sade_sati_status(moon_sign, now, b.tz, s),
                    _nak.birth_doshas(c, _birth(b), b.tz, b.lat, b.lon, s, b.lang), use_ai=b.use_ai)


@app.get("/books/status")
def books_status():
    """Which book page images have been generated locally by tools/extract_book_pages.py."""
    root = pathlib.Path(__file__).parent / "static" / "books"
    return {k: len(list((root / k).glob("*.jpg"))) if (root / k).exists() else 0 for k in ("lalkitab", "bhrigu")}


# ---------- user profile & Clerk webhook ----------
from . import store  # noqa: E402


class ProfileUpdateIn(BaseModel):
    full_name: str | None = Field(default=None, max_length=120)
    preferred_lang: LangCode | None = None


@app.get("/me")
def me_get(user: auth.AuthUser = Depends(auth.require_user)):
    """Return the authenticated user's profile, creating it on first visit."""
    claims = user.claims or {}
    resolved_email = _email.resolve_user_email(user.user_id, claims, user.token)
    return store.ensure_profile(
        user.user_id,
        email=resolved_email or claims.get("email"),
        full_name=claims.get("name"),
        token=user.token,
    )


@app.patch("/me")
def me_update(body: ProfileUpdateIn, user: auth.AuthUser = Depends(auth.require_user)):
    return store.update_profile(user.user_id, body.model_dump(exclude_none=True), token=user.token)


@app.delete("/me")
def me_delete(user: auth.AuthUser = Depends(auth.require_user)):
    """Permanently delete the authenticated user's Clerk account, profile, saved kundlis, and subscriptions."""
    if auth.auth_enabled() and user.user_id == "local":
        raise HTTPException(401, "Sign in to delete your account.")

    clerk_deleted = False
    secret = _os.environ.get("CLERK_SECRET_KEY", "").strip()
    if secret and user.user_id != "local":
        try:
            resp = _httpx.delete(
                f"https://api.clerk.com/v1/users/{user.user_id}",
                headers={"Authorization": f"Bearer {secret}"},
                timeout=10.0,
            )
        except _httpx.HTTPError as exc:
            raise HTTPException(502, f"Unable to delete Clerk account: {exc}") from exc
        if resp.status_code not in (200, 204, 404):
            raise HTTPException(502, f"Clerk rejected account deletion (status {resp.status_code}).")
        clerk_deleted = True

    store.delete_user_data(user.user_id, token=user.token)
    _subs.delete_subscription(user.user_id)
    _email.clear_user_email_cache(user.user_id)
    return {"deleted": user.user_id, "clerk_deleted": clerk_deleted}


def _clerk_primary_email(data: dict) -> str | None:
    emails = data.get("email_addresses") or []
    primary_id = data.get("primary_email_address_id")
    for item in emails:
        if item.get("id") == primary_id and item.get("email_address"):
            return item["email_address"]
    return emails[0].get("email_address") if emails else None


@app.post("/webhooks/clerk")
async def clerk_webhook(request: Request):
    """Sync Clerk user lifecycle events (user.created / updated / deleted) into Supabase."""
    event = await auth.verify_clerk_webhook(request)
    etype = event.get("type")
    data = event.get("data") or {}
    uid = data.get("id")
    if not uid:
        raise HTTPException(400, "Webhook missing user id")

    if etype in ("user.created", "user.updated"):
        name = " ".join(p for p in (data.get("first_name"), data.get("last_name")) if p).strip() or None
        store.upsert_profile_admin(uid, email=_clerk_primary_email(data), full_name=name)
    elif etype == "user.deleted":
        store.delete_user_data_admin(uid)
        _subs.delete_subscription(uid)
        _email.clear_user_email_cache(uid)
    return {"ok": True, "type": etype}


# ---------- saved kundlis ----------
class KundliIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    gender: Literal["male", "female", "other", ""] | None = ""
    datetime_local: datetime
    tz: str
    lat: float
    lon: float
    place: str | None = ""
    settings: SettingsIn = SettingsIn()
    notes: str | None = ""
    tags: str | None = ""

    def record(self) -> dict:
        d = self.model_dump()
        d["datetime_local"] = self.datetime_local.replace(tzinfo=None).isoformat(timespec="seconds")
        return d


@app.get("/kundlis")
def kundlis_list(q: str = "", user: auth.AuthUser = Depends(auth.require_user)):
    return store.list_kundlis(q, user_id=user.user_id, token=user.token)


@app.post("/kundlis", status_code=201)
def kundlis_create(k: KundliIn, user: auth.AuthUser = Depends(auth.require_user)):
    return store.create(k.record(), user_id=user.user_id, token=user.token)


@app.get("/kundlis/export")
def kundlis_export(user: auth.AuthUser = Depends(auth.require_user)):
    return {
        "format": "jyotish-lab-kundlis",
        "version": 1,
        "kundlis": store.list_kundlis(limit=100000, user_id=user.user_id, token=user.token),
    }


@app.post("/kundlis/import")
def kundlis_import(payload: dict, user: auth.AuthUser = Depends(auth.require_user)):
    items = payload.get("kundlis", payload if isinstance(payload, list) else [])
    return {"imported": store.import_many(items, user_id=user.user_id, token=user.token)}


@app.get("/kundlis/{kid}")
def kundlis_get(kid: str, user: auth.AuthUser = Depends(auth.require_user)):
    k = store.get(kid, user_id=user.user_id, token=user.token)
    if not k:
        raise HTTPException(404, "kundli not found")
    return k


@app.put("/kundlis/{kid}")
def kundlis_update(kid: str, k: KundliIn, user: auth.AuthUser = Depends(auth.require_user)):
    r = store.update(kid, k.record(), user_id=user.user_id, token=user.token)
    if not r:
        raise HTTPException(404, "kundli not found")
    return r


@app.delete("/kundlis/{kid}")
def kundlis_delete(kid: str, user: auth.AuthUser = Depends(auth.require_user)):
    if not store.delete(kid, user_id=user.user_id, token=user.token):
        raise HTTPException(404, "kundli not found")
    return {"deleted": kid}


# ---------- place search (OpenStreetMap Nominatim + offline GeoNames fallback & TZ lookup) ----------
_PLACES: list[dict] | None = None
_OSM_CACHE: dict[tuple[str, int], tuple[float, list[dict]]] = {}


def _places() -> list[dict]:
    global _PLACES
    if _PLACES is None:
        gc = geonamescache.GeonamesCache()
        countries = {c["iso"]: c["name"] for c in gc.get_countries().values()}
        _PLACES = sorted(
            ({"name": c["name"], "country": countries.get(c["countrycode"], c["countrycode"]),
              "cc": c["countrycode"].lower(),
              "lat": c["latitude"], "lon": c["longitude"], "tz": c["timezone"],
              "population": c["population"],
              "_keys": {c["name"].lower(), *(a.lower() for a in c.get("alternatenames", []) if a.isascii())}}
             for c in gc.get_cities().values()),
            key=lambda x: -x["population"])
    return _PLACES


def _tz_for_coords(lat: float, lon: float, country_code: str = "") -> str:
    """Resolve IANA timezone for coordinates using nearest GeoNames city (matching country first)."""
    all_cities = _places()
    cc = country_code.strip().lower()
    pool = [p for p in all_cities if p["cc"] == cc] if cc else []
    if not pool:
        pool = all_cities
    cos_lat = math.cos(math.radians(lat))
    best = min(pool, key=lambda p: (p["lat"] - lat) ** 2 + ((p["lon"] - lon) * cos_lat) ** 2)
    return best["tz"] or "UTC"


def _offline_places(q: str, limit: int = 10) -> list[dict]:
    ql = q.strip().lower()
    # tiers: 0 name exact, 1 name prefix, 2 alternate-name exact, 3 alternate-name prefix
    tiers: list[list[dict]] = [[], [], [], []]
    for p in _places():  # already sorted by population
        name = p["name"].lower()
        if name == ql:
            tiers[0].append(p)
        elif name.startswith(ql):
            tiers[1].append(p)
        elif ql in p["_keys"]:
            tiers[2].append(p)
        elif any(k.startswith(ql) for k in p["_keys"]):
            tiers[3].append(p)
    ranked = [p for t in tiers for p in t][:limit]
    return [{k: v for k, v in p.items() if k not in ("_keys", "cc")} for p in ranked]


def _osm_places(q: str, limit: int = 10) -> list[dict] | None:
    """Query OpenStreetMap Nominatim and enrich coordinates with nearest IANA timezone."""
    key = (q.lower(), limit)
    now_mono = time.monotonic()
    cached = _OSM_CACHE.get(key)
    if cached and (now_mono - cached[0]) < 3600:
        return cached[1]
    try:
        resp = _httpx.get(
            "https://nominatim.openstreetmap.org/search",
            params={"q": q, "format": "jsonv2", "addressdetails": 1, "limit": max(1, min(limit, 20))},
            headers={"User-Agent": "vedic-engine/1.1 (kundli-place-search)", "Accept-Language": "en"},
            timeout=4.0,
        )
        if resp.status_code != 200:
            return None
        raw_items = resp.json()
    except Exception:
        return None

    out: list[dict] = []
    seen: set[tuple[str, str]] = set()
    for item in raw_items:
        try:
            lat = round(float(item["lat"]), 5)
            lon = round(float(item["lon"]), 5)
        except (KeyError, TypeError, ValueError):
            continue
        addr = item.get("address") or {}
        name = (
            addr.get("city") or addr.get("town") or addr.get("village")
            or addr.get("hamlet") or addr.get("suburb") or addr.get("municipality")
            or addr.get("county") or item.get("name") or item.get("display_name", "").split(",")[0]
        ).strip()
        if not name:
            continue
        state = (addr.get("state") or addr.get("region") or "").strip()
        country = (addr.get("country") or "").strip()
        subtitle = ", ".join(part for part in (state, country) if part and part.lower() != name.lower()) or country
        dedup_key = (name.lower(), subtitle.lower())
        if dedup_key in seen:
            continue
        seen.add(dedup_key)
        tz = _tz_for_coords(lat, lon, addr.get("country_code", ""))
        out.append({"name": name, "country": subtitle, "lat": lat, "lon": lon, "tz": tz})

    if len(_OSM_CACHE) > 256:
        _OSM_CACHE.clear()
    _OSM_CACHE[key] = (now_mono, out[:limit])
    return out[:limit]


@app.get("/places")
def places(q: str, limit: int = 10):
    q = q.strip()
    if len(q) < 2:
        return []
    osm = _osm_places(q, limit)
    if osm:
        return osm
    return _offline_places(q, limit)


# The web UI (must be mounted last so API routes take priority)
app.mount("/", StaticFiles(directory=pathlib.Path(__file__).parent / "static", html=True), name="ui")
