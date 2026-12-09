"""Tests for Sarvatobhadra Chakra grid, Abhijit mapping, Vedha rays, and API endpoint."""
from datetime import datetime

from fastapi.testclient import TestClient

from vedic_engine import sarvatobhadra as sbc
from vedic_engine.api import app

TZ = "Asia/Kolkata"
LAT, LON = 28.6139, 77.2090
B = datetime(1990, 5, 14, 6, 30)


def test_grid_covers_all_81_cells():
    res = sbc.compute_sarvatobhadra(B, TZ, LAT, LON, at=datetime(2026, 12, 7, 12, 0))
    grid = res["grid"]
    assert len(grid) == 81
    coords = {(cell["row"], cell["col"]) for cell in grid}
    assert len(coords) == 81
    kinds = {}
    for cell in grid:
        kinds[cell["kind"]] = kinds.get(cell["kind"], 0) + 1
    assert kinds == {"nakshatra": 28, "swara": 16, "vyanjana": 20, "rashi": 12, "tithi_vara": 5}


def test_abhijit_and_vedha_geometry():
    assert sbc.lon_to_nak28(278.0) == "Abhijit"
    assert sbc.lon_to_nak28(270.0) == "Uttara Ashadha"
    assert sbc.lon_to_nak28(285.0) == "Shravana"

    rays = sbc.vedha_rays(0, 7)
    assert rays["front"][-1] == (8, 7)
    assert rays["right"][-1] == (7, 0)
    assert rays["left"][-1] == (1, 8)


def test_sarvatobhadra_endpoint():
    cl = TestClient(app)
    res = cl.post(
        "/report/sarvatobhadra",
        json={"datetime_local": "1990-05-14T06:30:00", "tz": TZ, "lat": LAT, "lon": LON, "at": "2026-12-07T12:00:00"},
    )
    assert res.status_code == 200
    d = res.json()
    assert len(d["grid"]) == 81
    assert set(d["native"]) == {"nakshatra", "rashi", "akshara", "tithi", "vara"}
    assert len(d["transit"]["planets"]) == 9
    assert len(d["natal"]["planets"]) == 9
    assert set(d["transit"]["pillars"]) == {"nakshatra", "rashi", "akshara", "tithi", "vara"}

