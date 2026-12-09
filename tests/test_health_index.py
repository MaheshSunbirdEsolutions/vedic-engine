"""Tests for Health Index (Immunity & Vitality Score Card) module and endpoint."""
from datetime import datetime

from fastapi.testclient import TestClient

from vedic_engine import health_index
from vedic_engine.api import app
from vedic_engine.chart import build_chart
from vedic_engine.ephemeris import Settings

TZ = "Asia/Kolkata"
LAT, LON = 28.6139, 77.2090
B = datetime(1990, 5, 14, 6, 30)


def test_health_index_calculation():
    c = build_chart(B, TZ, LAT, LON, Settings())
    res = health_index.compute_health_index(c, B, TZ, LAT, LON, lang="en", at=datetime(2026, 12, 8, 9, 30))
    assert 10 <= res["overall_score"] <= 98
    assert len(res["pillars"]) == 6
    assert sum(p["weight_pct"] for p in res["pillars"]) == 100
    assert all(10 <= p["score"] <= 98 for p in res["pillars"])
    td = res["tridosha"]
    assert td["vata_pct"] + td["pitta_pct"] + td["kapha_pct"] == 100
    assert len(res["health_watch"]) >= 2


def test_health_index_endpoint():
    cl = TestClient(app)
    res = cl.post("/report/health-index", json={
        "datetime_local": "1990-05-14T06:30:00", "tz": TZ, "lat": LAT, "lon": LON, "lang": "hi",
    })
    assert res.status_code == 200
    d = res.json()
    assert 10 <= d["overall_score"] <= 98
    assert d["tier"] in ("excellent", "good", "moderate", "care")
    assert len(d["pillars"]) == 6
