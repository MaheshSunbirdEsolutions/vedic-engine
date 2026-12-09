"""Health Index (Immunity, Vitality & Constitution Score Card).

Combines Lagna/1st-lord vitality, Sun (Prana/bones), Moon (mind/fluids),
6th house (disease resistance), 8th house & Saturn (longevity shield),
D6 Shashtamsa dignity, Shad Bala ratios, SAV bindus, Ayurvedic Tridosha
balance, running Vimshottari dasha, and Nakshatra body-part watch points.
"""
from __future__ import annotations

from datetime import datetime
from typing import Any

from . import afflictions as _aff, ashtakavarga as _av, dasha as _dasha, ephemeris as eph, nakshatra as _nak, shadbala as _sb
from .chart import sign_index
from .constants import ENEMIES, EXALTATION, FRIENDS, MOOLATRIKONA, SIGN_LORDS, SIGNS

_BENEFICS = {"Jupiter", "Venus", "Mercury", "Moon"}
_MALEFICS = {"Sun", "Mars", "Saturn", "Rahu", "Ketu"}
_DIG_PTS = {
    "exalted": 22.0,
    "moolatrikona": 19.0,
    "own": 17.0,
    "friend": 10.0,
    "neutral": 3.0,
    "enemy": -9.0,
    "debilitated": -16.0,
    "n/a": 0.0,
}
# Sign index % 4: 0 Fire (Pitta), 1 Earth (Kapha), 2 Air (Vata), 3 Water (Kapha/Pitta)
_SIGN_DOSHA = ("Pitta", "Kapha", "Vata", "Kapha")


def _clamp(v: float, lo: float = 12.0, hi: float = 98.0) -> int:
    return int(round(max(lo, min(hi, v))))


def _sign_dignity_bonus(planet: str, sign_name: str) -> float:
    if planet not in EXALTATION or sign_name not in SIGNS:
        return 0.0
    s = SIGNS.index(sign_name)
    ex_s, _ = EXALTATION[planet]
    if s == ex_s:
        return 14.0
    if s == (ex_s + 6) % 12:
        return -12.0
    if s == MOOLATRIKONA[planet][0]:
        return 12.0
    lord = SIGN_LORDS[s]
    if lord == planet:
        return 10.0
    if lord in FRIENDS[planet]:
        return 6.0
    if lord in ENEMIES[planet]:
        return -6.0
    return 0.0


def _tier(score: int, hi: bool) -> tuple[str, str, str]:
    if score >= 75:
        return ("excellent", "उत्तम प्रतिरोधक क्षमता (Strong Vitality)" if hi else "Excellent Immunity & Vitality", "good")
    if score >= 60:
        return ("good", "सुदृढ़ स्वास्थ्य (Good Health)" if hi else "Strong & Steady Vitality", "good")
    if score >= 45:
        return ("moderate", "संतुलित — नियमित दिनचर्या आवश्यक" if hi else "Moderate — Routine Care Advised", "mixed")
    return ("care", "संवेदनशील — विशेष सावधानी आवश्यक" if hi else "Sensitive — Extra Preventive Care", "bad")


def _tridosha_profile(chart: dict, hi: bool) -> dict[str, Any]:
    counts: dict[str, float] = {"Vata": 1.0, "Pitta": 1.0, "Kapha": 1.0}
    l_idx = chart["lagna"]["sign_index"] - 1
    m_idx = chart["planets"]["Moon"]["sign_index"] - 1
    s_idx = chart["planets"]["Sun"]["sign_index"] - 1

    counts[_SIGN_DOSHA[l_idx % 4]] += 2.5
    counts[_SIGN_DOSHA[m_idx % 4]] += 2.0
    counts[_SIGN_DOSHA[s_idx % 4]] += 1.5
    # Dominant planets also tilt constitutional dosha
    p_map = {"Sun": "Pitta", "Mars": "Pitta", "Jupiter": "Kapha", "Venus": "Kapha", "Moon": "Kapha", "Saturn": "Vata", "Rahu": "Vata", "Mercury": "Vata"}
    for p, dp in p_map.items():
        if chart["planets"][p]["house"] in (1, 4, 10):
            counts[dp] += 0.8

    tot = sum(counts.values())
    vata = round(counts["Vata"] / tot * 100)
    pitta = round(counts["Pitta"] / tot * 100)
    kapha = max(0, 100 - vata - pitta)
    dominant = max([("Vata", vata), ("Pitta", pitta), ("Kapha", kapha)], key=lambda x: x[1])[0]

    tips = {
        "Vata": (
            "Regular sleep & warm freshly cooked meals support calm nerves, joints and digestion.",
            "नियमित नींद, ताज़ा गुनगुना भोजन और हल्का तेल-अभ्यंग वात को शांत रखता है।",
        ),
        "Pitta": (
            "Stay hydrated, favour cooling fruits/greens and avoid excessive midday heat or spicy excess.",
            "पर्याप्त जल पिएँ, शीतल फल-सब्ज़ियाँ लें और अत्यधिक क्रोध व तीखे भोजन से बचें।",
        ),
        "Kapha": (
            "Daily brisk movement, light warm meals and morning pranayama keep energy and immunity brisk.",
            "दैनिक व्यायाम, हल्का सुपाच्य भोजन और प्रातः प्राणायाम ऊर्जा व प्रतिरोधक क्षमता बढ़ाता है।",
        ),
    }
    dosha_hi = {"Vata": "वात", "Pitta": "पित्त", "Kapha": "कफ"}
    return {
        "dominant": dominant,
        "dominant_label": dosha_hi[dominant] if hi else dominant,
        "vata_pct": vata,
        "pitta_pct": pitta,
        "kapha_pct": kapha,
        "advice": tips[dominant][1 if hi else 0],
    }


def compute_health_index(
    chart: dict,
    dt_local: datetime,
    tz: str,
    lat: float,
    lon: float,
    lang: str = "en",
    settings: eph.Settings = eph.Settings(),
    at: datetime | None = None,
) -> dict[str, Any]:
    """Compute classical Vedic Health Index (0..100), 6 pillars, Tridosha balance, and watch-points."""
    hi = lang == "hi"
    planets = chart["planets"]
    lagna_idx = chart["lagna"]["sign_index"] - 1
    lord1 = SIGN_LORDS[lagna_idx]
    h6_idx = (lagna_idx + 5) % 12
    h8_idx = (lagna_idx + 7) % 12
    h12_idx = (lagna_idx + 11) % 12
    lord6 = SIGN_LORDS[h6_idx]
    lord8 = SIGN_LORDS[h8_idx]

    jd = chart["julian_day_ut"]
    madhya, _ = eph.sripati_cusps(jd, lat, lon, settings)
    bala = _sb.compute_shadbala(chart, dt_local.replace(tzinfo=None), tz, lat, lon, madhya, settings)
    av = _av.from_chart(chart)
    affs = _aff.analyse(chart)
    dasha_now = _dasha.vimshottari(dt_local.replace(tzinfo=None), tz, settings, levels=3, at=(at or datetime.now()).replace(tzinfo=None))

    shad_by_p = {r["planet"]: r for r in bala["shadbala"]}
    bhava_by_h = {r["house"]: r for r in bala["bhavabala"]}

    def ratio_of(p: str) -> float:
        return shad_by_p[p]["ratio"] if p in shad_by_p else 1.0

    def sav_of(s_idx: int) -> int:
        return av["sav"][s_idx]

    occ_by_h: dict[int, list[str]] = {h: [] for h in range(1, 13)}
    for pn, pv in planets.items():
        occ_by_h[pv["house"]].append(pn)

    aff_planets = {p for a in affs for p in a["planets"] if a["severity"] >= 2}
    health_affs = [
        {"id": a["id"], "severity": a["severity"], "text": _aff.describe(a, lang), "houses": a["houses"]}
        for a in affs
        if set(a["houses"]) & {1, 6, 8, 12}
    ]

    # 1. Lagna & 1st Lord Vitality (25%)
    l1_dig = _DIG_PTS.get(planets[lord1]["dignity"], 0.0)
    l1_rat = ratio_of(lord1)
    sav1 = sav_of(lagna_idx)
    h1_ben = sum(1 for p in occ_by_h[1] if p in _BENEFICS)
    h1_mal = sum(1 for p in occ_by_h[1] if p in _MALEFICS)
    s_lagna = _clamp(58 + l1_dig + (l1_rat - 1.0) * 20 + (sav1 - 28) * 1.4 + h1_ben * 6 - h1_mal * 6 - (8 if lord1 in aff_planets else 0))

    # 2. Sun Immunity & Prana (20%)
    sun_dig = _DIG_PTS.get(planets["Sun"]["dignity"], 0.0)
    sun_rat = ratio_of("Sun")
    sun_bav = av["bav"]["Sun"][planets["Sun"]["sign_index"] - 1]
    s_sun = _clamp(56 + sun_dig + (sun_rat - 1.0) * 20 + (sun_bav - 4) * 3 - (10 if "Sun" in aff_planets else 0))

    # 3. Moon Mind & Fluids (15%)
    moon_dig = _DIG_PTS.get(planets["Moon"]["dignity"], 0.0)
    moon_rat = ratio_of("Moon")
    elong = (planets["Moon"]["longitude"] - planets["Sun"]["longitude"]) % 360.0
    waxing = elong <= 180.0
    s_moon = _clamp(56 + moon_dig + (moon_rat - 1.0) * 18 + (8 if waxing else -4) - (10 if "Moon" in aff_planets else 0))

    # 4. 6th House Resistance (15%)
    sav6 = sav_of(h6_idx)
    l6_rat = ratio_of(lord6)
    l6_dig = _DIG_PTS.get(planets[lord6]["dignity"], 0.0)
    upachaya6 = 7 if planets[lord6]["house"] in (3, 6, 10, 11) else 0
    s_sixth = _clamp(54 + (sav6 - 28) * 1.6 + (l6_rat - 1.0) * 16 + l6_dig * 0.4 + upachaya6)

    # 5. 8th House Longevity Shield & Saturn (15%)
    sav8 = sav_of(h8_idx)
    sat_rat = ratio_of("Saturn")
    sat_dig = _DIG_PTS.get(planets["Saturn"]["dignity"], 0.0)
    l8_bonus = 7 if planets[lord8]["house"] in (1, 5, 8, 9) else (-5 if planets[lord8]["dignity"] == "debilitated" else 0)
    s_eighth = _clamp(54 + (sav8 - 28) * 1.5 + (sat_rat - 1.0) * 16 + sat_dig * 0.5 + l8_bonus)

    # 6. Shashtamsa (D6) Constitution (10%)
    d6_bonus = (
        _sign_dignity_bonus(lord1, planets[lord1]["vargas"]["D6"]) * 0.8
        + _sign_dignity_bonus("Sun", planets["Sun"]["vargas"]["D6"]) * 0.6
        + _sign_dignity_bonus("Moon", planets["Moon"]["vargas"]["D6"]) * 0.6
    )
    sav12 = sav_of(h12_idx)
    s_d6 = _clamp(58 + d6_bonus + (sav12 - 28) * 0.8)

    pillars = [
        {
            "key": "lagna_vitality",
            "title": "शारीरिक बल व लग्न शक्ति" if hi else "Physical Vitality (Lagna)",
            "weight_pct": 25,
            "score": s_lagna,
            "detail": (
                f"लग्नेश {lord1} ({planets[lord1]['dignity']}) · षड्बल अनुपात {l1_rat:.2f} · लग्न SAV {sav1}"
                if hi else f"Lagna Lord {lord1} ({planets[lord1]['dignity']}) · Shad Bala ratio {l1_rat:.2f} · H1 SAV {sav1}"
            ),
        },
        {
            "key": "sun_immunity",
            "title": "रोग प्रतिरोधकता व प्राण (सूर्य)" if hi else "Immunity & Prana (Sun)",
            "weight_pct": 20,
            "score": s_sun,
            "detail": (
                f"सूर्य ({planets['Sun']['dignity']}) · षड्बल अनुपात {sun_rat:.2f} · सूर्य BAV {sun_bav}"
                if hi else f"Sun ({planets['Sun']['dignity']}) · Shad Bala ratio {sun_rat:.2f} · Sun BAV {sun_bav}"
            ),
        },
        {
            "key": "moon_mind",
            "title": "मानसिक संतुलन व मन (चंद्र)" if hi else "Mental Resilience (Moon)",
            "weight_pct": 15,
            "score": s_moon,
            "detail": (
                f"चंद्र ({planets['Moon']['dignity']}, {'शुक्ल पक्ष' if waxing else 'कृष्ण पक्ष'}) · अनुपात {moon_rat:.2f}"
                if hi else f"Moon ({planets['Moon']['dignity']}, {'Waxing' if waxing else 'Waning'}) · ratio {moon_rat:.2f}"
            ),
        },
        {
            "key": "sixth_resistance",
            "title": "रोग प्रतिरोध व षष्ठ भाव" if hi else "Disease Resistance (6th House)",
            "weight_pct": 15,
            "score": s_sixth,
            "detail": (
                f"षष्ठेश {lord6} भाव {planets[lord6]['house']} में · H6 SAV {sav6} · भाव बल {bhava_by_h[6]['rupas']:.1f} रूप"
                if hi else f"6th Lord {lord6} in H{planets[lord6]['house']} · H6 SAV {sav6} · Bhava Bala {bhava_by_h[6]['rupas']:.1f} Rupas"
            ),
        },
        {
            "key": "eighth_shield",
            "title": "आयु व दीर्घकालिक रक्षा (अष्टम/शनि)" if hi else "Longevity Shield (8th & Saturn)",
            "weight_pct": 15,
            "score": s_eighth,
            "detail": (
                f"शनि अनुपात {sat_rat:.2f} · अष्टमेश {lord8} · H8 SAV {sav8}"
                if hi else f"Saturn ratio {sat_rat:.2f} · 8th Lord {lord8} · H8 SAV {sav8}"
            ),
        },
        {
            "key": "d6_constitution",
            "title": "षष्टांश (D6) एवं देह प्रकृति" if hi else "Shashtamsa (D6) Constitution",
            "weight_pct": 10,
            "score": s_d6,
            "detail": (
                f"D6 में लग्नेश {lord1}: {planets[lord1]['vargas']['D6']} · सूर्य: {planets['Sun']['vargas']['D6']}"
                if hi else f"D6 {lord1}: {planets[lord1]['vargas']['D6']} · Sun: {planets['Sun']['vargas']['D6']}"
            ),
        },
    ]

    overall = int(round(sum(p["score"] * (p["weight_pct"] / 100.0) for p in pillars)))
    tier_code, tier_label, tier_chip = _tier(overall, hi)

    cur_dasha = dasha_now.get("current", [])
    dasha_sensitive = [
        p for p in cur_dasha[:2]
        if p in planets and (planets[p]["house"] in (6, 8, 12) or p in (lord6, lord8))
    ]
    if dasha_sensitive:
        dasha_note = (
            f"वर्तमान दशा ({' / '.join(cur_dasha)}) में {', '.join(dasha_sensitive)} स्वास्थ्य/षष्ठ-अष्टम भाव से जुड़ा है — संतुलित दिनचर्या व समय पर जाँच उपयोगी है।"
            if hi else f"Running dasha ({' / '.join(cur_dasha)}) activates {', '.join(dasha_sensitive)} across health houses (6/8/12) — steady routine & preventive checkups help."
        )
    else:
        dasha_note = (
            f"वर्तमान दशा ({' / '.join(cur_dasha)}) सामान्यतः स्थिर ऊर्जा का संकेत देती है।"
            if hi else f"Running dasha ({' / '.join(cur_dasha)}) stays broadly supportive for vitality."
        )

    watch_planets = list(dict.fromkeys([lord1, "Sun", lord6, lord8]))
    health_watch = _nak.health_for(chart, lang, watch_planets)

    return {
        "overall_score": overall,
        "tier": tier_code,
        "tier_label": tier_label,
        "tier_chip": tier_chip,
        "lagna_sign": chart["lagna"]["sign"],
        "lagna_lord": lord1,
        "strongest_planet": bala["strongest_planet"],
        "sav_lagna": sav1,
        "sav_sixth": sav6,
        "pillars": pillars,
        "tridosha": _tridosha_profile(chart, hi),
        "dasha_current": cur_dasha,
        "dasha_health_note": dasha_note,
        "afflictions": health_affs[:6],
        "health_watch": health_watch,
        "disclaimer": (
            "ज्योतिषीय स्वास्थ्य सूचकांक पारंपरिक ग्रह-बल संकेतक है, चिकित्सकीय निदान नहीं। किसी भी स्वास्थ्य समस्या के लिए योग्य चिकित्सक से परामर्श लें।"
            if hi else "This Vedic Health Index reflects classical planetary strength indicators, not medical diagnosis. Always consult a qualified physician for medical advice."
        ),
        "source": "BPHS (Lagna, Roga/Ayus Bhava, Shad Bala, D6 Shashtamsa, SAV) & R.P. Gaur (Nakshatra health watch)",
    }
