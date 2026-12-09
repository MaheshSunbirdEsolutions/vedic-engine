"""Tests for Tajika Varshaphal (Solar Return, Muntha, Varshash, Mudda/Patyayini Dasha, Sahams, Yogas)."""
from __future__ import annotations

from datetime import datetime

from fastapi.testclient import TestClient

from vedic_engine import ephemeris as eph, tajika
from vedic_engine.api import app
from vedic_engine.chart import build_chart

BIRTH_DT = datetime(1990, 5, 14, 6, 30, 0)
TZ = "Asia/Kolkata"
LAT, LON = 28.6139, 77.2090


def test_tajika_solar_return_muntha_and_varshash():
    s = eph.Settings()
    natal = build_chart(BIRTH_DT, TZ, LAT, LON, s)
    natal_sun = natal["planets"]["Sun"]["longitude"]
    at = datetime(2026, 8, 10, 12, 0, 0)

    r = tajika.report(BIRTH_DT, TZ, LAT, LON, 2026, s=s, at=at, natal_chart=natal)
    sr_sun = r["chart"]["planets"]["Sun"]["longitude"]
    diff = abs((sr_sun - natal_sun + 180.0) % 360.0 - 180.0)
    assert diff < 0.02  # within ~1 arcminute of natal Sun

    expected_muntha_idx = (natal["lagna"]["sign_index"] - 1 + 36) % 12 + 1
    assert r["muntha"]["sign_index"] == expected_muntha_idx
    assert 1 <= r["muntha"]["house"] <= 12
    assert r["muntha"]["lord_dignity"]

    assert len(r["pancha_adhikari"]) == 5
    assert r["varshash"]["planet"] in [ob["planet"] for ob in r["pancha_adhikari"]]
    assert r["varshash"]["selection_basis"]
    assert r["overview"] and r["overview_hi"]
    assert all(0.0 <= pb["total"] <= 20.0 and 0.0 <= pb["raw_total"] <= 80.0 for pb in r["panchavargiya_bala"])
    assert all(hb["total"] in (0, 5, 10, 15, 20) for hb in r["harsha_bala"])


def test_tajika_dashas_sahams_tripataki_masapravesha():
    r = tajika.report(BIRTH_DT, TZ, LAT, LON, 2026, at=datetime(2026, 8, 10, 12, 0, 0))
    md = r["mudda_dasha"]
    assert len(md["periods"]) == 9
    assert len(md["current"]) == 2
    assert any(p["active"] for p in md["periods"])
    assert all(1 <= p["house"] <= 12 for p in md["periods"])
    assert all(p["strength"] is not None for p in md["periods"] if p["lord"] in tajika.TAJIKA_PLANETS)

    pat = r["patyayini_dasha"]
    assert len(pat["periods"]) == 8
    assert pat["current"] is not None

    assert len(r["sahams"]) >= 25
    for sm in r["sahams"]:
        assert 0.0 <= sm["longitude"] < 360.0
        assert 1 <= sm["house"] <= 12
        assert sm["saham_lord"] in tajika.TAJIKA_PLANETS
        assert sm["formula"] and sm["nakshatra"]

    assert 1 <= r["tri_pataki"]["moon_banner"] <= 3
    assert r["tri_pataki"]["vedha_note"] and r["tri_pataki"]["vedha_note_hi"]
    assert len(r["masapravesha"]) == 12
    assert sum(1 for m in r["masapravesha"] if m["active"]) == 1
    assert isinstance(r["tajika_yogas"], list)


def test_varshphal_api_includes_detailed_tajika():
    client = TestClient(app)
    res = client.post("/report/varshphal", json={
        "datetime_local": "1990-05-14T06:30:00",
        "tz": TZ, "lat": LAT, "lon": LON, "lang": "en", "year": 2026, "at": "2026-08-10T12:00:00",
    })
    assert res.status_code == 200
    body = res.json()
    assert "tajika" in body and "tithi_pravesha" in body and "lal_kitab" in body
    assert body["tajika"]["year"] == 2026
    assert body["tajika"]["varshash"]["planet"]
    assert len(body["tajika"]["chart"]["placements"]) == 9
