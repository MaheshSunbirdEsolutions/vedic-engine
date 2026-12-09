"""Tests for Dosha Cancellations (Parihara) and full Ashtakoota Vashya/Yoni matrices."""
from datetime import datetime

from fastapi.testclient import TestClient

from vedic_engine.api import app
from vedic_engine.constants import SIGN_LORDS, SIGNS
from vedic_engine.doshas import kaal_sarp, manglik, manglik_compatibility
from vedic_engine.matching import YONI_MATRIX, ashtakoota


def _fake_chart(lagna_sign: int, positions: dict[str, float]) -> dict:
    """Build a minimal chart dict (signs 0..11) for deterministic dosha unit tests."""
    planets = {}
    for p, lon in positions.items():
        si = int(lon // 30) % 12
        planets[p] = {
            "longitude": lon % 360.0,
            "sign_index": si + 1,
            "sign": SIGNS[si],
            "house": (si - lagna_sign) % 12 + 1,
            "dignity": "neutral",
        }
    return {
        "lagna": {"sign_index": lagna_sign + 1, "sign": SIGNS[lagna_sign]},
        "planets": planets,
    }


def _base_positions(overrides: dict[str, float]) -> dict[str, float]:
    pos = {
        "Sun": 10.0,       # Aries
        "Moon": 100.0,     # Cancer
        "Mars": 160.0,     # Virgo
        "Mercury": 45.0,   # Taurus
        "Jupiter": 75.0,   # Gemini
        "Venus": 190.0,    # Libra
        "Saturn": 280.0,   # Capricorn
        "Rahu": 5.0,       # Aries
        "Ketu": 185.0,     # Libra
    }
    pos.update(overrides)
    return pos


def test_manglik_uncancelled_vs_parihara():
    # Virgo Lagna (5), Mars in 7th house Pisces (340), Jupiter in Taurus (45, 9th), Venus Libra (190, 2nd), Moon Cancer (100)
    c_active = _fake_chart(5, _base_positions({"Mars": 340.0, "Jupiter": 45.0, "Sun": 15.0}))
    m_active = manglik(c_active)
    assert m_active["raw_present"] is True
    assert m_active["cancelled"] is False
    assert m_active["present"] is True

    # Aries Lagna (0), Mars in 1st house Aries (15, own sign) -> cancelled
    c_own = _fake_chart(0, _base_positions({"Mars": 15.0}))
    m_own = manglik(c_own)
    assert m_own["raw_present"] is True and m_own["cancelled"] is True and m_own["present"] is False
    assert any(x["id"] == "mars_own_exalted" for x in m_own["cancellations"])

    # Gemini Lagna (2), Mars in 8th house Capricorn (285, exalted) -> cancelled
    c_ex = _fake_chart(2, _base_positions({"Mars": 285.0}))
    assert manglik(c_ex)["cancelled"] is True and manglik(c_ex)["present"] is False

    # Taurus Lagna (1), Mars in 2nd house Gemini (75) -> house-sign exception
    c_hs = _fake_chart(1, _base_positions({"Mars": 75.0, "Jupiter": 225.0}))
    m_hs = manglik(c_hs)
    assert m_hs["cancelled"] is True and m_hs["present"] is False
    assert any(x["id"] == "sign_house_exception" for x in m_hs["cancellations"])

    # Leo Lagna (4), Mars in 2nd house Virgo (160) -> Yogakaraka for Leo cancels
    c_yk = _fake_chart(4, _base_positions({"Mars": 160.0, "Jupiter": 75.0}))
    m_yk = manglik(c_yk)
    assert m_yk["cancelled"] is True and any(x["id"] == "yogakaraka_lagna" for x in m_yk["cancellations"])

    # Virgo Lagna (5), Mars in 7th Pisces (340), Jupiter aspecting Mars from 1st Virgo (165) -> Guru Drishti
    c_jup = _fake_chart(5, _base_positions({"Mars": 340.0, "Jupiter": 165.0}))
    m_jup = manglik(c_jup)
    assert m_jup["cancelled"] is True and m_jup["present"] is False


def test_manglik_partner_compatibility():
    g_man = _fake_chart(5, _base_positions({"Mars": 340.0, "Jupiter": 45.0, "Sun": 15.0, "Saturn": 100.0}))
    b_man = _fake_chart(5, _base_positions({"Mars": 340.0, "Jupiter": 45.0, "Sun": 15.0, "Saturn": 100.0}))
    both = manglik_compatibility(g_man, b_man)
    assert both["compatible"] is True and both["mutual_cancellation"] is True and both["status"] == "mutual"

    # Non-Manglik partner with Saturn in 7th (Virgo Lagna -> Saturn Pisces 340) balances Manglik
    b_bal = _fake_chart(5, _base_positions({"Mars": 220.0, "Saturn": 340.0}))
    bal = manglik_compatibility(g_man, b_bal)
    assert bal["compatible"] is True and bal["mutual_cancellation"] is True and bal["status"] == "balanced_malefic"

    # Non-Manglik partner without Saturn/Rahu/Ketu in 1/4/7/8/12 from Virgo (5): put them in H9 Taurus (45/40) & H3 Scorpio (220)
    b_plain = _fake_chart(5, {
        "Sun": 10.0, "Moon": 100.0, "Mars": 220.0, "Mercury": 45.0, "Jupiter": 45.0,
        "Venus": 190.0, "Saturn": 45.0, "Rahu": 220.0, "Ketu": 40.0,
    })
    mis = manglik_compatibility(g_man, b_plain)
    assert mis["compatible"] is False and mis["status"] == "mismatch"


def test_kaal_sarp_active_and_bhanga():
    # Rahu at 5° (H1 Aries), Ketu at 185° (Libra); all 7 planets in 35..170° (H2 Taurus .. H6 Virgo)
    # No planet in own/exalted sign: Sun Taurus (35), Moon Gemini (65), Mars Cancer (105, debil),
    # Mercury Leo (130), Jupiter Virgo (160, H6), Venus Gemini (70), Saturn Leo (135)
    c_active = _fake_chart(0, {
        "Rahu": 5.0, "Ketu": 185.0,
        "Sun": 35.0, "Moon": 65.0, "Mars": 105.0, "Mercury": 130.0,
        "Jupiter": 160.0, "Venus": 70.0, "Saturn": 135.0,
    })
    ks_act = kaal_sarp(c_active)
    assert ks_act["raw_present"] is True
    assert ks_act["cancelled"] is False
    assert ks_act["present"] is True
    assert ks_act["type"] == "Anant"

    # Put Jupiter in 4th Cancer (100°, exalted + Panchamahapurusha Hamsa Yoga) -> Bhanga!
    c_bhanga = _fake_chart(0, {
        "Rahu": 5.0, "Ketu": 185.0,
        "Sun": 35.0, "Moon": 65.0, "Mars": 165.0, "Mercury": 130.0,
        "Jupiter": 100.0, "Venus": 70.0, "Saturn": 135.0,
    })
    ks_bh = kaal_sarp(c_bhanga)
    assert ks_bh["raw_present"] is True
    assert ks_bh["cancelled"] is True
    assert ks_bh["present"] is False
    assert len(ks_bh["cancellations"]) >= 1


def test_full_vashya_and_yoni_matrices():
    assert len(YONI_MATRIX) == 14 and all(len(r) == 14 for r in YONI_MATRIX)
    # Symmetry check on 14x14 matrix
    for i in range(14):
        assert YONI_MATRIX[i][i] == 4
        for j in range(14):
            assert YONI_MATRIX[i][j] == YONI_MATRIX[j][i]

    # Horse (Ashwini 5°) vs Rohini Serpent (45°) -> 3 (impossible in old simplified {4,2,0})
    r3 = ashtakoota(5.0, 45.0)
    assert "simplified" not in r3["kootas"]["vashya"]
    assert "simplified" not in r3["kootas"]["yoni"]
    assert r3["kootas"]["yoni"]["score"] == 3

    # Horse (Ashwini 5°) vs Uttara Phalguni Cow (150°) -> 1
    r1 = ashtakoota(5.0, 150.0)
    assert r1["kootas"]["yoni"]["score"] == 1

    # Horse (Ashwini 5°) vs Hasta Buffalo (165°) -> 0
    r0 = ashtakoota(5.0, 165.0)
    assert r0["kootas"]["yoni"]["score"] == 0


def test_bhakoot_cancellations():
    # Uncancelled Shadashtaka: Aries 5° (Mars) vs Virgo 160° (Mercury)
    r_act = ashtakoota(5.0, 160.0)
    assert r_act["doshas"]["bhakoot_raw"] is True
    assert r_act["doshas"]["bhakoot_cancelled"] is False
    assert r_act["doshas"]["bhakoot_dosha"] is True
    assert r_act["kootas"]["bhakoot"]["score"] == 0

    # Cancelled Shadashtaka: Aries 5° (Mars) vs Scorpio 225° (Mars) -> same lord Ekadhipatya
    r_same = ashtakoota(5.0, 225.0)
    assert r_same["doshas"]["bhakoot_raw"] is True
    assert r_same["doshas"]["bhakoot_cancelled"] is True
    assert r_same["doshas"]["bhakoot_dosha"] is False
    assert r_same["kootas"]["bhakoot"]["raw_score"] == 0
    assert r_same["kootas"]["bhakoot"]["score"] == 7

    # Cancelled 5/9: Leo 130° (Sun) vs Sagittarius 250° (Jupiter) -> mutual friends
    r_fr = ashtakoota(130.0, 250.0)
    assert r_fr["doshas"]["bhakoot_raw"] is True
    assert r_fr["doshas"]["bhakoot_cancelled"] is True
    assert r_fr["doshas"]["bhakoot_dosha"] is False


def test_nadi_cancellations():
    # Exact same Rashi + Nakshatra + Pada -> uncancelled Nadi Dosha
    r_raw = ashtakoota(50.0, 50.0)
    assert r_raw["doshas"]["nadi_dosha"] is True
    assert r_raw["doshas"]["nadi_cancelled"] is False
    assert r_raw["kootas"]["nadi"]["score"] == 0

    # Same Rashi (Taurus), Different Nakshatras: Krittika P2 (34°, Antya) vs Rohini P4 (50°, Antya)
    r_sr = ashtakoota(34.0, 50.0)
    assert r_sr["doshas"]["nadi_raw"] is True
    assert r_sr["doshas"]["nadi_cancelled"] is True
    assert r_sr["doshas"]["nadi_dosha"] is False
    assert r_sr["kootas"]["nadi"]["score"] == 8

    # Same Nakshatra (Krittika), Different Rashi: P1 Aries (28°) vs P2 Taurus (31°)
    r_sn = ashtakoota(28.0, 31.0)
    assert r_sn["doshas"]["nadi_raw"] is True
    assert r_sn["doshas"]["nadi_cancelled"] is True
    assert r_sn["doshas"]["nadi_dosha"] is False
    assert r_sn["kootas"]["nadi"]["score"] == 8

    # Same Rashi + Same Nakshatra (Rohini Taurus), Different Pada: P1 (41°) vs P4 (51°)
    r_pd = ashtakoota(41.0, 51.0)
    assert r_pd["doshas"]["nadi_raw"] is True
    assert r_pd["doshas"]["nadi_cancelled"] is True
    assert r_pd["doshas"]["nadi_dosha"] is False


def test_match_endpoint_includes_parihara_fields():
    client = TestClient(app)
    b1 = {"datetime_local": "1990-05-14T06:30:00", "tz": "Asia/Kolkata", "lat": 28.6139, "lon": 77.2090}
    b2 = {"datetime_local": "1992-08-02T14:10:00", "tz": "Asia/Kolkata", "lat": 28.6139, "lon": 77.2090}
    resp = client.post("/match", json={"groom": b1, "bride": b2})
    assert resp.status_code == 200
    d = resp.json()
    assert "raw_total" in d
    assert "simplified" not in d["kootas"]["vashya"]
    assert "simplified" not in d["kootas"]["yoni"]
    assert "compatible" in d["manglik"] and "mutual_cancellation" in d["manglik"]
    assert "nadi_cancelled" in d["doshas"] and "bhakoot_cancelled" in d["doshas"]
