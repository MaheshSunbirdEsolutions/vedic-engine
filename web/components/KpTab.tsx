"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { api, birthOf, nowIn, type Kundli as K } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { Kundli, useLabels } from "./Charts";

const KP_SECTIONS = [
  { key: "charts", labelKey: "kp_planets_cusps", en: "Planets & Cusps + Cusp Chart", hi: "ग्रह, कस्प व कस्प कुंडली" },
  { key: "sigs", labelKey: "kp_significators_rps", en: "Significators & RPs", hi: "संकेतक व रूलिंग ग्रह" },
  { key: "fourstep", labelKey: "kp_four_step", en: "4-Step Significator", hi: "4-चरण संकेतक" },
  { key: "interlink", labelKey: "kp_cuspal_interlinks", en: "Cuspal Interlinks", hi: "कस्पल इंटरलिंक" },
  { key: "nadi", labelKey: "kp_nadi", en: "Nakshatra Nadi", hi: "नक्षत्र नाड़ी" },
  { key: "aspects", labelKey: "kp_cusp_aspects", en: "Aspect on Krishnamurti Paddhati Cusp", hi: "कृष्णमूर्ति पद्धति भाव दृष्टि" },
  { key: "today", labelKey: "kp_today", en: "My Krishnamurti Paddhati Today", hi: "मेरा कृष्णमूर्ति पद्धति आज" },
] as const;

type KpSec = (typeof KP_SECTIONS)[number]["key"];
const KP_CACHE = new Map<string, any>();
const KP_SEC_CACHE = new Map<string, KpSec>();

const VERDICT_CHIP: Record<string, string> = {
  favorable: "good",
  challenging: "bad",
  mixed: "mixed",
  neutral: "gray",
};

const rom = (h: number) => ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][h - 1] || String(h);
const fmtList = (arr: any[], mapFn: (v: any) => string = (x) => String(x)) => (arr && arr.length ? arr.map(mapFn).join(", ") : "—");
const DASHA_LVL_HI: Record<string, string> = {
  Mahadasha: "महादशा",
  Antardasha: "अंतर्दशा",
  Pratyantardasha: "प्रत्यंतरदशा",
  Sookshma: "सूक्ष्मदशा",
};
const ASP_HI: Record<string, string> = {
  Conjunction: "युति",
  Sextile: "षष्ठांश",
  Square: "चतुर्थ/दशम",
  Trine: "त्रिकोण",
  Opposition: "समसप्तक",
};

export function KpCuspAspectsTable({ cuspAspects }: { cuspAspects: any }) {
  const { t, T, lang } = useI18n();
  if (!cuspAspects?.by_cusp) return null;
  const lbl = (k: string, en: string, hi: string) => {
    const v = t(k);
    return v === k ? (lang === "hi" ? hi : en) : v;
  };
  return (
    <section className="kp-print-section">
      <h3>{lbl("kp_cusp_aspects", "Aspect on Krishnamurti Paddhati Cusps", "कृष्णमूर्ति पद्धति भावों पर ग्रह दृष्टि")}</h3>
      <div style={{ overflow: "auto", marginBottom: 16 }}>
        <table>
          <tbody>
            <tr>
              <th>{t("house")}</th>
              <th>{t("sign")} & {t("degree")}</th>
              <th>{lbl("kp_sub_lord", "Sub Lord", "उप स्वामी")}</th>
              <th>{lbl("kp_orb_aspects", "Krishnamurti Paddhati Orb Aspects (0°/60°/90°/120°/180°)", "कृष्णमूर्ति पद्धति कोणीय दृष्टि")}</th>
              <th>{lbl("kp_vedic_drishti", "Vedic Graha Drishti", "वैदिक ग्रह दृष्टि")}</th>
            </tr>
            {cuspAspects.by_cusp.map((ca: any) => (
              <tr key={ca.house}>
                <td><b>{rom(ca.house)} ({ca.house})</b></td>
                <td>{T(ca.sign)} {ca.degree}</td>
                <td>{T(ca.sub_lord)}</td>
                <td>
                  {ca.orb_aspects.length ? ca.orb_aspects.map((a: any, i: number) => (
                    <span key={i} className={`chip ${VERDICT_CHIP[a.nature] || "gray"}`}>
                      {T(a.planet)} {lang === "hi" ? (ASP_HI[a.aspect] || a.aspect) : a.aspect} {a.angle}° ({a.orb_dms})
                    </span>
                  )) : "—"}
                </td>
                <td>
                  {ca.vedic_drishti.length
                    ? ca.vedic_drishti.map((v: any) => `${T(v.planet)} (${v.aspect_house}${lang === "hi" ? "वीं" : "th"})`).join(", ")
                    : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function KpTab({ kundli }: { kundli: K }) {
  const { t, T, lang } = useI18n();
  const labels = useLabels();
  const birthKey = `${kundli.datetime_local}|${kundli.tz}|${kundli.lat}|${kundli.lon}|${kundli.settings?.node || "mean"}`;
  const secCacheKey = `kp:sec:${kundli.id || birthKey}`;
  const [sec, setSec] = useState<KpSec>(() => KP_SEC_CACHE.get(secCacheKey) ?? "charts");
  const [kp, setKp] = useState<any>(() => KP_CACHE.get(birthKey) ?? null);
  const [chartStyle, setChartStyle] = useState<"north" | "south">("north");
  const [todayChartMode, setTodayChartMode] = useState<"today_cusp" | "natal_transit" | "today_rashi">("today_cusp");
  const [err, setErr] = useState("");
  const [interlinkMode, setInterlinkMode] = useState<"both" | "sub" | "subsub">("both");
  const [nadiView, setNadiView] = useState<"view1" | "view2" | "both">("view1");
  const [printing, setPrinting] = useState(false);

  const initialNow = nowIn(kundli.tz);
  const [todayDate, setTodayDate] = useState(() => initialNow.slice(0, 10));
  const [todayTime, setTodayTime] = useState(() => initialNow.slice(11, 16));
  const [todayLoading, setTodayLoading] = useState(false);

  const lbl = (k: string, en: string, hi: string) => {
    const v = t(k);
    return v === k ? (lang === "hi" ? hi : en) : v;
  };

  useEffect(() => {
    KP_SEC_CACHE.set(secCacheKey, sec);
  }, [secCacheKey, sec]);

  useEffect(() => {
    const existing = KP_CACHE.get(birthKey);
    if (existing && existing.today?.ascendant && existing.today?.cusps) {
      setKp(existing);
      setErr("");
      return;
    }
    let cancelled = false;
    setKp(null);
    setErr("");
    api("/report/kp", { ...birthOf(kundli), lang, at: nowIn(kundli.tz) })
      .then((res) => {
        if (KP_CACHE.size >= 16) {
          const oldest = KP_CACHE.keys().next().value;
          if (oldest !== undefined) KP_CACHE.delete(oldest);
        }
        KP_CACHE.set(birthKey, res);
        if (!cancelled) setKp(res);
      })
      .catch((e) => { if (!cancelled) setErr(e.message); });
    return () => { cancelled = true; };
  }, [birthKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const refreshToday = async (customAt?: string) => {
    setTodayLoading(true);
    setErr("");
    const atStr = customAt || `${todayDate}T${todayTime.length === 5 ? `${todayTime}:00` : todayTime}`;
    try {
      const todayRes = await api("/report/kp/today", { ...birthOf(kundli), lang, at: atStr });
      setKp((prev: any) => {
        if (!prev) return prev;
        const next = { ...prev, today: todayRes, ruling_planets: todayRes.ruling_planets };
        KP_CACHE.set(birthKey, next);
        return next;
      });
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setTodayLoading(false);
    }
  };

  const resetNow = () => {
    const n = nowIn(kundli.tz);
    setTodayDate(n.slice(0, 10));
    setTodayTime(n.slice(11, 16));
    refreshToday(n);
  };

  const printPdf = () => {
    setPrinting(true);
    const cleanup = () => {
      setPrinting(false);
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1200);
    }, 120);
  };

  if (err && !kp) return <p className="err" style={{ display: "block" }}>{err}</p>;
  if (!kp) return <div className="empty">{t("loading")}</div>;

  const showSection = (k: KpSec) => printing || sec === k;
  const td = kp.today;
  const rps = kp.ruling_planets;

  const toRetroMap = (items: any[]) =>
    Object.fromEntries(items.map((p: any) => [p.planet, p.retrograde && !["Rahu", "Ketu"].includes(p.planet)]));
  const toCuspSignMap = (items: any[], ascIdx: number, houseKey: string) =>
    Object.fromEntries(items.map((p: any) => [p.planet, (ascIdx + ((p[houseKey] ?? 1) - 1)) % 12]));
  const chartStyleToggle = !printing && (
    <div>
      <span className="note">{t("chart_style")}</span>
      <button className="ghost" onClick={() => setChartStyle("north")}>{chartStyle === "north" ? <b>{t("north")}</b> : t("north")}</button>
      <button className="ghost" onClick={() => setChartStyle("south")}>{chartStyle === "south" ? <b>{t("south")}</b> : t("south")}</button>
    </div>
  );

  return (
    <div className={`kp-root ${printing ? "kp-printing" : ""}`}>
      {printing && (
        <div className="kp-print-banner">
          <h2 style={{ margin: "0 0 4px" }}>{kundli.name || (lang === "hi" ? "कृष्णमूर्ति पद्धति" : "Krishnamurti Paddhati")} — {lbl("tab_kp", "Krishnamurti Paddhati", "कृष्णमूर्ति पद्धति")}</h2>
          <p className="note" style={{ margin: 0 }}>
            {kundli.datetime_local.replace("T", " ")} · {kundli.place || `${kundli.lat.toFixed(3)}, ${kundli.lon.toFixed(3)}`} · {kundli.tz} · {lang === "hi" ? "कृष्णमूर्ति पद्धति" : "Krishnamurti Paddhati"} {t("ayanamsa")}: {kp.ayanamsa.dms}
          </p>
        </div>
      )}

      <div className="noprint" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 14 }}>
        <div className="subtabs" style={{ marginBottom: 0 }}>
          {KP_SECTIONS.map((s) => (
            <button key={s.key} className={sec === s.key ? "on" : ""} onClick={() => setSec(s.key)}>
              {lbl(s.labelKey, s.en, s.hi)}
            </button>
          ))}
        </div>
        <button className="btn" onClick={printPdf}>
          {lbl("kp_print_pdf", "Print Krishnamurti Paddhati Report (PDF)", "कृष्णमूर्ति पद्धति रिपोर्ट प्रिंट (PDF)")}
        </button>
      </div>

      {err && <p className="err" style={{ display: "block" }}>{err}</p>}

      {showSection("charts") && kp.cusps && kp.planets && (() => {
        const ascIdx = kp.ascendant.sign_index - 1;
        const kpRetro = toRetroMap(kp.planets);
        const kpRashiMap = Object.fromEntries(kp.planets.map((p: any) => [p.planet, p.sign_index - 1]));
        const kpCuspMap = toCuspSignMap(kp.planets, ascIdx, "house");
        const kpShifted = kp.planets.filter((p: any) => (((p.sign_index - 1 - ascIdx + 12) % 12) + 1) !== p.house);
        return (
          <section className="kp-print-section">
            <div className="summary">
              <div className="stat">
                <span>{t("lagna")} (KP)</span>
                <b>{T(kp.ascendant.sign)} {kp.ascendant.degree_in_sign}</b>
                <span className="note">{[kp.ascendant.sign_lord, kp.ascendant.star_lord, kp.ascendant.sub_lord].map(T).join(" / ")}</span>
              </div>
              <div className="stat">
                <span>{t("ayanamsa")} (KP)</span>
                <b>{kp.ayanamsa.dms}</b>
                <span className="note">{kp.ayanamsa.value}°</span>
              </div>
              <div className="stat">
                <span>{lang === "hi" ? "I लग्न कस्प (CSL / CSSL)" : "Cusp I (CSL / CSSL)"}</span>
                <b>{T(kp.cusps[0].sub_lord)} → {T(kp.cusps[0].sub_sub_lord)}</b>
              </div>
              <div className="stat">
                <span>{lang === "hi" ? "VII भाव कस्प" : "Cusp VII (CSL)"}</span>
                <b>{T(kp.cusps[6].sub_lord)} → {T(kp.cusps[6].sub_sub_lord)}</b>
              </div>
              <div className="stat">
                <span>{lang === "hi" ? "X कर्म कस्प" : "Cusp X (CSL)"}</span>
                <b>{T(kp.cusps[9].sub_lord)} → {T(kp.cusps[9].sub_sub_lord)}</b>
              </div>
            </div>

            {chartStyleToggle && <div style={{ marginBottom: 8 }}>{chartStyleToggle}</div>}

            <div className="charts" style={{ marginBottom: 14 }}>
              <div className="chartbox">
                <div className="cap">{lbl("kp_cusp_chart", "KP Cusp Chart (Nirayana Bhava Chalit)", "कृष्णमूर्ति कस्प कुंडली (निरयण भाव चलित)")}</div>
                <Kundli style={chartStyle} lagna={ascIdx} bySign={labels(kpCuspMap, kpRetro)} centerLabel={lang === "hi" ? "KP कस्प" : "KP Cusp"} />
              </div>
              <div className="chartbox">
                <div className="cap">{lbl("kp_rashi_chart", "KP Rashi Chart (D1)", "कृष्णमूर्ति राशि कुंडली (D1)")}</div>
                <Kundli style={chartStyle} lagna={ascIdx} bySign={labels(kpRashiMap, kpRetro)} centerLabel={lang === "hi" ? "KP राशि" : "KP Rashi"} />
              </div>
            </div>

            {kpShifted.length > 0 && (
              <p style={{ marginBottom: 14 }}>
                <b>{lbl("kp_cusp_shifts", "Rashi → KP Cusp Shifts", "राशि → कस्प परिवर्तन")}:</b>{" "}
                {kpShifted.map((p: any) => {
                  const rashiH = ((p.sign_index - 1 - ascIdx + 12) % 12) + 1;
                  return <span key={p.planet} className="chip mixed">{T(p.planet)}: H{rashiH} → Cusp {p.house}</span>;
                })}
              </p>
            )}

            <h3>{lbl("kp_planets_table", "Krishnamurti Paddhati Planets", "कृष्णमूर्ति पद्धति ग्रह स्पष्ट")}</h3>
            <div style={{ overflow: "auto", marginBottom: 16 }}>
              <table>
                <tbody>
                  <tr>
                    <th>{t("graha")}</th>
                    <th>{lbl("kp_cusp_house", "KP House", "कस्प भाव")}</th>
                    <th>{t("sign")} &amp; {t("degree")}</th>
                    <th>{lang === "hi" ? "देशांतर" : "Longitude"}</th>
                    <th>{t("nakshatra")}</th>
                    <th>RL</th>
                    <th>NL</th>
                    <th><b>SL</b></th>
                    <th>SSL</th>
                    <th>{lbl("kp_owned_cusps", "Owned", "स्वामित्व")}</th>
                  </tr>
                  {kp.planets.map((p: any) => (
                    <tr key={p.planet}>
                      <td>
                        <b>{T(p.planet)}</b>
                        {kpRetro[p.planet] && <span className="chip gray"> {lang === "en" ? "R" : "वक्री"}</span>}
                        {p.untenanted && <span className="chip mixed"> {lbl("kp_untenanted", "Untenanted", "अभुक्त")}</span>}
                      </td>
                      <td><b>{p.house}</b></td>
                      <td>{T(p.sign)} {p.degree_in_sign}</td>
                      <td>{p.longitude?.toFixed(2)}°</td>
                      <td>{T(p.nakshatra)} ({p.pada})</td>
                      <td>{T(p.sign_lord)}</td>
                      <td>{T(p.star_lord)}</td>
                      <td><b>{T(p.sub_lord)}</b></td>
                      <td>{T(p.sub_sub_lord)}</td>
                      <td className="note">{fmtList(p.owned_houses)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3>{lbl("kp_cusps_table", "Krishnamurti Paddhati Cusps (Placidus I–XII)", "कृष्णमूर्ति पद्धति भाव कस्प (प्लैसिडस I–XII)")}</h3>
            <div style={{ overflow: "auto" }}>
              <table>
                <tbody>
                  <tr>
                    <th>{t("house")}</th>
                    <th>{t("sign")} &amp; {t("degree")}</th>
                    <th>{lang === "hi" ? "देशांतर" : "Longitude"}</th>
                    <th>{t("nakshatra")}</th>
                    <th>RL</th>
                    <th>NL</th>
                    <th><b>SL</b></th>
                    <th>SSL</th>
                    <th>{t("occupants")}</th>
                  </tr>
                  {kp.cusps.map((c: any) => (
                    <tr key={c.house}>
                      <td><b>{rom(c.house)} ({c.house})</b></td>
                      <td>{T(c.sign)} {c.degree_in_sign}</td>
                      <td>{c.longitude?.toFixed(2)}°</td>
                      <td>{T(c.nakshatra)} ({c.pada})</td>
                      <td>{T(c.sign_lord)}</td>
                      <td>{T(c.star_lord)}</td>
                      <td><b>{T(c.sub_lord)}</b></td>
                      <td>{T(c.sub_sub_lord)}</td>
                      <td>{fmtList(c.planets, T)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })()}

      {showSection("sigs") && (
        <section className="kp-print-section">
          <h3>{lbl("kp_ruling_planets", "Krishnamurti Paddhati Ruling Planets (RPs)", "कृष्णमूर्ति पद्धति रूलिंग ग्रह (RPs)")}</h3>
          <div className="summary">
            <div className="stat"><span>{lbl("kp_day_lord", "Day Lord", "वार स्वामी")}</span><b>{T(rps.day_lord)}</b></div>
            <div className="stat"><span>{lbl("kp_moon_rp", "Moon Sign / Star / Sub", "चंद्र राशि / नक्षत्र / उप")}</span><b>{[rps.moon.sign_lord, rps.moon.star_lord, rps.moon.sub_lord].map(T).join(" / ")}</b></div>
            <div className="stat"><span>{lbl("kp_asc_rp", "Ascendant Sign / Star / Sub", "लग्न राशि / नक्षत्र / उप")}</span><b>{[rps.ascendant.sign_lord, rps.ascendant.star_lord, rps.ascendant.sub_lord].map(T).join(" / ")}</b></div>
            <div className="stat"><span>{lbl("kp_rp_at", "Calculated At", "गणना समय")}</span><b>{rps.at.replace("T", " ")}</b></div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <span className="note" style={{ marginRight: 8 }}>{lbl("kp_rp_priority", "Combined Ruling Planets (Priority Order):", "संयुक्त रूलिंग ग्रह (प्राथमिकता क्रम):")}</span>
            {rps.ruling_planets.map((r: any) => (
              <span key={r.planet} className={`chip ${r.weight >= 2 ? "good" : r.retrograde && !["Rahu", "Ketu"].includes(r.planet) ? "mixed" : ""}`}>
                {T(r.planet)} ×{r.weight}{r.retrograde && !["Rahu", "Ketu"].includes(r.planet) ? " (R)" : ""}
              </span>
            ))}
          </div>

          <h3>{lbl("kp_house_significators", "House Significators (Grades A–D)", "भाव सिग्निफिकेटर (ग्रेड A–D)")}</h3>
          <div style={{ overflow: "auto", marginBottom: 16 }}>
            <table>
              <tbody>
                <tr>
                  <th>{t("house")}</th>
                  <th>{lbl("kp_grade_a", "A · Star of Occupants", "A · निवासी ग्रह के नक्षत्र में")}</th>
                  <th>{lbl("kp_grade_b", "B · Occupants", "B · भाव में स्थित ग्रह")}</th>
                  <th>{lbl("kp_grade_c", "C · Star of Owner", "C · भावेश के नक्षत्र में")}</th>
                  <th>{lbl("kp_grade_d", "D · House Owner", "D · भावेश")}</th>
                  <th>{lbl("kp_combined", "Combined Significators", "संपूर्ण सिग्निफिकेटर")}</th>
                </tr>
                {kp.house_significators.map((hs: any) => (
                  <tr key={hs.house}>
                    <td><b>{hs.house} ({T(hs.sign)})</b></td>
                    <td>{fmtList(hs.level_a, T)}</td>
                    <td>{fmtList(hs.level_b, T)}</td>
                    <td>{fmtList(hs.level_c, T)}</td>
                    <td>{fmtList(hs.level_d, T)}</td>
                    <td><b>{fmtList(hs.significators, T)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h4>{lbl("kp_planet_significators", "Planet Significators & Rahu/Ketu Agents", "ग्रह सिग्निफिकेटर व राहु/केतु प्रतिनिधि")}</h4>
          <div style={{ overflow: "auto" }}>
            <table>
              <tbody>
                <tr>
                  <th>{t("graha")}</th>
                  <th>{lbl("kp_star_lord", "Star Lord", "नक्षत्र स्वामी")}</th>
                  <th>{lbl("kp_nl_houses", "Star Lord Houses", "नक्षत्र स्वामी भाव")}</th>
                  <th>{lbl("kp_own_occ", "Own + Occupied", "स्व + स्थित भाव")}</th>
                  <th>{lbl("kp_signified", "Signified Houses (A–D)", "सूचित भाव (A–D)")}</th>
                </tr>
                {kp.planet_significators.map((ps: any) => (
                  <tr key={ps.planet}>
                    <td><b>{T(ps.planet)}</b>{ps.untenanted && <span className="chip mixed"> {lbl("kp_untenanted", "Untenanted", "अभुक्त")}</span>}</td>
                    <td>{T(ps.star_lord)}</td>
                    <td>{fmtList(ps.star_lord_houses)}</td>
                    <td>{fmtList(ps.own_houses)}</td>
                    <td><b>{fmtList(ps.signified_houses)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mini" style={{ marginTop: 12 }}>
              {(["Rahu", "Ketu"] as const).map((node) => {
                const ag = kp.node_agents[node];
                return (
                  <div key={node} className="stat">
                    <span>{T(node)} {lbl("kp_agents", "Agents", "प्रतिनिधि")}</span>
                    <b>{fmtList(ag.represented_houses)}</b>
                    <div className="note">
                      RL: {T(ag.sign_lord)} · NL: {T(ag.star_lord)} · {lbl("kp_conjunct", "Conjunct", "युति")}: {fmtList(ag.conjunct, T)} · {lbl("kp_aspected", "Aspected", "दृष्ट")}: {fmtList(ag.aspected_by, T)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {showSection("fourstep") && (
        <section className="kp-print-section">
          <h3>{lbl("kp_four_step", "4-Step Significator", "4-स्टेप सिग्निफिकेटर")}</h3>
          <p className="note">{lbl("kp_four_step_note", "Step 1: Planet (source) · Step 2: Star Lord (NL) · Step 3: Sub Lord (SL) · Step 4: Star Lord of Sub Lord (NL of SL)", "चरण 1: ग्रह · चरण 2: नक्षत्र स्वामी · चरण 3: उप स्वामी · चरण 4: उप स्वामी का नक्षत्र स्वामी")}</p>
          <div style={{ overflow: "auto" }}>
            <table>
              <tbody>
                <tr>
                  <th>{t("graha")}</th>
                  <th>{lang === "hi" ? "चरण 1 · ग्रह" : "Step 1 · Planet"}</th>
                  <th>{lang === "hi" ? "चरण 2 · नक्षत्र स्वामी" : "Step 2 · Star Lord (NL)"}</th>
                  <th>{lang === "hi" ? "चरण 3 · उप स्वामी" : "Step 3 · Sub Lord (SL)"}</th>
                  <th>{lang === "hi" ? "चरण 4 · उप का नक्षत्र" : "Step 4 · Star of SL"}</th>
                  <th>{lbl("kp_combined", "All Signified", "कुल भाव")}</th>
                </tr>
                {kp.four_step.map((fs: any) => (
                  <tr key={fs.planet}>
                    <td><b>{T(fs.planet)}</b>{fs.untenanted && <span className="chip mixed"> {lbl("kp_untenanted", "Untenanted", "अभुक्त")}</span>}</td>
                    <td><b>{T(fs.step_1.lord)}</b> → {fmtList(fs.step_1.houses)}</td>
                    <td><b>{T(fs.step_2.lord)}</b> → {fmtList(fs.step_2.houses)}</td>
                    <td><b>{T(fs.step_3.lord)}</b> → {fmtList(fs.step_3.houses)}</td>
                    <td><b>{T(fs.step_4.lord)}</b> → {fmtList(fs.step_4.houses)}</td>
                    <td><b>{fmtList(fs.all_houses)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {showSection("interlink") && (
        <section className="kp-print-section">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <h3 style={{ margin: "12px 0 8px" }}>{lbl("kp_cuspal_interlinks", "Cuspal Interlink (SUB & SUB-SUB)", "कस्पल इंटरलिंक (SUB और SUB-SUB)")}</h3>
            {!printing && (
              <div className="subtabs" style={{ marginBottom: 4 }}>
                <button className={interlinkMode === "both" ? "on" : ""} onClick={() => setInterlinkMode("both")}>{lbl("kp_both", "Both", "दोनों")}</button>
                <button className={interlinkMode === "sub" ? "on" : ""} onClick={() => setInterlinkMode("sub")}>SUB</button>
                <button className={interlinkMode === "subsub" ? "on" : ""} onClick={() => setInterlinkMode("subsub")}>SUB - SUB</button>
              </div>
            )}
          </div>

          {(printing || interlinkMode !== "subsub") && (
            <>
              <h4>{lbl("kp_interlink_sub", "Cuspal Interlink (SUB)", "कस्पल इंटरलिंक (SUB)")}</h4>
              <div style={{ overflow: "auto", marginBottom: 16 }}>
                <table>
                  <tbody>
                    <tr>
                      <th>{t("house")}</th>
                      <th>RL / NL / <b>CSL</b></th>
                      <th>{lbl("kp_involvement", "Involvement (CSL + NL)", "सहभागिता (CSL + NL)")}</th>
                      <th>SL(CSL)</th>
                      <th>{lbl("kp_commitment", "Commitment", "प्रतिबद्धता")}</th>
                      <th>{lbl("kp_combined", "Combined", "संयुक्त")}</th>
                      <th>{lbl("kp_promise", "Promise", "फल संकेत")}</th>
                    </tr>
                    {kp.cuspal_interlink_sub.map((ci: any) => (
                      <tr key={ci.house}>
                        <td><b>{rom(ci.house)} ({ci.house})</b></td>
                        <td>{T(ci.sign_lord)} / {T(ci.star_lord)} / <b>{T(ci.sub_lord)}</b></td>
                        <td>{T(ci.sub_star_lord)} → {fmtList(ci.involvement)}</td>
                        <td>{T(ci.sub_sub_lord)}</td>
                        <td>{fmtList(ci.commitment)}</td>
                        <td><b>{fmtList(ci.combined)}</b></td>
                        <td><span className={`chip ${VERDICT_CHIP[ci.verdict] || "gray"}`}>{t(ci.verdict === "favorable" ? "good" : ci.verdict)}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {(printing || interlinkMode !== "sub") && (
            <>
              <h4>{lbl("kp_interlink_sub_sub", "Cuspal Interlink (SUB - SUB)", "कस्पल इंटरलिंक (SUB - SUB)")}</h4>
              <div style={{ overflow: "auto" }}>
                <table>
                  <tbody>
                    <tr>
                      <th>{t("house")}</th>
                      <th><b>CSL</b> → <b>CSSL</b></th>
                      <th>NL(CSSL)</th>
                      <th>CSL Houses</th>
                      <th>CSSL Houses</th>
                      <th>NL(CSSL) Houses</th>
                      <th>{lbl("kp_final_houses", "Final Interlink", "अंतिम इंटरलिंक")}</th>
                      <th>{lbl("kp_promise", "Promise", "फल संकेत")}</th>
                    </tr>
                    {kp.cuspal_interlink_sub_sub.map((ss: any) => (
                      <tr key={ss.house}>
                        <td><b>{rom(ss.house)} ({ss.house})</b></td>
                        <td><b>{T(ss.sub_lord)}</b> → <b>{T(ss.sub_sub_lord)}</b></td>
                        <td>{T(ss.cssl_star_lord)}</td>
                        <td>{fmtList(ss.sub_houses)}</td>
                        <td>{fmtList(ss.sub_sub_houses)}</td>
                        <td>{fmtList(ss.cssl_star_houses)}</td>
                        <td><b>{fmtList(ss.final_houses)}</b></td>
                        <td><span className={`chip ${VERDICT_CHIP[ss.verdict] || "gray"}`}>{t(ss.verdict === "favorable" ? "good" : ss.verdict)}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {showSection("nadi") && (
        <section className="kp-print-section">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <h3 style={{ margin: "12px 0 8px" }}>{lbl("kp_nadi_title", "Planet Signification (Nakshatra Nadi) & View 2", "नक्षत्र नाड़ी व सिग्निफिकेशन (View 2)")}</h3>
            {!printing && (
              <div className="subtabs" style={{ marginBottom: 4 }}>
                <button className={nadiView === "view1" ? "on" : ""} onClick={() => setNadiView("view1")}>{lbl("kp_nadi_view1", "Nakshatra Nadi (View 1)", "नक्षत्र नाड़ी (View 1)")}</button>
                <button className={nadiView === "view2" ? "on" : ""} onClick={() => setNadiView("view2")}>{lbl("kp_nadi_view2", "Signification View 2", "सिग्निफिकेशन View 2")}</button>
                <button className={nadiView === "both" ? "on" : ""} onClick={() => setNadiView("both")}>{lbl("kp_both", "Both", "दोनों")}</button>
              </div>
            )}
          </div>

          {(printing || nadiView === "view1" || nadiView === "both") && (
            <>
              <h4>{lbl("kp_nadi_view1", "Nakshatra Nadi · 3-Line Hit Theory (PL / NL / SL)", "नक्षत्र नाड़ी · त्रि-स्तरीय भाव समन्वय (PL / NL / SL)")}</h4>
              <div style={{ overflow: "auto", marginBottom: 16 }}>
                <table>
                  <tbody>
                    <tr>
                      <th>{t("graha")}</th>
                      <th>{lang === "hi" ? "रेखा 1 · ग्रह (PL)" : "Line 1 · Planet (PL)"}</th>
                      <th>{lang === "hi" ? "रेखा 2 · नक्षत्र स्वामी (NL)" : "Line 2 · Star Lord (NL)"}</th>
                      <th>{lang === "hi" ? "रेखा 3 · उप स्वामी (SL)" : "Line 3 · Sub Lord (SL)"}</th>
                      <th>{lbl("kp_strong", "Strong (PL+NL)", "प्रबल (PL+NL)")}</th>
                      <th>{lbl("kp_combined", "Combined Nadi", "संयुक्त नाड़ी")}</th>
                    </tr>
                    {kp.nadi.view1.map((nr: any) => (
                      <tr key={nr.planet}>
                        <td>
                          <b>{T(nr.planet)}</b>
                          {nr.retrograde && !["Rahu", "Ketu"].includes(nr.planet) && <span className="chip gray"> R</span>}
                          {nr.untenanted && <span className="chip mixed"> {lbl("kp_untenanted", "Untenanted", "अभुक्त")}</span>}
                        </td>
                        <td>{T(nr.line_pl.lord)}: <b>{fmtList(nr.line_pl.houses)}</b></td>
                        <td>{T(nr.line_nl.lord)}: <b>{fmtList(nr.line_nl.houses)}</b></td>
                        <td>{T(nr.line_sl.lord)}: {fmtList(nr.line_sl.houses)}</td>
                        <td>{fmtList(nr.strong_houses)}</td>
                        <td><b>{fmtList(nr.combined)}</b></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {(printing || nadiView === "view2" || nadiView === "both") && (
            <>
              <h4>{lbl("kp_nadi_view2", "View 2 · House-Wise Signification Matrix", "View 2 · भाववार सिग्निफिकेशन तालिका")}</h4>
              <div style={{ overflow: "auto" }}>
                <table>
                  <tbody>
                    <tr>
                      <th>{t("house")}</th>
                      <th>{lbl("kp_sub_lord", "Sub Lord", "उप स्वामी")}</th>
                      <th>{lbl("kp_strong_planets", "Strong (PL / NL Hit)", "प्रबल ग्रह (PL / NL)")}</th>
                      <th>{lbl("kp_sub_planets", "Sub-Lord Level", "उप-स्वामी स्तर")}</th>
                      <th>{lbl("kp_all_planets", "All Signifying Planets", "सभी सूचक ग्रह")}</th>
                    </tr>
                    {kp.nadi.view2_houses.map((hv: any) => (
                      <tr key={hv.house}>
                        <td><b>{rom(hv.house)} ({hv.house})</b></td>
                        <td><b>{T(hv.cusp_sub_lord)}</b></td>
                        <td><b>{fmtList(hv.strong_planets, T)}</b></td>
                        <td>{fmtList(hv.sub_level_planets, T)}</td>
                        <td>{fmtList(hv.all_planets, T)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {showSection("aspects") && <KpCuspAspectsTable cuspAspects={kp.cusp_aspects} />}

      {showSection("today") && td && (
        <section className="kp-print-section">
          <h3>{lbl("kp_today", "My Krishnamurti Paddhati Today", "मेरा कृष्णमूर्ति पद्धति आज")}</h3>
          <div className="noprint btnrow" style={{ marginBottom: 14, alignItems: "end" }}>
            <div style={{ maxWidth: 160 }}>
              <label>{t("date")}</label>
              <input type="date" value={todayDate} onChange={(e) => setTodayDate(e.target.value)} />
            </div>
            <div style={{ maxWidth: 130 }}>
              <label>{lbl("time", "Time", "समय")}</label>
              <input type="time" value={todayTime} onChange={(e) => setTodayTime(e.target.value)} />
            </div>
            <button className="btn light" disabled={todayLoading} onClick={() => refreshToday()}>
              {todayLoading ? t("loading") : lbl("kp_update_today", "Update Krishnamurti Paddhati Today", "अपडेट करें")}
            </button>
            <button className="ghost" disabled={todayLoading} onClick={resetNow}>
              {lbl("kp_now", "Now", "अभी")}
            </button>
          </div>

          <div className="summary">
            <div className="stat">
              <span>{lang === "hi" ? "कृष्णमूर्ति पद्धति" : "Krishnamurti Paddhati"} {t("running_now")}</span>
              <b>{[...td.dasha.current, td.dasha.sookshma].filter(Boolean).map(T).join(" / ")}</b>
            </div>
            <div className="stat">
              <span>{lbl("kp_dasha_houses", "Active Dasha Houses", "सक्रिय दशा भाव")}</span>
              <b>{fmtList(td.dasha.active_houses)}</b>
            </div>
            <div className="stat">
              <span>{lbl("kp_rp_matches", "Dasha + RP Sync", "दशा + RP समन्वय")}</span>
              <b>{fmtList(td.summary.dasha_rp_matches, T)}</b>
            </div>
            <div className="stat">
              <span>{lbl("kp_focus_houses", "Key Focus Houses Today", "आज के प्रमुख भाव")}</span>
              <b>{fmtList(td.summary.focus_houses)}</b>
            </div>
          </div>

          {kp.ascendant && kp.planets && (() => {
            const natalAscIdx = kp.ascendant.sign_index - 1;
            const natalRetro = toRetroMap(kp.planets);
            const natalCuspMap = toCuspSignMap(kp.planets, natalAscIdx, "house");

            const todayAsc = td.ascendant || td.ruling_planets?.ascendant || kp.ascendant;
            const todayAscIdx = todayAsc.sign_index - 1;
            const tdRetro = toRetroMap(td.transits);
            const todayModeMap =
              todayChartMode === "natal_transit"
                ? toCuspSignMap(td.transits, natalAscIdx, "natal_house")
                : todayChartMode === "today_rashi"
                  ? Object.fromEntries(td.transits.map((tr: any) => [tr.planet, tr.sign_index - 1]))
                  : toCuspSignMap(td.transits, todayAscIdx, "today_house");
            const todayLagnaIdx = todayChartMode === "natal_transit" ? natalAscIdx : todayAscIdx;
            const todayCenterLabel =
              todayChartMode === "natal_transit"
                ? (lang === "hi" ? "गोचर कस्प" : "Transit Cusp")
                : todayChartMode === "today_rashi"
                  ? (lang === "hi" ? "आज राशि" : "Today Rashi")
                  : (lang === "hi" ? "आज KP" : "Today KP");
            const activeAsc = todayChartMode === "natal_transit" ? kp.ascendant : todayAsc;

            return (
              <div style={{ marginBottom: 18 }}>
                {!printing && (
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
                    {chartStyleToggle}
                    <div className="subtabs" style={{ marginBottom: 0 }}>
                      {([
                        ["today_cusp", lbl("kp_today_cusp_mode", "Today's KP Cusp", "आज की कस्प कुंडली")],
                        ["natal_transit", lbl("kp_transit_natal_mode", "Transits on Natal Cusps", "जन्म कस्प पर गोचर")],
                        ["today_rashi", lbl("kp_today_rashi_mode", "Today's Rashi", "आज की राशि कुंडली")],
                      ] as const).map(([modeKey, modeLabel]) => (
                        <button key={modeKey} className={todayChartMode === modeKey ? "on" : ""} onClick={() => setTodayChartMode(modeKey)}>
                          {modeLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="charts">
                  <div className="chartbox">
                    <div className="cap">
                      {lbl("kp_cusp_chart", "KP Cusp Chart (Nirayana Bhava Chalit)", "कृष्णमूर्ति कस्प कुंडली (निरयण भाव चलित)")}
                    </div>
                    <div className="note" style={{ marginBottom: 6 }}>
                      {T(kp.ascendant.sign)} {kp.ascendant.degree_in_sign} ({[kp.ascendant.sign_lord, kp.ascendant.star_lord, kp.ascendant.sub_lord].map(T).join(" / ")})
                    </div>
                    <Kundli style={chartStyle} lagna={natalAscIdx} bySign={labels(natalCuspMap, natalRetro)} centerLabel={lang === "hi" ? "KP कस्प" : "KP Cusp"} />
                  </div>
                  <div className="chartbox">
                    <div className="cap">
                      {lbl("kp_today_chart", "Today's KP Chart", "आज की कृष्णमूर्ति कुंडली")} ({td.at.replace("T", " ")})
                    </div>
                    <div className="note" style={{ marginBottom: 6 }}>
                      {T(activeAsc.sign)} {activeAsc.degree_in_sign} ({[activeAsc.sign_lord, activeAsc.star_lord, activeAsc.sub_lord].map(T).join(" / ")})
                    </div>
                    <Kundli style={chartStyle} lagna={todayLagnaIdx} bySign={labels(todayModeMap, tdRetro)} centerLabel={todayCenterLabel} />
                  </div>
                </div>
              </div>
            );
          })()}

          <h4>{lbl("kp_running_dasha_detail", "Running Krishnamurti Paddhati Dasha Breakdown", "वर्तमान कृष्णमूर्ति पद्धति दशा विवरण")}</h4>
          <div className="mini" style={{ marginBottom: 16 }}>
            {td.dasha.lords_detail.map((d: any) => (
              <div key={d.level} className="stat">
                <span>{lang === "hi" ? (DASHA_LVL_HI[d.level] || d.level) : d.level}</span>
                <b>{T(d.planet)}</b>
                <div className="note">{t("house")}: {fmtList(d.houses)}</div>
              </div>
            ))}
          </div>

          <h4>{lbl("kp_transit_today", "Today's Krishnamurti Paddhati Planetary Transits on Natal Cusps", "आज के कृष्णमूर्ति पद्धति ग्रह गोचर (जन्म भावों पर)")}</h4>
          <div style={{ overflow: "auto" }}>
            <table>
              <tbody>
                <tr>
                  <th>{t("graha")}</th>
                  <th>{lbl("kp_natal_house", "Natal Krishnamurti Paddhati House", "जन्म कृष्णमूर्ति पद्धति भाव")}</th>
                  <th>{lbl("kp_today_house", "Today House", "आज का भाव")}</th>
                  <th>{t("sign")} & {t("degree")}</th>
                  <th>{t("nakshatra")}</th>
                  <th>{lbl("kp_star_lord", "Star Lord", "नक्षत्र स्वामी")}</th>
                  <th>{lbl("kp_sub_lord", "Sub Lord", "उप स्वामी")}</th>
                  <th>{lbl("kp_sub_sub_lord", "Sub-Sub Lord", "उप-उप स्वामी")}</th>
                  <th>{lbl("kp_sync", "RP / Dasha Sync", "RP / दशा संयोग")}</th>
                </tr>
                {td.transits.map((tr: any) => (
                  <tr key={tr.planet}>
                    <td><b>{T(tr.planet)}</b>{tr.retrograde && !["Rahu", "Ketu"].includes(tr.planet) && <span className="chip gray"> R</span>}</td>
                    <td><b>{tr.natal_house}</b></td>
                    <td><b>{tr.today_house ?? "—"}</b></td>
                    <td>{T(tr.sign)} {tr.degree_in_sign}</td>
                    <td>{T(tr.nakshatra)} ({tr.pada})</td>
                    <td>{T(tr.star_lord)}{tr.nl_in_rp && <span className="chip good"> RP</span>}</td>
                    <td><b>{T(tr.sub_lord)}</b>{tr.sl_in_rp && <span className="chip good"> RP</span>}</td>
                    <td>{T(tr.sub_sub_lord)}</td>
                    <td>{tr.dasha_sync ? <span className="chip">{lang === "hi" ? "सक्रिय" : "Active"}</span> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

