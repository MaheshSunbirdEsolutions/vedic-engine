"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { api, birthOf, nowIn, type Kundli as K } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

const SBC_CACHE = new Map<string, any>();

const PILLAR_META = [
  { key: "nakshatra", en: "Janma Nakshatra", hi: "जन्म नक्षत्र", tagEn: "Nak", tagHi: "नक्ष" },
  { key: "rashi", en: "Janma Rashi", hi: "जन्म राशि", tagEn: "Rashi", tagHi: "राशि" },
  { key: "akshara", en: "Janma Akshara", hi: "जन्म अक्षर", tagEn: "Aksh", tagHi: "अक्ष" },
  { key: "tithi", en: "Birth Tithi", hi: "जन्म तिथि", tagEn: "Tithi", tagHi: "तिथि" },
  { key: "vara", en: "Birth Vara", hi: "जन्म वार", tagEn: "Vara", tagHi: "वार" },
] as const;

const CELL_FILL: Record<string, string> = {
  nakshatra: "#fffaf2",
  swara: "#fdf0d5",
  vyanjana: "#f5efe6",
  rashi: "#fbeadf",
  tithi_vara: "#f6e3c2",
};

const DIR_LABEL = {
  front: { en: "Front", hi: "सम्मुख" },
  left: { en: "Left", hi: "वाम" },
  right: { en: "Right", hi: "दक्षिण" },
  occupies: { en: "Occupies", hi: "स्थित" },
} as const;

const STATUS_CHIP: Record<string, string> = {
  favorable: "good",
  benefic: "good",
  clear: "gray",
  mixed: "mixed",
  afflicted: "bad",
  challenging: "bad",
};

function SbcGridSvg({
  sbc,
  snap,
  selectedPlanet,
  onSelectPlanet,
  showRays,
  lang,
  T,
  abbr,
}: {
  sbc: any;
  snap: any;
  selectedPlanet: string;
  onSelectPlanet: (p: string) => void;
  showRays: boolean;
  lang: string;
  T: (s: string) => string;
  abbr: (s: string) => string;
}) {
  const cellSize = 80;
  const grid: any[] = sbc.grid || [];
  const nat = sbc.native || {};

  const tagsByCoord: Record<string, string[]> = {};
  for (const pm of PILLAR_META) {
    const cell = nat[pm.key]?.cell;
    if (Array.isArray(cell)) {
      const k = `${cell[0]},${cell[1]}`;
      tagsByCoord[k] = [...(tagsByCoord[k] || []), lang === "hi" ? pm.tagHi : pm.tagEn];
    }
  }

  const planetsByCoord: Record<string, any[]> = {};
  for (const pl of snap?.planets || []) {
    const k = `${pl.cell[0]},${pl.cell[1]}`;
    planetsByCoord[k] = [...(planetsByCoord[k] || []), pl];
  }

  const rayLines: { x1: number; y1: number; x2: number; y2: number; benefic: boolean; key: string }[] = [];
  if (showRays) {
    for (const pl of snap?.planets || []) {
      if (selectedPlanet !== "all" && pl.planet !== selectedPlanet) continue;
      if (selectedPlanet === "all" && (!pl.hits_pillars || pl.hits_pillars.length === 0)) continue;
      const x1 = pl.cell[1] * cellSize + cellSize / 2;
      const y1 = pl.cell[0] * cellSize + cellSize / 2;
      for (const dir of ["left", "front", "right"] as const) {
        const ray = pl.vedha?.[dir];
        const path: number[][] = ray?.cells || [];
        if (!path.length) continue;
        if (selectedPlanet === "all" && (!ray?.hits || ray.hits.length === 0)) continue;
        const end = path[path.length - 1];
        rayLines.push({
          x1,
          y1,
          x2: end[1] * cellSize + cellSize / 2,
          y2: end[0] * cellSize + cellSize / 2,
          benefic: Boolean(pl.benefic),
          key: `${pl.planet}-${dir}`,
        });
      }
    }
  }

  const labelText = (cell: any) => {
    if (cell.kind === "nakshatra") {
      if (lang === "hi") return cell.hi;
      if (cell.en === "Abhijit") return "Abhijit";
      return cell.en.length > 10 ? `${cell.en.slice(0, 9)}.` : cell.en;
    }
    if (cell.kind === "rashi") return lang === "hi" ? cell.hi : cell.en.slice(0, 3);
    if (cell.kind === "tithi_vara") return lang === "hi" ? cell.hi : cell.en;
    return lang === "hi" ? cell.hi : `${cell.hi} / ${cell.en}`;
  };

  return (
    <svg
      className="sbc-svg"
      viewBox="-26 -24 772 768"
      style={{ width: "100%", maxWidth: 680, display: "block", margin: "0 auto" }}
      role="img"
      aria-label={lang === "hi" ? "सर्वतोभद्र चक्र" : "Sarvatobhadra Chakra"}
    >
      <text x={360} y={-8} fontSize={12} fontWeight={700} fill="#7a6f66" textAnchor="middle">{lang === "hi" ? "पूर्व (East)" : "EAST"}</text>
      <text x={734} y={360} fontSize={12} fontWeight={700} fill="#7a6f66" textAnchor="middle" transform="rotate(90 734 360)">{lang === "hi" ? "दक्षिण (South)" : "SOUTH"}</text>
      <text x={360} y={738} fontSize={12} fontWeight={700} fill="#7a6f66" textAnchor="middle">{lang === "hi" ? "पश्चिम (West)" : "WEST"}</text>
      <text x={-12} y={360} fontSize={12} fontWeight={700} fill="#7a6f66" textAnchor="middle" transform="rotate(-90 -12 360)">{lang === "hi" ? "उत्तर (North)" : "NORTH"}</text>

      {grid.map((cell) => {
        const x = cell.col * cellSize;
        const y = cell.row * cellSize;
        const coordKey = `${cell.row},${cell.col}`;
        const tags = tagsByCoord[coordKey] || [];
        const pls = planetsByCoord[coordKey] || [];
        const isNative = tags.length > 0;
        const isCenter = cell.row === 4 && cell.col === 4;
        const fill = isCenter ? "#f2dab0" : (CELL_FILL[cell.kind] || "#fff");
        const fontSz = cell.kind === "nakshatra" ? 9.5 : cell.kind === "rashi" ? 11.5 : cell.kind === "tithi_vara" ? 11 : 12;

        return (
          <g key={coordKey}>
            <rect
              x={x}
              y={y}
              width={cellSize}
              height={cellSize}
              fill={fill}
              stroke={isNative ? "#c2571a" : "#c9b9a6"}
              strokeWidth={isNative ? 2.2 : 1}
            />
            {isNative && (
              <rect
                x={x + 2}
                y={y + 2}
                width={cellSize - 4}
                height={cellSize - 4}
                fill="none"
                stroke="#c2571a"
                strokeWidth={0.8}
                strokeDasharray="3 2"
                opacity={0.7}
              />
            )}
            <text
              x={x + cellSize / 2}
              y={pls.length ? y + 18 : y + (cell.sub_en ? 26 : cellSize / 2 + 2)}
              fontSize={fontSz}
              fontWeight={cell.kind === "rashi" || cell.kind === "tithi_vara" || isNative ? 700 : 600}
              fill="#2b2420"
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {labelText(cell)}
            </text>
            {cell.sub_en && (
              <text
                x={x + cellSize / 2}
                y={y + 44}
                fontSize={8.2}
                fill="#6b5e54"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {lang === "hi" ? cell.sub_hi : cell.sub_en}
              </text>
            )}
            {tags.length > 0 && (
              <text
                x={x + cellSize / 2}
                y={y + cellSize - 8}
                fontSize={8.5}
                fontWeight={700}
                fill="#c2571a"
                textAnchor="middle"
              >
                ★ {tags.join("/")}
              </text>
            )}
            {pls.length > 0 && (
              <g>
                {pls.map((pl, idx) => {
                  const cols = pls.length > 2 ? 2 : pls.length;
                  const colIdx = idx % cols;
                  const rowIdx = Math.floor(idx / cols);
                  const px = x + (cellSize / (cols + 1)) * (colIdx + 1);
                  const py = y + 38 + rowIdx * 14;
                  const isSel = selectedPlanet === pl.planet;
                  return (
                    <g
                      key={pl.planet}
                      onClick={() => onSelectPlanet(isSel ? "all" : pl.planet)}
                      style={{ cursor: "pointer" }}
                    >
                      <title>{`${T(pl.planet)} (${pl.degree_in_sign} ${T(pl.sign)})`}</title>
                      {isSel && <circle cx={px} cy={py - 1} r={11} fill="#fbeadf" stroke="#c2571a" strokeWidth={1.2} />}
                      <text
                        x={px}
                        y={py}
                        fontSize={10.5}
                        fontWeight={700}
                        fill={pl.benefic ? "#2f7d4f" : "#b23b3b"}
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {abbr(pl.planet)}{pl.retrograde && !["Rahu", "Ketu"].includes(pl.planet) ? (lang === "en" ? "ᴿ" : "(व)") : ""}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}
          </g>
        );
      })}

      <g pointerEvents="none">
        {rayLines.map((rl) => (
          <line
            key={rl.key}
            x1={rl.x1}
            y1={rl.y1}
            x2={rl.x2}
            y2={rl.y2}
            stroke={rl.benefic ? "#2f7d4f" : "#b23b3b"}
            strokeWidth={selectedPlanet === "all" ? 1.8 : 2.5}
            strokeDasharray={rl.benefic ? "5 3" : undefined}
            opacity={0.72}
          />
        ))}
      </g>
    </svg>
  );
}

export default function PrintTab({ kundli }: { kundli: K }) {
  const { t, T, abbr, fmtD, lang } = useI18n();
  const [mode, setMode] = useState<"transit" | "natal">("transit");
  const [day, setDay] = useState(() => nowIn(kundli.tz).slice(0, 10));
  const [selectedPlanet, setSelectedPlanet] = useState<string>("all");
  const [showRays, setShowRays] = useState(true);
  const [sbc, setSbc] = useState<any>(() => {
    const k = `${kundli.datetime_local}|${kundli.tz}|${kundli.lat}|${kundli.lon}|${kundli.settings?.ayanamsa || "lahiri"}|${kundli.settings?.node || "mean"}|${nowIn(kundli.tz).slice(0, 10)}`;
    return SBC_CACHE.get(k) ?? null;
  });
  const [err, setErr] = useState("");

  const cacheKey = `${kundli.datetime_local}|${kundli.tz}|${kundli.lat}|${kundli.lon}|${kundli.settings?.ayanamsa || "lahiri"}|${kundli.settings?.node || "mean"}|${day}`;

  useEffect(() => {
    const cached = SBC_CACHE.get(cacheKey);
    if (cached) { setSbc(cached); setErr(""); return; }
    let cancelled = false;
    setErr("");
    const today = nowIn(kundli.tz);
    const isToday = day === today.slice(0, 10);
    const body = { ...birthOf(kundli), lang, day, at: isToday ? today : undefined };
    api("/report/sarvatobhadra", body)
      .then((res) => {
        if (SBC_CACHE.size >= 20) {
          const oldest = SBC_CACHE.keys().next().value;
          if (oldest !== undefined) SBC_CACHE.delete(oldest);
        }
        SBC_CACHE.set(cacheKey, res);
        if (!cancelled) setSbc(res);
      })
      .catch((e: any) => { if (!cancelled) setErr(e.message); });
    return () => { cancelled = true; };
  }, [cacheKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const lbl = (k: string, en: string, hi: string) => {
    const v = t(k);
    return v === k ? (lang === "hi" ? hi : en) : v;
  };
  const statusLabel = (s: string) => {
    const m: Record<string, [string, string]> = {
      favorable: ["Favorable", "शुभ"],
      benefic: ["Benefic Vedha", "शुभ वेध"],
      clear: ["Clear", "शुद्ध / वेधरहित"],
      mixed: ["Mixed", "मिश्रित"],
      afflicted: ["Malefic Vedha", "अशुभ वेध"],
      challenging: ["Challenging", "सावधानी"],
    };
    return m[s] ? (lang === "hi" ? m[s][1] : m[s][0]) : s;
  };
  const pillarLabel = (k: string) => {
    const p = PILLAR_META.find((x) => x.key === k);
    return p ? (lang === "hi" ? p.hi : p.en) : k;
  };

  const snap = sbc ? (mode === "transit" ? sbc.transit : sbc.natal) : null;
  const nat = sbc?.native;

  const nativeValueText = (k: string) => {
    if (!nat) return "—";
    if (k === "nakshatra") return `${T(nat.nakshatra.name)} (${t("pada")} ${nat.nakshatra.pada})`;
    if (k === "rashi") return T(nat.rashi.sign);
    if (k === "akshara") return lang === "hi"
      ? `${nat.akshara.syllable_hi} (चक्र अक्षर: ${nat.akshara.letter_hi})`
      : `${nat.akshara.syllable_en} / ${nat.akshara.syllable_hi} (${nat.akshara.letter_en})`;
    if (k === "tithi") return `${T(nat.tithi.paksha)} ${T(nat.tithi.name)} · ${lang === "hi" ? nat.tithi.group_hi : nat.tithi.group_en}`;
    if (k === "vara") return lang === "hi"
      ? `${nat.vara.name_hi} (${nat.vara.group_hi})`
      : `${nat.vara.name_en} (${nat.vara.group_en})`;
    return "—";
  };

  return (
    <div className="sbc-wrap">
      <div className="noprint" style={{ display: "flex", flexWrap: "wrap", alignItems: "end", justifyContent: "space-between", gap: 10, marginBottom: 14 }}>
        <div className="subtabs" style={{ marginBottom: 0 }}>
          <button className={mode === "transit" ? "on" : ""} onClick={() => setMode("transit")}>
            {lang === "hi" ? "गोचर सर्वतोभद्र (आज)" : "Transit (Gochara)"}
          </button>
          <button className={mode === "natal" ? "on" : ""} onClick={() => setMode("natal")}>
            {lang === "hi" ? "जन्म सर्वतोभद्र" : "Natal (Birth)"}
          </button>
        </div>
        <div className="btnrow">
          {mode === "transit" && (
            <div style={{ width: 155 }}>
              <label style={{ marginTop: 0 }}>{t("date")}</label>
              <input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
            </div>
          )}
          <button className="ghost" onClick={() => setShowRays((x) => !x)}>
            {showRays
              ? (lang === "hi" ? "वेध रेखाएँ छिपाएँ" : "Hide Vedha Rays")
              : (lang === "hi" ? "वेध रेखाएँ दिखाएँ" : "Show Vedha Rays")}
          </button>
          <button className="btn" onClick={() => window.print()}>{t("print")}</button>
        </div>
      </div>

      {err && <p className="err" style={{ display: "block" }}>{err}</p>}
      {!sbc && !err && <div className="empty">{t("loading")}</div>}

      {sbc && snap && nat && (
        <>
          <div className="kp-print-banner">
            <h2 style={{ margin: "0 0 4px" }}>
              {lbl("sbc_title", "Sarvatobhadra Chakra", "सर्वतोभद्र चक्र")} — {kundli.name || t("new_kundli")}
            </h2>
            <div className="note">
              {t("born")}: {kundli.datetime_local.replace("T", " ")} · {kundli.place || `${kundli.lat.toFixed(2)}, ${kundli.lon.toFixed(2)}`} ·{" "}
              {mode === "transit"
                ? `${lang === "hi" ? "गोचर दिनांक" : "Transit as of"}: ${fmtD(sbc.as_of)}`
                : (lang === "hi" ? "जन्म कालीन स्थिति" : "Natal Chart Positions")}
            </div>
          </div>

          <p className="note">{lbl("sbc_note", "Classical 9×9 Sarvatobhadra Chakra showing 28 Nakshatras (including Abhijit), 16 Swaras, 20 Consonants, 12 Rashis, Tithi & Vara with Front, Left and Right planetary Vedhas.", "शास्त्रीय 9×9 सर्वतोभद्र चक्र (28 नक्षत्र अभिजित सहित, 16 स्वर, 20 व्यंजन, 12 राशियाँ, तिथि व वार) तथा सम्मुख, वाम एवं दक्षिण ग्रह वेध विश्लेषण।")}</p>

          <div className="summary">
            <div className="stat"><span>{pillarLabel("nakshatra")}</span><b>{T(nat.nakshatra.name)} ({nat.nakshatra.pada})</b></div>
            <div className="stat"><span>{pillarLabel("rashi")}</span><b>{T(nat.rashi.sign)}</b></div>
            <div className="stat"><span>{pillarLabel("akshara")}</span><b>{lang === "hi" ? `${nat.akshara.syllable_hi} (${nat.akshara.letter_hi})` : `${nat.akshara.syllable_en} (${nat.akshara.letter_en})`}</b></div>
            <div className="stat"><span>{pillarLabel("tithi")}</span><b>{T(nat.tithi.name)} ({lang === "hi" ? nat.tithi.group_hi : nat.tithi.group_en})</b></div>
            <div className="stat"><span>{pillarLabel("vara")}</span><b>{lang === "hi" ? nat.vara.name_hi : nat.vara.name_en}</b></div>
            <div className="stat">
              <span>{lang === "hi" ? "वेध स्थिति" : "Vedha Summary"}</span>
              <b><span className={`chip ${STATUS_CHIP[snap.summary.overall] || "gray"}`}>{statusLabel(snap.summary.overall)}</span></b>
              <span className="note">{snap.summary.benefic_vedhas} {lang === "hi" ? "शुभ" : "benefic"} · {snap.summary.malefic_vedhas} {lang === "hi" ? "अशुभ" : "malefic"}</span>
            </div>
          </div>

          <div className="noprint" style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center", marginBottom: 12 }}>
            <span className="note">{lang === "hi" ? "वेध देखने हेतु ग्रह चुनें:" : "Trace Vedha Rays:"}</span>
            <button className={`chip ${selectedPlanet === "all" ? "" : "gray"}`} style={{ border: 0, cursor: "pointer" }} onClick={() => setSelectedPlanet("all")}>
              {lang === "hi" ? "सक्रिय वेध (सभी)" : "Active Hits (All)"}
            </button>
            {snap.planets.map((pl: any) => (
              <button
                key={pl.planet}
                className={`chip ${selectedPlanet === pl.planet ? "" : (pl.benefic ? "good" : "bad")}`}
                style={{ border: 0, cursor: "pointer", outline: selectedPlanet === pl.planet ? "2px solid var(--accent)" : undefined }}
                onClick={() => setSelectedPlanet(selectedPlanet === pl.planet ? "all" : pl.planet)}
              >
                {T(pl.planet)}
              </button>
            ))}
          </div>

          <div className="kp-print-section">
            <SbcGridSvg
              sbc={sbc}
              snap={snap}
              selectedPlanet={selectedPlanet}
              onSelectPlanet={setSelectedPlanet}
              showRays={showRays}
              lang={lang}
              T={T}
              abbr={abbr}
            />
            <div className="note" style={{ textAlign: "center", marginTop: 8 }}>
              <span className="chip good">{lang === "hi" ? "हरा = शुभ ग्रह / शुभ वेध" : "Green = Benefic Planet / Vedha"}</span>
              <span className="chip bad">{lang === "hi" ? "लाल = पाप ग्रह / अशुभ वेध" : "Red = Malefic Planet / Vedha"}</span>
              <span className="chip">★ {lang === "hi" ? "नारंगी बॉर्डर = जन्म चक्र आधार (5 तत्व)" : "Orange Border = Native's 5 Targets"}</span>
            </div>
          </div>

          <div className="kp-print-section">
            <h3>{lang === "hi" ? "पंच अंग वेध फल (जन्म आधारों पर प्रभाव)" : "5 Native Targets — Sarvatobhadra Vedha Status"}</h3>
            <div style={{ overflow: "auto" }}>
              <table><tbody>
                <tr>
                  <th>{lang === "hi" ? "तत्व" : "Target"}</th>
                  <th>{lang === "hi" ? "जन्म मान" : "Native Value"}</th>
                  <th>{lang === "hi" ? "वेध करने वाले ग्रह" : "Piercing Planets (Vedha)"}</th>
                  <th>{lbl("status", "Status", "स्थिति")}</th>
                </tr>
                {PILLAR_META.map((pm) => {
                  const st = snap.pillars[pm.key];
                  return (
                    <tr key={pm.key}>
                      <td><b>{lang === "hi" ? pm.hi : pm.en}</b></td>
                      <td>{nativeValueText(pm.key)}</td>
                      <td>
                        {st.vedhas.length === 0 ? "—" : st.vedhas.map((v: any, i: number) => (
                          <span key={i} className={`chip ${v.benefic ? "good" : "bad"}`}>
                            {T(v.planet)} ({lang === "hi" ? DIR_LABEL[v.direction as keyof typeof DIR_LABEL].hi : DIR_LABEL[v.direction as keyof typeof DIR_LABEL].en})
                          </span>
                        ))}
                      </td>
                      <td><span className={`chip ${STATUS_CHIP[st.status] || "gray"}`}>{statusLabel(st.status)}</span></td>
                    </tr>
                  );
                })}
              </tbody></table>
            </div>
          </div>

          <div className="kp-print-section">
            <h3>{lang === "hi" ? "ग्रह नक्षत्र स्थिति एवं त्रिविध वेध (वाम / सम्मुख / दक्षिण)" : "Planetary Positions & Tri-Directional Vedhas"}</h3>
            <div style={{ overflow: "auto" }}>
              <table><tbody>
                <tr>
                  <th>{t("graha")}</th>
                  <th>{t("nakshatra")} (28)</th>
                  <th>{t("sign")}</th>
                  <th>{lang === "hi" ? "वाम वेध (बायाँ)" : "Left (Vama)"}</th>
                  <th>{lang === "hi" ? "सम्मुख वेध (सीधा)" : "Front (Sammukha)"}</th>
                  <th>{lang === "hi" ? "दक्षिण वेध (दायाँ)" : "Right (Dakshina)"}</th>
                  <th>{lang === "hi" ? "जन्म वेध" : "Target Hits"}</th>
                </tr>
                {snap.planets.map((pl: any) => {
                  const dirCell = (dir: "left" | "front" | "right") => {
                    const r = pl.vedha?.[dir];
                    if (!r?.end_en) return "—";
                    const label = lang === "hi" ? r.end_hi : T(r.end_en);
                    return (
                      <>
                        {label}
                        {r.hits?.length > 0 && (
                          <div>{r.hits.map((h: string) => <span key={h} className={`chip ${pl.benefic ? "good" : "bad"}`}>{pillarLabel(h)}</span>)}</div>
                        )}
                      </>
                    );
                  };
                  return (
                    <tr
                      key={pl.planet}
                      style={{ cursor: "pointer", background: selectedPlanet === pl.planet ? "var(--accent-soft)" : undefined }}
                      onClick={() => setSelectedPlanet(selectedPlanet === pl.planet ? "all" : pl.planet)}
                    >
                      <td>
                        <b>{T(pl.planet)}</b>{" "}
                        <span className={`chip ${pl.benefic ? "good" : "bad"}`}>
                          {pl.benefic ? (lang === "hi" ? "शुभ" : "Ben") : (lang === "hi" ? "पाप" : "Mal")}
                        </span>
                        {pl.retrograde && !["Rahu", "Ketu"].includes(pl.planet) && <span className="chip gray">{lang === "hi" ? "वक्री" : "R"}</span>}
                      </td>
                      <td>{T(pl.nakshatra)}</td>
                      <td className="note">{T(pl.sign)} {pl.degree_in_sign}</td>
                      <td>{dirCell("left")}</td>
                      <td>{dirCell("front")}</td>
                      <td>{dirCell("right")}</td>
                      <td>
                        {pl.hits_pillars.length === 0
                          ? <span className="note">—</span>
                          : pl.hits_pillars.map((h: string) => <span key={h} className={`chip ${pl.benefic ? "good" : "bad"}`}>{pillarLabel(h)}</span>)}
                      </td>
                    </tr>
                  );
                })}
              </tbody></table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

