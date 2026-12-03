"""Tests for Chara Dasha (Jaimini), Yogini Dasha, and Lal Kitab Dasha."""
from __future__ import annotations

from datetime import datetime

import pytest
from fastapi.testclient import TestClient

from vedic_engine import chart, dasha_systems as ds, ephemeris as eph
from vedic_engine.api import app

BIRTH_DT = datetime(1990, 5, 14, 6, 30, 0)
AT_DT = datetime(2026, 12, 2, 17, 0, 0)


def test_yogini_dasha_cycle_and_starting_lords():
    assert sum(ds.YOGINI_YEARS.values()) == 36
    # Ardra (idx 6): (6 + 3) % 8 == 1 -> Mangala
    assert ds.YOGINI_NAMES[((6 + 3) % 8 - 1) % 8] == "Mangala"
    # Ashwini (idx 1): (1 + 3) % 8 == 4 -> Bhramari
    assert ds.YOGINI_NAMES[((1 + 3) % 8 - 1) % 8] == "Bhramari"

    y = ds.yogini_dasha(BIRTH_DT, "Asia/Kolkata", eph.Settings(), levels=3, at=AT_DT)
    assert y["birth_dasha"]["yogini"] in ds.YOGINI_NAMES
    assert 0 < y["birth_dasha"]["balance_years"] <= ds.YOGINI_YEARS[y["birth_dasha"]["yogini"]]
    assert len(y["mahadashas"]) == 24  # 3 cycles * 8 Yoginis
    assert len(y["current"]) == 3
    assert len(y["mahadashas"][0]["sub"]) == 8


def test_chara_dasha_and_lal_kitab_dasha():
    c = chart.build_chart(BIRTH_DT, "Asia/Kolkata", 28.6139, 77.2090)
    ch = ds.chara_dasha(c, BIRTH_DT, "Asia/Kolkata", at=AT_DT)
    assert ch["direction"] in ("direct", "reverse")
    assert len(ch["mahadashas"]) >= 12
    assert len(ch["mahadashas"][0]["sub"]) == 12
    assert all(1 <= m["years"] <= 12 for m in ch["mahadashas"])
    assert len(ch["current"]) == 2
    assert len(ch["karakas"]) == 8

    lk = ds.lal_kitab_dasha(c, BIRTH_DT, "Asia/Kolkata", levels=2, at=AT_DT)
    assert lk["system"] == "Lal Kitab Dasha"
    assert lk["cycle_years"] == 35
    assert len(lk["mahadashas"]) == 27  # 3 cycles * 9 planets
    assert sum(x["years"] for x in lk["mahadashas"][:9]) == 35
    assert len(lk["mahadashas"][0]["sub"]) == 9
    assert len(lk["current"]) == 2


def test_dasha_systems_api_and_i18n():
    client = TestClient(app)
    r = client.post("/dasha/systems", json={
        "datetime_local": "1990-05-14T06:30:00",
        "tz": "Asia/Kolkata",
        "lat": 28.6139,
        "lon": 77.2090,
        "lang": "en",
        "at": "2026-12-02T17:00:00",
    })
    assert r.status_code == 200
    body = r.json()
    assert {"chara", "yogini", "lal_kitab"} <= set(body)
    assert len(body["yogini"]["mahadashas"]) == 24
    assert len(body["lal_kitab"]["mahadashas"]) == 27
    assert body["lal_kitab"]["system"] == "Lal Kitab Dasha"

    en = client.get("/i18n/en").json()["ui"]
    hi = client.get("/i18n/hi").json()["ui"]
    for key in ("dasha_vimshottari", "dasha_chara", "dasha_yogini", "dasha_lalkitab"):
        assert key in en and key in hi
        assert en[key] != hi[key]
    assert en["dasha_lalkitab"] == "Lal Kitab Dasha"
