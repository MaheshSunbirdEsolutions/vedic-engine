"""Tajika Varshaphal (Annual Solar Return Astrology) per classical Tajika Neelakanthi.

Provides:
- Exact Solar Return Julian Day finder (transit Sun == natal Sun) & Varsha chart
- Muntha & Muntha Pati (sign, house in Solar Return, dignity & lord aspect)
- Pancha-Adhikari (5 Office Bearers), Panchavargiya Bala (0-20 Vishwapala),
  Harsha Bala (0-20), and Varshash (Year Lord) selection with annual overview
- Annual Dashas: Vimshottari Mudda Dasha (MD/AD) & Patyayini Dasha
- Tajika Aspects (Deepthaamsha orbs) & 16 classical Tajika Yogas
- 30 Sahams (day/night reversal, 30° rule, formula, nakshatra & lord aspect check)
- Tri-Pataki Chakra (Vedha analysis) & Masapravesha (12 monthly solar returns)
"""
from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any

from . import annual, ephemeris as eph
from .chart import build_chart, dms, nakshatra, sign_index, varga_sign
from .constants import DASHA_ORDER, DASHA_YEARS, ENEMIES, EXALTATION, FRIENDS, NAKSHATRA_SPAN, SIGN_LORDS, SIGNS

TAJIKA_PLANETS = ("Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn")

# Deepthaamsha (orb radii in degrees) from Tajika Neelakanthi
DEEPTHAAMSHA = {
    "Sun": 15.0, "Moon": 12.0, "Mars": 8.0, "Mercury": 7.0,
    "Jupiter": 9.0, "Venus": 7.0, "Saturn": 9.0,
}

# Aspect angle -> (name, aspect_type, nature)
_TAJIKA_ASPECT_ANGLES = (
    (0.0, "Conjunction", "guhya_strong", "favorable"),
    (60.0, "Sextile", "pratyaksha_maitri", "favorable"),
    (90.0, "Square", "pratyaksha_shatru", "challenging"),
    (120.0, "Trine", "pratyaksha_maitri", "favorable"),
    (180.0, "Opposition", "pratyaksha_shatru_sep", "challenging"),
)

# Classical Egyptian Bounds / Hadda spans within each 30° sign: [(end_deg, lord), ...]
_HADDA_TABLE = {
    0: [(6, "Jupiter"), (12, "Venus"), (20, "Mercury"), (25, "Mars"), (30, "Saturn")],
    1: [(8, "Venus"), (14, "Mercury"), (22, "Jupiter"), (27, "Saturn"), (30, "Mars")],
    2: [(6, "Mercury"), (12, "Jupiter"), (17, "Venus"), (24, "Mars"), (30, "Saturn")],
    3: [(7, "Mars"), (13, "Venus"), (19, "Mercury"), (26, "Jupiter"), (30, "Saturn")],
    4: [(6, "Jupiter"), (11, "Venus"), (18, "Saturn"), (24, "Mercury"), (30, "Mars")],
    5: [(7, "Mercury"), (17, "Venus"), (21, "Jupiter"), (28, "Mars"), (30, "Saturn")],
    6: [(6, "Saturn"), (14, "Mercury"), (21, "Jupiter"), (28, "Venus"), (30, "Mars")],
    7: [(7, "Mars"), (11, "Venus"), (19, "Mercury"), (24, "Jupiter"), (30, "Saturn")],
    8: [(12, "Jupiter"), (17, "Venus"), (21, "Mercury"), (26, "Saturn"), (30, "Mars")],
    9: [(7, "Mercury"), (14, "Jupiter"), (22, "Venus"), (26, "Saturn"), (30, "Mars")],
    10: [(7, "Mercury"), (13, "Venus"), (20, "Jupiter"), (25, "Mars"), (30, "Saturn")],
    11: [(12, "Venus"), (16, "Jupiter"), (19, "Mercury"), (28, "Mars"), (30, "Saturn")],
}

# Tri-Rashi lords: sign_idx -> (day_lord, night_lord) per Tajika Neelakanthi
_TRIRASHI_LORDS = {
    0: ("Sun", "Jupiter"), 1: ("Venus", "Moon"), 2: ("Saturn", "Mercury"), 3: ("Venus", "Mars"),
    4: ("Jupiter", "Sun"), 5: ("Moon", "Venus"), 6: ("Mercury", "Saturn"), 7: ("Mars", "Venus"),
    8: ("Saturn", "Sun"), 9: ("Mars", "Moon"), 10: ("Jupiter", "Saturn"), 11: ("Moon", "Mars"),
}

_HARSHA_HOUSES = {"Sun": 9, "Moon": 3, "Mars": 6, "Mercury": 1, "Jupiter": 11, "Venus": 5, "Saturn": 12}

_REL_FACTOR = {
    "own": 1.0,
    "adhimitra": 0.75,
    "mitra": 0.50,
    "sama": 0.375,
    "shatru": 0.25,
    "adhishatru": 0.125,
}

_MUNTHA_NOTES = {
    1: ("Muntha in Lagna brings self-confidence, health focus, and new initiatives.",
        "लग्न में मुंथा आत्मविश्वास, स्वास्थ्य जागरूकता और नई शुरुआत लाती है।"),
    2: ("Muntha in the 2nd supports finances, savings, and family matters.",
        "द्वितीय भाव में मुंथा धन, बचत और पारिवारिक मामलों को बल देती है।"),
    3: ("Muntha in the 3rd boosts courage, communication, short travels, and effort.",
        "तृतीय भाव में मुंथा साहस, संवाद, छोटी यात्रा और पराक्रम बढ़ाती है।"),
    4: ("Muntha in the 4th tests domestic peace, property, and mother's well-being; stay patient.",
        "चतुर्थ भाव में मुंथा गृह-शांति, संपत्ति और माता के स्वास्थ्य में सावधानी माँगती है।"),
    5: ("Muntha in the 5th favours intellect, education, creativity, and children.",
        "पंचम भाव में मुंथा बुद्धि, शिक्षा, रचनात्मकता और संतान सुख के लिए शुभ है।"),
    6: ("Muntha in the 6th signals competition, health vigilance, and debt/work stress.",
        "षष्ठ भाव में मुंथा प्रतिस्पर्धा, स्वास्थ्य सतर्कता और कार्य-दबाव दर्शाती है।"),
    7: ("Muntha in the 7th demands diplomacy in partnerships, spouse health, and contracts.",
        "सप्तम भाव में मुंथा साझेदारी, जीवनसाथी और समझौतों में संयम माँगती है।"),
    8: ("Muntha in the 8th indicates sudden changes and need for caution and health care.",
        "अष्टम भाव में मुंथा अचानक बदलाव और स्वास्थ्य/निर्णय में सावधानी दर्शाती है।"),
    9: ("Muntha in the 9th brings luck, mentors, higher learning, and righteous progress.",
        "नवम भाव में मुंथा भाग्य, गुरु कृपा, उच्च शिक्षा और धर्म-प्रगति देती है।"),
    10: ("Muntha in the 10th activates career growth, authority, and public recognition.",
        "दशम भाव में मुंथा करियर प्रगति, पद-प्रतिष्ठा और कार्य-सफलता को प्रबल करती है।"),
    11: ("Muntha in the 11th favours gains, income, friends, and fulfillment of ambitions.",
        "एकादश भाव में मुंथा लाभ, आय वृद्धि, मित्रों और इच्छापूर्ति के लिए उत्तम है।"),
    12: ("Muntha in the 12th brings higher expenses, foreign links, or quiet introspection.",
        "द्वादश भाव में मुंथा खर्च, विदेश संपर्क या एकांत चिंतन बढ़ाती है।"),
}

_SAHAM_DEFS = [
    ("punya", "Punya Saham", "पुण्य सहम", ("Moon", "Sun", "ASC"), ("Sun", "Moon", "ASC"),
     "Fortune, merit, and overall auspicious flow", "सौभाग्य, पुण्य और समग्र शुभता"),
    ("vidya", "Vidya Saham", "विद्या सहम", ("Sun", "Moon", "ASC"), ("Moon", "Sun", "ASC"),
     "Education, learning, and intellectual growth", "शिक्षा, अध्ययन और बौद्धिक उन्नति"),
    ("yasha", "Yasha Saham", "यश सहम", ("Jupiter", "Punya", "ASC"), ("Punya", "Jupiter", "ASC"),
     "Fame, recognition, and social honour", "यश, सम्मान और सामाजिक प्रतिष्ठा"),
    ("mitra", "Mitra Saham", "मित्र सहम", ("Jupiter", "Punya", "Venus"), ("Punya", "Jupiter", "Venus"),
     "Friendships, allies, and helpful networks", "मित्रता, सहयोगी और उपयोगी संपर्क"),
    ("mahatmya", "Mahatmya Saham", "माहात्म्य सहम", ("Punya", "Mars", "ASC"), ("Mars", "Punya", "ASC"),
     "Greatness, influence, and leadership", "प्रभाव, नेतृत्व और गौरव"),
    ("asha", "Asha Saham", "आशा सहम", ("Saturn", "Mars", "ASC"), ("Mars", "Saturn", "ASC"),
     "Hopes, aspirations, and goal realization", "आशाओं और लक्ष्यों की पूर्ति"),
    ("samarthya", "Samarthya Saham", "सामर्थ्य सहम", ("Mars", "HL:1", "ASC"), ("HL:1", "Mars", "ASC"),
     "Capability, vitality, and execution power", "क्षमता, पराक्रम और कार्य-शक्ति"),
    ("bhratri", "Bhratri Saham", "भ्रातृ सहम", ("Jupiter", "Saturn", "ASC"), ("Saturn", "Jupiter", "ASC"),
     "Siblings, teamwork, and courage", "भाई-बहन और सहयोग"),
    ("gaurava", "Gaurava Saham", "गौरव सहम", ("Jupiter", "Moon", "Sun"), ("Moon", "Jupiter", "Sun"),
     "Respect, dignity, and stature", "मान-सम्मान और प्रतिष्ठा"),
    ("pitru", "Pitru Saham", "पितृ सहम", ("Saturn", "Sun", "ASC"), ("Sun", "Saturn", "ASC"),
     "Father, elders, and paternal support", "पिता और वरिष्ठों से संबंध/सहयोग"),
    ("rajya", "Rajya Saham", "राज्य सहम", ("Saturn", "Sun", "ASC"), ("Sun", "Saturn", "ASC"),
     "Authority, government favour, and status", "राजयोग, प्रशासनिक लाभ और पद"),
    ("matru", "Matru Saham", "मातृ सहम", ("Moon", "Venus", "ASC"), ("Venus", "Moon", "ASC"),
     "Mother, home, and emotional nourishment", "माता, घर और मानसिक सुख"),
    ("putra", "Putra Saham", "पुत्र सहम", ("Jupiter", "Moon", "ASC"), ("Moon", "Jupiter", "ASC"),
     "Children, progeny, and creative joy", "संतान सुख और रचनात्मकता"),
    ("jeeva", "Jeeva Saham", "जीव सहम", ("Saturn", "Jupiter", "ASC"), ("Jupiter", "Saturn", "ASC"),
     "Longevity, resilience, and life force", "आयु, जीवनी शक्ति और स्वास्थ्य"),
    ("karma", "Karma Saham", "कर्म सहम", ("Mars", "Mercury", "ASC"), ("Mercury", "Mars", "ASC"),
     "Profession, actions, and career output", "कर्म, आजीविका और कार्यक्षेत्र"),
    ("roga", "Roga Saham", "रोग सहम", ("ASC", "Moon", "ASC"), ("Moon", "ASC", "ASC"),
     "Health vulnerabilities and recovery care", "स्वास्थ्य सावधानी और रोग प्रतिरोध"),
    ("bandhu", "Bandhu Saham", "बंधु सहम", ("Mercury", "Moon", "ASC"), ("Moon", "Mercury", "ASC"),
     "Relatives, property, and domestic bonds", "बंधु-बांधव, वाहन और संपत्ति"),
    ("mrityu", "Mrityu Saham", "मृत्यु सहम", ("HL:8", "Moon", "Saturn"), ("HL:8", "Moon", "Saturn"),
     "Transformation, crisis caution, and longevity check", "संकट सावधानी और परिवर्तन"),
    ("paradesha", "Paradesha Saham", "परदेश सहम", ("HL:9", "HL:1", "ASC"), ("HL:9", "HL:1", "ASC"),
     "Foreign travel, relocation, and distant journeys", "विदेश यात्रा और दूरस्थ अवसर"),
    ("artha", "Artha Saham", "अर्थ सहम", ("HL:2", "HL:1", "ASC"), ("HL:2", "HL:1", "ASC"),
     "Wealth accumulation, savings, and resources", "धन संचय, आर्थिक लाभ और संसाधन"),
    ("vanik", "Vanik Saham", "वणिक सहम", ("Moon", "Mercury", "ASC"), ("Mercury", "Moon", "ASC"),
     "Trade, commerce, and business transactions", "व्यापार, वाणिज्य और सौदे"),
    ("karyasiddhi", "Karya Siddhi Saham", "कार्य सिद्धि सहम", ("Saturn", "Sun", "HL:1"), ("Sun", "Saturn", "HL:1"),
     "Completion of undertakings and breakthroughs", "कार्यों की सिद्धि और सफलता"),
    ("vivaha", "Vivaha Saham", "विवाह सहम", ("Venus", "Saturn", "ASC"), ("Saturn", "Venus", "ASC"),
     "Marriage, partnerships, and romantic harmony", "विवाह, दांपत्य और संबंध सुख"),
    ("santapa", "Santapa Saham", "संताप सहम", ("Saturn", "Moon", "Mars"), ("Moon", "Saturn", "Mars"),
     "Mental stress and worries to manage", "मानसिक तनाव और चिंता निवारण"),
    ("shraddha", "Shraddha Saham", "श्रद्धा सहम", ("Venus", "Mars", "ASC"), ("Mars", "Venus", "ASC"),
     "Devotion, faith, and sincerity", "श्रद्धा, आस्था और निष्ठा"),
    ("preeti", "Preeti Saham", "प्रीति सहम", ("Vidya", "Punya", "ASC"), ("Punya", "Vidya", "ASC"),
     "Affection, bonding, and mutual warmth", "प्रेम, सद्भाव और आत्मीयता"),
    ("jadya", "Jadya Saham", "जाड्य सहम", ("Mars", "Saturn", "Mercury"), ("Saturn", "Mars", "Mercury"),
     "Sluggishness, delays, and blocks to overcome", "आलस्य, विलंब और अवरोध"),
    ("vyapara", "Vyapara Saham", "व्यापार सहम", ("Mars", "Saturn", "ASC"), ("Saturn", "Mars", "ASC"),
     "Business execution, contracts, and effort", "व्यावसायिक विस्तार और अनुबंध"),
    ("shatru", "Shatru Saham", "शत्रु सहम", ("Mars", "Saturn", "ASC"), ("Saturn", "Mars", "ASC"),
     "Rivals, disputes, and litigation", "शत्रु, विवाद और प्रतिस्पर्धा"),
    ("labha", "Labha Saham", "लाभ सहम", ("HL:11", "HL:1", "ASC"), ("HL:11", "HL:1", "ASC"),
     "Gains, income inflows, and fulfillment", "आर्थिक लाभ और मनोकामना पूर्ति"),
]


def _signed_angle(a: float, b: float) -> float:
    return ((a - b + 180.0) % 360.0) - 180.0


def _sun_return_jd(target_sun_lon: float, approx_local: datetime, tz: str,
                   s: eph.Settings = eph.Settings()) -> float:
    """Find the exact Julian Day near `approx_local` when sidereal Sun hits `target_sun_lon`."""
    center = eph.local_to_jd(approx_local.replace(tzinfo=None), tz)
    start, end = center - 5.0, center + 5.0
    step = 0.25
    jd = start
    while jd < end:
        a = _signed_angle(eph.body_longitude(jd, "Sun", s), target_sun_lon)
        b = _signed_angle(eph.body_longitude(jd + step, "Sun", s), target_sun_lon)
        if a <= 0.0 < b or (a < 0.0 and b >= 0.0):
            if abs(a - b) < 30.0:
                lo, hi = jd, jd + step
                for _ in range(52):
                    mid = (lo + hi) / 2.0
                    fm = _signed_angle(eph.body_longitude(mid, "Sun", s), target_sun_lon)
                    if a * fm <= 0.0:
                        hi = mid
                    else:
                        lo, a = mid, fm
                return (lo + hi) / 2.0
        jd += step
    raise RuntimeError("Solar Return could not be bracketed in search window")


def solar_return_jd(birth_jd: float, year: int, tz: str, s: eph.Settings = eph.Settings()) -> float:
    """Exact Julian Day when transiting Sun returns to its natal sidereal longitude in `year`."""
    natal_sun = eph.body_longitude(birth_jd, "Sun", s)
    b = eph.jd_to_datetime(birth_jd, tz)
    try:
        anniv = b.replace(year=year)
    except ValueError:  # Feb 29
        anniv = b.replace(year=year, day=28)
    return _sun_return_jd(natal_sun, anniv, tz, s)


def _is_daytime(jd: float, lat: float, lon: float, tz: str) -> bool:
    local = eph.jd_to_datetime(jd, tz)
    midnight = local.replace(hour=0, minute=0, second=0, microsecond=0, tzinfo=None)
    rise, sett = eph.sunrise_sunset(eph.local_to_jd(midnight, tz), lat, lon)
    return rise <= jd < sett


def _hadda_lord(lon: float) -> str:
    s_idx = sign_index(lon)
    deg = lon % 30.0
    for lim, lord in _HADDA_TABLE[s_idx]:
        if deg < lim:
            return lord
    return _HADDA_TABLE[s_idx][-1][1]


def _compound_relation(planet: str, lord: str, planets: dict[str, dict[str, Any]]) -> str:
    """Panchadha Maitri (compound natural + temporary relationship) relative to `planet`."""
    if planet == lord:
        return "own"
    nat = 1 if lord in FRIENDS[planet] else (-1 if lord in ENEMIES[planet] else 0)
    p_sign = planets[planet]["sign_index"]
    l_sign = planets[lord]["sign_index"]
    rel_house = (l_sign - p_sign) % 12 + 1
    temp = 1 if rel_house in (2, 3, 4, 10, 11, 12) else -1
    return {2: "adhimitra", 1: "mitra", 0: "sama", -1: "shatru", -2: "adhishatru"}[nat + temp]


def _panchavargiya_bala(planets: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """5-fold Tajika dignity (Kshetra, Uchcha, Hadda, Drekkana, Navamsha) scaled 0..20 Vishwapala."""
    out: dict[str, dict[str, Any]] = {}
    for p in TAJIKA_PLANETS:
        lon = planets[p]["longitude"]
        rashi_lord = SIGN_LORDS[sign_index(lon)]
        kshetra = 30.0 * _REL_FACTOR[_compound_relation(p, rashi_lord, planets)]

        ex_sign, ex_deg = EXALTATION[p]
        deb_lon = ((ex_sign + 6) % 12) * 30.0 + ex_deg
        uchcha = 20.0 * abs(_signed_angle(lon, deb_lon)) / 180.0

        hadda = 15.0 * _REL_FACTOR[_compound_relation(p, _hadda_lord(lon), planets)]
        d3_lord = SIGN_LORDS[varga_sign(lon, 3)]
        drekkana = 10.0 * _REL_FACTOR[_compound_relation(p, d3_lord, planets)]
        d9_lord = SIGN_LORDS[varga_sign(lon, 9)]
        navamsha = 5.0 * _REL_FACTOR[_compound_relation(p, d9_lord, planets)]

        raw_total = round(kshetra + uchcha + hadda + drekkana + navamsha, 2)
        vishwapala = round(raw_total / 4.0, 2)
        grade = "strong" if vishwapala >= 10.0 else ("moderate" if vishwapala >= 5.0 else "weak")
        out[p] = {
            "planet": p,
            "kshetra": round(kshetra, 2),
            "uchcha": round(uchcha, 2),
            "hadda": round(hadda, 2),
            "drekkana": round(drekkana, 2),
            "navamsha": round(navamsha, 2),
            "raw_total": raw_total,
            "total": vishwapala,
            "grade": grade,
        }
    return out


def _harsha_bala(planets: dict[str, dict[str, Any]], is_day: bool) -> dict[str, dict[str, Any]]:
    """Tajika 4-fold Harsha Bala (0..20 points in steps of 5)."""
    day_set = {"Sun", "Jupiter", "Saturn", "Mercury"}
    night_set = {"Moon", "Mars", "Venus", "Mercury"}
    active_set = day_set if is_day else night_set
    out: dict[str, dict[str, Any]] = {}
    for p in TAJIKA_PLANETS:
        pd = planets[p]
        sthana = 5 if pd["house"] == _HARSHA_HOUSES[p] else 0
        uchcha_own = 5 if pd.get("dignity") in ("exalted", "moolatrikona", "own") else 0
        s_idx = pd["sign_index"] - 1
        female_sign = s_idx % 2 == 1
        gender_sign = 5 if ((p in ("Moon", "Venus") and female_sign) or (p not in ("Moon", "Venus") and not female_sign)) else 0
        dina_ratri = 5 if p in active_set else 0
        out[p] = {
            "planet": p,
            "sthana": sthana,
            "uchcha_own": uchcha_own,
            "gender_sign": gender_sign,
            "dina_ratri": dina_ratri,
            "total": sthana + uchcha_own + gender_sign + dina_ratri,
        }
    return out


def _pair_aspect(lon_a: float, orb_a: float, lon_b: float, orb_b: float,
                 speed_a: float = 0.0, speed_b: float = 0.0) -> dict[str, Any] | None:
    """Return strongest matching Tajika aspect within combined Deepthaamsha orb, or None."""
    max_orb = (orb_a + orb_b) / 2.0
    sep = abs(_signed_angle(lon_a, lon_b))
    best = None
    for target_deg, name, asp_type, nature in _TAJIKA_ASPECT_ANGLES:
        orb = abs(sep - target_deg)
        if orb <= max_orb and (best is None or orb < best["orb_deg"]):
            fut_sep = abs(_signed_angle(lon_a + speed_a * 0.05, lon_b + speed_b * 0.05))
            fut_orb = abs(fut_sep - target_deg)
            best = {
                "aspect": name,
                "angle": int(target_deg),
                "aspect_type": asp_type,
                "nature": nature,
                "orb_deg": round(orb, 3),
                "orb_dms": dms(orb),
                "max_orb": max_orb,
                "applying": fut_orb < orb,
            }
    return best


def _tajika_aspects_and_yogas(sr_planets: dict[str, dict[str, Any]], sr_asc_lon: float,
                              speeds: dict[str, float], pb: dict[str, dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Compute pairwise Tajika aspects and detect applicable classical Tajika Yogas."""
    ordered = sorted(TAJIKA_PLANETS, key=lambda p: abs(speeds[p]), reverse=True)
    aspects: list[dict[str, Any]] = []
    pair_map: dict[tuple[str, str], dict[str, Any]] = {}

    for i, fast in enumerate(ordered):
        lon_f = sr_planets[fast]["longitude"]
        for slow in ordered[i + 1:]:
            lon_s = sr_planets[slow]["longitude"]
            hit = _pair_aspect(lon_f, DEEPTHAAMSHA[fast], lon_s, DEEPTHAAMSHA[slow], speeds[fast], speeds[slow])
            if hit:
                row = {"fast": fast, "slow": slow, **hit}
                aspects.append(row)
                pair_map[(fast, slow)] = row
                pair_map[(slow, fast)] = row

    aspects.sort(key=lambda x: x["orb_deg"])
    yogas: list[dict[str, Any]] = []
    seen_tags: set[tuple[str, tuple[str, ...]]] = set()

    def add_yoga(name: str, name_hi: str, planets_involved: list[str], nature: str,
                 desc_en: str, desc_hi: str, aspect: str = "") -> None:
        key = (name, tuple(sorted(planets_involved)))
        if key in seen_tags:
            return
        seen_tags.add(key)
        yogas.append({
            "name": name, "name_hi": name_hi, "planets": planets_involved,
            "aspect": aspect, "nature": nature, "description": desc_en, "description_hi": desc_hi,
        })

    houses_set = {sr_planets[p]["house"] for p in TAJIKA_PLANETS}
    if houses_set <= {1, 2, 4, 5, 7, 8, 10, 11}:
        add_yoga("Ikkabala Yoga", "इक्कबाल योग", list(TAJIKA_PLANETS), "favorable",
                 "All 7 planets occupy Kendras or Panapharas — prosperous, supportive year.",
                 "सभी 7 ग्रह केंद्र या पणफर भावों में हैं — समृद्धि व सहयोगपूर्ण वर्ष।")
    elif houses_set <= {3, 6, 9, 12}:
        add_yoga("Induvara Yoga", "इन्दुवार योग", list(TAJIKA_PLANETS), "challenging",
                 "All 7 planets occupy Apoklimas (3, 6, 9, 12) — extra effort needed.",
                 "सभी 7 ग्रह अपोक्लिम भावों (3, 6, 9, 12) में हैं — अधिक परिश्रम आवश्यक।")

    sr_lagna_lord = SIGN_LORDS[sign_index(sr_asc_lon)]
    lith_pairs = [a for a in aspects if a["applying"]]
    sep_pairs = [a for a in aspects if not a["applying"]]

    for a in lith_pairs[:8]:
        f, s_p = a["fast"], a["slow"]
        sub_type = "Purna Ithasala" if a["orb_deg"] <= 1.0 else "Vartamana Ithasala"
        radda = speeds[f] < 0 or speeds[s_p] < 0
        if radda:
            add_yoga("Radda Yoga", "रद्द योग", [f, s_p], "challenging",
                     f"Retrograde motion disturbs {f}–{s_p} Ithasala ({a['aspect']} {a['orb_dms']}); delays or rework likely.",
                     f"वक्री गति के कारण {f}–{s_p} इत्थशाल ({a['aspect']} {a['orb_dms']}) बाधित — कार्यों में विलंब संभव।",
                     a["aspect"])
        else:
            add_yoga(sub_type, "इत्थशाल योग", [f, s_p],
                     "favorable" if a["nature"] == "favorable" else "mixed",
                     f"{f} applies to {s_p} via {a['aspect']} ({a['orb_dms']}) — event fruition and momentum.",
                     f"{f} द्वारा {s_p} पर {a['aspect']} ({a['orb_dms']}) इत्थशाल — कार्य सिद्धि व प्रगति।",
                     a["aspect"])

    for a in sep_pairs[:5]:
        f, s_p = a["fast"], a["slow"]
        add_yoga("Ishrafa (Muthashila)", "ईसराफ योग", [f, s_p], "mixed",
                 f"{f} separates from {s_p} ({a['aspect']} {a['orb_dms']}) — opportunity passed or past-effort carryover.",
                 f"{f}, {s_p} से दूर हो रहा है ({a['aspect']} {a['orb_dms']}) — पुराने प्रयासों से फल या अवसर चूक।",
                 a["aspect"])

    for i, p1 in enumerate(TAJIKA_PLANETS):
        for p2 in TAJIKA_PLANETS[i + 1:]:
            if (p1, p2) in pair_map:
                continue
            for bridge in TAJIKA_PLANETS:
                if bridge in (p1, p2):
                    continue
                b1, b2 = pair_map.get((bridge, p1)), pair_map.get((bridge, p2))
                if not (b1 and b2) or b1["applying"] == b2["applying"]:
                    continue
                spd_b = abs(speeds[bridge])
                if spd_b > abs(speeds[p1]) and spd_b > abs(speeds[p2]):
                    add_yoga("Nakta Yoga", "नक्त योग", [p1, bridge, p2], "favorable",
                             f"Faster {bridge} transfers light between {p1} and {p2} — third-party mediation brings success.",
                             f"तीव्र गति ग्रह {bridge}, {p1} और {p2} के बीच मध्यस्थ बनकर कार्य सफल कराता है।")
                elif spd_b < abs(speeds[p1]) and spd_b < abs(speeds[p2]):
                    add_yoga("Yamaya Yoga", "यमया योग", [p1, bridge, p2], "favorable",
                             f"Slower {bridge} collects and bridges {p1} and {p2} — elder/institutional backing aids fulfillment.",
                             f"मंद गति ग्रह {bridge}, {p1} और {p2} को जोड़ता है — वरिष्ठ/संस्थागत सहयोग से सिद्धि।")

    moon_ithasala = [a for a in lith_pairs if "Moon" in (a["fast"], a["slow"])]
    other_ithasala = [a for a in lith_pairs if "Moon" not in (a["fast"], a["slow"])]
    if moon_ithasala and other_ithasala:
        m_partner = moon_ithasala[0]["slow"] if moon_ithasala[0]["fast"] == "Moon" else moon_ithasala[0]["fast"]
        o_pair = other_ithasala[0]
        if m_partner in (o_pair["fast"], o_pair["slow"]):
            if sr_planets["Moon"]["dignity"] in ("exalted", "own", "moolatrikona", "friend"):
                add_yoga("Kamboola Yoga", "कम्बूल योग", ["Moon", o_pair["fast"], o_pair["slow"]], "favorable",
                         f"Dignified Moon bridges Ithasala of {o_pair['fast']} and {o_pair['slow']} — major fulfillment.",
                         f"बली चंद्रमा, {o_pair['fast']} व {o_pair['slow']} के इत्थशाल से जुड़ा है — उत्तम कार्यसिद्धि।")
            else:
                add_yoga("Gairi-Kamboola Yoga", "गैरि-कम्बूल योग", ["Moon", o_pair["fast"], o_pair["slow"]], "mixed",
                         f"Kamboola involves weaker Moon dignity with {o_pair['fast']}–{o_pair['slow']} — partial results after effort.",
                         f"कमजोर चंद्र स्थिति में कम्बूल योग — प्रयास के बाद आंशिक सफलता।")
    elif not [a for a in aspects if "Moon" in (a["fast"], a["slow"])]:
        add_yoga("Khallasara Yoga", "खल्लासर योग", ["Moon"], "challenging",
                 "Moon forms no Tajika aspect within Deepthaamsha orb — slow progress on new starts.",
                 "चंद्रमा किसी ग्रह से ताजिक दृष्टि नहीं बना रहा — नए कार्यों में धीमी गति।")

    l_house = sr_planets[sr_lagna_lord]["house"]
    for a in lith_pairs:
        f, s_p = a["fast"], a["slow"]
        if sr_lagna_lord in (f, s_p) and l_house in (1, 4, 7, 10, 5, 9, 11) and pb[sr_lagna_lord]["total"] >= 10.0:
            add_yoga("Kuttha Yoga", "कुत्थ योग", [f, s_p], "favorable",
                     f"Strong Varsha Lagna lord {sr_lagna_lord} enters favourable Ithasala — rise in status and ease.",
                     f"बलवान वर्ष लग्नेश {sr_lagna_lord} शुभ इत्थशाल में — पद, सम्मान और सफलता।")
        if sr_lagna_lord in (f, s_p) and a["nature"] == "challenging" and sr_planets[s_p]["house"] in (6, 8, 12):
            add_yoga("Durapha Yoga", "दुराफ योग", [f, s_p], "challenging",
                     f"Lagna lord {sr_lagna_lord} in challenging Ithasala with dusthana planet — caution with stress/rivals.",
                     f"वर्ष लग्नेश {sr_lagna_lord} दुःस्थान ग्रह से कठिन इत्थशाल में — विवाद व तनाव से बचें।")
        if pb[f]["total"] < 8.0 and sr_planets[s_p]["house"] in (9, 10, 11) and pb[s_p]["total"] >= 10.0:
            add_yoga("Dutthotha-Davira Yoga", "दुत्थोथ-दावीर योग", [f, s_p], "favorable",
                     f"Strong {s_p} in 9/10/11 supports weaker {f} via Ithasala — rescue and timely help.",
                     f"9/10/11 में बली {s_p} कमजोर {f} को सहारा देता है — समय पर सहायता से काम बनेगा।")
        if pb[s_p]["total"] >= 10.0 and pb[f]["total"] < 6.0 and a["nature"] == "favorable":
            add_yoga("Duhphali-Kuttha Yoga", "दुःफलि-कुत्थ योग", [f, s_p], "favorable",
                     f"Slower stronger {s_p} in smooth Ithasala with weak {f} — steadiness conquers weakness.",
                     f"बली मंद ग्रह {s_p} का शुभ इत्थशाल स्थिर सफलता दिलाता है।")
        if any(m in (f, s_p) for m in ("Mars", "Saturn")) and a["angle"] in (90, 180):
            add_yoga("Manau Yoga", "मणौ योग", [f, s_p], "challenging",
                     f"Hard {a['angle']}° aspect involving Mars/Saturn creates friction or interruption.",
                     f"मंगल/शनि की {a['angle']}° कठिन दृष्टि कार्यों में रुकावट या मतभेद लाती है।")
        if (sr_planets[f]["longitude"] % 30.0) >= 28.0 and a["nature"] == "favorable":
            add_yoga("Tambira Yoga", "तम्बीर योग", [f, s_p], "favorable",
                     f"{f} at sign cusp entering harmonious Ithasala with {s_p} — sudden turn toward success.",
                     f"राशि अंत पर {f} का शुभ इत्थशाल — अचानक सकारात्मक मोड़।")

    return aspects, yogas


def _planet_sr_context(sr_houses: list[dict[str, Any]], sr_planets: dict[str, dict[str, Any]],
                       pb: dict[str, dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """Map each planet (including Rahu/Ketu) to its SR house, owned SR houses, and PB score."""
    owned: dict[str, list[int]] = {p: [] for p in sr_planets}
    for h in sr_houses:
        if h["lord"] in owned:
            owned[h["lord"]].append(h["house"])
    return {
        p: {
            "house": sr_planets[p]["house"],
            "owned_houses": owned[p],
            "strength": pb[p]["total"] if p in pb else None,
            "grade": pb[p]["grade"] if p in pb else None,
        }
        for p in sr_planets
    }


def _mudda_dasha(natal_moon_lon: float, completed_years: int, sr_jd: float, next_sr_jd: float,
                 tz: str, pctx: dict[str, dict[str, Any]], at_jd: float | None = None) -> dict[str, Any]:
    """Annual Vimshottari Mudda Dasha across `[sr_jd, next_sr_jd]` with SR house & strength metadata."""
    nak_idx = int(natal_moon_lon // NAKSHATRA_SPAN) % 27
    start_lord = DASHA_ORDER[(nak_idx + completed_years) % 9]
    idx = DASHA_ORDER.index(start_lord)
    seq = DASHA_ORDER[idx:] + DASHA_ORDER[:idx]
    total_days = next_sr_jd - sr_jd

    periods = []
    cur_md, cur_ad = None, None
    t = sr_jd
    for md_lord in seq:
        days = total_days * DASHA_YEARS[md_lord] / 120.0
        end = t + days
        md_active = at_jd is not None and (t <= at_jd < end)
        if md_active:
            cur_md = md_lord
        sub_idx = DASHA_ORDER.index(md_lord)
        sub_seq = DASHA_ORDER[sub_idx:] + DASHA_ORDER[:sub_idx]
        ads = []
        st = t
        for ad_lord in sub_seq:
            ad_days = days * DASHA_YEARS[ad_lord] / 120.0
            ad_end = st + ad_days
            ad_act = at_jd is not None and (st <= at_jd < ad_end)
            if ad_act:
                cur_ad = ad_lord
            ads.append({
                "lord": ad_lord,
                "days": round(ad_days, 2),
                "start": eph.jd_to_datetime(st, tz).isoformat(timespec="minutes"),
                "end": eph.jd_to_datetime(ad_end, tz).isoformat(timespec="minutes"),
                "active": ad_act,
            })
            st = ad_end
        ctx = pctx.get(md_lord, {})
        periods.append({
            "lord": md_lord,
            "days": round(days, 2),
            "start": eph.jd_to_datetime(t, tz).isoformat(timespec="minutes"),
            "end": eph.jd_to_datetime(end, tz).isoformat(timespec="minutes"),
            "active": md_active,
            "house": ctx.get("house"),
            "owned_houses": ctx.get("owned_houses", []),
            "strength": ctx.get("strength"),
            "grade": ctx.get("grade"),
            "sub": ads,
        })
        t = end

    return {
        "starting_lord": start_lord,
        "year_days": round(total_days, 4),
        "current": [x for x in (cur_md, cur_ad) if x],
        "periods": periods,
    }


def _patyayini_dasha(sr_planets: dict[str, dict[str, Any]], sr_asc_lon: float,
                     sr_jd: float, next_sr_jd: float, tz: str, pctx: dict[str, dict[str, Any]],
                     at_jd: float | None = None) -> dict[str, Any]:
    """Tajika Patyayini Dasha sorted by degrees-in-sign for Lagna + 7 planets."""
    items = [("Lagna", sr_asc_lon % 30.0)] + [(p, sr_planets[p]["longitude"] % 30.0) for p in TAJIKA_PLANETS]
    items.sort(key=lambda x: x[1])
    total_deg = items[-1][1] or 1.0
    total_days = next_sr_jd - sr_jd

    periods = []
    prev_d = 0.0
    t = sr_jd
    current = None
    for name, deg in items:
        span = max(0.0, deg - prev_d)
        days = total_days * (span / total_deg)
        end = t + days
        act = at_jd is not None and (t <= at_jd < end)
        if act:
            current = name
        ctx = pctx.get(name, {})
        periods.append({
            "lord": name,
            "degree_in_sign": round(deg, 3),
            "span_deg": round(span, 3),
            "days": round(days, 2),
            "start": eph.jd_to_datetime(t, tz).isoformat(timespec="minutes"),
            "end": eph.jd_to_datetime(end, tz).isoformat(timespec="minutes"),
            "active": act,
            "house": 1 if name == "Lagna" else ctx.get("house"),
            "strength": ctx.get("strength"),
        })
        prev_d, t = deg, end
    return {"current": current, "periods": periods}


def _format_tok(tok: str) -> str:
    if tok == "ASC":
        return "Lagna"
    if tok.startswith("HL:"):
        return f"H{tok.split(':')[1]} Lord"
    return tok


def _sahams(sr_planets: dict[str, dict[str, Any]], sr_asc_lon: float,
            speeds: dict[str, float], is_day: bool) -> list[dict[str, Any]]:
    """Compute classical annual Sahams with day/night reversal, 30° rule, nakshatra & lord aspect check."""
    sr_lagna_idx = sign_index(sr_asc_lon)
    resolved: dict[str, float] = {"ASC": sr_asc_lon, **{p: sr_planets[p]["longitude"] for p in TAJIKA_PLANETS}}

    def token_lon(tok: str) -> float:
        if tok in resolved:
            return resolved[tok]
        if tok.startswith("HL:"):
            h = int(tok.split(":")[1])
            lord = SIGN_LORDS[(sr_lagna_idx + h - 1) % 12]
            return sr_planets[lord]["longitude"]
        return resolved.get(tok, sr_asc_lon)

    rows: list[dict[str, Any]] = []
    for key, name_en, name_hi, day_t, night_t, desc_en, desc_hi in _SAHAM_DEFS:
        tA, tB, tC = day_t if is_day else night_t
        lonA, lonB, lonC = token_lon(tA), token_lon(tB), token_lon(tC)
        lon = (lonA - lonB + lonC) % 360.0
        rule_30 = ((lonA - lonB) % 360.0) < ((lonC - lonB) % 360.0)
        if rule_30:
            lon = (lon + 30.0) % 360.0
        resolved[name_en.split()[0]] = lon

        s_idx = sign_index(lon)
        s_house = (s_idx - sr_lagna_idx) % 12 + 1
        s_lord = SIGN_LORDS[s_idx]
        lord_lon = sr_planets[s_lord]["longitude"]
        asp = _pair_aspect(lord_lon, DEEPTHAAMSHA[s_lord], lon, 9.0, speeds[s_lord], 0.0)
        nak = nakshatra(lon)
        formula = f"{_format_tok(tA)} − {_format_tok(tB)} + {_format_tok(tC)}" + (" (+30°)" if rule_30 else "")
        rows.append({
            "key": key,
            "name": name_en,
            "name_hi": name_hi,
            "formula": formula,
            "rule_30_applied": rule_30,
            "longitude": round(lon, 4),
            "sign": SIGNS[s_idx],
            "degree": dms(lon % 30.0),
            "nakshatra": nak["name"],
            "pada": nak["pada"],
            "house": s_house,
            "saham_lord": s_lord,
            "lord_house": sr_planets[s_lord]["house"],
            "lord_dignity": sr_planets[s_lord]["dignity"],
            "lord_aspects_saham": bool(asp),
            "aspect": asp["aspect"] if asp else None,
            "fructifies": bool(asp) or s_house in (1, 5, 9, 10, 11),
            "meaning": desc_en,
            "meaning_hi": desc_hi,
        })
    return rows


def _tri_pataki_chakra(sr_planets: dict[str, dict[str, Any]], sr_lagna_idx: int) -> dict[str, Any]:
    """Tri-Pataki Chakra 3-banner Vedha analysis relative to Moon and Varsha Lagna."""
    banners: dict[int, list[dict[str, Any]]] = {1: [], 2: [], 3: []}
    moon_h = sr_planets["Moon"]["house"]
    moon_slot = (moon_h - 1) % 3 + 1
    vedha_planets = []
    malefics = {"Sun", "Mars", "Saturn", "Rahu", "Ketu"}
    for p, pd in sr_planets.items():
        slot = (pd["house"] - 1) % 3 + 1
        banners[slot].append({"planet": p, "house": pd["house"], "malefic": p in malefics})
        if p != "Moon" and slot == moon_slot:
            vedha_planets.append({"planet": p, "house": pd["house"], "banner": slot, "malefic": p in malefics})

    mal_hits = [v["planet"] for v in vedha_planets if v["malefic"]]
    ben_hits = [v["planet"] for v in vedha_planets if not v["malefic"]]
    if mal_hits and not ben_hits:
        v_en = f"Challenging Tri-Pataki Vedha on Moon (Banner #{moon_slot}) from {', '.join(mal_hits)} — exercise emotional & health caution."
        v_hi = f"चंद्रमा (पताका #{moon_slot}) पर {', '.join(mal_hits)} का क्रूर वेध — मन व स्वास्थ्य में सावधानी रखें।"
    elif ben_hits and not mal_hits:
        v_en = f"Supportive Tri-Pataki Vedha on Moon (Banner #{moon_slot}) from benefic {', '.join(ben_hits)} — mental clarity and protection."
        v_hi = f"चंद्रमा (पताका #{moon_slot}) पर शुभ ग्रह {', '.join(ben_hits)} का वेध — मानसिक शांति और संरक्षण।"
    elif vedha_planets:
        v_en = f"Mixed Tri-Pataki Vedha on Moon (Banner #{moon_slot}): supportive {', '.join(ben_hits)} vs testing {', '.join(mal_hits)}."
        v_hi = f"चंद्रमा (पताका #{moon_slot}) पर मिश्रित वेध: शुभ {', '.join(ben_hits)} तथा कठिन {', '.join(mal_hits)}।"
    else:
        v_en = f"Moon sits clear in Banner #{moon_slot} with no planetary Vedha — smooth mental rhythm."
        v_hi = f"चंद्रमा पताका #{moon_slot} में बिना वेध के स्वतंत्र है — शांत व संतुलित मानसिक वर्ष।"

    return {
        "lagna_sign": SIGNS[sr_lagna_idx],
        "moon_banner": moon_slot,
        "banners": banners,
        "vedha_to_moon": vedha_planets,
        "vedha_note": v_en,
        "vedha_note_hi": v_hi,
    }


def _masapravesha(birth_jd: float, tz: str, lat: float, lon: float,
                  sr_jd: float, next_sr_jd: float, natal_lagna_idx: int, completed_years: int,
                  s: eph.Settings, at_jd: float | None = None) -> list[dict[str, Any]]:
    """Compute the 12 Masapravesha (monthly Solar Return) moments in the solar year."""
    natal_sun = eph.body_longitude(birth_jd, "Sun", s)
    sr_dt = eph.jd_to_datetime(sr_jd, tz)
    jds: list[float] = []
    for m_idx in range(12):
        target = (natal_sun + m_idx * 30.0) % 360.0
        approx = sr_dt + timedelta(days=m_idx * 30.4368)
        jds.append(sr_jd if m_idx == 0 else _sun_return_jd(target, approx, tz, s))

    months = []
    for m_idx, m_jd in enumerate(jds):
        m_end = jds[m_idx + 1] if m_idx + 1 < 12 else next_sr_jd
        m_asc = eph.ascendant(m_jd, lat, lon, s)
        m_asc_idx = sign_index(m_asc)
        m_moon = eph.body_longitude(m_jd, "Moon", s)
        m_moon_idx = sign_index(m_moon)
        m_lords = annual.hora_lord(m_jd, lat, lon, tz)
        m_muntha_idx = (natal_lagna_idx + completed_years + m_idx) % 12
        months.append({
            "month": m_idx + 1,
            "moment": eph.jd_to_datetime(m_jd, tz).isoformat(timespec="minutes"),
            "lagna": SIGNS[m_asc_idx],
            "lagna_degree": dms(m_asc % 30.0),
            "moon_sign": SIGNS[m_moon_idx],
            "moon_house": (m_moon_idx - m_asc_idx) % 12 + 1,
            "muntha_sign": SIGNS[m_muntha_idx],
            "vara_lord": m_lords["vara_lord"],
            "hora_lord": m_lords["hora_lord"],
            "active": at_jd is not None and (m_jd <= at_jd < m_end),
        })
    return months


def report(dt_birth: datetime, tz: str, lat: float, lon: float, year: int,
           res_lat: float | None = None, res_lon: float | None = None, res_tz: str | None = None,
           s: eph.Settings = eph.Settings(), at: datetime | None = None,
           natal_chart: dict[str, Any] | None = None) -> dict[str, Any]:
    """Full Tajika Varshaphal report for target `year`."""
    rtz = res_tz or tz
    rlat = res_lat if res_lat is not None else lat
    rlon = res_lon if res_lon is not None else lon

    birth_jd = eph.local_to_jd(dt_birth, tz)
    natal = natal_chart or build_chart(dt_birth, tz, lat, lon, s)
    natal_lagna_idx = natal["lagna"]["sign_index"] - 1
    completed_years = max(0, year - dt_birth.year)

    sr_jd = solar_return_jd(birth_jd, year, rtz, s)
    next_sr_jd = solar_return_jd(birth_jd, year + 1, rtz, s)
    moment_dt = eph.jd_to_datetime(sr_jd, rtz).replace(tzinfo=None, microsecond=0)
    sr_chart = build_chart(moment_dt, rtz, rlat, rlon, s)

    raw_pos = eph.planet_longitudes(sr_jd, s)
    speeds = {p: raw_pos[p]["speed"] for p in TAJIKA_PLANETS}
    is_day = _is_daytime(sr_jd, rlat, rlon, rtz)
    lords_vr = annual.hora_lord(sr_jd, rlat, rlon, rtz)

    sr_lagna_idx = sr_chart["lagna"]["sign_index"] - 1
    sr_asc_lon = sr_chart["lagna"]["longitude"]

    # Muntha
    muntha_sign_idx = (natal_lagna_idx + completed_years) % 12
    muntha_house = (muntha_sign_idx - sr_lagna_idx) % 12 + 1
    muntha_lord = SIGN_LORDS[muntha_sign_idx]
    muntha_lon = muntha_sign_idx * 30.0 + 15.0
    m_asp = _pair_aspect(sr_chart["planets"][muntha_lord]["longitude"], DEEPTHAAMSHA[muntha_lord], muntha_lon, 15.0, speeds[muntha_lord], 0.0)
    m_en, m_hi = _MUNTHA_NOTES[muntha_house]
    muntha = {
        "sign": SIGNS[muntha_sign_idx],
        "sign_index": muntha_sign_idx + 1,
        "house": muntha_house,
        "lord": muntha_lord,
        "lord_house": sr_chart["planets"][muntha_lord]["house"],
        "lord_dignity": sr_chart["planets"][muntha_lord]["dignity"],
        "lord_aspects_muntha": bool(m_asp),
        "natal_lagna": natal["lagna"]["sign"],
        "sr_lagna": sr_chart["lagna"]["sign"],
        "nature": "favorable" if muntha_house in (1, 2, 3, 5, 9, 10, 11) else "challenging",
        "note": m_en,
        "note_hi": m_hi,
    }

    pb = _panchavargiya_bala(sr_chart["planets"])
    hb = _harsha_bala(sr_chart["planets"], is_day)
    for p in TAJIKA_PLANETS:
        sr_chart["planets"][p]["speed"] = round(speeds[p], 4)

    office_bearers = [
        {"role": "Muntha Pati", "role_hi": "मुंथा स्वामी", "planet": muntha_lord},
        {"role": "Janma Lagna Pati", "role_hi": "जन्म लग्नेश", "planet": SIGN_LORDS[natal_lagna_idx]},
        {"role": "Varsha Lagna Pati", "role_hi": "वर्ष लग्नेश", "planet": SIGN_LORDS[sr_lagna_idx]},
        {"role": "Tri-Rashi Pati", "role_hi": "त्रि-राशि स्वामी",
         "planet": _TRIRASHI_LORDS[sr_lagna_idx][0 if is_day else 1]},
        {"role": "Dina-Ratri Pati", "role_hi": "दिन-रात्रि स्वामी", "planet": "Sun" if is_day else "Moon"},
    ]
    for ob in office_bearers:
        pl = ob["planet"]
        ob["panchavargiya_bala"] = pb[pl]["total"]
        ob["harsha_bala"] = hb[pl]["total"]
        ob["house"] = sr_chart["planets"][pl]["house"]
        ob["dignity"] = sr_chart["planets"][pl]["dignity"]
        ob["aspects_varsha_lagna"] = bool(
            _pair_aspect(sr_chart["planets"][pl]["longitude"], DEEPTHAAMSHA[pl], sr_asc_lon, 9.0, speeds[pl], 0.0)
        )

    aspecting_obs = [ob for ob in office_bearers if ob["aspects_varsha_lagna"]]
    pool = aspecting_obs or office_bearers
    winner = max(pool, key=lambda ob: ob["panchavargiya_bala"])
    varshash_p = winner["planet"]
    v_house = sr_chart["planets"][varshash_p]["house"]
    v_pb = pb[varshash_p]["total"]
    varshash = {
        "planet": varshash_p,
        "role": winner["role"],
        "role_hi": winner["role_hi"],
        "panchavargiya_bala": v_pb,
        "harsha_bala": hb[varshash_p]["total"],
        "grade": pb[varshash_p]["grade"],
        "house": v_house,
        "sign": sr_chart["planets"][varshash_p]["sign"],
        "dignity": sr_chart["planets"][varshash_p]["dignity"],
        "aspects_varsha_lagna": winner["aspects_varsha_lagna"],
        "selection_basis": (
            "Strongest Pancha-Adhikari planet aspecting Varsha Lagna"
            if aspecting_obs else "Strongest Pancha-Adhikari planet by Panchavargiya Bala"
        ),
        "selection_basis_hi": (
            "वर्ष लग्न को देखने वाला सर्वाधिक बली पंचाधिकारी ग्रह"
            if aspecting_obs else "पंचवर्गीय बल के अनुसार सर्वाधिक बली पंचाधिकारी ग्रह"
        ),
    }

    overview_en = (
        f"Year Lord (Varshash) is {varshash_p} ({winner['role']}) with Panchavargiya Bala {v_pb}/20 ({pb[varshash_p]['grade']}), "
        f"placed in house {v_house} ({sr_chart['planets'][varshash_p]['sign']}, {sr_chart['planets'][varshash_p]['dignity']}). "
        f"Muntha in {muntha['sign']} activates house {muntha_house}."
    )
    overview_hi = (
        f"वर्षेश {varshash_p} ({winner['role_hi']}) का पंचवर्गीय बल {v_pb}/20 है और वह भाव {v_house} ({sr_chart['planets'][varshash_p]['sign']}) में स्थित है। "
        f"मुंथा {muntha['sign']} राशि में होकर भाव {muntha_house} को सक्रिय कर रही है।"
    )

    at_jd = eph.local_to_jd(at.replace(tzinfo=None), rtz) if at else None
    pctx = _planet_sr_context(sr_chart["houses"], sr_chart["planets"], pb)
    natal_moon_lon = natal["planets"]["Moon"]["longitude"]
    mudda = _mudda_dasha(natal_moon_lon, completed_years, sr_jd, next_sr_jd, rtz, pctx, at_jd)
    patyayini = _patyayini_dasha(sr_chart["planets"], sr_asc_lon, sr_jd, next_sr_jd, rtz, pctx, at_jd)
    tajika_aspects, tajika_yogas = _tajika_aspects_and_yogas(sr_chart["planets"], sr_asc_lon, speeds, pb)
    sahams = _sahams(sr_chart["planets"], sr_asc_lon, speeds, is_day)
    tri_pataki = _tri_pataki_chakra(sr_chart["planets"], sr_lagna_idx)
    masapravesha = _masapravesha(birth_jd, rtz, rlat, rlon, sr_jd, next_sr_jd, natal_lagna_idx, completed_years, s, at_jd)

    return {
        "year": year,
        "completed_years": completed_years,
        "moment": eph.jd_to_datetime(sr_jd, rtz).isoformat(timespec="minutes"),
        "valid_until": eph.jd_to_datetime(next_sr_jd, rtz).isoformat(timespec="minutes"),
        "daytime": is_day,
        **lords_vr,
        "overview": overview_en,
        "overview_hi": overview_hi,
        "chart": sr_chart,
        "muntha": muntha,
        "varshash": varshash,
        "pancha_adhikari": office_bearers,
        "panchavargiya_bala": [pb[p] for p in TAJIKA_PLANETS],
        "harsha_bala": [hb[p] for p in TAJIKA_PLANETS],
        "mudda_dasha": mudda,
        "patyayini_dasha": patyayini,
        "tajika_aspects": tajika_aspects,
        "tajika_yogas": tajika_yogas,
        "sahams": sahams,
        "tri_pataki": tri_pataki,
        "masapravesha": masapravesha,
    }
