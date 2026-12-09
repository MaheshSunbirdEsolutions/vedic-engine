"""Translations. API data stays in canonical English; these files localise it.

Each <lang>.yaml has:
  ui:    interface strings (keyed)
  terms: canonical English term -> localised term (grahas, rashis, nakshatras, ...)
  abbr:  short planet labels for chart drawings
  rules: rule id -> {name, text} for the rules engine
"""
from __future__ import annotations

import functools
import pathlib

import yaml

DIR = pathlib.Path(__file__).parent
LANGS = ("en", "hi")
LANG_NAMES = {
    "en": "English",
    "hi": "हिन्दी",
}


@functools.lru_cache(maxsize=None)
def _load_cached(lang: str, _mtime_ns: int, _en_mtime_ns: int) -> dict:
    data = yaml.safe_load((DIR / f"{lang}.yaml").read_text(encoding="utf-8")) or {}
    for k in ("ui", "terms", "abbr", "rules", "simple"):
        data.setdefault(k, {})
    data["ui"] = {(str(k).lower() if isinstance(k, bool) else k): v for k, v in data["ui"].items()}
    if lang not in ("en", "hi"):
        en_data = yaml.safe_load((DIR / "en.yaml").read_text(encoding="utf-8")) or {}
        en_ui = {(str(k).lower() if isinstance(k, bool) else k): v for k, v in en_data.get("ui", {}).items()}
        data["ui"] = {**en_ui, **data["ui"]}
        data["simple"] = {**en_data.get("simple", {}), **data["simple"]}
    return data


def load(lang: str) -> dict:
    if lang not in LANGS:
        raise ValueError(f"unsupported language '{lang}'")
    mtime_ns = (DIR / f"{lang}.yaml").stat().st_mtime_ns
    en_mtime_ns = (DIR / "en.yaml").stat().st_mtime_ns
    return _load_cached(lang, mtime_ns, en_mtime_ns)


def term(lang: str, value: str) -> str:
    return load(lang)["terms"].get(value, value) if lang != "en" else value
