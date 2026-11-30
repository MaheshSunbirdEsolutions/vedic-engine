"""Tests for custom-time Daily Horoscope Email Subscription System and Hinglish formatting."""
import smtplib
from datetime import datetime, timezone

from fastapi.testclient import TestClient

from vedic_engine import auth, emailer, store, subscriptions
from vedic_engine.api import app

C = TestClient(app)


def _setup_smtp(monkeypatch, tmp_path):
    monkeypatch.setattr(store, "DB_PATH", tmp_path / "test.db")
    monkeypatch.setattr(emailer, "_ROOT_ENV", tmp_path / ".env")
    monkeypatch.setattr(subscriptions, "_RETRY_AFTER", {})
    monkeypatch.setenv("SMTP_HOST", "smtp.gmail.com")
    monkeypatch.setenv("SMTP_PORT", "587")
    monkeypatch.setenv("SMTP_SECURITY", "starttls")
    monkeypatch.setenv("SMTP_USER", "jyotish@gmail.com")
    monkeypatch.setenv("SMTP_PASSWORD", "app-pw")
    monkeypatch.setenv("SMTP_FROM", "jyotish@gmail.com")


def test_custom_time_subscriptions_and_hinglish_email(monkeypatch, tmp_path):
    _setup_smtp(monkeypatch, tmp_path)
    sent = []

    class FakeSMTP:
        def __init__(self, *a, **kw):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

        def ehlo(self):
            pass

        def starttls(self, context=None):
            pass

        def login(self, user, pw):
            pass

        def send_message(self, msg):
            sent.append(msg)

    monkeypatch.setattr(smtplib, "SMTP", FakeSMTP)

    # Preview Hinglish email with to_email includes Unsubscribe button & link
    pv = C.post(
        "/email/horoscope",
        json={"to_email": "morning@example.com", "kind": "rashi", "sign": "Aquarius", "lang": "hinglish", "day": "2026-11-30", "preview_only": True},
    )
    assert pv.status_code == 200
    body = pv.json()
    assert "Hinglish" in body["subject"] and "दैनिक राशिफल" in body["subject"]
    assert "=== ENGLISH ===" in body["text"] and "=== हिन्दी (HINDI) ===" in body["text"]
    assert "/subscriptions/unsubscribe?token=" in body["html"] and "Unsubscribe" in body["html"]

    # Two subscribers with different custom times (06:15 and 21:30 IST) at 06:00 IST (00:30 UTC)
    start_utc = datetime(2026, 11, 30, 0, 30, tzinfo=timezone.utc)
    s1 = subscriptions.save_subscription(
        "local",
        {
            "active": True,
            "to_email": "morning@example.com",
            "kind": "kundli",
            "name": "Sonia",
            "datetime_local": "1995-05-14T06:30:00",
            "tz": "Asia/Kolkata",
            "lat": 31.708,
            "lon": 76.932,
            "lang": "hinglish",
            "send_time": "06:15",
        },
        now_utc=start_utc,
    )
    s2 = subscriptions.save_subscription(
        "local",
        {
            "active": True,
            "to_email": "evening@example.com",
            "kind": "rashi",
            "sign": "Aquarius",
            "tz": "Asia/Kolkata",
            "lang": "en",
            "send_time": "21:30",
        },
        now_utc=start_utc,
    )
    assert s1["send_time"] == "06:15" and s1["lang"] == "hinglish" and s1["next_send_date"] == "2026-11-30"
    assert s2["send_time"] == "21:30" and s2["next_send_date"] == "2026-11-30"

    # At 06:10 IST -> nobody due yet
    assert subscriptions.process_due_subscriptions(datetime(2026, 11, 30, 0, 40, tzinfo=timezone.utc))["sent"] == 0

    # At 06:15 IST -> morning@example.com receives Hinglish horoscope; evening@example.com waits for 21:30
    res_morning = subscriptions.process_due_subscriptions(datetime(2026, 11, 30, 0, 45, tzinfo=timezone.utc))
    assert res_morning["sent"] == 1
    assert sent[0]["To"] == "morning@example.com"
    assert "Hinglish" in sent[0]["Subject"]
    assert "/subscriptions/unsubscribe?token=" in (sent[0]["List-Unsubscribe"] or "")

    # One-click unsubscribe link from email works cleanly without auth
    tok = subscriptions.make_unsubscribe_token("local", "evening@example.com")
    assert C.get("/subscriptions/unsubscribe", params={"token": "bad.token"}).status_code == 400
    unsub_page = C.get("/subscriptions/unsubscribe", params={"token": tok})
    assert unsub_page.status_code == 200 and "Unsubscribed" in unsub_page.text and "evening@example.com" in unsub_page.text
    assert subscriptions.get_subscription("local", to_email="evening@example.com") is None

    # Next day at 06:15 IST -> sends morning@example.com only (evening unsubscribed)
    res_next = subscriptions.process_due_subscriptions(datetime(2026, 12, 1, 0, 45, tzinfo=timezone.utc))
    assert res_next["sent"] == 1
    assert sent[1]["To"] == "morning@example.com"


def test_subscription_http_routes_and_auth(monkeypatch, tmp_path):
    _setup_smtp(monkeypatch, tmp_path)

    r0 = C.get("/subscriptions/horoscope")
    assert r0.status_code == 200 and r0.json()["active"] is False

    # Create subscription with custom time via HTTP PUT
    put = C.put(
        "/subscriptions/horoscope",
        json={
            "active": True,
            "to_email": "custom@example.com",
            "kind": "rashi",
            "sign": "Leo",
            "tz": "Asia/Kolkata",
            "lang": "henglish",
            "send_time": "08:45",
        },
    )
    assert put.status_code == 200
    data = put.json()
    assert data["active"] is True
    assert data["send_time"] == "08:45"
    assert data["lang"] == "hinglish"

    # Auth enforcement + entered email allowed
    monkeypatch.setattr(auth, "auth_enabled", lambda: True)
    monkeypatch.setattr(
        auth,
        "verify_clerk_token",
        lambda tok: auth.AuthUser(
            user_id="user_123",
            token=tok,
            claims={"sub": "user_123", "email": "alice@example.com"},
        ),
    )

    assert C.get("/subscriptions/horoscope").status_code == 401
    r_sub = C.post(
        "/subscriptions/horoscope",
        headers={"Authorization": "Bearer tok"},
        json={
            "active": True,
            "to_email": "subscriber@example.com",
            "kind": "rashi",
            "sign": "Leo",
            "tz": "Asia/Kolkata",
            "lang": "hinglish",
            "send_time": "19:15",
        },
    )
    assert r_sub.status_code == 200
    assert r_sub.json()["to_email"] == "subscriber@example.com"
    assert r_sub.json()["send_time"] == "19:15"

    del_res = C.delete(
        "/subscriptions/horoscope",
        headers={"Authorization": "Bearer tok"},
        params={"to_email": "subscriber@example.com"},
    )
    assert del_res.status_code == 200 and del_res.json()["deleted"] is True

    monkeypatch.setenv("CRON_SECRET", "sub-cron-secret")
    assert C.post("/subscriptions/run").status_code == 401
    assert C.post("/subscriptions/run", headers={"Authorization": "Bearer sub-cron-secret"}).status_code == 200
