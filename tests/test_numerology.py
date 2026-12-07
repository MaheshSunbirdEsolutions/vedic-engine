"""Tests for Vedic & Chaldean Numerology module and /report/numerology endpoint."""
from datetime import datetime

from fastapi.testclient import TestClient

from vedic_engine import numerology
from vedic_engine.api import app


def test_core_numerology_calculations():
    # DOB 1980-12-27 -> Mulank: 2+7=9; Bhagyank: 2+7+1+2+1+9+8+0=30 -> 3
    r = numerology.report("Sonia Sharma", datetime(1980, 12, 27, 22, 46), lang="en")
    kd = r["key_details"]
    assert kd["radical_number"] == 9
    assert kd["ruling_planet"] == "Mars"
    assert kd["destiny_number"] == 3
    assert kd["destiny_planet"] == "Jupiter"

    # Chaldean sum of "Sonia": S(3)+O(7)+N(5)+I(1)+A(1) = 17 -> 8
    nm = numerology.name_numbers("Sonia")
    assert nm["chaldean_compound"] == 17 and nm["chaldean_number"] == 8
    # Pythagorean sum of "Sonia": S(1)+O(6)+N(5)+I(9)+A(1) = 22 -> 4
    assert nm["pythagorean_compound"] == 22 and nm["pythagorean_number"] == 4


def test_all_numbers_have_en_and_hi_sections():
    for day in range(1, 10):
        for lang in ("en", "hi"):
            rep = numerology.report("Aarav", datetime(1995, 5, day, 9, 0), lang=lang)
            assert rep["key_details"]["radical_number"] == day
            assert rep["radical"]["summary"] and rep["radical"]["points"]
            assert rep["destiny"]["summary"] and rep["destiny"]["synergy_with_radical"]
            assert rep["name_analysis"]["chaldean_number"] > 0
            assert rep["auspicious_place_time"]["places"] and rep["auspicious_place_time"]["times"]
            assert rep["health_career"]["health"] and rep["health_career"]["career"]
            assert rep["fasts_remedies"]["fast"] and rep["fasts_remedies"]["remedies"]


def test_numerology_endpoint():
    c = TestClient(app)
    res = c.post(
        "/report/numerology",
        json={
            "name": "Mandaar",
            "datetime_local": "1990-05-14T06:30:00",
            "tz": "Asia/Kolkata",
            "lat": 28.6139,
            "lon": 77.2090,
            "lang": "hi",
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["key_details"]["radical_number"] == 5      # 14 -> 5
    assert body["key_details"]["destiny_number"] == 2      # 1+4+0+5+1+9+9+0 = 29 -> 11 -> 2
    assert body["key_details"]["name_number"] > 0
    assert body["fasts_remedies"]["fast"] and len(body["fasts_remedies"]["remedies"]) >= 3
    assert any("\u0900" <= ch <= "\u097f" for ch in body["radical"]["summary"])
