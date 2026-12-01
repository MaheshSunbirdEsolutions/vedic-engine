"""Share daily horoscope via SMTP email (plain text + styled HTML).

SMTP configuration is read strictly from environment variables (loaded from root `.env`):
  SMTP_HOST, SMTP_PORT, SMTP_SECURITY (starttls | ssl | none),
  SMTP_USER, SMTP_PASSWORD, SMTP_FROM
"""
from __future__ import annotations

import html
import os
import pathlib
import re
import smtplib
import ssl
from datetime import date, datetime
from email.message import EmailMessage
from zoneinfo import ZoneInfo

import httpx

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover
    load_dotenv = None

from . import daily as _daily, doshas, i18n, store
from .chart import build_chart
from .dasha import vimshottari
from .ephemeris import Settings

_ROOT_ENV = pathlib.Path(__file__).resolve().parent.parent / ".env"
if load_dotenv and _ROOT_ENV.exists():
    load_dotenv(_ROOT_ENV, override=False)

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_CLERK_EMAIL_CACHE: dict[str, str] = {}


def resolve_user_email(user_id: str, claims: dict | None = None, token: str | None = None) -> str | None:
    """Resolve the signed-in user's email from JWT claims, stored profile, or Clerk Backend API."""
    if not user_id or user_id == "local":
        return None
    if claims and isinstance(claims.get("email"), str) and claims["email"].strip():
        return claims["email"].strip()
    if user_id in _CLERK_EMAIL_CACHE:
        return _CLERK_EMAIL_CACHE[user_id]
    try:
        prof = store.get_profile(user_id, token=token)
        if prof and isinstance(prof.get("email"), str) and prof["email"].strip():
            _CLERK_EMAIL_CACHE[user_id] = prof["email"].strip()
            return _CLERK_EMAIL_CACHE[user_id]
    except Exception:  # noqa: BLE001
        pass
    secret = os.environ.get("CLERK_SECRET_KEY", "").strip()
    if not secret:
        return None
    try:
        resp = httpx.get(
            f"https://api.clerk.com/v1/users/{user_id}",
            headers={"Authorization": f"Bearer {secret}"},
            timeout=10.0,
        )
        if resp.status_code == 200:
            data = resp.json()
            addrs = data.get("email_addresses") or []
            pid = data.get("primary_email_address_id")
            email = next((a.get("email_address") for a in addrs if a.get("id") == pid and a.get("email_address")), None)
            if not email and addrs:
                email = addrs[0].get("email_address")
            if isinstance(email, str) and email.strip():
                _CLERK_EMAIL_CACHE[user_id] = email.strip()
                return _CLERK_EMAIL_CACHE[user_id]
    except Exception:  # noqa: BLE001
        pass
    return None


def clear_user_email_cache(user_id: str) -> None:
    """Remove any cached Clerk email for `user_id`."""
    _CLERK_EMAIL_CACHE.pop(user_id, None)


def env_config() -> dict:
    if load_dotenv and _ROOT_ENV.exists():
        load_dotenv(_ROOT_ENV, override=False)
    host = os.environ.get("SMTP_HOST", "").strip()
    port_raw = os.environ.get("SMTP_PORT", "").strip()
    sec = os.environ.get("SMTP_SECURITY", "").strip().lower()
    if not sec:
        if os.environ.get("SMTP_USE_SSL", "").strip().lower() in ("1", "true", "yes"):
            sec = "ssl"
        elif os.environ.get("SMTP_STARTTLS", "").strip().lower() in ("0", "false", "no"):
            sec = "none"
        else:
            sec = "ssl" if port_raw == "465" else "starttls"
    if sec not in ("starttls", "ssl", "none"):
        sec = "starttls"
    username = os.environ.get("SMTP_USER", "").strip()
    from_email = os.environ.get("SMTP_FROM", "").strip() or username
    return {
        "host": host,
        "port": int(port_raw) if port_raw.isdigit() else (465 if sec == "ssl" else 587),
        "security": sec,
        "username": username,
        "password": os.environ.get("SMTP_PASSWORD", ""),
        "from_email": from_email,
    }


def status() -> dict:
    cfg = env_config()
    return {
        "configured": bool(cfg["host"] and cfg["from_email"]),
        "host": cfg["host"],
        "port": cfg["port"],
        "security": cfg["security"],
        "from_email": cfg["from_email"],
    }


def _parse_recipients(raw: str) -> list[str]:
    addrs = [a.strip() for a in re.split(r"[,;]+", raw or "") if a.strip()]
    if not addrs:
        raise ValueError("Recipient email address is required.")
    for a in addrs:
        if not _EMAIL_RE.match(a):
            raise ValueError(f"Invalid email address: {a}")
    return addrs


def _build_rashi_email(req: dict, d: date, lang: str) -> dict:
    hi = lang == "hi"
    T = lambda x: i18n.term(lang, x)  # noqa: E731
    tz = req.get("tz") or "Asia/Kolkata"
    lat = float(req.get("lat") if req.get("lat") is not None else 28.6139)
    lon = float(req.get("lon") if req.get("lon") is not None else 77.2090)
    r = _daily.by_signs(d, tz, lat, lon, Settings(), lang)
    sign_name = req.get("sign") or "Aries"
    entry = next((x for x in r["signs"] if x["sign"].lower() == sign_name.lower()), r["signs"][0])
    p = r["panchang"]

    title = f"{T(entry['sign'])} — {'दैनिक राशिफल' if hi else 'Daily Horoscope'}"
    subject = f"{title} ({r['date']})"
    panchang_line = f"{T(p['vara'])} · {T(p['tithi']['paksha'])} {T(p['tithi']['name'])} · {T(p['nakshatra']['name'])}"
    rahu_line = f"{p['rahu_kaal']['start'][11:16]}–{p['rahu_kaal']['end'][11:16]}"

    lines = [
        title,
        f"{r['date']} · {panchang_line}",
        f"{'मूल्यांकन' if hi else 'Rating'}: {entry['rating_label']} ({'राशि से चंद्र' if hi else 'Moon'} +{entry['moon_house']})",
        "",
        entry["overview"],
        "",
        f"{'क्षेत्रवार फल' if hi else 'Area Outlook'}:",
        *[f"- {a['title']} ({a['rating_label']}): {a['text']}" for a in entry["areas"]],
        "",
        f"{'अनुकूल' if hi else 'Supportive today'}:",
        *[f"- {x}" for x in entry["guidance"]["favour"]],
        f"{'सावधानी' if hi else 'Be mindful of'}:",
        *[f"- {x}" for x in entry["guidance"]["avoid"]],
        "",
        f"{'शुभ रंग' if hi else 'Lucky colour'}: {entry['colour']} | {'शुभ अंक' if hi else 'Numbers'}: {', '.join(map(str, entry['lucky_numbers']))}",
        f"{'राहु काल' if hi else 'Rahu Kaal'}: {rahu_line}",
        f"{'उपाय / सुझाव' if hi else 'Daily tip'}: {entry['tip']}",
        f"{'मंत्र' if hi else 'Mantra'}: {entry['mantra']}",
    ]

    area_rows = "".join(
        f"<tr><td style='padding:6px 8px;border-bottom:1px solid #eee'><b>{html.escape(a['title'])}</b></td>"
        f"<td style='padding:6px 8px;border-bottom:1px solid #eee'>{html.escape(a['rating_label'])}</td>"
        f"<td style='padding:6px 8px;border-bottom:1px solid #eee'>{html.escape(a['text'])}</td></tr>"
        for a in entry["areas"]
    )
    html_body = f"""<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:640px;margin:0 auto;background:#faf7f2;padding:18px;color:#2b2420">
  <div style="background:#fff;border:1px solid #e8e0d6;border-radius:12px;padding:18px">
    <h2 style="margin:0 0 6px;color:#c2571a">{html.escape(title)}</h2>
    <p style="margin:0 0 12px;color:#7a6f66;font-size:13px">{html.escape(r['date'])} · {html.escape(panchang_line)} · Rahu Kaal {html.escape(rahu_line)}</p>
    <p style="margin:0 0 10px"><b>{'मूल्यांकन' if hi else 'Rating'}:</b> {html.escape(entry['rating_label'])} ({'चंद्र' if hi else 'Moon'} +{entry['moon_house']})</p>
    <p style="line-height:1.5">{html.escape(entry['overview'])}</p>
    <h3 style="margin:16px 0 8px;font-size:15px">{'क्षेत्रवार फल' if hi else 'Area Outlook'}</h3>
    <table style="width:100%;border-collapse:collapse;font-size:13.5px">{area_rows}</table>
    <p style="margin:14px 0 6px"><b>{'शुभ रंग' if hi else 'Lucky colour'}:</b> {html.escape(entry['colour'])} · <b>{'शुभ अंक' if hi else 'Lucky numbers'}:</b> {', '.join(map(str, entry['lucky_numbers']))}</p>
    <p style="margin:6px 0"><b>{'उपाय / सुझाव' if hi else 'Daily tip'}:</b> {html.escape(entry['tip'])}</p>
    <p style="margin:6px 0;color:#7a6f66;font-size:13px"><b>{'मंत्र' if hi else 'Mantra'}:</b> {html.escape(entry['mantra'])}</p>
    <p style="margin:14px 0 0;color:#7a6f66;font-size:12px">{html.escape(r['disclaimer'])}</p>
  </div>
</div>"""
    return {"subject": subject, "text": "\n".join(lines), "html": html_body, "date": r["date"]}


def _build_kundli_email(req: dict, d: date, lang: str, user_id: str = "local", token: str | None = None) -> dict:
    hi = lang == "hi"
    T = lambda x: i18n.term(lang, x)  # noqa: E731
    k: dict | None = None
    if req.get("datetime_local") and req.get("tz") and req.get("lat") is not None and req.get("lon") is not None:
        k = req
    elif req.get("kundli_id"):
        k = store.get(req["kundli_id"], user_id=user_id, token=token)
    if not k:
        raise ValueError("Kundli birth details or valid kundli_id are required.")

    s_cfg = k.get("settings") or {}
    s = Settings(ayanamsa=s_cfg.get("ayanamsa", "lahiri"), node=s_cfg.get("node", "mean"),
                 year_days=float(s_cfg.get("year_days", 365.25)))
    birth = datetime.fromisoformat(str(k["datetime_local"]).replace("Z", "")).replace(tzinfo=None)
    tz = k["tz"]
    lat = float(k["lat"])
    lon = float(k["lon"])
    c = build_chart(birth, tz, lat, lon, s)
    d3 = vimshottari(birth, tz, s, levels=3, at=datetime(d.year, d.month, d.day, 12))
    moon_sign = c["planets"]["Moon"]["sign_index"] - 1
    ss = lambda at: doshas.sade_sati_status(moon_sign, at, tz, s)  # noqa: E731
    r = _daily.for_chart(c, d3, birth, tz, lat, lon, s, d, lang, ss_status=ss)

    p = r["panchang"]
    cb = r["chandrabala"]
    tip = r["daily_tip"]
    natal = r.get("natal") or {}
    dr = r.get("dasha_reading") or {}
    dasha_str = " / ".join(T(x) for x in (r.get("dasha_now") or []))
    ab = p.get("abhijit") or {}
    ab_line = f"{ab.get('start', '')[11:16]}–{ab.get('end', '')[11:16]}" if ab else ""
    name = (k.get("name") or "").strip()
    rashi_en = natal.get("moon_sign", "")
    rashi_sa = natal.get("moon_rashi_sanskrit", "")
    rashi_disp = f"{T(rashi_en)} ({rashi_sa})" if (rashi_en and rashi_sa and T(rashi_en) != rashi_sa) else T(rashi_en)
    base_title = "दैनिक कुंडली राशिफल" if hi else "Daily Kundli Horoscope"
    who = f"{name} · {rashi_disp}" if (name and rashi_disp) else (name or rashi_disp)
    title = f"{base_title} — {who}" if who else base_title
    subject = f"{title} ({r['date']})"
    panchang_line = f"{T(p['vara'])} · {T(p['tithi']['paksha'])} {T(p['tithi']['name'])} · {T(p['nakshatra']['name'])}"
    rahu_line = f"{p['rahu_kaal']['start'][11:16]}–{p['rahu_kaal']['end'][11:16]}"
    nums_line = ", ".join(map(str, tip.get("lucky_numbers") or []))

    lines = [
        title,
        f"{r['date']} · {panchang_line}",
        f"{'जन्म विवरण' if hi else 'Birth chart'}: {T(natal.get('lagna', ''))} {'लग्न' if hi else 'Lagna'} · {T(natal.get('moon_sign', ''))} {'राशि' if hi else 'Rashi'} · {T(natal.get('nakshatra', ''))}" if natal else "",
        f"{'मूल्यांकन' if hi else 'Overall'}: {r['rating_label']}",
        f"{'चंद्रबल' if hi else 'Chandrabala'}: {T(cb['moon_sign'])} ({cb['house_from_moon']}) — {cb['label']} ({cb['bindus']} bindus, SAV {cb.get('sav', '')})",
        f"{'दशा' if hi else 'Dasha'}: {dasha_str}" + (f" ({dr.get('rating_label', '')})" if dr else ""),
        "",
        r["summary"],
        "",
        f"{'क्षेत्रवार फल' if hi else 'Area Outlook'}:",
        *[f"- {a['title']} ({a['rating_label']}): {a.get('text', '')} ({'; '.join(a['reasons'])})" for a in r["areas"]],
        "",
        f"{'अनुकूल' if hi else 'Supportive today'}:",
        *[f"- {x}" for x in r["guidance"]["favour"]],
        f"{'सावधानी' if hi else 'Be mindful of'}:",
        *[f"- {x}" for x in r["guidance"]["avoid"]],
        "",
        f"{'राहु काल' if hi else 'Rahu Kaal'}: {rahu_line}" + (f" | {'अभिजित मुहूर्त' if hi else 'Abhijit'}: {ab_line}" if ab_line else ""),
        f"{'शुभ रंग' if hi else 'Colour'}: {tip['colour']}" + (f" | {'शुभ अंक' if hi else 'Numbers'}: {nums_line}" if nums_line else ""),
        f"{'उपास्य देव' if hi else 'Deity'}: {tip.get('deity', '')} | {'दान' if hi else 'Daana'}: {tip.get('daana', '')}",
        f"{'सुझाव' if hi else 'Tip'}: {tip['practice']}",
        f"{'मंत्र' if hi else 'Mantra'}: {tip['mantra']}",
    ]

    area_rows = "".join(
        f"<tr><td style='padding:6px 8px;border-bottom:1px solid #eee'><b>{html.escape(a['title'])}</b></td>"
        f"<td style='padding:6px 8px;border-bottom:1px solid #eee'>{html.escape(a['rating_label'])}</td>"
        f"<td style='padding:6px 8px;border-bottom:1px solid #eee'>{html.escape(a.get('text', ''))}<br><span style='color:#7a6f66;font-size:12px'>{html.escape('; '.join(a['reasons']))}</span></td></tr>"
        for a in r["areas"]
    )
    html_body = f"""<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:640px;margin:0 auto;background:#faf7f2;padding:18px;color:#2b2420">
  <div style="background:#fff;border:1px solid #e8e0d6;border-radius:12px;padding:18px">
    <h2 style="margin:0 0 6px;color:#c2571a">{html.escape(title)}</h2>
    <p style="margin:0 0 10px;color:#7a6f66;font-size:13px">{html.escape(r['date'])} · {html.escape(panchang_line)} · Rahu Kaal {html.escape(rahu_line)}{f' · Abhijit {html.escape(ab_line)}' if ab_line else ''}</p>
    <p style="margin:0 0 10px"><b>{'मूल्यांकन' if hi else 'Overall'}:</b> {html.escape(r['rating_label'])} · <b>{'चंद्रबल' if hi else 'Chandrabala'}:</b> {html.escape(T(cb['moon_sign']))} ({cb['house_from_moon']}) — {html.escape(cb['label'])}{f' · <b>{"दशा" if hi else "Dasha"}:</b> {html.escape(dasha_str)}' if dasha_str else ''}</p>
    <p style="line-height:1.5">{html.escape(r['summary'])}</p>
    <h3 style="margin:16px 0 8px;font-size:15px">{'क्षेत्रवार फल' if hi else 'Area Outlook'}</h3>
    <table style="width:100%;border-collapse:collapse;font-size:13.5px">{area_rows}</table>
    <p style="margin:14px 0 6px"><b>{'शुभ रंग' if hi else 'Colour'}:</b> {html.escape(tip['colour'])}{f' · <b>{"शुभ अंक" if hi else "Numbers"}:</b> {html.escape(nums_line)}' if nums_line else ''}</p>
    <p style="margin:6px 0"><b>{'उपास्य देव' if hi else 'Deity'}:</b> {html.escape(tip.get('deity', ''))} · <b>{'दान' if hi else 'Daana'}:</b> {html.escape(tip.get('daana', ''))}</p>
    <p style="margin:6px 0"><b>{'सुझाव' if hi else 'Tip'}:</b> {html.escape(tip['practice'])}</p>
    <p style="margin:6px 0;color:#7a6f66;font-size:13px"><b>{'मंत्र' if hi else 'Mantra'}:</b> {html.escape(tip['mantra'])}</p>
    <p style="margin:14px 0 0;color:#7a6f66;font-size:12px">{html.escape(r['disclaimer'])}</p>
  </div>
</div>"""
    return {"subject": subject, "text": "\n".join([x for x in lines if x is not None]), "html": html_body, "date": r["date"]}


def _append_unsubscribe(result: dict, unsub_url: str, lang: str) -> dict:
    if not unsub_url:
        return result
    label = (
        "सदस्यता रद्द करें (Unsubscribe)"
        if lang in ("hi", "hinglish")
        else "Unsubscribe from daily horoscope emails"
    )
    btn_text = "सदस्यता रद्द करें · Unsubscribe" if lang in ("hi", "hinglish") else "Unsubscribe"
    block = (
        '<div style="margin-top:16px;padding-top:12px;border-top:1px solid #e8e0d6;text-align:center">'
        f'<a href="{html.escape(unsub_url)}" '
        'style="display:inline-block;padding:8px 18px;background:#f8e3e3;color:#b23b3b;border:1px solid #e6c4c4;'
        'border-radius:8px;text-decoration:none;font-weight:600;font-size:13px">'
        f"{html.escape(btn_text)}</a></div>"
    )
    html_body = result["html"]
    if html_body.endswith("</div>"):
        html_body = html_body[:-6] + block + "</div>"
    else:
        html_body = html_body + block
    text = f"{result['text']}\n\n---\n{label}: {unsub_url}"
    return {**result, "html": html_body, "text": text, "unsubscribe_url": unsub_url}


def format_horoscope_email(req: dict, user_id: str = "local", token: str | None = None) -> dict:
    tz = req.get("tz") or "Asia/Kolkata"
    lang = (req.get("lang") or "en").strip().lower()
    if lang == "henglish":
        lang = "hinglish"
    unsub_url = (req.get("unsubscribe_url") or "").strip()
    raw_day = req.get("day")
    if isinstance(raw_day, date):
        d = raw_day
    elif isinstance(raw_day, str) and raw_day.strip():
        d = date.fromisoformat(raw_day.strip()[:10])
    else:
        d = datetime.now(ZoneInfo(tz)).date()
    builder = _build_kundli_email if req.get("kind") == "kundli" else _build_rashi_email
    if lang == "hinglish":
        kwargs = {"user_id": user_id, "token": token} if req.get("kind") == "kundli" else {}
        en_part = builder(req, d, "en", **kwargs)
        hi_part = builder(req, d, "hi", **kwargs)
        subject = f"{en_part['subject']} · दैनिक राशिफल (Hinglish)"
        text = (
            "Namaste! Aaj ka aapka Daily Horoscope / Dainik Rashifal (English + Hindi):\n\n"
            f"=== ENGLISH ===\n{en_part['text']}\n\n"
            f"=== हिन्दी (HINDI) ===\n{hi_part['text']}"
        )
        html_body = (
            "<div style=\"font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:640px;margin:0 auto;background:#faf7f2;padding:18px;color:#2b2420\">"
            "<p style=\"margin:0 0 12px;font-weight:600;color:#c2571a\">Namaste! Aaj ka aapka Daily Horoscope / Dainik Rashifal (English + हिन्दी):</p>"
            f"{en_part['html']}"
            "<hr style=\"border:0;border-top:1px solid #e8e0d6;margin:16px 0\">"
            f"{hi_part['html']}"
            "</div>"
        )
        return _append_unsubscribe({"subject": subject, "text": text, "html": html_body, "date": en_part["date"]}, unsub_url, lang)
    if lang not in ("en", "hi"):
        lang = "en"
    res = builder(req, d, lang, user_id=user_id, token=token) if req.get("kind") == "kundli" else builder(req, d, lang)
    return _append_unsubscribe(res, unsub_url, lang)


def send_smtp(
    to_emails: list[str],
    subject: str,
    text_body: str,
    html_body: str,
    cfg: dict,
    *,
    unsubscribe_url: str | None = None,
) -> None:
    host = cfg["host"]
    port = cfg["port"]
    sec = cfg["security"]
    username = cfg["username"]
    password = cfg["password"]
    from_email = cfg["from_email"]

    if not host or not from_email:
        raise ValueError("SMTP is not configured in .env (set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM).")

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = from_email
    msg["To"] = ", ".join(to_emails)
    if unsubscribe_url:
        msg["List-Unsubscribe"] = f"<{unsubscribe_url}>"
        msg["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click"
    msg.set_content(text_body)
    msg.add_alternative(html_body, subtype="html")

    ctx = ssl.create_default_context()
    if sec == "ssl":
        with smtplib.SMTP_SSL(host, port, timeout=20, context=ctx) as server:
            if username and password:
                server.login(username, password)
            server.send_message(msg)
    else:
        with smtplib.SMTP(host, port, timeout=20) as server:
            server.ehlo()
            if sec == "starttls":
                server.starttls(context=ctx)
                server.ehlo()
            if username and password:
                server.login(username, password)
            server.send_message(msg)


def share_horoscope(req: dict, user_id: str = "local", token: str | None = None) -> dict:
    recipients = _parse_recipients(req.get("to_email", ""))
    formatted = format_horoscope_email(req, user_id=user_id, token=token)
    cfg = env_config()
    send_smtp(
        recipients,
        formatted["subject"],
        formatted["text"],
        formatted["html"],
        cfg,
        unsubscribe_url=formatted.get("unsubscribe_url"),
    )
    return {
        "sent": True,
        "to": recipients,
        "subject": formatted["subject"],
        "date": formatted["date"],
        "status": status(),
    }
