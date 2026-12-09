"""Tests for Nakshatra/Pada Baby Names Suggestion engine and API endpoint."""
from datetime import datetime

from fastapi.testclient import TestClient

from vedic_engine import babynames, sarvatobhadra as sbc
from vedic_engine.api import app
from vedic_engine.chart import build_chart
from vedic_engine.ephemeris import Settings

TZ = "Asia/Kolkata"
LAT, LON = 28.6139, 77.2090
B = datetime(1990, 5, 14, 6, 30)


def test_every_108_pada_has_boy_and_girl_names():
    for idx, (syl_hi, syl_en, _) in enumerate(sbc._PADA_SYLLABLES):
        assert syl_hi in babynames._NAMES, f"Missing syllable {syl_hi} ({syl_en}) at pada {idx}"
        boys, girls = babynames._NAMES[syl_hi]
        assert len(boys) >= 5 and len(girls) >= 5, f"{syl_hi}: {len(boys)}b/{len(girls)}g"
    for syl_hi, syl_en, _ in sbc._ABHIJIT_PADA:
        boys, girls = babynames._NAMES[syl_hi]
        assert len(boys) >= 5 and len(girls) >= 5, f"{syl_hi}: {len(boys)}b/{len(girls)}g"


def test_suggest_baby_names_report():
    c = build_chart(B, TZ, LAT, LON, Settings())
    res = babynames.suggest_baby_names(c)
    assert res["nakshatra"] == c["planets"]["Moon"]["nakshatra"]["name"]
    assert res["pada"] == c["planets"]["Moon"]["nakshatra"]["pada"]
    assert len(res["padas"]) == 4
    birth_rows = [n for n in res["names"] if n["is_birth_pada"]]
    assert any(n["gender"] == "boy" for n in birth_rows)
    assert any(n["gender"] == "girl" for n in birth_rows)
    assert set(res["avakhada"]) == {"gana", "nadi", "yoni", "varna"}


def test_baby_names_endpoint():
    cl = TestClient(app)
    res = cl.post("/report/baby-names", json={"datetime_local": "1990-05-14T06:30:00", "tz": TZ, "lat": LAT, "lon": LON, "lang": "en"})
    assert res.status_code == 200
    d = res.json()
    assert d["birth_syllable"]["syllable_hi"]
    assert len(d["names"]) >= 16
