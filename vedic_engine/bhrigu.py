"""Bhrigu Samhita (Part 2): lagna-specific planet-in-house readings in English & Hindi.

bhrigu_index.json was built by OCR from the scanned Hindi book: for each lagna (12) x planet (9) x
house (12) it keeps the OCR'd Hindi reading and the PDF page it is on. About 82% of the 1296
readings were split automatically; for the rest the app points to the planet's 4-page block.
English readings follow the classical Bhrigu Samhita lagna/dignity/lordship/drishti method so every
planet in every house has a complete English interpretation alongside the Hindi OCR text and page.
Printed page = PDF page + 8.
"""
from __future__ import annotations

import functools
import json
import pathlib

from .constants import ENEMIES, EXALTATION, FRIENDS, SIGN_LORDS, SIGNS
from .placements import BHAV, functional_nature, ordinal, owned_houses
from .rules.engine import ASPECTS

INDEX = pathlib.Path(__file__).parent / "bhrigu_index.json"
PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"]
SUN_PRINTED = {"Taurus": 129, "Gemini": 172, "Cancer": 215, "Leo": 258, "Virgo": 300, "Libra": 342,
               "Scorpio": 384, "Sagittarius": 427, "Capricorn": 469, "Aquarius": 511, "Pisces": 554}
YUTI_PAGES = {"two": 593, "three": 598, "four": 607, "five": 616, "six": 621}  # printed pages, Part 3

_PLANET_GIFTS = {
    "Sun": "authority, vitality, confidence, father, and recognition",
    "Moon": "mind, peace, mother, home comforts, and public goodwill",
    "Mars": "courage, physical vigour, initiative, land, and siblings",
    "Mercury": "intellect, speech, calculation, trade, and analytical skill",
    "Jupiter": "wisdom, dharma, fortune, education, children, and spiritual grace",
    "Venus": "harmony, marriage, refined comforts, wealth, and artistic taste",
    "Saturn": "discipline, longevity, steady work, service, and patience",
    "Rahu": "ambition, unconventional paths, foreign connections, and sudden shifts",
    "Ketu": "detachment, intuition, spiritual insight, research, and inner strength",
}


@functools.lru_cache(maxsize=None)
def index() -> dict:
    return json.loads(INDEX.read_text(encoding="utf-8"))


def block_pdf_pages(lagna: str, planet: str) -> list[int]:
    base = 81 if lagna == "Aries" else SUN_PRINTED[lagna] - 8
    s = base + 4 * PLANETS.index(planet)
    return list(range(s, s + 5))


def _sign_relation(planet: str, sign_idx: int) -> tuple[str, str]:
    sign = SIGNS[sign_idx]
    lord = SIGN_LORDS[sign_idx]
    if planet in ("Rahu", "Ketu"):
        return "shadow", f"in {sign} (sign of {lord})"
    if EXALTATION.get(planet, (-1,))[0] == sign_idx:
        return "exalted", f"exalted in {sign}"
    if (EXALTATION.get(planet, (-99,))[0] + 6) % 12 == sign_idx:
        return "debilitated", f"debilitated in {sign}"
    if lord == planet:
        return "own", f"in its own sign {sign}"
    if lord in FRIENDS.get(planet, set()):
        return "friend", f"in {sign}, a friendly sign ruled by {lord}"
    if lord in ENEMIES.get(planet, set()):
        return "enemy", f"in {sign}, an inimical sign ruled by {lord}"
    return "neutral", f"in {sign}, ruled by {lord}"


def _aspect_tone(rel: str, target_h: int) -> str:
    if rel in ("exalted", "own", "friend"):
        return "supports and strengthens"
    if rel in ("debilitated", "enemy"):
        return "calls for patience, restraint, and extra care around"
    return "brings mixed and steady developments to" if target_h in (3, 6, 10, 11) else "brings fluctuating focus to"


def english_reading(lagna: str, planet: str, house: int, chart: dict | None = None) -> str:
    """Classical Bhrigu-style English reading for lagna + planet + house."""
    lagna_idx = SIGNS.index(lagna)
    sign_idx = (lagna_idx + house - 1) % 12
    rel, rel_desc = _sign_relation(planet, sign_idx)
    sa_name, _, house_themes, _ = BHAV[house]
    owned = owned_houses(planet, lagna_idx)
    nature = functional_nature(planet, lagna_idx)

    # Opening placement & dignity
    parts = [
        f"For {lagna} Lagna, {planet} in the {ordinal(house)} house ({sa_name} bhav) sits {rel_desc}.",
    ]

    # House & dignity effect
    gifts = _PLANET_GIFTS[planet]
    if house in (6, 8, 12):
        if rel in ("exalted", "own", "friend"):
            parts.append(
                f"Even in a challenging house governing {house_themes}, this strong placement channels "
                f"{gifts} into overcoming obstacles, resilience, and eventual gains."
            )
        else:
            parts.append(
                f"Placed in a house of {house_themes}, {planet}'s themes of {gifts} face hurdles or delays "
                "and benefit from patience, disciplined effort, and steady routines."
            )
    else:
        if rel in ("exalted", "own", "friend"):
            parts.append(
                f"This supportive dignity enriches {house_themes}, granting strength through {gifts}."
            )
        elif rel in ("debilitated", "enemy"):
            parts.append(
                f"While activating {house_themes}, an uncomfortable sign brings mixed results and "
                f"requires measured effort around {gifts}."
            )
        else:
            parts.append(
                f"It brings active results across {house_themes}, blending {gifts} with steady personal effort."
            )

    # Lordship connection for this specific Lagna
    if owned:
        owned_str = " & ".join(f"{ordinal(o)} ({BHAV[o][2].split(',')[0]})" for o in owned)
        if nature in ("yogakaraka", "benefic"):
            parts.append(
                f"Ruling the {owned_str} house{'s' if len(owned) > 1 else ''} for {lagna} Lagna, "
                f"it acts favourably and ties those matters directly to the {ordinal(house)} house."
            )
        else:
            parts.append(
                f"As lord of the {owned_str} house{'s' if len(owned) > 1 else ''} for {lagna} Lagna, "
                f"it links those responsibilities with your {ordinal(house)}-house experience."
            )

    # Bhrigu aspects (drishti)
    asp_offsets = sorted(ASPECTS.get(planet, {7}) if planet not in ("Sun", "Moon", "Mercury", "Venus") else {7})
    asp_sentences: list[str] = []
    for off in asp_offsets:
        target_h = ((house - 1 + off - 1) % 12) + 1
        target_sign_idx = (lagna_idx + target_h - 1) % 12
        target_rel, target_rel_desc = _sign_relation(planet, target_sign_idx)
        target_themes = ", ".join(BHAV[target_h][2].split(", ")[:3])
        tone = _aspect_tone(target_rel, target_h)
        asp_sentences.append(
            f"its {ordinal(off)} aspect falls on the {ordinal(target_h)} house ({target_rel_desc}), "
            f"which {tone} {target_themes}"
        )
    if asp_sentences:
        joined = "; ".join(asp_sentences)
        parts.append(f"From here, {joined}.")

    # Optional chart-specific nuance (conjunction / retrogression)
    if chart and planet in chart.get("planets", {}):
        p_info = chart["planets"][planet]
        companions = [p for p, w in chart["planets"].items() if p != planet and w["house"] == house]
        if companions:
            parts.append(f"In your chart it shares this house with {', '.join(companions)}.")
        if p_info.get("retrograde") and planet not in ("Rahu", "Ketu"):
            parts.append("Because it is retrograde here, its results mature after reflection and second attempts.")

    return " ".join(parts)


def reading(lagna: str, planet: str, house: int, chart: dict | None = None) -> dict:
    e = index().get(lagna, {}).get(planet, {}).get(str(house))
    pages = block_pdf_pages(lagna, planet)
    text_en = english_reading(lagna, planet, house, chart=chart)
    text_hi = e["text"] if e else None
    return {
        "lagna": lagna,
        "planet": planet,
        "house": house,
        "text_en": text_en,
        "text_hi": text_hi,
        "pdf_page": e["pdf_page"] if e else pages[0],
        "printed_page": (e["pdf_page"] if e else pages[0]) + 8,
        "block_pdf_pages": pages,
        "found": bool(e),
    }


def report(chart: dict, lang: str = "en") -> dict:
    lagna = chart["lagna"]["sign"]
    items = []
    for p in PLANETS:
        item = reading(lagna, p, chart["planets"][p]["house"], chart=chart)
        item["text"] = item["text_hi"] or item["text_en"] if lang == "hi" else item["text_en"]
        items.append(item)
    return {
        "lagna": lagna,
        "lang": lang,
        "readings": items,
        "coverage": sum(len(v) for L in index().values() for v in L.values()),
        "source": (
            "भृगु संहिता (हिन्दी), भाग 2 – बारह भावों में ग्रहों का लग्न-वार फल"
            if lang == "hi"
            else "Bhrigu Samhita, Part 2 – lagna-wise results of planets in the 12 houses (English & Hindi OCR)"
        ),
        "note": (
            "स्कैन की गई हिन्दी पुस्तक के OCR से प्राप्त पाठ में त्रुटियाँ संभव हैं; मूल पढ़ने के लिए पुस्तक पृष्ठ खोलें।"
            if lang == "hi"
            else "English readings follow the classical Bhrigu Samhita lagna, dignity, lordship, and aspect rules; expand Original Hindi (OCR) or open the scanned book page below to compare."
        ),
    }
