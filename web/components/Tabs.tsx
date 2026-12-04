"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { api, birthOf, nowIn, type Kundli as K } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { Kundli, SIGNS, useLabels } from "./Charts";

const DASHA_SYS_CACHE = new Map<string, any>();
const YOGINI_HI: Record<string, string> = {
  Mangala: "मंगला", Pingala: "पिंगला", Dhanya: "धान्या", Bhramari: "भ्रामरी",
  Bhadrika: "भद्रिका", Ulka: "उल्का", Siddha: "सिद्धा", Sankata: "संकटा",
};

const DIG: Record<string, string> = { exalted: "good", own: "good", moolatrikona: "good", debilitated: "bad", enemy: "bad" };
const NAT: Record<string, string> = { benefic: "good", challenging: "bad", mixed: "mixed" };
export const isCurrent = (p: { start: string; end: string }) => { const n = new Date(); return new Date(p.start) <= n && n < new Date(p.end); };

export function ChartTab({ c }: { c: any }) {
  const { t, T, lang } = useI18n();
  const labels = useLabels();
  const [style, setStyle] = useState<"north" | "south">("north");
  const retro = Object.fromEntries(Object.entries<any>(c.planets).map(([p, v]) => [p, v.retrograde && !["Rahu", "Ketu"].includes(p)]));
  const lagnaIdx = c.lagna.sign_index - 1;
  const d1 = Object.fromEntries(Object.entries<any>(c.planets).map(([p, v]) => [p, v.sign_index - 1]));
  const d9 = Object.fromEntries(Object.entries<any>(c.vargas.D9.planets).map(([p, s]) => [p, SIGNS.indexOf(s as string)]));
  const m = c.planets.Moon, ds = c.doshas;
  const moonIdx = m.sign_index - 1;
  const chalitMap = Object.fromEntries(
    Object.entries<any>(c.planets).map(([p, v]) => [p, (lagnaIdx + ((v.chalit_house || v.house) - 1)) % 12]),
  );
  const lbl = (k: string, en: string, hi: string) => (t(k) === k ? (lang === "hi" ? hi : en) : t(k));
  const planetLabels = labels(d1, retro);
  return (
    <div>
      <div className="summary">
        <div className="stat"><span>{t("lagna")}</span><b>{T(c.lagna.sign)} {c.lagna.degree_in_sign}</b></div>
        <div className="stat"><span>{t("moon_sign")}</span><b>{T(m.sign)}</b></div>
        <div className="stat"><span>{t("nakshatra")}</span><b>{T(m.nakshatra.name)} · {t("pada")} {m.nakshatra.pada}</b></div>
        <div className="stat"><span>{t("ayanamsa")} ({c.ayanamsa.name})</span><b>{c.ayanamsa.dms}</b></div>
        <div className="stat"><span>{t("doshas")}</span><b>
          {ds.manglik.present && <span className="chip bad">{t("manglik")}</span>}
          {ds.kaal_sarp.present && <span className="chip bad">{t("kaal_sarp")}</span>}
          {!ds.manglik.present && !ds.kaal_sarp.present && <span className="chip good">{t("none")}</span>}</b></div>
      </div>
      <div style={{ marginBottom: 8 }}><span className="note">{t("chart_style")}</span>
        <button className="ghost" onClick={() => setStyle("north")}>{style === "north" ? <b>{t("north")}</b> : t("north")}</button>
        <button className="ghost" onClick={() => setStyle("south")}>{style === "south" ? <b>{t("south")}</b> : t("south")}</button></div>
      <div className="charts">
        <div className="chartbox"><div className="cap">{t("d1")}</div><Kundli style={style} lagna={lagnaIdx} bySign={planetLabels} centerLabel={lang === "hi" ? "राशि / लग्न" : "Rashi / Lagna"} /></div>
        <div className="chartbox"><div className="cap">{lbl("chandra_chart", "Chandra Chart (Moon Chart)", "चन्द्र कुंडली (राशि चक्र)")} · {T(m.sign)}</div><Kundli style={style} lagna={moonIdx} bySign={planetLabels} centerLabel={lang === "hi" ? "चन्द्र कुंडली" : "Chandra"} /></div>
        <div className="chartbox"><div className="cap">{lbl("chalit_chart", "Bhava Chalit Chart (Sripati)", "भाव चलित कुंडली (श्रीपति)")}</div><Kundli style={style} lagna={lagnaIdx} bySign={labels(chalitMap, retro)} centerLabel={lang === "hi" ? "भाव चलित" : "Chalit"} /></div>
        <div className="chartbox"><div className="cap">{t("d9")}</div><Kundli style={style} lagna={SIGNS.indexOf(c.vargas.D9.lagna)} bySign={labels(d9)} centerLabel={lang === "hi" ? "नवांश" : "Navamsa"} /></div>
      </div>
      {c.chalit && (
        <p style={{ marginTop: 10 }}>
          <b>{lbl("chalit_shifts", "Chalit House Shifts", "भाव चलित परिवर्तन")}:</b>{" "}
          {c.chalit.shifted.length === 0
            ? <span className="note">{lbl("no_chalit_shifts", "All planets remain in the same house as the Lagna chart.", "सभी ग्रह लग्न कुंडली के समान भाव में ही स्थित हैं।")}</span>
            : c.chalit.shifted.map((s: any) => (
              <span key={s.planet} className="chip mixed">{T(s.planet)}: H{s.rashi_house} → H{s.chalit_house}</span>
            ))}
        </p>
      )}
      <h3>{t("positions")}</h3>
      <div style={{ overflow: "auto" }}><table><tbody>
        <tr><th>{t("graha")}</th><th>{t("sign")}</th><th>{t("degree")}</th><th>{t("nakshatra")}</th><th>{t("nak_lord")}</th><th>{t("house")}</th><th>{lbl("chalit_house", "Chalit House", "चलित भाव")}</th><th>{lbl("chandra_house", "Chandra House", "चन्द्र भाव")}</th><th>{t("dignity")}</th><th>D9</th><th>D10</th></tr>
        <tr><td><b>{T("Lagna")}</b></td><td>{T(c.lagna.sign)}</td><td>{c.lagna.degree_in_sign}</td><td>{T(c.lagna.nakshatra.name)} ({c.lagna.nakshatra.pada})</td><td>{T(c.lagna.nakshatra.lord)}</td><td>1</td><td>1</td><td>{(lagnaIdx - moonIdx + 12) % 12 + 1}</td><td /><td>{T(c.lagna.vargas.D9)}</td><td>{T(c.lagna.vargas.D10)}</td></tr>
        {Object.entries<any>(c.planets).map(([p, v]) => (
          <tr key={p}><td><b>{T(p)}</b>{retro[p] && <span className="chip gray"> {lang === "en" ? "R" : "वक्री"}</span>}</td><td>{T(v.sign)}</td><td>{v.degree_in_sign}</td>
            <td>{T(v.nakshatra.name)} ({v.nakshatra.pada})</td><td>{T(v.nakshatra.lord)}</td><td>{v.house}</td>
            <td><b>{v.chalit_house ?? v.house}</b></td>
            <td>{v.chandra_house ?? ((v.sign_index - m.sign_index + 12) % 12 + 1)}</td>
            <td>{v.dignity === "n/a" ? "—" : <span className={`chip ${DIG[v.dignity] || "gray"}`}>{T(v.dignity)}</span>}</td>
            <td>{T(v.vargas.D9)}</td><td>{T(v.vargas.D10)}</td></tr>))}
      </tbody></table></div>
      <h3>{t("houses_title")}</h3>
      <div style={{ overflow: "auto" }}><table><tbody>
        <tr><th>{t("house")}</th><th>{t("sign")}</th><th>{t("lord")}</th><th>{t("occupants")}</th></tr>
        {c.houses.map((h: any) => <tr key={h.house}><td>{h.house}</td><td>{T(h.sign)}</td><td>{T(h.lord)}</td><td>{h.planets.map(T).join(", ") || "—"}</td></tr>)}
      </tbody></table></div>
      {c.chalit?.cusps && (
        <details style={{ marginTop: 12 }}>
          <summary>{lbl("bhava_cusps", "Bhava Chalit Cusps (Sripati)", "भाव चलित स्पष्ट (श्रीपति कस्प)")}</summary>
          <div style={{ overflow: "auto", marginTop: 8 }}><table><tbody>
            <tr><th>{t("house")}</th><th>{lbl("bhava_sandhi", "Start (Sandhi)", "भाव आरंभ (संधि)")}</th><th>{lbl("bhava_madhya", "Midpoint (Madhya)", "भाव मध्य")}</th><th>{t("lord")}</th><th>{t("occupants")}</th></tr>
            {c.chalit.cusps.map((cs: any) => (
              <tr key={cs.house}>
                <td>{cs.house}</td>
                <td>{T(cs.sandhi_sign)} {cs.sandhi_deg}</td>
                <td>{T(cs.madhya_sign)} {cs.madhya_deg}</td>
                <td>{T(cs.lord)}</td>
                <td>{cs.planets.map(T).join(", ") || "—"}</td>
              </tr>))}
          </tbody></table></div>
        </details>
      )}
    </div>
  );
}

export function DashaTab({ d, kundli }: { d: any; kundli?: K }) {
  const { t, T, fmtD, lang } = useI18n();
  const [sys, setSys] = useState<"vim" | "chara" | "yogini" | "lalkitab">("vim");
  const [openMd, setOpenMd] = useState<Record<number, boolean>>(() => Object.fromEntries(d.mahadashas.map((m: any, i: number) => [i, isCurrent(m)])));
  const [openAd, setOpenAd] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {};
    d.mahadashas.forEach((m: any, i: number) => (m.sub || []).forEach((a: any, j: number) => { if (isCurrent(a)) o[`${i}-${j}`] = true; }));
    return o;
  });
  const [openPd, setOpenPd] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {};
    d.mahadashas.forEach((m: any, i: number) => (m.sub || []).forEach((a: any, j: number) => (a.sub || []).forEach((p: any, k: number) => {
      if (isCurrent(p)) o[`${i}-${j}-${k}`] = true;
    })));
    return o;
  });

  const birthKey = kundli ? `${kundli.datetime_local}|${kundli.tz}|${kundli.lat}|${kundli.lon}|${kundli.settings?.ayanamsa || "lahiri"}|${kundli.settings?.node || "mean"}|${lang}` : "";
  const [extra, setExtra] = useState<any>(() => (birthKey ? DASHA_SYS_CACHE.get(birthKey) ?? null : null));
  const [extraErr, setExtraErr] = useState("");
  const [openChara, setOpenChara] = useState<Record<number, boolean>>({});
  const [openYogMd, setOpenYogMd] = useState<Record<number, boolean>>({});
  const [openYogAd, setOpenYogAd] = useState<Record<string, boolean>>({});
  const [openLkMd, setOpenLkMd] = useState<Record<number, boolean>>({});

  const lbl = (k: string, en: string, hi: string) => {
    const v = t(k);
    return v === k ? (lang === "hi" ? hi : en) : v;
  };
  const yog = (name: string) => (lang === "hi" ? (YOGINI_HI[name] || name) : name);

  useEffect(() => {
    if (!kundli || !birthKey) return;
    const cached = DASHA_SYS_CACHE.get(birthKey);
    if (cached?.lal_kitab?.mahadashas) { setExtra(cached); setExtraErr(""); return; }
    let cancelled = false;
    setExtraErr("");
    api("/dasha/systems", { ...birthOf(kundli), lang, at: nowIn(kundli.tz) })
      .then((res) => {
        if (DASHA_SYS_CACHE.size >= 20) {
          const oldest = DASHA_SYS_CACHE.keys().next().value;
          if (oldest !== undefined) DASHA_SYS_CACHE.delete(oldest);
        }
        DASHA_SYS_CACHE.set(birthKey, res);
        if (!cancelled) {
          setExtra(res);
          const chInit: Record<number, boolean> = {};
          res.chara?.mahadashas?.forEach((m: any, i: number) => { if (isCurrent(m)) chInit[i] = true; });
          setOpenChara(chInit);
          const yMdInit: Record<number, boolean> = {};
          const yAdInit: Record<string, boolean> = {};
          res.yogini?.mahadashas?.forEach((m: any, i: number) => {
            if (isCurrent(m)) yMdInit[i] = true;
            m.sub?.forEach((a: any, j: number) => { if (isCurrent(a)) yAdInit[`${i}-${j}`] = true; });
          });
          setOpenYogMd(yMdInit);
          setOpenYogAd(yAdInit);
          const lkInit: Record<number, boolean> = {};
          res.lal_kitab?.mahadashas?.forEach((m: any, i: number) => { if (isCurrent(m) || m.current) lkInit[i] = true; });
          setOpenLkMd(lkInit);
        }
      })
      .catch((e: any) => { if (!cancelled) setExtraErr(e.message); });
    return () => { cancelled = true; };
  }, [birthKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      {kundli && (
        <div className="subtabs noprint">
          <button className={sys === "vim" ? "on" : ""} onClick={() => setSys("vim")}>{lbl("dasha_vimshottari", "Vimshottari Dasha", "विंशोत्तरी दशा")}</button>
          <button className={sys === "chara" ? "on" : ""} onClick={() => setSys("chara")}>{lbl("dasha_chara", "Char Dasha (Jaimini)", "चर दशा (जैमिनी)")}</button>
          <button className={sys === "yogini" ? "on" : ""} onClick={() => setSys("yogini")}>{lbl("dasha_yogini", "Yogini Dasha", "योगिनी दशा")}</button>
          <button className={sys === "lalkitab" ? "on" : ""} onClick={() => setSys("lalkitab")}>{lbl("dasha_lalkitab", "Lal Kitab Dasha", "लाल किताब दशा")}</button>
        </div>
      )}

      {sys === "vim" && (
        <>
          <div className="summary">
            <div className="stat"><span>{t("birth_dasha")}</span><b>{T(d.birth_dasha.lord)} · {d.birth_dasha.balance_years.toFixed(2)} {t("yrs_left")}</b></div>
            <div className="stat"><span>{t("running_now")}</span><b>{d.current.map(T).join(" / ") || "—"}</b></div>
          </div>
          <p className="note">{t("dasha_hint")}</p>
          <table><tbody>
            <tr><th>{t("period")}</th><th>{t("start")}</th><th>{t("end")}</th></tr>
            {d.mahadashas.map((md: any, i: number) => [
              <tr key={`m${i}`} className={`dasha-row ${isCurrent(md) ? "cur" : ""}`} onClick={() => setOpenMd({ ...openMd, [i]: !openMd[i] })}>
                <td><b>{T(md.lord)}</b> {t("mahadasha")} <span className="chip gray">MD</span></td><td>{fmtD(md.start)}</td><td>{fmtD(md.end)}</td></tr>,
              ...(openMd[i] ? (md.sub || []).flatMap((ad: any, j: number) => [
                <tr key={`a${i}-${j}`} className={`dasha-row lvl2 ${isCurrent(ad) ? "cur" : ""}`} onClick={() => setOpenAd({ ...openAd, [`${i}-${j}`]: !openAd[`${i}-${j}`] })}>
                  <td>{T(md.lord)} – {T(ad.lord)} <span className="chip gray">AD</span></td><td>{fmtD(ad.start)}</td><td>{fmtD(ad.end)}</td></tr>,
                ...(openAd[`${i}-${j}`] ? (ad.sub || []).flatMap((pd: any, k: number) => [
                  <tr key={`p${i}-${j}-${k}`} className={`dasha-row lvl3 ${isCurrent(pd) ? "cur" : ""}`} onClick={() => setOpenPd({ ...openPd, [`${i}-${j}-${k}`]: !openPd[`${i}-${j}-${k}`] })}>
                    <td>{T(md.lord)} – {T(ad.lord)} – {T(pd.lord)} <span className="chip gray">PD</span></td><td>{fmtD(pd.start)}</td><td>{fmtD(pd.end)}</td></tr>,
                  ...(openPd[`${i}-${j}-${k}`] ? (pd.sub || []).map((sd: any, l: number) => (
                    <tr key={`s${i}-${j}-${k}-${l}`} className={`lvl4 ${isCurrent(sd) ? "cur" : ""}`}>
                      <td>{T(ad.lord)} – {T(pd.lord)} – {T(sd.lord)} <span className="chip gray">SD</span></td>
                      <td>{fmtD(sd.start)} {sd.start.slice(11, 16)}</td>
                      <td>{fmtD(sd.end)} {sd.end.slice(11, 16)}</td>
                    </tr>
                  )) : []),
                ]) : []),
              ]) : []),
            ])}
          </tbody></table>
        </>
      )}

      {sys !== "vim" && extraErr && <p className="err" style={{ display: "block" }}>{extraErr}</p>}
      {sys !== "vim" && !extra && !extraErr && <div className="empty">{t("loading")}</div>}

      {sys === "chara" && extra?.chara && (
        <div>
          <div className="summary">
            <div className="stat"><span>{lang === "hi" ? "दशा क्रम" : "Sequence"}</span><b>{extra.chara.direction === "direct" ? (lang === "hi" ? "सीधा (सव्य)" : "Direct") : (lang === "hi" ? "उल्टा (अपसव्य)" : "Reverse")}</b></div>
            <div className="stat"><span>{t("running_now")}</span><b>{extra.chara.current.map(T).join(" / ") || "—"}</b></div>
          </div>
          <div style={{ marginBottom: 14 }}>
            <span className="note" style={{ marginRight: 8 }}>{lang === "hi" ? "चर कारक:" : "Chara Karakas:"}</span>
            {Object.entries<string>(extra.chara.karakas).map(([k, p]) => (
              <span key={k} className="chip gray">{k}: {T(p)}</span>
            ))}
          </div>
          <p className="note">{lang === "hi" ? "अंतरदशा देखने के लिए किसी राशि दशा पर क्लिक करें।" : "Click any Rashi Mahadasha to expand its 12 Antardashas."}</p>
          <div style={{ overflow: "auto" }}>
            <table><tbody>
              <tr><th>{t("period")}</th><th>{t("lord")}</th><th>{lang === "hi" ? "अवधि" : "Years"}</th><th>{t("start")}</th><th>{t("end")}</th></tr>
              {extra.chara.mahadashas.map((md: any, i: number) => [
                <tr key={`cm${i}`} className={`dasha-row ${isCurrent(md) ? "cur" : ""}`} onClick={() => setOpenChara({ ...openChara, [i]: !openChara[i] })}>
                  <td><b>{T(md.sign)}</b>{md.dignity_note && <span className="chip gray"> {md.dignity_note}</span>}</td>
                  <td>{T(md.lord)}</td>
                  <td>{md.years} {lang === "hi" ? "वर्ष" : "yrs"}</td>
                  <td>{fmtD(md.start)}</td>
                  <td>{fmtD(md.end)}</td>
                </tr>,
                ...(openChara[i] ? md.sub.map((ad: any, j: number) => (
                  <tr key={`ca${i}-${j}`} className={`lvl2 ${isCurrent(ad) ? "cur" : ""}`}>
                    <td>{T(md.sign)} – {T(ad.sign)}</td>
                    <td />
                    <td>{md.years} {lang === "hi" ? "माह" : "mo"}</td>
                    <td>{fmtD(ad.start)}</td>
                    <td>{fmtD(ad.end)}</td>
                  </tr>
                )) : []),
              ])}
            </tbody></table>
          </div>
        </div>
      )}

      {sys === "yogini" && extra?.yogini && (
        <div>
          <div className="summary">
            <div className="stat"><span>{t("birth_dasha")}</span><b>{yog(extra.yogini.birth_dasha.yogini)} ({T(extra.yogini.birth_dasha.lord)}) · {extra.yogini.birth_dasha.balance_years.toFixed(2)} {t("yrs_left")}</b></div>
            <div className="stat"><span>{t("running_now")}</span><b>{extra.yogini.current.map((c: any) => `${yog(c.yogini)} (${T(c.lord)})`).join(" / ") || "—"}</b></div>
          </div>
          <p className="note">{t("dasha_hint")}</p>
          <div style={{ overflow: "auto" }}>
            <table><tbody>
              <tr><th>{t("period")}</th><th>{t("lord")}</th><th>{lang === "hi" ? "अवधि" : "Years"}</th><th>{t("start")}</th><th>{t("end")}</th></tr>
              {extra.yogini.mahadashas.map((md: any, i: number) => [
                <tr key={`ym${i}`} className={`dasha-row ${isCurrent(md) ? "cur" : ""}`} onClick={() => setOpenYogMd({ ...openYogMd, [i]: !openYogMd[i] })}>
                  <td><b>{yog(md.yogini)}</b> {t("mahadasha")}</td>
                  <td>{T(md.lord)}</td>
                  <td>{md.years} {lang === "hi" ? "वर्ष" : "yrs"}</td>
                  <td>{fmtD(md.start)}</td>
                  <td>{fmtD(md.end)}</td>
                </tr>,
                ...(openYogMd[i] ? (md.sub || []).flatMap((ad: any, j: number) => [
                  <tr key={`ya${i}-${j}`} className={`dasha-row lvl2 ${isCurrent(ad) ? "cur" : ""}`} onClick={() => setOpenYogAd({ ...openYogAd, [`${i}-${j}`]: !openYogAd[`${i}-${j}`] })}>
                    <td>{yog(md.yogini)} – {yog(ad.yogini)}</td>
                    <td>{T(ad.lord)}</td>
                    <td>{ad.years.toFixed(2)}</td>
                    <td>{fmtD(ad.start)}</td>
                    <td>{fmtD(ad.end)}</td>
                  </tr>,
                  ...(openYogAd[`${i}-${j}`] ? (ad.sub || []).map((pd: any, k: number) => (
                    <tr key={`yp${i}-${j}-${k}`} className={`lvl3 ${isCurrent(pd) ? "cur" : ""}`}>
                      <td>{yog(ad.yogini)} – {yog(pd.yogini)}</td>
                      <td>{T(pd.lord)}</td>
                      <td>{pd.years.toFixed(2)}</td>
                      <td>{fmtD(pd.start)}</td>
                      <td>{fmtD(pd.end)}</td>
                    </tr>
                  )) : []),
                ]) : []),
              ])}
            </tbody></table>
          </div>
        </div>
      )}

      {sys === "lalkitab" && extra?.lal_kitab && (() => {
        const lk = extra.lal_kitab;
        const periods: any[] = lk.mahadashas || lk.cycle_35 || [];
        const curArr: string[] = Array.isArray(lk.current) ? lk.current : (lk.summary?.current_chakra ? [lk.summary.current_chakra] : []);
        return (
          <div>
            <div className="summary">
              <div className="stat"><span>{lang === "hi" ? "चक्र अवधि" : "Cycle Length"}</span><b>{lk.cycle_years ?? 35} {lang === "hi" ? "वर्ष" : "yrs"}</b></div>
              <div className="stat"><span>{lang === "hi" ? "वर्षफल आयु" : "Varshphal Age"}</span><b>{lk.age}</b></div>
              <div className="stat"><span>{t("running_now")}</span><b>{curArr.map(T).join(" / ") || "—"}</b></div>
              {lk.current_cycle && <div className="stat"><span>{lang === "hi" ? "चक्र संख्या" : "Cycle"}</span><b>#{lk.current_cycle}</b></div>}
            </div>
            <p className="note">{lang === "hi" ? "अंतरदशा देखने के लिए किसी महादशा पर क्लिक करें (35-वर्षीय लाल किताब चक्र: शनि 6 · राहु 6 · केतु 3 · गुरु 6 · सूर्य 2 · चंद्र 1 · शुक्र 3 · मंगल 6 · बुध 2 वर्ष)।" : "Click any Mahadasha to expand its 9 Antardashas (35-year Lal Kitab cycle: Saturn 6 · Rahu 6 · Ketu 3 · Jupiter 6 · Sun 2 · Moon 1 · Venus 3 · Mars 6 · Mercury 2 yrs)."}</p>
            <div style={{ overflow: "auto" }}>
              <table><tbody>
                <tr>
                  <th>{t("period")}</th>
                  <th>{lang === "hi" ? "चक्र / आयु" : "Cycle / Age"}</th>
                  <th>{lang === "hi" ? "भाव (जन्म → वार्षिक)" : "House (Natal → Annual)"}</th>
                  <th>{t("start")}</th>
                  <th>{t("end")}</th>
                </tr>
                {periods.map((md: any, i: number) => [
                  <tr key={`lkm${i}`} className={`dasha-row ${isCurrent(md) || md.current ? "cur" : ""}`} onClick={() => setOpenLkMd({ ...openLkMd, [i]: !openLkMd[i] })}>
                    <td><b>{T(md.lord || md.planet)}</b> {t("mahadasha")} · {md.years} {lang === "hi" ? "वर्ष" : "yrs"} {md.pakka_ghar && <span className="chip good">{lang === "hi" ? "पक्का" : "Pakka"}</span>}</td>
                    <td>#{md.cycle} ({md.age_from}–{md.age_to})</td>
                    <td>{md.natal_house} → {md.annual_house}</td>
                    <td>{fmtD(md.start)}</td>
                    <td>{fmtD(md.end)}</td>
                  </tr>,
                  ...(openLkMd[i] ? (md.sub || []).map((ad: any, j: number) => (
                    <tr key={`lka${i}-${j}`} className={`lvl2 ${isCurrent(ad) || ad.current ? "cur" : ""}`}>
                      <td>{T(md.lord || md.planet)} – {T(ad.lord)} <span className="note">({ad.years?.toFixed(2)} {lang === "hi" ? "वर्ष" : "yrs"})</span></td>
                      <td />
                      <td>{ad.natal_house} → {ad.annual_house}</td>
                      <td>{fmtD(ad.start)}</td>
                      <td>{fmtD(ad.end)}</td>
                    </tr>
                  )) : []),
                ])}
              </tbody></table>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export function InterpTab({ r }: { r: any }) {
  const { t, T } = useI18n();
  return (
    <div>
      <p className="note" dangerouslySetInnerHTML={{ __html: t("interp_note") }} />
      {["yoga", "dosha", "placement"].map((cat) => {
        const fs = r.findings.filter((f: any) => f.category === cat);
        return (
          <div key={cat}>
            <h3>{t("cat_" + cat)} ({fs.length})</h3>
            {!fs.length && <p className="note">{t("none_found")}</p>}
            {fs.map((f: any) => (
              <div key={f.id} className={`finding ${f.nature}`}>
                <h4>{f.name} <span className={`chip ${NAT[f.nature] || "gray"}`}>{t(f.nature)}</span>{f.status === "draft" && <span className="chip gray">{t("draft")}</span>}</h4>
                <p>{f.text}</p>
                <div className="src">{t("source")}: {f.source}{f.planets.length > 0 && ` · ${t("planets")}: ${f.planets.map(T).join(", ")}`}</div>
              </div>))}
          </div>);
      })}
    </div>
  );
}

export function SadeTab({ s }: { s: any }) {
  const { t, T, fmtD } = useI18n();
  const n = s.now;
  const cur = (p: any) => new Date(p.start) <= new Date() && (!p.end || new Date() < new Date(p.end));
  return (
    <div>
      <div className="summary">
        <div className="stat"><span>{t("natal_moon")}</span><b>{T(s.moon_sign)}</b></div>
        <div className="stat"><span>{t("saturn_today")}</span><b>{T(n.saturn_sign)}</b></div>
        <div className="stat"><span>{t("sade_now")}</span><b>{n.sade_sati ? <span className="chip bad">{t("yes")} · {T(n.phase)}</span> : <span className="chip good">{t("no")}</span>}</b></div>
        <div className="stat"><span>{t("dhaiya")}</span><b>{n.dhaiya ? <span className="chip mixed">{T(n.dhaiya)}</span> : "—"}</b></div>
      </div>
      <h3>{t("lifetime_sade")}</h3>
      <table><tbody>
        <tr><th>{t("from")}</th><th>{t("to")}</th><th>{t("phases")}</th></tr>
        {s.periods.map((p: any, i: number) => (
          <tr key={i} className={cur(p) ? "cur" : ""}><td>{fmtD(p.start)}</td><td>{p.end ? fmtD(p.end) : "—"}</td>
            <td>{p.phases.map((ph: any, k: number) => <span key={k} className="chip gray">{T(ph.sign)}: {T(ph.phase)} · {fmtD(ph.from)}</span>)}</td></tr>))}
      </tbody></table>
      <p className="note">{t("sade_note")}</p>
    </div>
  );
}
