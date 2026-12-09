"""Tests for Chart Tab features: Prastharashtakvarga, Bhav Madhya Aspects, Western System, Transit Today."""
from datetime import datetime

from fastapi.testclient import TestClient

from vedic_engine import ashtakavarga, chart_details
from vedic_engine.api import app
from vedic_engine.chart import build_chart
from vedic_engine.ephemeris import Settings

TZ = "Asia/Kolkata"
LAT, LON = 28.6139, 77.2090
B = datetime(1990, 5, 14, 6, 30)


def test_prastharashtakvarga_totals():
    c = build_chart(B, TZ, LAT, LON, Settings())
    av = ashtakavarga.from_chart(c)
    assert "prasthara" in av
    expected_totals = {"Sun": 48, "Moon": 49, "Mars": 39, "Mercury": 54, "Jupiter": 56, "Venus": 52, "Saturn": 39}
    for planet, exp in expected_totals.items():
        pr = av["prasthara"][planet]
        assert pr["grand_total"] == exp
        assert pr["totals"] == av["bav"][planet]
        assert list(pr["contributors"].keys()) == ashtakavarga.CONTRIBUTORS
        for row in pr["contributors"].values():
            assert len(row) == 12 and set(row) <= {0, 1}
        assert [sum(pr["contributors"][ct][i] for ct in ashtakavarga.CONTRIBUTORS) for i in range(12)] == pr["totals"]
    assert sum(av["sav"]) == 337


def test_chart_and_chart_details_endpoints():
    cl = TestClient(app)
    birth_body = {"datetime_local": "1990-05-14T06:30:00", "tz": TZ, "lat": LAT, "lon": LON}

    ch_res = cl.post("/chart", json=birth_body)
    assert ch_res.status_code == 200
    ch = ch_res.json()
    assert "ashtakavarga" in ch and "prasthara" in ch["ashtakavarga"]
    assert len(ch["vargas"]) == 17   # Shodashvarga D1..D60
    assert len(ch["bhav_madhya_aspects"]) > 0
    assert all(1 <= x["house"] <= 12 for x in ch["bhav_madhya_aspects"])
    fr = ch["friendship"]
    assert fr["planets"] == ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"]
    assert fr["natural"]["Sun"]["Jupiter"] == "friend"
    assert fr["panchadha"]["Sun"]["Sun"] == "self"
    assert all(fr["temporary"][p1][p2] in ("friend", "enemy") for p1 in fr["planets"] for p2 in fr["planets"] if p1 != p2)
    jm = ch["jaimini"]
    assert jm["karakamsa"]["lagna_sign"] == jm["swamsa"]["lagna_sign"]
    assert len(jm["arudha_chart"]["rows"]) == 12

    det_res = cl.post("/chart/details", json={**birth_body, "lang": "en", "at": "2026-12-07T09:45:00"})
    assert det_res.status_code == 200
    det = det_res.json()

    w = det["western"]
    assert {"Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Uranus", "Neptune", "Pluto", "North Node", "South Node"} <= set(w["planets"])
    assert len(w["cusps"]) == 12
    assert w["ascendant"]["sign"] and w["mc"]["sign"] and w["dc"]["sign"] and w["ic"]["sign"]
    assert sum(w["elements"].values()) == 10
    assert sum(w["modalities"].values()) == 10
    assert w["hemispheres"]["eastern"] + w["hemispheres"]["western"] == 10
    assert w["hemispheres"]["northern"] + w["hemispheres"]["southern"] == 10
    assert w["dominant_element"] in ("Fire", "Earth", "Air", "Water")
    assert w["dominant_modality"] in ("Cardinal", "Fixed", "Mutable")
    assert all("element" in pv and "modality" in pv for pv in w["planets"].values())

    tr = det["transit_today"]
    assert len(tr["planets"]) == 9
    assert all(1 <= p["house_from_lagna"] <= 12 and 1 <= p["house_from_moon"] <= 12 for p in tr["planets"])

    ug = det["upagraha"]
    assert ug["birth_period"] in ("day", "night")
    names = [u["name"] for u in ug["upagrahas"]]
    assert names == [
        "Dhuma", "Vyatipata", "Parivesha", "Indrachapa", "Upaketu",
        "Gulika", "Mandi", "Kala", "Mrityu", "Ardhaprahara", "Yamaghantaka",
    ]
    assert all(1 <= u["house_from_lagna"] <= 12 and 1 <= u["house_from_moon"] <= 12 for u in ug["upagrahas"])
    # Verify exact BPHS Aprakasha identities (Dhuma = Sun + 133°20', Upaketu = Sun - 30°)
    sun_lon = ch["planets"]["Sun"]["longitude"]
    by_name = {u["name"]: u for u in ug["upagrahas"]}
    assert abs(((by_name["Dhuma"]["longitude"] - sun_lon - 133.333333 + 180) % 360) - 180) < 0.01
    assert abs(((by_name["Upaketu"]["longitude"] - sun_lon - 330.0 + 180) % 360) - 180) < 0.01

    assert len(det["chara"]["mahadashas"]) >= 12
    assert det["yogini"]["system"] == "Yogini Dasha"
    assert len(det["yogini"]["mahadashas"]) >= 8
    lk = det["lalkitab"]
    assert lk["age"] >= 1
    assert len(lk["varshphal"]["natal_houses"]) == 9
    assert len(lk["varshphal"]["annual_houses"]) == 9
    assert len(det["kp_cusp_aspects"]["by_cusp"]) == 12

    bala = ch["bala"]
    assert len(bala["shadbala"]) == 7
    assert len(bala["bhavabala"]) == 12
    for row in bala["shadbala"]:
        assert row["total"] == round(
            row["sthana"] + row["dig"] + row["kala"] + row["cheshta"] + row["naisargika"] + row["drik"],
            2,
        )
        assert row["rupas"] == round(row["total"] / 60.0, 2)
    assert {r["rank"] for r in bala["shadbala"]} == set(range(1, 8))
    assert {h["rank"] for h in bala["bhavabala"]} == set(range(1, 13))


def test_upagraha_day_and_night_spans():
    # Pre-sunrise birth (02:23 AM) belongs to the previous Vedic weekday's night span
    b_pre = datetime(2006, 1, 5, 2, 23, 23)
    c_pre = build_chart(b_pre, TZ, LAT, LON, Settings())
    ug_pre = chart_details.upagraha_chart(c_pre, b_pre, TZ, LAT, LON, Settings())
    assert ug_pre["birth_period"] == "night"
    assert len(ug_pre["upagrahas"]) == 11
    # Afternoon birth uses daytime span
    b_day = datetime(1990, 5, 14, 14, 15, 0)
    c_day = build_chart(b_day, TZ, LAT, LON, Settings())
    ug_day = chart_details.upagraha_chart(c_day, b_day, TZ, LAT, LON, Settings())
    assert ug_day["birth_period"] == "day"
    assert ug_day["vedic_vara"] == "Somavara"
