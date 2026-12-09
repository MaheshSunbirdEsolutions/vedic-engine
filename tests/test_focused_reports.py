"""Tests for dedicated focused reports (Ascendant, Moon Sign, Love, Career, Nature, Key Points, Planets, Brihat)."""
from datetime import datetime

from fastapi.testclient import TestClient

from vedic_engine.api import app

TZ = "Asia/Kolkata"
LAT, LON = 28.6139, 77.2090
BODY = {"datetime_local": "1990-05-14T06:30:00", "tz": TZ, "lat": LAT, "lon": LON, "lang": "en"}


def test_focused_report_endpoints():
    cl = TestClient(app)

    r_asc = cl.post("/report/ascendant", json=BODY)
    assert r_asc.status_code == 200 and r_asc.json()["sign"]

    r_moon = cl.post("/report/moon-sign", json=BODY)
    assert r_moon.status_code == 200 and r_moon.json()["avakhada"]["gana"]

    r_love = cl.post("/report/love", json=BODY)
    assert r_love.status_code == 200 and r_love.json()["upapada"]["sign"]

    r_car = cl.post("/report/career", json=BODY)
    assert r_car.status_code == 200 and r_car.json()["amatyakaraka"]["planet"]

    r_nat = cl.post("/report/nature", json=BODY)
    assert r_nat.status_code == 200 and len(r_nat.json()["elements"]) == 4

    r_kp = cl.post("/report/key-points", json=BODY)
    assert r_kp.status_code == 200 and len(r_kp.json()["gems"]) == 3

    r_pl = cl.post("/report/planets-consideration", json=BODY)
    assert r_pl.status_code == 200 and len(r_pl.json()["planets"]) == 9

    r_br = cl.post("/report/brihat-kundli", json=BODY)
    assert r_br.status_code == 200
    d = r_br.json()
    for key in ("chart", "placements", "remedy_plan", "key_points", "ascendant", "moon_sign", "nature", "love", "career", "planets_consider", "health_index", "isht_devata", "lal_kitab", "yearly"):
        assert key in d
    assert len(d["yearly"]["years"]) == 12
