"""Tests for the KP System (Krishnamurti Paddhati) engine and API endpoints."""
from __future__ import annotations

from datetime import datetime

from fastapi.testclient import TestClient

from vedic_engine import ephemeris as eph, kp
from vedic_engine.api import app

BIRTH = {
    "name": "KP Sample",
    "datetime_local": "1990-05-14T06:30:00",
    "tz": "Asia/Kolkata",
    "lat": 28.6139,
    "lon": 77.2090,
    "lang": "en",
    "at": "2026-12-02T15:30:00",
}


def test_kp_lords_boundaries():
    k0 = kp.kp_lords(0.001)
    assert k0["sign"] == "Aries"
    assert k0["sign_lord"] == "Mars"
    assert k0["star_lord"] == "Ketu"
    assert k0["sub_lord"] == "Ketu"
    assert k0["sub_sub_lord"] == "Ketu"

    k_venus = kp.kp_lords(0.79)
    assert k_venus["star_lord"] == "Ketu"
    assert k_venus["sub_lord"] == "Venus"


def test_kp_placidus_and_report_structure():
    dt = datetime(1990, 5, 14, 6, 30, 0)
    at = datetime(2026, 12, 2, 15, 30, 0)
    r = kp.report(dt, "Asia/Kolkata", 28.6139, 77.2090, eph.Settings(), at=at)

    assert r["ayanamsa"]["name"] == "krishnamurti"
    assert len(r["cusps"]) == 12
    assert len(r["planets"]) == 9
    assert len(r["house_significators"]) == 12
    assert len(r["planet_significators"]) == 9
    assert len(r["four_step"]) == 9
    assert len(r["cuspal_interlink_sub"]) == 12
    assert len(r["cuspal_interlink_sub_sub"]) == 12
    assert len(r["nadi"]["view1"]) == 9
    assert len(r["nadi"]["view2_houses"]) == 12
    assert len(r["cusp_aspects"]["by_cusp"]) == 12

    for c in r["cusps"]:
        assert {"sign_lord", "star_lord", "sub_lord", "sub_sub_lord"} <= set(c)
    for fs in r["four_step"]:
        assert {"step_1", "step_2", "step_3", "step_4"} <= set(fs)
    for nr in r["nadi"]["view1"]:
        assert {"line_pl", "line_nl", "line_sl", "combined"} <= set(nr)

    rps = r["ruling_planets"]
    assert rps["day_lord"] == "Mercury"
    assert len(rps["ruling_planets"]) >= 1

    td = r["today"]
    assert len(td["dasha"]["current"]) == 3
    assert td["dasha"]["sookshma"] in [p["planet"] for p in r["planets"]]
    assert "sign_index" in td["ascendant"]
    assert len(td["cusps"]) == 12
    assert len(td["transits"]) == 9
    assert all(1 <= tr["natal_house"] <= 12 for tr in td["transits"])
    assert all(1 <= tr["today_house"] <= 12 for tr in td["transits"])


def test_kp_api_endpoints_and_i18n():
    c = TestClient(app)
    r1 = c.post("/report/kp", json=BIRTH)
    assert r1.status_code == 200
    body = r1.json()
    assert len(body["cusps"]) == 12
    assert len(body["cuspal_interlink_sub_sub"]) == 12

    r2 = c.post("/report/kp/today", json={**BIRTH, "at": "2026-12-02T10:15:00"})
    assert r2.status_code == 200
    assert r2.json()["at"] == "2026-12-02T10:15"

    en = c.get("/i18n/en").json()["ui"]
    hi = c.get("/i18n/hi").json()["ui"]
    assert en["tab_kp"] == "Krishnamurti Paddhati"
    assert "tab_kp" in hi and hi["tab_kp"] != en["tab_kp"]
