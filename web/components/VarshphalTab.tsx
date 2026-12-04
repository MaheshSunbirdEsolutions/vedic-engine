"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Fragment, useEffect, useState } from "react";
import { api, birthOf, nowIn, type Kundli as K } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { Kundli, NorthChart, useLabels } from "./Charts";
import { ExpandCtx, Fold, PlacementCard, RemedySet } from "./Explain";

const pad3 = (n: number) => String(n).padStart(3, "0");
const DIG_CHIP: Record<string, string> = { exalted: "good", own: "good", moolatrikona: "good", debilitated: "bad", enemy: "bad" };
const VARSH_CACHE = new Map<string, any>();

export function PageLinks({ kind, pages, books, offset = 0 }: { kind: "lalkitab" | "bhrigu"; pages: number[]; books: any; offset?: number }) {
  const { t } = useI18n();
  if (!books[kind]) return <span className="note">{t("books_missing")}</span>;
  return (
    <>
      {pages.map((p) => (
        <a key={p} href={`/books/${kind}/p${pad3(p)}.jpg`} target="_blank" rel="noopener noreferrer" className="chip gray" style={{ textDecoration: "none" }}>
          {t("view_page")} {kind === "lalkitab" ? (p <= 142 ? p - 20 : p - 22) : p + offset}
        </a>
      ))}
    </>
  );
}

export function LkRows({ list, annual, books }: { list: any[]; annual: boolean; books: any }) {
  const { t, T } = useI18n();
  return (
    <>
      {list.map((e: any) => {
        const x = annual ? e.annual : e;
        return (
          <div key={e.planet} className="finding">
            <h4>
              {T(e.planet)} – {t("house")} {x.house}
              {x.house_info ? ` (${x.house_info.name})` : ""} <span className="note">“{x.title_hi}”</span>{" "}
              {x.pakka_ghar && <span className="chip good">{t("pakka")}</span>}
            </h4>
            {x.house_info && <p className="note">{t("meaning")}: {x.house_info.meaning}</p>}
            {x.theme && <p>{x.theme}</p>}
            {x.upay.length ? (
              <>
                <b>{t("lk_upay")}:</b>
                <ul>{x.upay.map((u: string, i: number) => <li key={i}>{u}</li>)}</ul>
              </>
            ) : (
              <p className="note">{t("upay_pending")}</p>
            )}
            <div className="src">
              Lal Kitab (Arun Sanhita), p. {x.book_page} · {t("read_in_book")}: <PageLinks kind="lalkitab" pages={x.pdf_pages || []} books={books} />
            </div>
            {e.vedic && <Fold summary={t("vedic_view")}><PlacementCard pl={e.vedic} /></Fold>}
            {e.other_remedies && <Fold summary={t("other_remedies")}><RemedySet fs={e.other_remedies} /></Fold>}
          </div>
        );
      })}
    </>
  );
}

export function LkChart({ houses }: { houses: Record<string, number> }) {
  const { abbr } = useI18n();
  const by: Record<number, string[]> = {};
  for (let i = 0; i < 12; i++) by[i] = [];
  for (const [p, h] of Object.entries(houses)) by[h - 1].push(abbr(p));
  return <NorthChart lagna={0} bySign={by} />;
}

const MONTH_ORD_EN = ["First", "Second", "Third", "Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth", "Tenth", "Eleventh", "Twelfth"];
const MONTH_ORD_HI = ["पहला", "दूसरा", "तीसरा", "चौथा", "पाँचवाँ", "छठा", "सातवाँ", "आठवाँ", "नौवाँ", "दसवाँ", "ग्यारहवाँ", "बारहवाँ"];
const fmtDmy = (iso?: string) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
const addMonthsIso = (isoBirth: string, totalMonths: number): string => {
  const [y0, m0, d0] = isoBirth.slice(0, 10).split("-").map(Number);
  const idx = (m0 - 1) + totalMonths;
  const y = y0 + Math.floor(idx / 12);
  const m = ((idx % 12) + 12) % 12 + 1;
  const maxD = new Date(y, m, 0).getDate();
  const d = Math.min(d0 || 1, maxD);
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
};

export function LkMonthGrid({ monthCharts, annualHouses, birthLocal, tz, age, bhavNames, filterMonth = 0 }: {
  monthCharts?: any[];
  annualHouses?: Record<string, number>;
  birthLocal?: string;
  tz?: string;
  age?: number;
  bhavNames?: Record<number, any>;
  filterMonth?: number;
}) {
  const { t, T, lang } = useI18n();
  const hi = lang === "hi";
  const all = (monthCharts && monthCharts.length)
    ? monthCharts
    : (annualHouses
        ? Array.from({ length: 12 }, (_, idx) => {
            const m = idx + 1;
            const mHouses = Object.fromEntries(
              Object.entries(annualHouses).map(([p, h]) => [p, ((h - 1) + idx) % 12 + 1])
            );
            const occupied = new Set(Object.values(mHouses));
            const baseOffset = ((age || 1) - 1) * 12;
            const start = birthLocal ? addMonthsIso(birthLocal, baseOffset + idx) : undefined;
            const end = birthLocal ? addMonthsIso(birthLocal, baseOffset + idx + 1) : undefined;
            const todayIso = tz ? nowIn(tz).slice(0, 10) : new Date().toISOString().slice(0, 10);
            return {
              month: m,
              month_houses: mHouses,
              empty_houses: Array.from({ length: 12 }, (_, k) => k + 1).filter((h) => !occupied.has(h)),
              start,
              end,
              active: Boolean(start && end && start <= todayIso && todayIso < end),
            };
          })
        : []);
  const visible = filterMonth > 0 ? all.filter((m) => m.month === filterMonth) : all;
  const [selected, setSelected] = useState<number | null>(null);
  if (!visible.length) return null;

  const yearStart = all[0]?.start;
  const yearEnd = all[all.length - 1]?.end;

  return (
    <div style={{ marginTop: 14, marginBottom: 18 }}>
      {yearStart && yearEnd && (
        <p style={{ marginTop: 0, marginBottom: 14, fontWeight: 550 }}>
          {hi
            ? `लाल किताब वर्षफल कुंडली ${fmtDmy(yearStart)} से ${fmtDmy(yearEnd)}${age ? ` (${age} वर्ष)` : ""}`
            : `Lal kitab varshphal chart from ${fmtDmy(yearStart)} to ${fmtDmy(yearEnd)}${age ? ` (${age} Year)` : ""}`}
        </p>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
        {visible.map((m: any) => {
          const ord = (hi ? MONTH_ORD_HI : MONTH_ORD_EN)[m.month - 1] || String(m.month);
          const heading = hi
            ? `${ord} मास (${fmtDmy(m.start)} से ${fmtDmy(m.end)})`
            : `${ord} Month${m.start ? ` (from ${fmtDmy(m.start)} to ${fmtDmy(m.end)})` : ""}`;
          const isOpen = selected === m.month;

          return (
            <div
              key={m.month}
              className="card"
              style={{
                padding: "14px 16px",
                textAlign: "center",
                border: m.active ? "2px solid var(--accent)" : "1px solid var(--line)",
                background: m.active ? "#fffaf4" : "#fff",
              }}
            >
              <div style={{ fontWeight: 650, fontSize: 14, marginBottom: 8 }}>
                {heading}
                {m.active && <span className="chip" style={{ marginLeft: 8 }}>{hi ? "वर्तमान" : "Active"}</span>}
              </div>

              <div style={{ maxWidth: 320, margin: "0 auto" }}>
                <LkChart houses={m.month_houses} />
              </div>

              <div className="noprint" style={{ marginTop: 8 }}>
                <button className="ghost" onClick={() => setSelected(isOpen ? null : m.month)}>
                  {isOpen ? (hi ? "ग्रह स्थिति छिपाएँ ▴" : "Hide Placements ▴") : (hi ? "ग्रह स्थिति देखें ▾" : "View Placements ▾")}
                </button>
              </div>

              {isOpen && (
                <div style={{ overflow: "auto", textAlign: "left", marginTop: 8 }}>
                  <table>
                    <tbody>
                      <tr>
                        <th>{t("graha")}</th>
                        <th>{t("house")}</th>
                        {bhavNames && <th>{t("bhav")}</th>}
                        {bhavNames && <th>{t("meaning")}</th>}
                      </tr>
                      {Object.entries<number>(m.month_houses).map(([p, h]) => (
                        <tr key={p}>
                          <td><b>{T(p)}</b></td>
                          <td><b>{h}</b></td>
                          {bhavNames && <td>{bhavNames[h]?.name || "—"}</td>}
                          {bhavNames && <td className="note">{bhavNames[h]?.meaning || "—"}</td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const TEVA_CHIP: Record<string, string> = {
  exalted: "good", pakka_ghar: "good", own: "good", friend: "good",
  debilitated: "bad", enemy: "bad", normal: "gray", neutral: "gray",
};

const LK_PLANET_ORDER = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
const LK_PAKKA: Record<string, number[]> = { Sun: [1], Moon: [4], Mars: [3, 8], Mercury: [7], Jupiter: [2], Venus: [7], Saturn: [8], Rahu: [12], Ketu: [6] };
const LK_EXALTED: Record<string, number[]> = { Sun: [1], Moon: [2], Mars: [10], Mercury: [6], Jupiter: [4], Venus: [12], Saturn: [7], Rahu: [3, 6], Ketu: [9, 12] };
const LK_DEBIL: Record<string, number[]> = { Sun: [7], Moon: [8], Mars: [4], Mercury: [12], Jupiter: [10], Venus: [6], Saturn: [1], Rahu: [9, 12], Ketu: [3, 6] };
const LK_HOUSE_LORD: Record<number, string> = { 1: "Mars", 2: "Venus", 3: "Mercury", 4: "Moon", 5: "Sun", 6: "Mercury", 7: "Venus", 8: "Mars", 9: "Jupiter", 10: "Saturn", 11: "Saturn", 12: "Jupiter" };
const LK_REL: Record<string, { f: string[]; e: string[] }> = {
  Sun: { f: ["Moon", "Mars", "Jupiter"], e: ["Venus", "Saturn", "Rahu", "Ketu"] },
  Moon: { f: ["Sun", "Mercury"], e: ["Rahu", "Ketu"] },
  Mars: { f: ["Sun", "Moon", "Jupiter"], e: ["Mercury", "Ketu"] },
  Mercury: { f: ["Sun", "Venus", "Rahu"], e: ["Moon"] },
  Jupiter: { f: ["Sun", "Moon", "Mars"], e: ["Mercury", "Venus"] },
  Venus: { f: ["Mercury", "Saturn", "Rahu", "Ketu"], e: ["Sun", "Moon", "Jupiter"] },
  Saturn: { f: ["Mercury", "Venus", "Rahu"], e: ["Sun", "Moon", "Mars"] },
  Rahu: { f: ["Mercury", "Venus", "Saturn"], e: ["Sun", "Mars"] },
  Ketu: { f: ["Venus", "Rahu"], e: ["Sun", "Moon", "Mars"] },
};
const LK_DRISHTI: Record<number, number[]> = {
  1: [7], 2: [6], 3: [9, 11], 4: [10], 5: [9], 6: [12],
  7: [1], 8: [2], 9: [3, 5], 10: [4], 11: [3], 12: [6],
};
const LK_MASNUI_PAIRS: Array<[string, string, string, string]> = [
  ["Sun", "Venus", "Artificial Saturn (मस्नुई शनि)", "सूर्य + शुक्र = मस्नुई शनि"],
  ["Sun", "Mercury", "Artificial Mars (मस्नुई मंगल)", "सूर्य + बुध = मस्नुई मंगल"],
  ["Sun", "Saturn", "Artificial Venus (मस्नुई शुक्र)", "सूर्य + शनि = मस्नुई शुक्र"],
  ["Sun", "Rahu", "Solar Eclipse / Grahan Yoga", "सूर्य + राहु = ग्रहण योग"],
  ["Moon", "Jupiter", "Gajakesari / High Benefic Grace", "चन्द्र + गुरु = गजकेसरी योग"],
  ["Moon", "Mars", "Chandra-Mangal Lakshmi Yoga", "चन्द्र + मंगल = चन्द्र-मंगल योग"],
  ["Moon", "Saturn", "Clouded Moon / Artificial Ketu", "चन्द्र + शनि = विष / मस्नुई केतु"],
  ["Mars", "Mercury", "Artificial Rahu (मस्नुई राहु)", "मंगल + बुध = मस्नुई राहु"],
  ["Mercury", "Venus", "Artificial Sun (मस्नुई सूर्य)", "बुध + शुक्र = मस्नुई सूर्य"],
  ["Jupiter", "Rahu", "Guru-Chandal Combination", "गुरु + राहु = गुरु-चांडाल योग"],
  ["Saturn", "Ketu", "Artificial Exalted Mars (उच्च मंगल)", "शनि + केतु = मस्नुई उच्च मंगल"],
  ["Venus", "Rahu", "Artificial Mercury-Mars Blend", "शुक्र + राहु = मस्नुई बुध-मंगल"],
];

function buildClientTeva(houses: Record<string, number> | undefined, lang: string) {
  if (!houses) return null;
  const hi = lang === "hi";
  const norm: Record<string, number> = {};
  for (const p of LK_PLANET_ORDER) {
    if (houses[p] != null) norm[p] = ((Number(houses[p]) - 1 + 12) % 12) + 1;
  }
  const byHouse: Record<number, string[]> = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, []]));
  for (const [p, h] of Object.entries(norm)) byHouse[h].push(p);

  const aspectedBy: Record<number, string[]> = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, []]));
  for (const [p, h] of Object.entries(norm)) {
    for (const th of LK_DRISHTI[h] || []) aspectedBy[th].push(p);
  }

  const rows = Object.entries(norm).map(([p, h]) => {
    const lord = LK_HOUSE_LORD[h];
    const rel = LK_REL[p] || { f: [], e: [] };
    const lordRel = lord === p ? "own" : rel.f.includes(lord) ? "friend" : rel.e.includes(lord) ? "enemy" : "neutral";
    const pakka = LK_PAKKA[p] || [];
    const inPakka = pakka.includes(h);
    const dignity = (LK_EXALTED[p] || []).includes(h) ? "exalted"
      : (LK_DEBIL[p] || []).includes(h) ? "debilitated"
      : inPakka ? "pakka_ghar"
      : lord === p ? "own" : "normal";
    const targets = LK_DRISHTI[h] || [];
    return {
      planet: p,
      house: h,
      rashi_lord: lord,
      pakka_ghar: pakka,
      in_pakka_ghar: inPakka,
      dignity,
      lord_relation: lordRel,
      drishti_houses: targets,
      drishti_planets: targets.flatMap((th) => byHouse[th] || []),
      received_from: aspectedBy[h] || [],
    };
  });

  const masnui: any[] = [];
  for (let h = 1; h <= 12; h++) {
    const ps = byHouse[h];
    for (const [a, b, en, hiTxt] of LK_MASNUI_PAIRS) {
      if (ps.includes(a) && ps.includes(b)) {
        masnui.push({ house: h, planets: [a, b], name: hi ? hiTxt : en });
      }
    }
  }
  const sleeping = Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => byHouse[h].length === 0);
  const awakened = Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => byHouse[h].length > 0 || aspectedBy[h].length > 0);
  const trulyAsleep = Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => byHouse[h].length === 0 && aspectedBy[h].length === 0);

  const mal10 = byHouse[10].filter((p) => p === "Saturn" || p === "Rahu" || p === "Ketu").length;
  const benDharma = [1, 2, 4, 5, 9, 12].flatMap((h) => byHouse[h]).filter((p) => p === "Jupiter" || p === "Sun" || p === "Moon").length;
  let teva_type = {
    code: "samanya",
    label: hi ? "सामान्य / संतुलित टेवा (फल वार्षिक वर्षफल और भाव जागरण पर निर्भर)" : "Balanced Teva (results depend on annual Varshphal and house awakening)",
  };
  if (norm.Saturn === 10 && (byHouse[4].length > 0 || mal10 >= 2)) {
    teva_type = {
      code: "andha",
      label: hi ? "अंधा टेवा योग (दसवें भाव में शनि/पाप ग्रह का प्रभाव — धैर्य और नियमित उपाय लाभकारी)" : "Andha Teva pattern (10th-house Saturn/malefic focus — prudence and steady remedies advised)",
    };
  } else if (benDharma >= 2 && [1, 2, 4, 5, 9, 11, 12].includes(norm.Jupiter)) {
    teva_type = {
      code: "dharmi",
      label: hi ? "धर्मी टेवा (गुरु व शुभ ग्रहों की स्थिति से नैतिक बल और समयोचित रक्षा)" : "Dharmi Teva (Jupiter & benefics support moral resilience and timely protection)",
    };
  }
  return { rows, masnui, sleeping_houses: sleeping, awakened_houses: awakened, truly_asleep_houses: trulyAsleep, teva_type };
}

export function RinBlock({ rin, rules }: { rin: any[]; rules?: any[] }) {
  const { t, T } = useI18n();
  return (<>
    <h2>{t("rin")}</h2>
    {rin?.length ? rin.map((x, i) => (
      <div key={i} className="finding challenging"><h4>{x.name}</h4>
        <p><b>{t("rin_trigger")}:</b> {x.trigger.map(T).join(", ")} → {t("house")} {x.houses.join("/")}</p>
        <p><b>{t("rin_sign")}:</b> {x.sign}</p><p><b>{t("family_upay")}:</b> {x.upay}</p><div className="src">{x.source}</div></div>))
      : <p className="note">{t("no_rin")}</p>}
    {rules?.length ? <><h3>{t("upay_rules")}</h3><ul>{rules.map((r, i) => <li key={i}>{r.text} <span className="note">({r.source})</span></li>)}</ul></> : null}
  </>);
}

const TEVA_FALLBACK_TEXT: Record<string, [string, string]> = {
  lk_teva: ["Teva Sheet", "टेवा तालिका"],
  lk_worksheet: ["Interactive Worksheet", "ग्रह-भाव अभ्यास"],
  lk_teva_type: ["Teva Pattern", "टेवा प्रकार"],
  lk_pakka_ghar: ["Pakka Ghar", "पक्का घर"],
  lk_dignity: ["Status", "ग्रह स्थिति"],
  lk_lord_rel: ["House Lord", "भावेश संबंध"],
  lk_drishti_out: ["Aspects (Drishti)", "दृष्टि (किस पर)"],
  lk_drishti_in: ["Aspected By", "दृष्टि (किस से)"],
  lk_masnui: ["Masnui Grah (Compound Yogas)", "मस्नुई ग्रह (संयुक्त योग)"],
  lk_awakened_houses: ["Awakened houses (occupied / aspected)", "जाग्रत भाव (स्थित / दृष्ट)"],
  lk_truly_asleep: ["Un-aspected empty houses", "पूर्णतः सुप्त भाव (रिक्त व अदृष्ट)"],
  lk_ws_note: ["Move any planet to another Lal Kitab house (1–12) to inspect Drishti, Masnui Grah, Pitri Rin and Upay live.", "किसी भी ग्रह का लाल किताब भाव (1–12) बदलकर मस्नुई योग, दृष्टि, पितृ ऋण और उपाय तुरंत जाँचें।"],
  lk_ws_reset: ["Reset to Natal Chart", "मूल कुंडली पर पुनः सेट करें"],
  lk_ws_planet: ["Planet", "ग्रह"],
  lk_ws_house: ["House", "भाव"],
  lk_rel_own: ["Own", "स्वगृही"],
  lk_rel_friend: ["Friend", "मित्र"],
  lk_rel_enemy: ["Enemy", "शत्रु"],
  lk_rel_neutral: ["Neutral", "सम"],
  lk_dig_exalted: ["Exalted", "उच्च"],
  lk_dig_debilitated: ["Debilitated", "नीच"],
  lk_dig_pakka_ghar: ["Pakka Ghar", "पक्का घर"],
  lk_dig_own: ["Own", "स्व"],
  lk_dig_normal: ["Regular", "सामान्य"],
};

export function LkTevaSheet({ teva, houses, hideChart = false }: { teva: any; houses: Record<string, number>; hideChart?: boolean }) {
  const { t, T, lang } = useI18n();
  const effTeva = teva || buildClientTeva(houses, lang);
  if (!effTeva) return null;
  const hi = lang === "hi";
  const lbl = (k: string) => {
    const v = t(k);
    if (v !== k) return v;
    const fb = TEVA_FALLBACK_TEXT[k];
    return fb ? (hi ? fb[1] : fb[0]) : k;
  };
  return (
    <div style={{ marginTop: 10 }}>
      <div className={`finding ${effTeva.teva_type?.code === "andha" ? "challenging" : effTeva.teva_type?.code === "dharmi" ? "benefic" : ""}`} style={{ marginBottom: 14 }}>
        <h4 style={{ marginBottom: 4 }}>{lbl("lk_teva_type")}</h4>
        <p style={{ margin: 0 }}>{effTeva.teva_type?.label}</p>
      </div>

      {!hideChart && (
        <div className="charts" style={{ maxWidth: 420, margin: "0 auto 14px", gridTemplateColumns: "1fr" }}>
          <div className="chartbox">
            <div className="cap">{lbl("lk_teva")}</div>
            <div style={{ maxWidth: 360, margin: "0 auto" }}><LkChart houses={houses} /></div>
          </div>
        </div>
      )}

      <div className="summary" style={{ marginBottom: 14 }}>
        <div className="stat"><span>{t("empty_houses")}</span><b>{effTeva.sleeping_houses?.length ? effTeva.sleeping_houses.join(", ") : "—"}</b></div>
        <div className="stat"><span>{lbl("lk_awakened_houses")}</span><b>{effTeva.awakened_houses?.length ? effTeva.awakened_houses.join(", ") : "—"}</b></div>
        <div className="stat"><span>{lbl("lk_truly_asleep")}</span><b>{effTeva.truly_asleep_houses?.length ? effTeva.truly_asleep_houses.join(", ") : "—"}</b></div>
      </div>

      <div style={{ overflow: "auto" }}>
        <table>
          <tbody>
            <tr>
              <th>{lbl("lk_ws_planet")}</th>
              <th>{lbl("lk_ws_house")}</th>
              <th>{lbl("lk_pakka_ghar")}</th>
              <th>{lbl("lk_dignity")}</th>
              <th>{lbl("lk_lord_rel")}</th>
              <th>{lbl("lk_drishti_out")}</th>
              <th>{lbl("lk_drishti_in")}</th>
            </tr>
            {effTeva.rows.map((row: any) => (
              <tr key={row.planet}>
                <td><b>{T(row.planet)}</b></td>
                <td><b>{row.house}</b></td>
                <td>{row.pakka_ghar?.join(", ") || "—"}{row.in_pakka_ghar ? " ✓" : ""}</td>
                <td><span className={`chip ${TEVA_CHIP[row.dignity] || "gray"}`}>{lbl(`lk_dig_${row.dignity}`)}</span></td>
                <td>{T(row.rashi_lord)} <span className={`chip ${TEVA_CHIP[row.lord_relation] || "gray"}`}>{lbl(`lk_rel_${row.lord_relation}`)}</span></td>
                <td className="note">
                  {t("house")} {row.drishti_houses.join(", ")}
                  {row.drishti_planets?.length ? ` → ${row.drishti_planets.map(T).join(", ")}` : ""}
                </td>
                <td className="note">{row.received_from?.length ? row.received_from.map(T).join(", ") : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {effTeva.masnui?.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <h3>{lbl("lk_masnui")}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
            {effTeva.masnui.map((m: any, idx: number) => (
              <div key={idx} className="finding mixed" style={{ margin: 0 }}>
                <h4 style={{ marginBottom: 4 }}>{t("house")} {m.house}: {m.planets.map(T).join(" + ")}</h4>
                <p style={{ margin: 0 }}>{m.name}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function LkWorksheet({ initialHouses, initialReport, books }: { initialHouses: Record<string, number>; initialReport: any; books: any }) {
  const { t, T, lang } = useI18n();
  const hi = lang === "hi";
  const lbl = (k: string) => {
    const v = t(k);
    if (v !== k) return v;
    const fb = TEVA_FALLBACK_TEXT[k];
    return fb ? (hi ? fb[1] : fb[0]) : k;
  };
  const [wsHouses, setWsHouses] = useState<Record<string, number>>(() => ({ ...initialHouses }));
  const [wsData, setWsData] = useState<any>(initialReport);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const baseKey = JSON.stringify(initialHouses) + "|" + lang;

  useEffect(() => {
    setWsHouses({ ...initialHouses });
    setWsData(initialReport);
    setErr("");
  }, [baseKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const recalc = (nextHouses: Record<string, number>) => {
    setWsHouses(nextHouses);
    setBusy(true);
    setErr("");
    api("/report/lal-kitab/worksheet", { houses: nextHouses, lang })
      .then((res) => setWsData(res))
      .catch((e) => {
        setWsData({ teva: buildClientTeva(nextHouses, lang), planets: [], rin: initialReport?.rin, rules: initialReport?.rules });
        setErr(hi ? "लाइव उपाय के लिए बैकएंड रीस्टार्ट आवश्यक है; नीचे टेवा विश्लेषण तुरंत अपडेट किया गया है।" : `Backend worksheet endpoint unavailable (${e.message}); showing live client-side Teva calculation.`);
      })
      .finally(() => setBusy(false));
  };

  return (
    <div style={{ marginTop: 10 }}>
      <p className="note">{lbl("lk_ws_note")}</p>
      <div className="charts" style={{ maxWidth: 920, margin: "0 auto 14px", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", alignItems: "start" }}>
        <div className="chartbox">
          <div className="cap">{lbl("lk_worksheet")} {busy ? "…" : ""}</div>
          <div style={{ maxWidth: 360, margin: "0 auto" }}><LkChart houses={wsHouses} /></div>
        </div>
        <div className="card" style={{ padding: "12px 14px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(125px, 1fr))", gap: 8 }}>
            {Object.keys(wsHouses).map((p) => (
              <div key={p}>
                <label style={{ fontSize: 12, fontWeight: 600 }}>{T(p)}</label>
                <select
                  value={wsHouses[p]}
                  onChange={(e) => recalc({ ...wsHouses, [p]: Number(e.target.value) })}
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                    <option key={h} value={h}>{t("house")} {h}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="noprint" style={{ marginTop: 10 }}>
            <button
              className="ghost"
              onClick={() => {
                setWsHouses({ ...initialHouses });
                setWsData(initialReport);
                setErr("");
              }}
            >
              {lbl("lk_ws_reset")}
            </button>
          </div>
        </div>
      </div>

      {err && <p className="note" style={{ color: "var(--bad)" }}>{err}</p>}
      <LkTevaSheet teva={wsData?.teva} houses={wsHouses} hideChart />
      {wsData?.planets?.length > 0 && (
        <>
          <h3 style={{ marginTop: 18 }}>{t("rep_lk")}</h3>
          <LkRows list={wsData.planets} annual={false} books={books} />
        </>
      )}
      {wsData?.rin && <RinBlock rin={wsData.rin} rules={wsData.rules} />}
    </div>
  );
}

export function VarshphalView({ r, books }: { r: any; books: any }) {
  const { t, T, lang } = useI18n();
  const labels = useLabels();
  const [varshTab, setVarshTab] = useState<"all" | "tajika" | "tp" | "lk">("all");
  const [muddaOpen, setMuddaOpen] = useState<string | null>(null);
  const [sahamFilter, setSahamFilter] = useState<"all" | "active">("all");
  const [chartStyle, setChartStyle] = useState<"north" | "south">("north");

  const tp = r.tithi_pravesha;
  const tc = tp.chart;
  const tj = r.tajika;
  const d1 = Object.fromEntries(Object.entries<any>(tc.planets).map(([p, v]) => [p, v.sign_index - 1]));
  const tjD1 = tj ? Object.fromEntries(Object.entries<any>(tj.chart.planets).map(([p, v]) => [p, v.sign_index - 1])) : {};
  const tjRetro = tj
    ? Object.fromEntries(Object.entries<any>(tj.chart.planets).map(([p, v]) => [p, v.retrograde && !["Rahu", "Ketu"].includes(p)]))
    : {};
  const pbByP: Record<string, any> = tj ? Object.fromEntries(tj.panchavargiya_bala.map((x: any) => [x.planet, x])) : {};
  const hbByP: Record<string, any> = tj ? Object.fromEntries(tj.harsha_bala.map((x: any) => [x.planet, x])) : {};
  const show = (k: "tajika" | "tp" | "lk") => varshTab === "all" || varshTab === k;
  const hi = lang === "hi";
  const lbl = (k: string, en: string, hiText: string) => {
    const v = t(k);
    return v === k ? (hi ? hiText : en) : v;
  };
  const fmtList = (arr: any[]) => (arr && arr.length ? arr.join(", ") : "—");
  const activeMasa = tj?.masapravesha?.find((m: any) => m.active);
  const visibleSahams = tj
    ? (sahamFilter === "active" ? tj.sahams.filter((s: any) => s.fructifies) : tj.sahams)
    : [];

  return (
    <>
      <div className="subtabs noprint" style={{ marginBottom: 14 }}>
        {([
          ["all", hi ? "सभी (संपूर्ण वर्षफल)" : "All Sections"],
          ...(tj ? [["tajika", lbl("tajika_varsha", "Tajika Varsha (Solar Return)", "ताजिक वर्षफल (सूर्य प्रवेश)")] as const] : []),
          ["tp", lbl("tp", "Tithi Pravesha (year chart)", "तिथि प्रवेश (वर्ष कुंडली)")],
          ["lk", lbl("lk_annual", "Lal Kitab Varshphal", "लाल किताब वर्षफल")],
        ] as const).map(([k, text]) => (
          <button key={k} className={varshTab === k ? "on" : ""} onClick={() => setVarshTab(k as any)}>
            {text}
          </button>
        ))}
      </div>

      {tj && show("tajika") && (
        <>
          <h3>{lbl("tajika_varsha", "Tajika Varsha (Solar Return)", "ताजिक वर्षफल (सूर्य प्रवेश)")} — {tj.year}</h3>

          <div className="finding benefic" style={{ marginBottom: 14 }}>
            <p style={{ margin: 0 }}><b>{hi ? "वार्षिक सारांश:" : "Annual Overview:"}</b> {hi ? tj.overview_hi : tj.overview}</p>
            <p className="note" style={{ margin: "4px 0 0" }}>
              {hi ? "वर्षेश चयन आधार:" : "Varshash Selection Basis:"} {hi ? tj.varshash.selection_basis_hi : tj.varshash.selection_basis}
            </p>
          </div>

          <div className="summary">
            <div className="stat">
              <span>{t("start")} → {t("valid_until")}</span>
              <b>{tj.moment.replace("T", " ")} → {tj.valid_until.replace("T", " ")}</b>
              <span>
                {tj.daytime ? (hi ? "दिवा प्रवेश" : "Daytime Return") : (hi ? "रात्रि प्रवेश" : "Nighttime Return")} · {t("vara_lord")}: {T(tj.vara_lord)} · {t("hora_lord")}: {T(tj.hora_lord)}
              </span>
            </div>
            <div className="stat">
              <span>{lbl("tajika_varshash", "Varshash (Year Lord)", "वर्षेश (वर्ष स्वामी)")}</span>
              <b>{T(tj.varshash.planet)} ({T(tj.varshash.sign)})</b>
              <span>
                {hi ? tj.varshash.role_hi : tj.varshash.role} · {t("house")} {tj.varshash.house} ({T(tj.varshash.dignity)}) · {tj.varshash.panchavargiya_bala}/20
              </span>
            </div>
            <div className="stat">
              <span>{lbl("tajika_muntha", "Muntha", "मुंथा")} ({T(tj.muntha.natal_lagna)} + {tj.completed_years}y)</span>
              <b>{T(tj.muntha.sign)} ({t("house")} {tj.muntha.house})</b>
              <span>
                {t("lord")}: {T(tj.muntha.lord)} ({t("house")} {tj.muntha.lord_house}, {T(tj.muntha.lord_dignity)})
              </span>
            </div>
            <div className="stat">
              <span>{lbl("tajika_mudda_dasha", "Mudda Dasha", "मुद्दा दशा")}</span>
              <b>{tj.mudda_dasha.current?.length ? tj.mudda_dasha.current.map(T).join(" / ") : T(tj.mudda_dasha.starting_lord)}</b>
              <span>
                {lbl("tajika_patyayini_dasha", "Patyayini", "पत्यायिनी")}:{" "}
                {tj.patyayini_dasha.current ? (tj.patyayini_dasha.current === "Lagna" ? t("lagna") : T(tj.patyayini_dasha.current)) : "—"}
                {activeMasa ? ` · ${hi ? "मास" : "Masa"} #${activeMasa.month}` : ""}
              </span>
            </div>
          </div>

          <div className={`finding ${tj.muntha.nature === "favorable" ? "benefic" : "mixed"}`}>
            <h4>
              {lbl("tajika_muntha", "Muntha", "मुंथा")}: {T(tj.muntha.sign)} ({t("house")} {tj.muntha.house}){" "}
              <span className={`chip ${tj.muntha.nature === "favorable" ? "good" : "mixed"}`}>
                {tj.muntha.lord_aspects_muntha ? (hi ? "मुंथेश दृष्टि युक्त" : "Aspected by Muntha Lord") : (hi ? "मुंथेश दृष्टि रहित" : "Unaspected by Muntha Lord")}
              </span>
            </h4>
            <p>{hi ? tj.muntha.note_hi : tj.muntha.note}</p>
          </div>

          <div className="noprint" style={{ marginBottom: 8 }}>
            <span className="note">{t("chart_style")}</span>
            <button className="ghost" onClick={() => setChartStyle("north")}>{chartStyle === "north" ? <b>{t("north")}</b> : t("north")}</button>
            <button className="ghost" onClick={() => setChartStyle("south")}>{chartStyle === "south" ? <b>{t("south")}</b> : t("south")}</button>
          </div>

          <div className="mini" style={{ marginBottom: 16 }}>
            <div className="chartbox">
              <div className="cap">
                {lbl("tajika_solar_chart", "Solar Return Chart (Tajika)", "ताजिक वर्ष कुंडली (सूर्य प्रवेश)")} — {T(tj.chart.lagna.sign)} {tj.chart.lagna.degree_in_sign}
              </div>
              <Kundli style={chartStyle} lagna={tj.chart.lagna.sign_index - 1} bySign={labels(tjD1, tjRetro)} />
              <div className="note" style={{ marginTop: 4 }}>
                {lbl("tajika_muntha", "Muntha", "मुंथा")}: <b>{T(tj.muntha.sign)}</b> ({t("house")} {tj.muntha.house}) · {hi ? "अयनांश" : t("ayanamsa")}: {tj.chart.ayanamsa.dms}
              </div>
            </div>
            <div className="chartbox">
              <div className="cap">{lbl("lk_annual", "Varshphal chart", "वर्षफल कुंडली")} ({t("year")} {r.age})</div>
              <LkChart houses={r.lal_kitab.varshphal.annual_houses} />
            </div>
          </div>

          <h4>{hi ? "ताजिक वर्ष कुंडली ग्रह स्पष्ट" : "Solar Return Planetary Positions"}</h4>
          <div style={{ overflow: "auto", marginBottom: 14 }}>
            <table>
              <tbody>
                <tr>
                  <th>{t("graha")}</th>
                  <th>{t("sign")} &amp; {t("degree")}</th>
                  <th>{hi ? "देशांतर" : "Longitude"}</th>
                  <th>{t("nakshatra")}</th>
                  <th>{t("house")}</th>
                  <th>{t("dignity")}</th>
                  <th>{hi ? "गति (°/दिन)" : "Speed (°/d)"}</th>
                  <th>{hi ? "पंचवर्गीय" : "PB (/20)"}</th>
                  <th>{hi ? "हर्ष बल" : "Harsha (/20)"}</th>
                </tr>
                {Object.entries<any>(tj.chart.planets).map(([p, v]) => (
                  <tr key={p} className={p === tj.varshash.planet ? "cur" : ""}>
                    <td>
                      <b>{T(p)}</b>
                      {tjRetro[p] && <span className="chip gray"> R</span>}
                      {p === tj.varshash.planet && <span className="chip"> {lbl("tajika_varshash", "Varshash", "वर्षेश")}</span>}
                    </td>
                    <td>{T(v.sign)} {v.degree_in_sign}</td>
                    <td>{v.longitude?.toFixed(2)}°</td>
                    <td>{T(v.nakshatra.name)} ({v.nakshatra.pada})</td>
                    <td><b>{v.house}</b></td>
                    <td>{v.dignity === "n/a" ? "—" : <span className={`chip ${DIG_CHIP[v.dignity] || "gray"}`}>{T(v.dignity)}</span>}</td>
                    <td>{v.speed !== undefined ? v.speed : "—"}</td>
                    <td><b>{pbByP[p] ? pbByP[p].total : "—"}</b></td>
                    <td><b>{hbByP[p] ? hbByP[p].total : "—"}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {tj.chart.placements && (
            <Fold summary={`${t("planets_explained")} (${lbl("tajika_varsha", "Tajika Varsha", "ताजिक")})`}>
              {tj.chart.placements.map((pl: any) => <PlacementCard key={pl.planet} pl={pl} compact />)}
            </Fold>
          )}

          <h4>{lbl("tajika_pancha_adhikari", "Pancha-Adhikari (5 Office Bearers)", "पंचाधिकारी (5 वर्ष स्वामी)")}</h4>
          <div style={{ overflow: "auto", marginBottom: 14 }}>
            <table>
              <tbody>
                <tr>
                  <th>{hi ? "पद" : "Role"}</th>
                  <th>{t("graha")}</th>
                  <th>{t("house")} &amp; {t("dignity")}</th>
                  <th>{lbl("tajika_panchavargiya", "Panchavargiya Bala", "पंचवर्गीय बल")}</th>
                  <th>{lbl("tajika_harsha_bala", "Harsha Bala", "हर्ष बल")}</th>
                  <th>{hi ? "वर्ष लग्न दृष्टि" : "Aspects Varsha Lagna"}</th>
                  <th></th>
                </tr>
                {tj.pancha_adhikari.map((ob: any, idx: number) => (
                  <tr key={idx} className={ob.planet === tj.varshash.planet ? "cur" : ""}>
                    <td><b>{hi ? ob.role_hi : ob.role}</b></td>
                    <td><b>{T(ob.planet)}</b></td>
                    <td>{t("house")} {ob.house} ({T(ob.dignity)})</td>
                    <td><b>{ob.panchavargiya_bala}</b> / 20</td>
                    <td>{ob.harsha_bala} / 20</td>
                    <td>{ob.aspects_varsha_lagna ? <span className="chip good">{hi ? "हाँ" : "Yes"}</span> : "—"}</td>
                    <td>{ob.planet === tj.varshash.planet ? <span className="chip">{lbl("tajika_varshash", "Varshash", "वर्षेश")}</span> : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Fold open summary={`${lbl("tajika_panchavargiya", "Panchavargiya Bala (0–20)", "पंचवर्गीय बल (0–20)")} & ${lbl("tajika_harsha_bala", "Harsha Bala (0–20)", "हर्ष बल (0–20)")}`}>
            <div className="grid2">
              <div style={{ overflow: "auto" }}>
                <h4>{lbl("tajika_panchavargiya", "Panchavargiya Bala (0–20)", "पंचवर्गीय बल (0–20)")}</h4>
                <table>
                  <tbody>
                    <tr>
                      <th>{t("graha")}</th>
                      <th>{hi ? "क्षेत्र (/30)" : "Kshetra (/30)"}</th>
                      <th>{hi ? "उच्च (/20)" : "Uchcha (/20)"}</th>
                      <th>{hi ? "हद्दा (/15)" : "Hadda (/15)"}</th>
                      <th>D3 (/10)</th>
                      <th>D9 (/5)</th>
                      <th>{hi ? "योग (/80)" : "Raw (/80)"}</th>
                      <th><b>{hi ? "विश्वपल (/20)" : "Score (/20)"}</b></th>
                    </tr>
                    {tj.panchavargiya_bala.map((pb: any) => (
                      <tr key={pb.planet} className={pb.planet === tj.varshash.planet ? "cur" : ""}>
                        <td><b>{T(pb.planet)}</b></td>
                        <td>{pb.kshetra}</td>
                        <td>{pb.uchcha}</td>
                        <td>{pb.hadda}</td>
                        <td>{pb.drekkana}</td>
                        <td>{pb.navamsha}</td>
                        <td className="note">{pb.raw_total}</td>
                        <td>
                          <b>{pb.total}</b>{" "}
                          <span className={`chip ${pb.grade === "strong" ? "good" : pb.grade === "weak" ? "bad" : "mixed"}`}>{pb.grade}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ overflow: "auto" }}>
                <h4>{lbl("tajika_harsha_bala", "Harsha Bala (0–20)", "हर्ष बल (0–20)")}</h4>
                <table>
                  <tbody>
                    <tr>
                      <th>{t("graha")}</th>
                      <th>{hi ? "स्थान (/5)" : "Sthana (/5)"}</th>
                      <th>{hi ? "स्व/उच्च (/5)" : "Own/Exalt (/5)"}</th>
                      <th>{hi ? "स्त्री-पुरुष (/5)" : "Gender (/5)"}</th>
                      <th>{hi ? "दिन-रात्रि (/5)" : "Day/Night (/5)"}</th>
                      <th><b>{hi ? "कुल (/20)" : "Total (/20)"}</b></th>
                    </tr>
                    {tj.harsha_bala.map((hb: any) => (
                      <tr key={hb.planet}>
                        <td><b>{T(hb.planet)}</b></td>
                        <td>{hb.sthana}</td>
                        <td>{hb.uchcha_own}</td>
                        <td>{hb.gender_sign}</td>
                        <td>{hb.dina_ratri}</td>
                        <td><b>{hb.total}</b> / 20</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Fold>

          <Fold open summary={`${lbl("tajika_mudda_dasha", "Mudda Dasha (Vimshottari)", "मुद्दा दशा (विंशोत्तरी)")} & ${lbl("tajika_patyayini_dasha", "Patyayini Dasha", "पत्यायिनी दशा")}`}>
            <p className="note" style={{ marginTop: 0 }}>
              {hi ? "प्रारंभिक मुद्दा स्वामी:" : "Starting Mudda Lord:"} <b>{T(tj.mudda_dasha.starting_lord)}</b> ·{" "}
              {hi ? "सौर वर्ष अवधि:" : "Solar Year Length:"} <b>{tj.mudda_dasha.year_days} {hi ? "दिन" : "days"}</b>{" "}
              {hi ? "(महादशा पर क्लिक करके अंतरदशा देखें)" : "(click any Mahadasha row to expand Antardashas)"}
            </p>
            <div className="grid2">
              <div style={{ overflow: "auto" }}>
                <h4>{lbl("tajika_mudda_dasha", "Mudda Dasha (Vimshottari)", "मुद्दा दशा (विंशोत्तरी)")}</h4>
                <table>
                  <tbody>
                    <tr>
                      <th>{t("lord")}</th>
                      <th>{t("house")}</th>
                      <th>{hi ? "बल" : "Strength"}</th>
                      <th>{hi ? "दिन" : "Days"}</th>
                      <th>{t("start")}</th>
                      <th>{t("valid_until")}</th>
                    </tr>
                    {tj.mudda_dasha.periods.map((md: any) => (
                      <Fragment key={md.lord}>
                        <tr className={`dasha-row ${md.active ? "cur" : ""}`} onClick={() => setMuddaOpen(muddaOpen === md.lord ? null : md.lord)}>
                          <td><b>{T(md.lord)}</b> {muddaOpen === md.lord ? "▾" : "▸"}</td>
                          <td>H{md.house ?? "—"} <span className="note">({fmtList(md.owned_houses)})</span></td>
                          <td>{md.strength ?? "—"}</td>
                          <td>{md.days}</td>
                          <td>{md.start.replace("T", " ")}</td>
                          <td>{md.end.replace("T", " ")}</td>
                        </tr>
                        {muddaOpen === md.lord && md.sub.map((ad: any) => (
                          <tr key={`${md.lord}-${ad.lord}`} className={`lvl2 ${ad.active ? "cur" : ""}`}>
                            <td colSpan={3}>{T(md.lord)} / {T(ad.lord)}</td>
                            <td>{ad.days}</td>
                            <td>{ad.start.replace("T", " ")}</td>
                            <td>{ad.end.replace("T", " ")}</td>
                          </tr>
                        ))}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              <div style={{ overflow: "auto" }}>
                <h4>{lbl("tajika_patyayini_dasha", "Patyayini Dasha", "पत्यायिनी दशा")}</h4>
                <table>
                  <tbody>
                    <tr>
                      <th>{t("lord")}</th>
                      <th>{t("degree")}</th>
                      <th>{hi ? "अंतर°" : "Span°"}</th>
                      <th>{t("house")}</th>
                      <th>{hi ? "दिन" : "Days"}</th>
                      <th>{t("start")}</th>
                      <th>{t("valid_until")}</th>
                    </tr>
                    {tj.patyayini_dasha.periods.map((pd: any) => (
                      <tr key={pd.lord} className={pd.active ? "cur" : ""}>
                        <td><b>{pd.lord === "Lagna" ? t("lagna") : T(pd.lord)}</b></td>
                        <td>{pd.degree_in_sign}°</td>
                        <td className="note">{pd.span_deg}°</td>
                        <td>{pd.house ? `H${pd.house}` : "—"}</td>
                        <td>{pd.days}</td>
                        <td>{pd.start.replace("T", " ")}</td>
                        <td>{pd.end.replace("T", " ")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </Fold>

          <h4>{lbl("tajika_yogas", "Tajika Yogas", "ताजिक योग")} ({tj.tajika_yogas.length})</h4>
          {tj.tajika_yogas.length === 0 ? (
            <p className="note">—</p>
          ) : (
            <div style={{ marginBottom: 14 }}>
              {tj.tajika_yogas.map((y: any, i: number) => (
                <div key={i} className={`finding ${y.nature === "favorable" ? "benefic" : y.nature}`}>
                  <h4>
                    {hi ? y.name_hi : y.name}{" "}
                    <span className={`chip ${y.nature === "favorable" ? "good" : y.nature === "challenging" ? "bad" : "mixed"}`}>
                      {y.planets.map(T).join(" · ")}{y.aspect ? ` · ${y.aspect}` : ""}
                    </span>
                  </h4>
                  <p>{hi ? y.description_hi : y.description}</p>
                </div>
              ))}
            </div>
          )}

          <Fold summary={`${lbl("tajika_aspects", "Tajika Aspects (Deepthaamsha)", "ताजिक दृष्टि (दीप्तांश)")} (${tj.tajika_aspects.length})`}>
            <div style={{ overflow: "auto" }}>
              <table>
                <tbody>
                  <tr>
                    <th>{hi ? "तीव्र ग्रह" : "Fast"}</th>
                    <th>{hi ? "मंद ग्रह" : "Slow"}</th>
                    <th>{hi ? "दृष्टि" : "Aspect"}</th>
                    <th>{hi ? "दीप्तांश अंतर" : "Orb"}</th>
                    <th>{hi ? "अधिकतम सीमा" : "Max Orb"}</th>
                    <th>{hi ? "गति / योग" : "Motion"}</th>
                  </tr>
                  {tj.tajika_aspects.map((a: any, i: number) => (
                    <tr key={i}>
                      <td><b>{T(a.fast)}</b></td>
                      <td><b>{T(a.slow)}</b></td>
                      <td><span className={`chip ${a.nature === "favorable" ? "good" : "bad"}`}>{a.aspect} ({a.angle}°)</span></td>
                      <td>{a.orb_dms}</td>
                      <td className="note">{a.max_orb}°</td>
                      <td>{a.applying ? (hi ? "इत्थशाल (Applying)" : "Applying (Ithasala)") : (hi ? "ईसराफ (Separating)" : "Separating (Ishrafa)")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Fold>

          <Fold open summary={`${lbl("tajika_sahams", "Sahams (Annual Points)", "सहम तालिका (वार्षिक बिंदु)")} (${tj.sahams.length})`}>
            <div className="noprint subtabs" style={{ marginBottom: 10 }}>
              <button className={sahamFilter === "all" ? "on" : ""} onClick={() => setSahamFilter("all")}>
                {hi ? `सभी सहम (${tj.sahams.length})` : `All Sahams (${tj.sahams.length})`}
              </button>
              <button className={sahamFilter === "active" ? "on" : ""} onClick={() => setSahamFilter("active")}>
                {hi ? `फलदायी / सक्रिय (${tj.sahams.filter((s: any) => s.fructifies).length})` : `Active / Fructifying (${tj.sahams.filter((s: any) => s.fructifies).length})`}
              </button>
            </div>
            <div style={{ overflow: "auto" }}>
              <table>
                <tbody>
                  <tr>
                    <th>{hi ? "सहम" : "Saham"}</th>
                    <th>{hi ? "सूत्र" : "Formula"}</th>
                    <th>{t("sign")} &amp; {t("degree")}</th>
                    <th>{t("nakshatra")}</th>
                    <th>{t("house")}</th>
                    <th>{t("lord")}</th>
                    <th>{hi ? "स्वामी दृष्टि" : "Lord Aspect"}</th>
                    <th>{t("meaning")}</th>
                  </tr>
                  {visibleSahams.map((s: any) => (
                    <tr key={s.key} className={s.lord_aspects_saham ? "cur" : ""}>
                      <td><b>{hi ? s.name_hi : s.name}</b></td>
                      <td className="note">{s.formula}</td>
                      <td>{T(s.sign)} {s.degree}</td>
                      <td>{s.nakshatra ? `${T(s.nakshatra)} (${s.pada})` : "—"}</td>
                      <td><b>{s.house}</b></td>
                      <td>{T(s.saham_lord)} (H{s.lord_house}, {T(s.lord_dignity)})</td>
                      <td>{s.lord_aspects_saham ? <span className="chip good">{s.aspect}</span> : "—"}</td>
                      <td className="note">{hi ? s.meaning_hi : s.meaning}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Fold>

          <Fold open summary={`${lbl("tajika_tripataki", "Tri-Pataki Chakra", "त्रि-पताकी चक्र")} & ${lbl("tajika_masapravesha", "Masapravesha (12 Monthly Returns)", "मास प्रवेश (12 मासिक सूर्य प्रवेश)")}`}>
            <div className="finding" style={{ marginBottom: 12 }}>
              <h4>{lbl("tajika_tripataki", "Tri-Pataki Chakra", "त्रि-पताकी चक्र")} — {hi ? "चंद्र पताका" : "Moon Banner"} #{tj.tri_pataki.moon_banner}</h4>
              <p style={{ margin: "4px 0 8px" }}>{hi ? tj.tri_pataki.vedha_note_hi : tj.tri_pataki.vedha_note}</p>
              <div className="row3">
                {[1, 2, 3].map((slot) => (
                  <div key={slot} className="stat" style={slot === tj.tri_pataki.moon_banner ? { borderColor: "var(--accent)", background: "var(--accent-soft)" } : undefined}>
                    <span>
                      {hi ? `पताका #${slot}` : `Banner #${slot}`}
                      {slot === tj.tri_pataki.moon_banner ? ` (${T("Moon")})` : ""}
                    </span>
                    <div style={{ marginTop: 4 }}>
                      {(tj.tri_pataki.banners[slot] || []).length > 0
                        ? tj.tri_pataki.banners[slot].map((item: any) => (
                            <span key={item.planet} className={`chip ${item.malefic ? "bad" : "good"}`}>
                              {T(item.planet)} (H{item.house})
                            </span>
                          ))
                        : <span className="note">—</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <h4>{lbl("tajika_masapravesha", "Masapravesha (12 Monthly Returns)", "मास प्रवेश (12 मासिक सूर्य प्रवेश)")}</h4>
            <div style={{ overflow: "auto" }}>
              <table>
                <tbody>
                  <tr>
                    <th>{hi ? "मास" : "Month"}</th>
                    <th>{t("start")}</th>
                    <th>{t("lagna")}</th>
                    <th>{t("moon_sign")} ({t("house")})</th>
                    <th>{lbl("tajika_muntha", "Muntha", "मुंथा")}</th>
                    <th>{t("vara_lord")}</th>
                    <th>{t("hora_lord")}</th>
                  </tr>
                  {tj.masapravesha.map((m: any) => (
                    <tr key={m.month} className={m.active ? "cur" : ""}>
                      <td><b>{m.month}</b>{m.active && <span className="chip"> {hi ? "वर्तमान" : "Now"}</span>}</td>
                      <td>{m.moment.replace("T", " ")}</td>
                      <td>{T(m.lagna)} {m.lagna_degree}</td>
                      <td>{T(m.moon_sign)}{m.moon_house ? ` (H${m.moon_house})` : ""}</td>
                      <td>{m.muntha_sign ? T(m.muntha_sign) : "—"}</td>
                      <td>{T(m.vara_lord)}</td>
                      <td>{m.hora_lord ? T(m.hora_lord) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Fold>
        </>
      )}

      {show("tp") && (
        <>
          <h3>{t("tp")}</h3>
          <div className="summary">
            <div className="stat"><span>{t("start")}</span><b>{tp.moment.replace("T", " ")}</b></div>
            <div className="stat"><span>{t("valid_until")}</span><b>{tp.valid_until.replace("T", " ")}</b></div>
            <div className="stat"><span>{t("vara_lord")}</span><b>{T(tp.vara_lord)}</b></div>
            <div className="stat"><span>{t("hora_lord")}</span><b>{T(tp.hora_lord)}</b></div>
            <div className="stat"><span>{t("lagna")}</span><b>{T(tc.lagna.sign)}</b></div>
          </div>
          <div className="mini">
            <div className="chartbox"><div className="cap">{t("tp")}</div><Kundli style={chartStyle} lagna={tc.lagna.sign_index - 1} bySign={labels(d1)} /></div>
            <div className="chartbox"><div className="cap">{t("lk_annual")} ({t("year")} {r.age})</div><LkChart houses={r.lal_kitab.varshphal.annual_houses} /></div>
          </div>
          <table>
            <tbody>
              <tr><th>{t("graha")}</th><th>{t("house")} (TP)</th><th>{t("bhav")}</th><th>{t("sign")}</th><th>{t("dignity")}</th><th>{t("meaning")}</th></tr>
              {Object.entries<any>(tc.planets).map(([p, v]) => (
                <tr key={p}>
                  <td><b>{T(p)}</b></td><td>{v.house}</td><td>{r.bhav_names?.[v.house]?.name}</td><td>{T(v.sign)}</td>
                  <td>{v.dignity === "n/a" ? "—" : T(v.dignity)}</td><td className="note">{r.bhav_names?.[v.house]?.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {tp.placements && <Fold summary={t("planets_explained")}>{tp.placements.map((pl: any) => <PlacementCard key={pl.planet} pl={pl} compact />)}</Fold>}
        </>
      )}

      {show("lk") && (
        <>
          <h3>{t("lk_annual")}</h3>
          {r.lal_kitab.month_charts?.length > 0 && (
            <Fold summary={`${lbl("lk_month_charts", "Lal Kitab 12 Month Charts", "लाल किताब 12 मासिक कुंडलियाँ")} (${t("age_running")} ${r.age})`}>
              <LkMonthGrid monthCharts={r.lal_kitab.month_charts} age={r.age} bhavNames={r.bhav_names} />
            </Fold>
          )}
          <LkRows list={r.lal_kitab.planets} annual books={books} />
        </>
      )}
    </>
  );
}

export default function VarshphalTab({ kundli }: { kundli: K }) {
  const { t, lang } = useI18n();
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [expand, setExpand] = useState(false);
  const [data, setData] = useState<any>(() => VARSH_CACHE.get(`${kundli.datetime_local}|${kundli.tz}|${kundli.lat}|${kundli.lon}|${lang}|${new Date().getFullYear()}`) ?? null);
  const [books, setBooks] = useState({ lalkitab: 0, bhrigu: 0 });
  const [err, setErr] = useState("");
  const cacheKey = `${kundli.datetime_local}|${kundli.tz}|${kundli.lat}|${kundli.lon}|${kundli.settings?.ayanamsa || "lahiri"}|${kundli.settings?.node || "mean"}|${lang}|${year}`;

  useEffect(() => { api("/books/status").then(setBooks).catch(() => {}); }, []);

  useEffect(() => {
    const cached = VARSH_CACHE.get(cacheKey);
    if (cached && cached.tajika) {
      setData(cached);
      setErr("");
      return;
    }
    let cancelled = false;
    setData(null);
    setErr("");
    api("/report/varshphal", { ...birthOf(kundli), lang, year, at: nowIn(kundli.tz) })
      .then((res) => {
        if (VARSH_CACHE.size >= 16) {
          const oldest = VARSH_CACHE.keys().next().value;
          if (oldest !== undefined) VARSH_CACHE.delete(oldest);
        }
        VARSH_CACHE.set(cacheKey, res);
        if (!cancelled) setData(res);
      })
      .catch((e) => { if (!cancelled) setErr(e.message); });
    return () => { cancelled = true; };
  }, [cacheKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <div className="noprint btnrow" style={{ marginBottom: 12, alignItems: "end" }}>
        <div style={{ maxWidth: 140 }}>
          <label>{t("year")}</label>
          <input type="number" value={year} onChange={(e) => setYear(+e.target.value)} />
        </div>
        <button className="ghost" onClick={() => setYear(new Date().getFullYear())}>{lang === "hi" ? "वर्तमान वर्ष" : "Current Year"}</button>
        <button className="ghost" onClick={() => setExpand((x) => !x)}>{expand ? t("collapse_all") : t("expand_all")}</button>
        <button className="ghost" onClick={() => { setExpand(true); setTimeout(() => window.print(), 250); }}>{t("print")}</button>
      </div>
      {err && <p className="err" style={{ display: "block" }}>{err}</p>}
      {!data && !err && <div className="empty">{t("loading")}</div>}
      {data && (
        <ExpandCtx.Provider value={expand}>
          <div className="rep">
            <VarshphalView r={data} books={books} />
          </div>
        </ExpandCtx.Provider>
      )}
    </div>
  );
}
