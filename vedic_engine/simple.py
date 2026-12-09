"""Simple summary report: the current period and what to do about it, in plain words.

Nothing new is calculated here. The module takes the outputs of the issues report, the
year-wise prediction and the running dasha, and rewrites them as short sentences without
tables or technical terms, plus a short list of remedies a beginner can actually follow.
"""
from __future__ import annotations

from datetime import date, datetime

from . import i18n

DAY = {"Sun": ("Sunday", "रविवार"), "Moon": ("Monday", "सोमवार"), "Mars": ("Tuesday", "मंगलवार"),
       "Mercury": ("Wednesday", "बुधवार"), "Jupiter": ("Thursday", "गुरुवार"), "Venus": ("Friday", "शुक्रवार"),
       "Saturn": ("Saturday", "शनिवार"), "Rahu": ("Saturday", "शनिवार"), "Ketu": ("Tuesday", "मंगलवार")}

EN_MONTHS = ["January", "February", "March", "April", "May", "June",
             "July", "August", "September", "October", "November", "December"]

PLAIN = {  # kept for backwards compatibility; primary source is i18n.<lang>.simple.plain
    "Sun": ("confidence, father, government and reputation", "आत्मविश्वास, पिता, सरकार और मान-सम्मान"),
    "Moon": ("mind, mother, emotions and peace", "मन, माता, भावनाएँ और शांति"),
    "Mars": ("energy, courage, land, siblings and anger", "ऊर्जा, साहस, भूमि, भाई-बहन और क्रोध"),
    "Mercury": ("speech, business, learning and nerves", "वाणी, व्यापार, पढ़ाई और नसें"),
    "Jupiter": ("wisdom, children, teachers, wealth and faith", "ज्ञान, संतान, गुरु, धन और आस्था"),
    "Venus": ("marriage, comfort, art, vehicles and luxury", "विवाह, सुख-सुविधा, कला, वाहन और विलासिता"),
    "Saturn": ("hard work, delays, discipline, servants and old age", "परिश्रम, देरी, अनुशासन, सेवक और वृद्धावस्था"),
    "Rahu": ("sudden events, confusion, foreign links and ambition", "अचानक घटनाएँ, भ्रम, विदेश और महत्वाकांक्षा"),
    "Ketu": ("detachment, spirituality, hidden troubles and loss", "वैराग्य, आध्यात्म, छिपी परेशानियाँ और हानि"),
}

TONE = {
    "excellent": ("This is a strong, supportive time. Use it to start important things.",
                  "यह मज़बूत और सहयोगी समय है। महत्वपूर्ण काम इसी समय शुरू करें।"),
    "good": ("This is a good time overall. Steady effort brings results.",
             "कुल मिलाकर यह अच्छा समय है। लगातार मेहनत का फल मिलेगा।"),
    "mixed": ("This is a mixed time: some things move, some get stuck. Go step by step.",
              "यह मिला-जुला समय है: कुछ काम बनेंगे, कुछ अटकेंगे। एक-एक कदम आगे बढ़ें।"),
    "challenging": ("This is a testing time. Results come slowly; patience and remedies help a lot.",
                    "यह परीक्षा का समय है। फल धीरे मिलेंगे; धैर्य और उपाय बहुत मदद करेंगे।"),
}

PRIORITY = {"high": ("needs attention now", "अभी ध्यान दें"), "medium": ("keep an eye on it", "नज़र रखें"),
            "low": ("minor", "मामूली")}


def _T(lang: str, x: str) -> str:
    return i18n.term(lang, x)


def _S(lang: str) -> dict:
    return i18n.load(lang)["simple"]


def _d(s: str | None, lang_or_hi: str | bool = "en") -> str:
    if not s:
        return ""
    lang = ("hi" if lang_or_hi else "en") if isinstance(lang_or_hi, bool) else lang_or_hi
    d = date.fromisoformat(s[:10])
    months = _S(lang).get("months")
    if months and len(months) == 12:
        return f"{d.day} {months[d.month - 1]} {d.year}"
    return f"{d.day} {d.strftime('%B %Y')}"   # no %-d: it fails on Windows


_date = _d


def _items(full: dict, sid: str) -> list[str]:
    for s in full.get("systems", []):
        if s["id"] == sid:
            return s.get("items", [])
    return []


EN_MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def _month_label(label: str, S: dict) -> str:
    months = S.get("months") or []
    if len(months) != 12:
        return label
    for idx, (full_m, short_m) in enumerate(zip(EN_MONTHS, EN_MONTHS_SHORT)):
        if label.startswith(full_m + " "):
            return months[idx] + label[len(full_m):]
        if label.startswith(short_m + " "):
            return months[idx] + label[len(short_m):]
    return label


def _current(dasha: dict, now: datetime) -> tuple[dict | None, dict | None, dict | None]:
    """Running mahadasha, antardasha, and the next antardasha."""
    key = now.isoformat()
    flat = []
    md_now = ad_now = None
    for md in dasha["mahadashas"]:
        for ad in md.get("sub", []):
            flat.append((md, ad))
    for i, (md, ad) in enumerate(flat):
        if ad["start"][:19] <= key <= ad["end"][:19]:
            md_now, ad_now = md, ad
            nxt = flat[i + 1] if i + 1 < len(flat) else None
            return md_now, ad_now, nxt
    return None, None, None


def remedy_steps(full: dict, p: str, lang: str, lk_quick: dict | None = None) -> list[str]:
    """Short, plain remedy steps for one planet, from remedies.full_set()."""
    S = _S(lang)
    tpl = S["tpl"]
    day_name = _T(lang, DAY[p][0])
    mantra = _items(full, "mantra")
    steps = []
    beeja = next((m for m in mantra if m.startswith(("Beeja mantra", "बीज मंत्र"))), None)
    if beeja:
        name = beeja.split(":", 1)[-1].strip()
        dev = next((m.split(":", 1)[-1].strip() for m in mantra if m.startswith("Devanagari")), "")
        dev = "" if dev == name else dev
        if lang == "hi":
            steps.append(tpl["step_mantra"].format(day=day_name, mantra=dev or name, dev=""))
        else:
            dev_part = f" ({dev})" if dev else ""
            steps.append(tpl["step_mantra"].format(day=day_name, mantra=name, dev=dev_part))
    path = _items(full, "path")
    if path:
        steps.append(tpl["step_prayer"] + path[0])
    daana = _items(full, "daana")
    if daana:
        steps.append(tpl["step_daana"] + " · ".join(x.split(":", 1)[-1].strip() for x in daana[:2]))
    lk = lk_quick
    if lk and lk.get("text"):
        steps.append(tpl["step_lk"] + lk["text"])
    karma = _items(full, "karma")
    if karma:
        steps.append(tpl["step_karma"] + karma[0])
    temples = full.get("temples") or []
    if temples:
        t = temples[0]
        tname = (t.get("name_hi") or t["name"]) if lang == "hi" else t["name"]
        twhen = (t.get("when_hi") or t.get("when", "")) if lang == "hi" else t.get("when", "")
        steps.append(tpl["step_temple"].format(name=tname, state=t["state"], when=twhen))
    gem = full.get("gem_verdict")
    gem_items = _items(full, "gem")
    gem_name = gem_items[0].split(";")[0] if gem_items else ""
    if gem == "avoid" and gem_name:
        steps.append(tpl["step_gem_avoid"].format(gem=gem_name))
    elif gem == "suitable" and gem_name:
        steps.append(tpl["step_gem_ok"].format(gem=gem_name))
    return steps


def summary(chart: dict, dasha: dict, issues: dict, year: dict, next_months: list[dict],
            reading_now, reading_next, lang: str, now: datetime) -> dict:
    S = _S(lang)
    tpl = S["tpl"]
    end = S.get("period", ".")
    ratings = S.get("rating") if isinstance(S.get("rating"), dict) else {}
    plain = S["plain"]
    tone = S["tone"]
    prio_map = S["priority"]
    titles = S["titles"]
    areas_map = S.get("areas") or {}

    loc_months = [
        {
            **m,
            "label": _month_label(m["label"], S) if lang != "hi" else m["label"],
            "rating_label": ratings.get(m["rating"], m["rating_label"]),
        }
        for m in next_months
    ]

    sections = []

    # 1. where you are now
    md, ad, nxt = _current(dasha, now)
    now_par = []
    if md and ad:
        r = reading_now
        md_name = _T(lang, md["lord"])
        ad_name = _T(lang, ad["lord"])
        now_par.append(tpl["dasha_now"].format(
            md=md_name, md_start=_date(md["start"], lang), md_end=_date(md["end"], lang),
            ad=ad_name, ad_end=_date(ad["end"], lang),
        ))
        now_par.append(tpl["stands_for"].format(
            md=md_name, md_plain=plain[md["lord"]],
            ad=ad_name, ad_plain=plain[ad["lord"]],
        ))
        if r["themes"]:
            now_par.append(tpl["chart_touch"]
                           + "; ".join(dict.fromkeys(t.split("–", 1)[-1].strip() for t in r["themes"][:3])) + end)
        now_par.append(tone[r["rating"]])
        if nxt:
            n_md, n_ad = nxt
            rn = reading_next
            better = rn["score"] > r["score"] + 0.3
            worse = rn["score"] < r["score"] - 0.3
            n_ad_name = _T(lang, n_ad["lord"])
            n_md_name = _T(lang, n_md["lord"])
            msg = tpl["next_ad"].format(start=_date(n_ad["start"], lang), ad=n_ad_name)
            msg += tpl["next_better"] if better else tpl["next_worse"] if worse else tpl["next_same"]
            if n_md is not md:
                msg += tpl["next_md"].format(md=n_md_name)
            now_par.append(msg)
    sections.append({"id": "now", "title": titles["now"], "paras": now_par})

    # 2. this year
    yr = []
    yr_rating_label = ratings.get(year.get("rating"), year["rating_label"])
    yr.append(tpl["year_overall"].format(year=year["year"], rating=yr_rating_label))
    area_title = lambda a: areas_map.get(a.get("area"), a["title"]) if lang not in ("en", "hi") else a["title"]
    good = [area_title(a) for a in year.get("areas", []) if a["rating"] in ("excellent", "good")]
    care = [area_title(a) for a in year.get("areas", []) if a["rating"] == "challenging"]
    if good:
        yr.append(tpl["going_well"] + "; ".join(good) + end)
    if care:
        yr.append(tpl["needs_care"] + "; ".join(care) + end)
    ss = issues.get("sade_sati") or {}
    if ss.get("sade_sati"):
        yr.append(tpl["sade_sati"])
    elif ss.get("dhaiya"):
        dh_key = "ashtama" if "Ashtama" in ss["dhaiya"] else "kantaka"
        kind = S["dhaiya"].get(dh_key, ss["dhaiya"])
        yr.append(tpl["dhaiya_running"].format(kind=kind))
    sections.append({"id": "year", "title": titles["year"].format(year=year["year"]), "paras": yr})

    # 3. coming months
    if loc_months:
        good_m = [m["label"] for m in loc_months if m["rating"] in ("excellent", "good")]
        hard_m = [m["label"] for m in loc_months if m["rating"] == "challenging"]
        mp = []
        if good_m:
            mp.append(tpl["better_months"] + ", ".join(good_m) + end)
        if hard_m:
            mp.append(tpl["hard_months"] + ", ".join(hard_m) + end)
        if not good_m and not hard_m:
            mp.append(tpl["even_months"])
        sections.append({"id": "months", "title": titles["months"], "paras": mp, "months": loc_months})

    # 4. what needs attention
    att = []
    for i in issues.get("issues", [])[:3]:
        hinfo = i.get("house_info") or {}
        area_lbl = areas_map.get(i.get("area"), i["area_name"]) if lang not in ("en", "hi") else i["area_name"]
        p_name = _T(lang, i["key_planet"])
        house_part = tpl["att_house"].format(house=f"{hinfo.get('name', '')} ({hinfo.get('meaning', '')})") if hinfo.get("name") else ""
        att.append({
            "area": area_lbl, "priority": i["priority"], "priority_label": prio_map[i["priority"]],
            "planet": p_name,
            "text": tpl["att_item"].format(area=area_lbl, prio=prio_map[i["priority"]], planet=p_name, house_part=house_part),
        })
    sections.append({"id": "attention", "title": titles["attention"], "items": att})

    # 5. simple remedies, one block per key planet (max 2)
    plans = []
    seen = []
    for i in issues.get("issues", []):
        p = i["key_planet"]
        if p in seen or len(seen) >= 2:
            continue
        seen.append(p)
        full = i["remedies"].get("full") or {}
        steps = remedy_steps(full, p, lang, i["remedies"].get("lal_kitab_quick"))
        area_lbl = areas_map.get(i.get("area"), i["area_name"]) if lang not in ("en", "hi") else i["area_name"]
        p_name = _T(lang, p)
        why = tpl["why_planet"].format(planet=p_name, area=area_lbl)
        why += tpl["why_pacify"] if full.get("approach") == "pacify" else tpl["why_strength"]
        plans.append({"planet": p_name, "day": _T(lang, DAY[p][0]), "why": why, "steps": steps})
    sections.append({"id": "remedies", "title": titles["remedies"], "plans": plans, "paras": [tpl["remedies_40d"]]})

    # 6. good days to begin
    days = issues.get("remedy_days", [])[:3]
    if days:
        day_strs = []
        for d in days:
            wd = _T(lang, date.fromisoformat(d["date"][:10]).strftime("%A")) if d.get("date") else d["weekday"]
            day_strs.append(f"{_date(d['date'], lang)} ({wd})")
        sections.append({"id": "days", "title": titles["days"], "paras": [tpl["start_days"] + ", ".join(day_strs) + end]})

    # 7. health
    hw = issues.get("health_watch") or []
    if hw:
        parts = ", ".join(dict.fromkeys(h["parts"] for h in hw[:2]))
        sections.append({"id": "health", "title": titles["health"], "paras": [tpl["health_tip"].format(parts=parts)]})

    now_rating = reading_now["rating"] if md else None
    now_rating_label = ratings.get(now_rating, reading_now["rating_label"]) if md else None
    return {
        "as_of": now.date().isoformat(),
        "rating": now_rating,
        "rating_label": now_rating_label,
        "sections": sections,
        "closing": tpl["closing"],
    }
