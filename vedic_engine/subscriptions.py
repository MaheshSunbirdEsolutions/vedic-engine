"""Custom-time Daily Horoscope Email Subscription System."""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import threading
import time
from datetime import datetime, timedelta, timezone
from typing import Any
from urllib.parse import quote
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from . import emailer, store

SCHEMA = """
CREATE TABLE IF NOT EXISTS horoscope_subscriptions (
  user_id TEXT NOT NULL,
  to_email TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  kind TEXT NOT NULL DEFAULT 'kundli',
  sign TEXT NOT NULL DEFAULT 'Aries',
  kundli_id TEXT NOT NULL DEFAULT '',
  kundli_name TEXT NOT NULL DEFAULT '',
  datetime_local TEXT NOT NULL DEFAULT '',
  tz TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  lat REAL NOT NULL DEFAULT 28.6139,
  lon REAL NOT NULL DEFAULT 77.2090,
  settings TEXT NOT NULL DEFAULT '{}',
  lang TEXT NOT NULL DEFAULT 'en',
  send_time TEXT NOT NULL DEFAULT '07:00',
  send_hour INTEGER NOT NULL DEFAULT 7,
  send_minute INTEGER NOT NULL DEFAULT 0,
  last_sent_date TEXT NOT NULL DEFAULT '',
  last_sent_at TEXT NOT NULL DEFAULT '',
  last_error TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, to_email)
);
CREATE TABLE IF NOT EXISTS subscription_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
"""

_RUN_LOCK = threading.Lock()
_RETRY_AFTER: dict[tuple[str, str], float] = {}


def _now_utc() -> datetime:
    return datetime.now(timezone.utc)


def _conn() -> sqlite3.Connection:
    db_path = store.DB_PATH
    db_path.parent.mkdir(parents=True, exist_ok=True)
    c = sqlite3.connect(db_path)
    c.row_factory = sqlite3.Row
    c.executescript(SCHEMA)
    return c


def _safe_tz(tz_name: str | None) -> ZoneInfo:
    name = (tz_name or "Asia/Kolkata").strip() or "Asia/Kolkata"
    try:
        return ZoneInfo(name)
    except ZoneInfoNotFoundError as exc:
        raise ValueError(f"Unknown timezone: {name}") from exc


def parse_send_time(send_time: str | None = None, hour: int | None = None, minute: int | None = None) -> tuple[int, int, str]:
    if send_time and send_time.strip():
        parts = send_time.strip().split(":")
        if len(parts) not in (2, 3):
            raise ValueError("Invalid send_time format (expected HH:MM).")
        try:
            h, m = int(parts[0]), int(parts[1])
        except ValueError as exc:
            raise ValueError("Invalid send_time format (expected HH:MM).") from exc
    else:
        h = 7 if hour is None else int(hour)
        m = 0 if minute is None else int(minute)
    if not (0 <= h <= 23 and 0 <= m <= 59):
        raise ValueError("Custom time must be between 00:00 and 23:59.")
    return h, m, f"{h:02d}:{m:02d}"


def _next_send_info(row: dict[str, Any], now_utc: datetime | None = None) -> tuple[str, str]:
    now = now_utc or _now_utc()
    tz = _safe_tz(row.get("tz"))
    local_now = now.astimezone(tz)
    hour = int(row.get("send_hour", 7))
    minute = int(row.get("send_minute", 0))
    today = local_now.date()
    already_sent = row.get("last_sent_date") == today.isoformat()
    passed_today = (local_now.hour, local_now.minute) >= (hour, minute)
    target_date = today + timedelta(days=1) if (already_sent or passed_today) else today
    hhmm = f"{hour:02d}:{minute:02d}"
    return target_date.isoformat(), f"{target_date.isoformat()} {hhmm} ({row.get('tz') or 'Asia/Kolkata'})"


def _row_to_dict(r: sqlite3.Row | dict[str, Any], now_utc: datetime | None = None) -> dict[str, Any]:
    out = dict(r)
    out["active"] = bool(out.get("active"))
    s = out.get("settings")
    if isinstance(s, str):
        out["settings"] = json.loads(s or "{}")
    elif s is None:
        out["settings"] = {}
    hour = int(out.get("send_hour", 7))
    minute = int(out.get("send_minute", 0))
    out["send_time"] = f"{hour:02d}:{minute:02d}"
    next_date, next_label = _next_send_info(out, now_utc=now_utc)
    out["next_send_date"] = next_date
    out["next_send_label"] = next_label
    return out


def list_subscriptions(user_id: str, now_utc: datetime | None = None) -> list[dict[str, Any]]:
    with _conn() as c:
        rows = c.execute(
            "SELECT * FROM horoscope_subscriptions WHERE user_id = ? ORDER BY active DESC, updated_at DESC",
            (user_id,),
        ).fetchall()
    return [_row_to_dict(r, now_utc=now_utc) for r in rows]


def get_subscription(
    user_id: str,
    to_email: str | None = None,
    now_utc: datetime | None = None,
) -> dict[str, Any] | None:
    with _conn() as c:
        if to_email and to_email.strip():
            row = c.execute(
                "SELECT * FROM horoscope_subscriptions WHERE user_id = ? AND lower(to_email) = lower(?)",
                (user_id, to_email.strip()),
            ).fetchone()
        else:
            row = c.execute(
                "SELECT * FROM horoscope_subscriptions WHERE user_id = ? ORDER BY active DESC, updated_at DESC LIMIT 1",
                (user_id,),
            ).fetchone()
    return _row_to_dict(row, now_utc=now_utc) if row else None


def save_subscription(
    user_id: str,
    data: dict[str, Any],
    *,
    now_utc: datetime | None = None,
) -> dict[str, Any]:
    now = now_utc or _now_utc()
    active = bool(data.get("active", True))
    raw_email = (data.get("to_email") or "").strip()

    if not active and not raw_email:
        existing = get_subscription(user_id, now_utc=now)
        if not existing:
            return {
                "user_id": user_id,
                "active": False,
                "to_email": "",
                "kind": data.get("kind") or "kundli",
                "tz": data.get("tz") or "Asia/Kolkata",
                "lang": data.get("lang") or "en",
                "send_time": "07:00",
                "send_hour": 7,
                "send_minute": 0,
                "last_sent_date": "",
                "last_error": "",
                "next_send_date": "",
                "next_send_label": "",
            }
        raw_email = existing["to_email"]

    recipients = [a.lower() for a in emailer._parse_recipients(raw_email)]
    tz_name = (data.get("tz") or "Asia/Kolkata").strip() or "Asia/Kolkata"
    tz = _safe_tz(tz_name)
    hour, minute, hhmm = parse_send_time(
        data.get("send_time"),
        data.get("send_hour"),
        data.get("send_minute"),
    )

    kind = data.get("kind") or "kundli"
    if kind not in ("kundli", "rashi"):
        raise ValueError("kind must be 'kundli' or 'rashi'.")

    dt_local = (data.get("datetime_local") or "").strip()
    kundli_id = (data.get("kundli_id") or "").strip()
    kundli_name = (data.get("kundli_name") or data.get("name") or "").strip()
    sign = (data.get("sign") or "Aries").strip() or "Aries"
    lat = float(data["lat"]) if data.get("lat") is not None else 28.6139
    lon = float(data["lon"]) if data.get("lon") is not None else 77.2090
    settings = data.get("settings") if isinstance(data.get("settings"), dict) else {}

    lang = (data.get("lang") or "en").strip().lower()
    if lang == "henglish":
        lang = "hinglish"
    if lang not in ("en", "hi", "hinglish"):
        lang = "en"

    if active and kind == "kundli" and not (dt_local or kundli_id):
        raise ValueError("Kundli birth details or kundli_id are required for Kundli subscriptions.")

    local_now = now.astimezone(tz)
    today_iso = local_now.date().isoformat()
    now_iso = now.isoformat(timespec="seconds")

    last_saved: dict[str, Any] | None = None
    for addr in recipients:
        existing = get_subscription(user_id, to_email=addr, now_utc=now)
        last_sent_date = (existing or {}).get("last_sent_date", "")
        last_sent_at = (existing or {}).get("last_sent_at", "")
        was_active = bool(existing and existing.get("active"))
        prev_time = (existing or {}).get("send_time", "")

        if active:
            future_today = (hour, minute) > (local_now.hour, local_now.minute)
            if not was_active or hhmm != prev_time:
                # Rescheduling to a future time later today runs today; past/current time starts tomorrow.
                last_sent_date = "" if future_today else today_iso

        created_at = (existing or {}).get("created_at") or now_iso
        _RETRY_AFTER.pop((user_id, addr), None)

        with _conn() as c:
            c.execute(
                """
                INSERT INTO horoscope_subscriptions (
                  user_id, to_email, active, kind, sign, kundli_id, kundli_name,
                  datetime_local, tz, lat, lon, settings, lang,
                  send_time, send_hour, send_minute,
                  last_sent_date, last_sent_at, last_error, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?)
                ON CONFLICT(user_id, to_email) DO UPDATE SET
                  active = excluded.active,
                  kind = excluded.kind,
                  sign = excluded.sign,
                  kundli_id = excluded.kundli_id,
                  kundli_name = excluded.kundli_name,
                  datetime_local = CASE WHEN excluded.datetime_local != '' THEN excluded.datetime_local ELSE horoscope_subscriptions.datetime_local END,
                  tz = excluded.tz,
                  lat = excluded.lat,
                  lon = excluded.lon,
                  settings = excluded.settings,
                  lang = excluded.lang,
                  send_time = excluded.send_time,
                  send_hour = excluded.send_hour,
                  send_minute = excluded.send_minute,
                  last_sent_date = excluded.last_sent_date,
                  last_sent_at = excluded.last_sent_at,
                  last_error = '',
                  updated_at = excluded.updated_at
                """,
                (
                    user_id,
                    addr,
                    1 if active else 0,
                    kind,
                    sign,
                    kundli_id,
                    kundli_name,
                    dt_local,
                    tz_name,
                    lat,
                    lon,
                    json.dumps(settings),
                    lang,
                    hhmm,
                    hour,
                    minute,
                    last_sent_date,
                    last_sent_at,
                    created_at,
                    now_iso,
                ),
            )
        last_saved = get_subscription(user_id, to_email=addr, now_utc=now)
    return last_saved  # type: ignore[return-value]


def delete_subscription(user_id: str, to_email: str | None = None) -> bool:
    with _conn() as c:
        if to_email and to_email.strip():
            addr = to_email.strip().lower()
            _RETRY_AFTER.pop((user_id, addr), None)
            cur = c.execute(
                "DELETE FROM horoscope_subscriptions WHERE user_id = ? AND lower(to_email) = ?",
                (user_id, addr),
            )
        else:
            for k in [k for k in _RETRY_AFTER if k[0] == user_id]:
                _RETRY_AFTER.pop(k, None)
            cur = c.execute("DELETE FROM horoscope_subscriptions WHERE user_id = ?", (user_id,))
        return cur.rowcount > 0


def _signing_secret() -> bytes:
    env_sec = (
        os.environ.get("UNSUBSCRIBE_SECRET", "").strip()
        or os.environ.get("CRON_SECRET", "").strip()
        or os.environ.get("CLERK_SECRET_KEY", "").strip()
    )
    if env_sec:
        return env_sec.encode("utf-8")
    with _conn() as c:
        row = c.execute("SELECT value FROM subscription_meta WHERE key = 'unsub_secret'").fetchone()
        if row:
            return str(row["value"]).encode("utf-8")
        generated = secrets.token_urlsafe(32)
        c.execute("INSERT OR IGNORE INTO subscription_meta (key, value) VALUES ('unsub_secret', ?)", (generated,))
        row2 = c.execute("SELECT value FROM subscription_meta WHERE key = 'unsub_secret'").fetchone()
        return str(row2["value"] if row2 else generated).encode("utf-8")


def _b64_enc(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def _b64_dec(txt: str) -> bytes:
    pad = "=" * (-len(txt) % 4)
    return base64.urlsafe_b64decode(txt + pad)


def make_unsubscribe_token(user_id: str, to_email: str) -> str:
    payload = json.dumps({"u": user_id, "e": to_email.strip().lower()}, separators=(",", ":")).encode("utf-8")
    body = _b64_enc(payload)
    sig = _b64_enc(hmac.new(_signing_secret(), body.encode("ascii"), hashlib.sha256).digest())
    return f"{body}.{sig}"


def verify_unsubscribe_token(token: str) -> tuple[str, str] | None:
    if not token or "." not in token:
        return None
    try:
        body, sig = token.strip().split(".", 1)
        expected = _b64_enc(hmac.new(_signing_secret(), body.encode("ascii"), hashlib.sha256).digest())
        if not hmac.compare_digest(sig, expected):
            return None
        data = json.loads(_b64_dec(body).decode("utf-8"))
        uid = str(data.get("u") or "")
        email_addr = str(data.get("e") or "").strip().lower()
        if not uid or not email_addr:
            return None
        return uid, email_addr
    except Exception:  # noqa: BLE001
        return None


def unsubscribe_url(user_id: str, to_email: str, *, base_url: str | None = None) -> str:
    root = (base_url or os.environ.get("APP_URL") or os.environ.get("NEXT_PUBLIC_APP_URL") or "").strip().rstrip("/")
    if not root:
        prod_host = (os.environ.get("VERCEL_PROJECT_PRODUCTION_URL") or os.environ.get("VERCEL_URL") or "").strip()
        root = f"https://{prod_host}" if prod_host else "http://localhost:3000"
    tok = make_unsubscribe_token(user_id, to_email)
    return f"{root}/engine/subscriptions/unsubscribe?token={quote(tok, safe='')}"


def _is_due(row: dict[str, Any], now_utc: datetime) -> tuple[bool, str]:
    if not row.get("active"):
        return False, ""
    tz = _safe_tz(row.get("tz"))
    local_now = now_utc.astimezone(tz)
    today_iso = local_now.date().isoformat()
    if row.get("last_sent_date") == today_iso:
        return False, today_iso
    due = (local_now.hour, local_now.minute) >= (int(row.get("send_hour", 7)), int(row.get("send_minute", 0)))
    return due, today_iso


def process_due_subscriptions(now_utc: datetime | None = None, *, respect_backoff: bool = True) -> dict[str, Any]:
    """Send all active daily horoscope subscriptions whose chosen local delivery time has arrived."""
    now = now_utc or _now_utc()
    sent: list[dict[str, str]] = []
    errors: list[dict[str, str]] = []

    with _RUN_LOCK:
        with _conn() as c:
            rows = [dict(r) for r in c.execute("SELECT * FROM horoscope_subscriptions WHERE active = 1").fetchall()]

        if not rows:
            return {"checked": 0, "sent": 0, "errors": 0, "details": [], "error_details": []}

        mono_now = time.monotonic()
        for row in rows:
            uid = row["user_id"]
            addr = row["to_email"]
            key = (uid, addr.lower())
            if respect_backoff and _RETRY_AFTER.get(key, 0.0) > mono_now:
                continue
            try:
                due, today_iso = _is_due(row, now)
            except ValueError as exc:
                errors.append({"user_id": uid, "to_email": addr, "error": str(exc)})
                continue
            if not due:
                continue

            req = {
                "to_email": addr,
                "kind": row["kind"],
                "sign": row["sign"],
                "kundli_id": row["kundli_id"],
                "name": row["kundli_name"],
                "datetime_local": row["datetime_local"] or None,
                "tz": row["tz"],
                "lat": row["lat"],
                "lon": row["lon"],
                "settings": json.loads(row.get("settings") or "{}"),
                "lang": row["lang"],
                "day": today_iso,
                "unsubscribe_url": unsubscribe_url(uid, addr),
            }
            try:
                res = emailer.share_horoscope(req, user_id=uid)
                now_iso = now.isoformat(timespec="seconds")
                with _conn() as c:
                    c.execute(
                        "UPDATE horoscope_subscriptions SET last_sent_date = ?, last_sent_at = ?, last_error = '', updated_at = ? "
                        "WHERE user_id = ? AND lower(to_email) = lower(?)",
                        (today_iso, now_iso, now_iso, uid, addr),
                    )
                _RETRY_AFTER.pop(key, None)
                sent.append({
                    "user_id": uid,
                    "to_email": addr,
                    "send_time": row["send_time"],
                    "lang": row["lang"],
                    "date": today_iso,
                    "subject": res.get("subject", ""),
                })
            except Exception as exc:  # noqa: BLE001
                err_msg = str(exc)
                _RETRY_AFTER[key] = mono_now + 900.0
                now_iso = now.isoformat(timespec="seconds")
                with _conn() as c:
                    c.execute(
                        "UPDATE horoscope_subscriptions SET last_error = ?, updated_at = ? "
                        "WHERE user_id = ? AND lower(to_email) = lower(?)",
                        (err_msg[:400], now_iso, uid, addr),
                    )
                errors.append({"user_id": uid, "to_email": addr, "error": err_msg})

    return {
        "checked": len(rows),
        "sent": len(sent),
        "errors": len(errors),
        "details": sent,
        "error_details": errors,
    }
