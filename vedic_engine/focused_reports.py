"""Focused standalone Jyotish reports:
1. Your Ascendant (Lagna personality, constitution, Lagna Lord, 1st house, remedies)
2. Moon Sign / Rashi Calculator (Chandra Rashi, Avakhada, Nakshatra/Pada, emotional traits)
3. Love & Marriage Horoscope (5th/7th, Venus, UL, DK, D9, Manglik, remedies)
4. Career Horoscope (10th, D10, AmK, A10, Saturn/Sun/Mercury, career sectors, remedies)
5. Nature & Temperament Horoscope (Ascendant + Moon + Sun + Element/Modality + AK)
6. Key Points (Vital Avakhada, Lucky Gems/Colours/Numbers, Top Yogas & Cautions)
7. Planets Consideration (Detailed 9-planet dossier with Shad Bala, BAV & interpretations)
8. Brihat Kundli (All-in-One Master Book combining every report & chart)
"""
from __future__ import annotations

from datetime import datetime
from typing import Any

from . import (
    afflictions as _aff,
    annual as _annual,
    ashtakavarga as _av,
    daily as _daily,
    dasha as _dasha,
    dasha_systems as _ds,
    doshas as _doshas,
    ephemeris as eph,
    health_index as _hi,
    jaimini as _jai,
    kp as _kp,
    lalkitab as _lk,
    lifeareas as _life,
    matching as _match,
    nakshatra as _nak,
    placements as _pl,
    predictions as _pred,
    remedies as _rem,
    sarvatobhadra as _sbc,
    shadbala as _sb,
)
from .constants import PLANETS, SIGN_LORDS, SIGNS, SIGNS_SANSKRIT
from .rules.engine import facts_from_chart, interpret

_ELEMENTS = ("Fire", "Earth", "Air", "Water")
_ELEMENTS_HI = {"Fire": "अग्नि", "Earth": "पृथ्वी", "Air": "वायु", "Water": "जल"}
_QUALITIES = ("Movable (Chara)", "Fixed (Sthira)", "Dual (Dwiswabhava)")
_QUALITIES_HI = {"Movable (Chara)": "चर", "Fixed (Sthira)": "स्थिर", "Dual (Dwiswabhava)": "द्विस्वभाव"}

# Sign index 0..11 traits: (lagna_en, lagna_hi, moon_en, moon_hi, career_en, career_hi)
_SIGN_TRAITS: list[tuple[str, str, str, str, str, str]] = [
    (
        "Direct, courageous, pioneering and action-oriented; prefers taking initiative and leading from the front.",
        "साहसी, पहल करने वाला, ऊर्जावान और स्पष्टवादी स्वभाव; नेतृत्व करना पसंद करते हैं।",
        "Quick emotional responses, enthusiastic spirit, independent heart that thrives on clear challenges.",
        "तीव्र भावनाएँ, उत्साही मन और स्वतंत्र विचार; स्पष्ट लक्ष्यों से ऊर्जा मिलती है।",
        "Engineering, defence, entrepreneurship, surgery, sports, management, operations.",
        "इंजीनियरिंग, रक्षा, उद्यमिता, चिकित्सा/सर्जरी, खेल, प्रबंधन व प्रशासन।",
    ),
    (
        "Steady, grounded, artistic and comfort-loving; values security, patience and lasting quality.",
        "स्थिर, धैर्यवान, कला-प्रेमी और व्यावहारिक स्वभाव; सुरक्षा व स्थायित्व को महत्व देते हैं।",
        "Calm, loyal and affectionate temperament; seeks stability, good food, music and dependable bonds.",
        "शांत, निष्ठावान व स्नेहिल मन; स्थिरता, कला, संगीत और विश्वसनीय संबंध प्रिय होते हैं।",
        "Finance, banking, architecture, luxury retail, agriculture, hospitality, music/design.",
        "वित्त, बैंकिंग, वास्तुकला, आभूषण/फैशन, कृषि, आतिथ्य व संगीत-कला।",
    ),
    (
        "Curious, articulate, adaptable and witty; learns fast and connects people through ideas.",
        "जिज्ञासु, वाक्पटु, बहुमुखी और बुद्धिमान; संवाद व नई जानकारी में तेज़ होते हैं।",
        "Agile mind that loves conversation, reading, variety and intellectual stimulation.",
        "चंचल व तीव्र बुद्धि; संवाद, अध्ययन, विविधता और नए विचारों से प्रसन्न रहते हैं।",
        "Media, writing, software, teaching, commerce, marketing, brokerage, analytics.",
        "मीडिया, लेखन, सॉफ्टवेयर, शिक्षण, व्यापार, मार्केटिंग व विश्लेषण।",
    ),
    (
        "Nurturing, intuitive, protective and deeply attached to home, family and tradition.",
        "संवेदनशील, सहजज्ञानी, पारिवारिक और रक्षात्मक स्वभाव; घर व अपनों से गहरा जुड़ाव।",
        "Empathetic, imaginative and reflective mind; strongly attuned to mood, family and care.",
        "अत्यंत करुण, कल्पनाशील व भावुक मन; परिवार व आत्मीय भावनाओं से गहरे जुड़े रहते हैं।",
        "Healthcare, real estate, hospitality, psychology, public welfare, marine/liquids, HR.",
        "चिकित्सा-सेवा, प्रॉपर्टी, आतिथ्य, मनोविज्ञान, जनसेवा, तरल पदार्थ व मानव संसाधन।",
    ),
    (
        "Dignified, generous, confident and expressive; seeks purpose, respect and creative impact.",
        "गरिमापूर्ण, उदार, आत्मविश्वासी और प्रभावशाली व्यक्तित्व; सम्मान व नेतृत्व की भावना।",
        "Warm-hearted, proud and loyal emotions; dislikes pettiness and rises to responsibility.",
        "उदार हृदय, स्वाभिमानी व निष्ठावान; बड़ी जिम्मेदारी निभाने में सक्षम।",
        "Government, executive leadership, politics, film/arts, education, consulting.",
        "शासन-प्रशासन, नेतृत्व, राजनीति, कला-सिनेमा, शिक्षा व परामर्श।",
    ),
    (
        "Analytical, detail-minded, practical and service-oriented; strives for neatness and skill.",
        "विश्लेषणशील, सूक्ष्मदृष्टि, व्यवस्थित और सेवा-भावी स्वभाव; हर कार्य में निपुणता।",
        "Thoughtful, observant and conscientious mind; finds peace through order and usefulness.",
        "तार्किक, सावधान व कर्तव्यनिष्ठ मन; व्यवस्था व उपयोगी कार्य से शांति मिलती है।",
        "Data science, accounting, audit, medicine, pharmacy, editing, law, crafts.",
        "डेटा विज्ञान, लेखा-ऑडिट, चिकित्सा, औषधि, कानून, संपादन व शिल्प।",
    ),
    (
        "Diplomatic, fair-minded, charming and relationship-focused; seeks harmony and aesthetic balance.",
        "संतुलित, न्यायप्रिय, मिलनसार और सौंदर्यबोध से युक्त; संबंधों में सामंजस्य चाहते हैं।",
        "Sociable, refined and peace-loving heart; values partnership, art, manners and equity.",
        "सहयोगी, शालीन व शांतिप्रिय मन; साझेदारी, कला व न्याय को महत्व देते हैं।",
        "Law, diplomacy, design, public relations, fashion, luxury trade, partnership business.",
        "कानून, कूटनीति, डिज़ाइन, जनसंपर्क, फैशन, व्यापारिक साझेदारी।",
    ),
    (
        "Intense, determined, perceptive and private; possesses strong willpower and research depth.",
        "गंभीर, दृढ़ निश्चयी, रहस्यमयी और गहन अंतर्दृष्टि वाले; प्रबल इच्छाशक्ति के धनी।",
        "Deeply passionate, intuitive and guarded emotions; transforms challenges into inner strength.",
        "गहन भावनाएँ, प्रखर अंतर्ज्ञान और धैर्य; संकट में भी भीतर से मजबूत रहते हैं।",
        "Research, surgery, investigation, insurance, occult/astrology, mining, cybersecurity.",
        "शोध, शल्य-चिकित्सा, जांच, बीमा, ज्योतिष/गूढ़ विद्या, खनन व साइबर सुरक्षा।",
    ),
    (
        "Optimistic, philosophical, principled and freedom-loving; drawn to dharma, travel and higher learning.",
        "आशावादी, सिद्धांतवादी, ज्ञान-प्रेमी और दूरदर्शी; धर्म, उच्च शिक्षा व यात्रा में रुचि।",
        "Idealistic, honest and cheerful nature; thrives on purpose, mentors and broad horizons.",
        "सत्यनिष्ठ, आदर्शवादी व प्रसन्नचित्त मन; गुरु, धर्म व उच्च ज्ञान से प्रेरणा मिलती है।",
        "Law, judiciary, academia, publishing, international trade, spiritual guidance, travel.",
        "कानून-न्याय, शिक्षण, प्रकाशन, अंतर्राष्ट्रीय व्यापार, अध्यात्म व पर्यटन।",
    ),
    (
        "Disciplined, patient, ambitious and realistic; builds enduring achievements step by step.",
        "अनुशासित, मेहनती, यथार्थवादी और महत्वाकांक्षी; धैर्य से बड़ा लक्ष्य हासिल करते हैं।",
        "Composed, dutiful and practical mind; takes commitments seriously and matures gracefully.",
        "संयमित, कर्तव्यपरायण व व्यावहारिक मन; जिम्मेदारी निभाने में विश्वसनीय।",
        "Administration, civil engineering, manufacturing, infrastructure, corporate management.",
        "प्रशासन, सिविल इंजीनियरिंग, विनिर्माण, बुनियादी ढाँचा व कॉर्पोरेट प्रबंधन।",
    ),
    (
        "Original, humanitarian, independent and visionary; thinks beyond conventions for collective good.",
        "स्वतंत्र विचारक, मानवीय, नवाचारी और दूरदर्शी; समाजहित व नए विचारों के समर्थक।",
        "Detached yet compassionate mind; drawn to science, reform, social circles and big ideas.",
        "तटस्थ फिर भी करुण मन; विज्ञान, समाज-सुधार व नवीन विचारों में रुचि।",
        "Technology, science, aviation, social impact, networking, policy, innovation.",
        "प्रौद्योगिकी, विज्ञान, विमानन, सामाजिक संस्थाएँ, नेटवर्किंग व नवाचार।",
    ),
    (
        "Compassionate, spiritual, imaginative and gentle; feels subtle currents and inspires empathy.",
        "करुणामय, आध्यात्मिक, कल्पनाशील और सौम्य स्वभाव; दूसरों की पीड़ा शीघ्र समझते हैं।",
        "Dreamy, kind-hearted and deeply intuitive emotions; flourishes in music, service and solitude.",
        "कोमल, दयालु व अंतर्ज्ञानी मन; संगीत, सेवा और शांत वातावरण में खिलते हैं।",
        "Healing, arts, cinema, charity, teaching, foreign trade, counselling, maritime.",
        "चिकित्सा, कला-संगीत, समाजसेवा, शिक्षण, विदेश व्यापार व परामर्श।",
    ),
]


def _avakhada(chart: dict) -> dict[str, Any]:
    moon = chart["planets"]["Moon"]
    l_idx = chart["lagna"]["sign_index"] - 1
    m_idx = moon["sign_index"] - 1
    nak_idx0 = moon["nakshatra"]["index"] - 1
    pada = int(moon["nakshatra"]["pada"])
    syl_hi, syl_en, _ = _sbc._PADA_SYLLABLES[nak_idx0 * 4 + pada - 1]
    return {
        "nakshatra": moon["nakshatra"]["name"],
        "nakshatra_lord": moon["nakshatra"]["lord"],
        "pada": pada,
        "syllable_en": syl_en,
        "syllable_hi": syl_hi,
        "rashi": moon["sign"],
        "rashi_lord": SIGN_LORDS[m_idx],
        "lagna_element": _ELEMENTS[l_idx % 4],
        "moon_element": _ELEMENTS[m_idx % 4],
        "gana": _match.GANA_NAMES[_match.GANA[nak_idx0]],
        "nadi": _match.NADI_NAMES[_match.nadi(nak_idx0)],
        "yoni": _match.YONI[nak_idx0],
        "varna": _match.VARNA_NAMES[_match.VARNA_BY_SIGN[m_idx]],
        "vashya": _match.vashya_group(moon["longitude"]),
    }


def _remedy_for(chart: dict, planet: str, dt_birth: datetime, now: datetime, lang: str) -> dict:
    age = max(1, min(120, _annual.age_running(dt_birth, now)))
    vp = _annual.lal_kitab_varshphal(chart, age)
    return _rem.full_set(
        chart, planet, lang,
        lk_house=vp["natal_houses"].get(planet),
        lk_annual_house=vp["annual_houses"].get(planet),
        house_for_arudha=chart["planets"][planet]["house"],
    )


def ascendant_report(chart: dict, dt_birth: datetime, tz: str, lat: float, lon: float,
                     lang: str = "en", settings: eph.Settings = eph.Settings(), now: datetime | None = None) -> dict[str, Any]:
    hi = lang == "hi"
    now = (now or datetime.now()).replace(tzinfo=None)
    l_idx = chart["lagna"]["sign_index"] - 1
    lord = SIGN_LORDS[l_idx]
    traits = _SIGN_TRAITS[l_idx]
    h1_occ = [_pl.explain(chart, p, lang) for p, v in chart["planets"].items() if v["house"] == 1]
    return {
        "sign": chart["lagna"]["sign"],
        "sign_sanskrit": chart["lagna"]["sign_sanskrit"],
        "degree": chart["lagna"]["degree_in_sign"],
        "nakshatra": chart["lagna"]["nakshatra"],
        "lord": lord,
        "element": _ELEMENTS_HI[_ELEMENTS[l_idx % 4]] if hi else _ELEMENTS[l_idx % 4],
        "quality": _QUALITIES_HI[_QUALITIES[l_idx % 3]] if hi else _QUALITIES[l_idx % 3],
        "d9_lagna": chart["vargas"]["D9"]["lagna"],
        "d10_lagna": chart["vargas"]["D10"]["lagna"],
        "summary": traits[1 if hi else 0],
        "lord_placement": _pl.explain(chart, lord, lang),
        "first_house_occupants": h1_occ,
        "lucky_colour": _daily.VARA_COLOUR[lord][1 if hi else 0] if lord in _daily.VARA_COLOUR else "—",
        "lucky_numbers": _daily.LUCKY_NUMBERS.get(lord, []),
        "remedy": _remedy_for(chart, lord, dt_birth, now, lang),
        "source": "BPHS (Tanu Bhava & Lagna Lord analysis) · P.V.R. Narasimha Rao",
    }


def moon_sign_report(chart: dict, dt_birth: datetime, tz: str, lat: float, lon: float,
                     lang: str = "en", settings: eph.Settings = eph.Settings(), now: datetime | None = None) -> dict[str, Any]:
    hi = lang == "hi"
    now = (now or datetime.now()).replace(tzinfo=None)
    moon = chart["planets"]["Moon"]
    m_idx = moon["sign_index"] - 1
    lord = SIGN_LORDS[m_idx]
    traits = _SIGN_TRAITS[m_idx]
    avk = _avakhada(chart)
    elong = (moon["longitude"] - chart["planets"]["Sun"]["longitude"]) % 360.0
    return {
        "sign": moon["sign"],
        "sign_sanskrit": moon["sign_sanskrit"],
        "degree": moon["degree_in_sign"],
        "lord": lord,
        "paksha": ("शुक्ल पक्ष (बढ़ता चंद्र)" if hi else "Shukla Paksha (Waxing)") if elong <= 180.0 else ("कृष्ण पक्ष (क्षीण चंद्र)" if hi else "Krishna Paksha (Waning)"),
        "element": _ELEMENTS_HI[_ELEMENTS[m_idx % 4]] if hi else _ELEMENTS[m_idx % 4],
        "quality": _QUALITIES_HI[_QUALITIES[m_idx % 3]] if hi else _QUALITIES[m_idx % 3],
        "avakhada": avk,
        "summary": traits[3 if hi else 2],
        "moon_placement": _pl.explain(chart, "Moon", lang),
        "sade_sati": _doshas.sade_sati_status(m_idx, now, tz, settings),
        "lucky_colour": _daily.VARA_COLOUR.get(lord, ("white", "सफ़ेद"))[1 if hi else 0],
        "lucky_numbers": _daily.LUCKY_NUMBERS.get(lord, [2, 7]),
        "remedy": _remedy_for(chart, "Moon", dt_birth, now, lang),
        "source": "BPHS (Chandra Rashi & Avakhada Chakra) · R.P. Gaur Nakshatra Jyotish",
    }


def love_report(chart: dict, dasha: dict, dt_birth: datetime, tz: str, lat: float, lon: float,
                lang: str = "en", settings: eph.Settings = eph.Settings(), now: datetime | None = None) -> dict[str, Any]:
    hi = lang == "hi"
    now = (now or datetime.now()).replace(tzinfo=None)
    area = _life.analyse_area(chart, dasha, "marriage", lang, now)
    l_idx = chart["lagna"]["sign_index"] - 1
    lord5 = SIGN_LORDS[(l_idx + 4) % 12]
    lord7 = SIGN_LORDS[(l_idx + 6) % 12]
    jm = _jai.summary(chart)
    dk = jm["karakas"]["DK"]["planet"]
    return {
        "area": area,
        "lord5": _pl.explain(chart, lord5, lang),
        "lord7": _pl.explain(chart, lord7, lang),
        "venus": _pl.explain(chart, "Venus", lang),
        "darakaraka": {"planet": dk, "placement": _pl.explain(chart, dk, lang)},
        "upapada": {"sign": jm["arudhas"]["UL"], "house": jm["arudha_houses"]["UL"]},
        "d9_7th_sign": SIGNS[(SIGNS.index(chart["vargas"]["D9"]["lagna"]) + 6) % 12],
        "manglik": _doshas.manglik(chart),
        "remedy": _remedy_for(chart, lord7, dt_birth, now, lang),
        "venus_remedy": _remedy_for(chart, "Venus", dt_birth, now, lang),
        "note": (
            "5वाँ भाव प्रेम व आकर्षण, 7वाँ भाव विवाह व साझेदारी, शुक्र व दारकारक संबंधों की गुणवत्ता तथा उपपद लग्न (UL) वैवाहिक स्थायित्व दर्शाते हैं।"
            if hi else "5th house rules romance, 7th rules partnership/marriage, Venus & Darakaraka reflect relationship harmony, and Upapada Lagna (UL) shows marriage stability."
        ),
    }


def career_report(chart: dict, dasha: dict, dt_birth: datetime, tz: str, lat: float, lon: float,
                  lang: str = "en", settings: eph.Settings = eph.Settings(), now: datetime | None = None) -> dict[str, Any]:
    hi = lang == "hi"
    now = (now or datetime.now()).replace(tzinfo=None)
    area = _life.analyse_area(chart, dasha, "career", lang, now)
    l_idx = chart["lagna"]["sign_index"] - 1
    h10_idx = (l_idx + 9) % 12
    lord10 = SIGN_LORDS[h10_idx]
    jm = _jai.summary(chart)
    amk = jm["karakas"]["AmK"]["planet"]
    d10_lagna = chart["vargas"]["D10"]["lagna"]
    d10_10th_idx = (SIGNS.index(d10_lagna) + 9) % 12
    return {
        "area": area,
        "tenth_sign": SIGNS[h10_idx],
        "lord10": _pl.explain(chart, lord10, lang),
        "saturn": _pl.explain(chart, "Saturn", lang),
        "sun": _pl.explain(chart, "Sun", lang),
        "amatyakaraka": {"planet": amk, "placement": _pl.explain(chart, amk, lang)},
        "a10": {"sign": jm["arudhas"]["A10"], "house": jm["arudha_houses"]["A10"]},
        "d10": {"lagna": d10_lagna, "tenth_sign": SIGNS[d10_10th_idx], "lord10_d10": chart["planets"][lord10]["vargas"]["D10"]},
        "suggested_fields": _SIGN_TRAITS[h10_idx][5 if hi else 4],
        "remedy": _remedy_for(chart, lord10, dt_birth, now, lang),
        "source": "BPHS (Karma Bhava & Dashamsa D10) · Jaimini Amatyakaraka & Rajyapada (A10)",
    }


def nature_report(chart: dict, lang: str = "en") -> dict[str, Any]:
    hi = lang == "hi"
    l_idx = chart["lagna"]["sign_index"] - 1
    m_idx = chart["planets"]["Moon"]["sign_index"] - 1
    s_idx = chart["planets"]["Sun"]["sign_index"] - 1
    jm = _jai.summary(chart)
    ak = jm["karakas"]["AK"]["planet"]
    avk = _avakhada(chart)

    el_cnt = {e: 0 for e in _ELEMENTS}
    mod_cnt = {q: 0 for q in _QUALITIES}
    el_cnt[_ELEMENTS[l_idx % 4]] += 2
    mod_cnt[_QUALITIES[l_idx % 3]] += 2
    for v in chart["planets"].values():
        si = v["sign_index"] - 1
        el_cnt[_ELEMENTS[si % 4]] += 1
        mod_cnt[_QUALITIES[si % 3]] += 1
    dom_el = max(el_cnt.items(), key=lambda x: x[1])[0]
    dom_mod = max(mod_cnt.items(), key=lambda x: x[1])[0]

    return {
        "lagna_sign": chart["lagna"]["sign"],
        "moon_sign": chart["planets"]["Moon"]["sign"],
        "sun_sign": chart["planets"]["Sun"]["sign"],
        "atmakaraka": ak,
        "gana": avk["gana"],
        "lagna_nature": _SIGN_TRAITS[l_idx][1 if hi else 0],
        "moon_nature": _SIGN_TRAITS[m_idx][3 if hi else 2],
        "sun_nature": _SIGN_TRAITS[s_idx][1 if hi else 0],
        "elements": [{"element": _ELEMENTS_HI[k] if hi else k, "count": v} for k, v in el_cnt.items()],
        "modalities": [{"quality": _QUALITIES_HI[k] if hi else k, "count": v} for k, v in mod_cnt.items()],
        "dominant_element": _ELEMENTS_HI[dom_el] if hi else dom_el,
        "dominant_modality": _QUALITIES_HI[dom_mod] if hi else dom_mod,
        "moon_placement": _pl.explain(chart, "Moon", lang),
        "lagna_lord_placement": _pl.explain(chart, SIGN_LORDS[l_idx], lang),
        "ak_placement": _pl.explain(chart, ak, lang),
    }


def key_points_report(chart: dict, dasha: dict, dt_birth: datetime, tz: str, lat: float, lon: float,
                      lang: str = "en", settings: eph.Settings = eph.Settings(), now: datetime | None = None) -> dict[str, Any]:
    hi = lang == "hi"
    now = (now or datetime.now()).replace(tzinfo=None)
    l_idx = chart["lagna"]["sign_index"] - 1
    h5_idx = (l_idx + 4) % 12
    h9_idx = (l_idx + 8) % 12
    lord1, lord5, lord9 = SIGN_LORDS[l_idx], SIGN_LORDS[h5_idx], SIGN_LORDS[h9_idx]

    jd = chart["julian_day_ut"]
    madhya, _ = eph.sripati_cusps(jd, lat, lon, settings)
    bala = _sb.compute_shadbala(chart, dt_birth.replace(tzinfo=None), tz, lat, lon, madhya, settings)
    avk = _avakhada(chart)
    hits = interpret(facts_from_chart(chart), lang=lang)
    dosha_flags = chart.get("doshas") or {"manglik": _doshas.manglik(chart), "kaal_sarp": _doshas.kaal_sarp(chart)}
    affs = _aff.analyse(chart, {k: v["present"] for k, v in dosha_flags.items()})
    ss = _doshas.sade_sati_status(chart["planets"]["Moon"]["sign_index"] - 1, now, tz, settings)

    gems = []
    for role_en, role_hi, pl in (
        ("Life Stone (Lagna Lord)", "जीवन रत्न (लग्नेश)", lord1),
        ("Lucky Stone (9th Lord)", "भाग्य रत्न (नवमेश)", lord9),
        ("Punya / Education (5th Lord)", "पुण्य / विद्या रत्न (पंचमेश)", lord5),
    ):
        if pl in _rem.GEM:
            g = _rem.GEM[pl]
            verdict, why = _rem.gem_advice(pl, _pl.functional_nature(pl, l_idx), chart["planets"][pl]["dignity"], hi)
            gems.append({
                "role": role_hi if hi else role_en,
                "planet": pl,
                "gem": g[0][1 if hi else 0],
                "sub_gem": g[1][1 if hi else 0],
                "metal": g[2][1 if hi else 0],
                "finger": g[3][1 if hi else 0],
                "verdict": verdict,
                "reason": why,
            })

    return {
        "avakhada": avk,
        "lagna": {"sign": chart["lagna"]["sign"], "degree": chart["lagna"]["degree_in_sign"], "lord": lord1},
        "lucky_day": _rem.WEEKDAY_HI[_rem.WEEKDAY[lord1]] if hi else _rem.WEEKDAY[lord1],
        "lucky_colour": _daily.VARA_COLOUR.get(lord1, ("saffron", "केसरिया"))[1 if hi else 0],
        "lucky_numbers": _daily.LUCKY_NUMBERS.get(lord1, [1, 3, 9]),
        "strongest_planet": bala["strongest_planet"],
        "strongest_house": bala["strongest_house"],
        "dasha_current": dasha["current"],
        "dasha_balance": dasha["birth_dasha"],
        "sade_sati": ss,
        "gems": gems,
        "strengths": [h for h in hits if h["nature"] == "benefic"][:8],
        "cautions": [{"id": a["id"], "severity": a["severity"], "text": _aff.describe(a, lang)} for a in affs[:6]],
    }


def planets_consideration_report(chart: dict, dt_birth: datetime, tz: str, lat: float, lon: float,
                                 lang: str = "en", settings: eph.Settings = eph.Settings(), now: datetime | None = None) -> dict[str, Any]:
    now = (now or datetime.now()).replace(tzinfo=None)
    jd = chart["julian_day_ut"]
    madhya, sandhi = eph.sripati_cusps(jd, lat, lon, settings)
    bala = _sb.compute_shadbala(chart, dt_birth.replace(tzinfo=None), tz, lat, lon, madhya, settings)
    av = _av.from_chart(chart)
    shad_by_p = {r["planet"]: r for r in bala["shadbala"]}
    age = max(1, min(120, _annual.age_running(dt_birth, now)))
    vp = _annual.lal_kitab_varshphal(chart, age)

    rows = []
    for pl in _pl.all_planets(chart, lang):
        p = pl["planet"]
        pv = chart["planets"][p]
        sb = shad_by_p.get(p)
        bav_here = av["bav"][p][pv["sign_index"] - 1] if p in av["bav"] else None
        rows.append({
            **pl,
            "longitude": pv["longitude"],
            "chalit_house": pv.get("chalit_house") or _kp.house_of_lon(pv["longitude"], sandhi),
            "d9": pv["vargas"]["D9"],
            "d10": pv["vargas"]["D10"],
            "shadbala": sb,
            "bav_bindus": bav_here,
            "lk_natal_house": vp["natal_houses"].get(p),
            "lk_annual_house": vp["annual_houses"].get(p),
        })
    return {"planets": rows, "strongest_planet": bala["strongest_planet"], "age": age}


def brihat_kundli_report(chart: dict, dasha: dict, dt_birth: datetime, tz: str, lat: float, lon: float,
                         lang: str = "en", settings: eph.Settings = eph.Settings(), now: datetime | None = None) -> dict[str, Any]:
    """Master Brihat Kundli compilation assembling all chapters cleanly for single-click print/PDF."""
    now = (now or datetime.now()).replace(tzinfo=None)
    m_idx = chart["planets"]["Moon"]["sign_index"] - 1
    age = max(1, min(120, _annual.age_running(dt_birth, now)))
    av = _av.from_chart(chart)
    dosha_flags = chart.get("doshas") or {"manglik": _doshas.manglik(chart), "kaal_sarp": _doshas.kaal_sarp(chart)}
    affs = _aff.analyse(chart, {k: v["present"] for k, v in dosha_flags.items()})
    vp = _annual.lal_kitab_varshphal(chart, age)
    worst: dict[str, dict] = {}
    for a in affs:
        for p in a["planets"]:
            if p in chart["planets"] and (p not in worst or a["severity"] > worst[p]["severity"]):
                worst[p] = {"severity": a["severity"], "reasons": []}
            if p in worst:
                worst[p]["reasons"].append(_aff.describe(a, lang))
    remedy_plan = []
    for p, w in sorted(worst.items(), key=lambda x: -x[1]["severity"]):
        fs = _rem.full_set(chart, p, lang, lk_house=vp["natal_houses"][p], lk_annual_house=vp["annual_houses"][p],
                           house_for_arudha=chart["planets"][p]["house"])
        remedy_plan.append({**fs, "severity": w["severity"], "reasons": list(dict.fromkeys(w["reasons"]))})
    planets_con = planets_consideration_report(chart, dt_birth, tz, lat, lon, lang, settings, now)
    ss_cb = lambda dt: _doshas.sade_sati_status(m_idx, dt, tz, settings)
    yr = _pred.yearly(
        chart, dasha, dt_birth, tz, lat, lon, settings, now.year, lang,
        ss_status=ss_cb, lk={"age": age, "houses": vp["annual_houses"]},
    )
    yr["years"] = _pred.years_table(chart, dasha, dt_birth, tz, settings, now.year - 1, 12, lang, ss_cb)
    return {
        "chart": chart,
        "dasha": dasha,
        "dasha_systems": {
            "chara": _ds.chara_dasha(chart, dt_birth, tz, settings, at=now),
            "yogini": _ds.yogini_dasha(dt_birth, tz, settings, levels=2, at=now),
        },
        "jaimini": _jai.summary(chart),
        "placements": planets_con["planets"],
        "bhavas": _pl.houses(chart, lang),
        "ashtakavarga": {"bav": av["bav"], "sav": av["sav"], "signs": SIGNS},
        "interpretation": interpret(facts_from_chart(chart), lang=lang),
        "nakshatra_doshas": _nak.birth_doshas(chart, dt_birth, tz, lat, lon, settings, lang),
        "remedy_plan": remedy_plan,
        "sade_sati": {
            "moon_sign": chart["planets"]["Moon"]["sign"],
            "now": _doshas.sade_sati_status(m_idx, now, tz, settings),
            "periods": _doshas.sade_sati_periods(dt_birth, tz, m_idx, 100, settings),
        },
        "key_points": key_points_report(chart, dasha, dt_birth, tz, lat, lon, lang, settings, now),
        "ascendant": ascendant_report(chart, dt_birth, tz, lat, lon, lang, settings, now),
        "moon_sign": moon_sign_report(chart, dt_birth, tz, lat, lon, lang, settings, now),
        "nature": nature_report(chart, lang),
        "love": love_report(chart, dasha, dt_birth, tz, lat, lon, lang, settings, now),
        "career": career_report(chart, dasha, dt_birth, tz, lat, lon, lang, settings, now),
        "planets_consider": planets_con,
        "health_index": _hi.compute_health_index(chart, dt_birth, tz, lat, lon, lang, settings, now),
        "isht_devata": _jai.isht_devata_report(chart, lang),
        "life_areas": _life.all_areas(chart, dasha, lang, now),
        "yearly": yr,
        "lal_kitab": {"age": age, **_lk.report(chart, age, lang)},
        "afflictions": [{**a, "text": _aff.describe(a, lang)} for a in affs],
    }
