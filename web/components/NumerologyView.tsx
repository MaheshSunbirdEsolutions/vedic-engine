"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { api, birthOf, nowIn, type Kundli as K } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

const COMP_CHIP: Record<string, string> = {
  friendly: "good",
  neutral: "mixed",
  enemy: "bad",
  none: "gray",
};

const NUM_SECTIONS = [
  { id: "all", key: "all", en: "All Sections", hi: "सभी खंड" },
  { id: "key", key: "num_key_details", en: "Key Details", hi: "मुख्य विवरण" },
  { id: "radical", key: "num_mulank", en: "Radical Number (Mulank)", hi: "मूलांक" },
  { id: "destiny", key: "num_bhagyank", en: "Destiny Number (Bhagyank)", hi: "भाग्यांक" },
  { id: "name", key: "num_namank", en: "Name Number", hi: "नामांक" },
  { id: "place_time", key: "num_place_time", en: "Auspicious Place & Time", hi: "शुभ स्थान एवं समय" },
  { id: "health_career", key: "num_health_career", en: "Health & Career", hi: "स्वास्थ्य एवं करियर" },
  { id: "remedies", key: "num_fasts_remedies", en: "Fasts & Remedies", hi: "व्रत एवं उपाय" },
] as const;

export function NumerologyView({ r, kundli }: { r: any; kundli: K }) {
  const { t, T, lang } = useI18n();
  const hi = lang === "hi";
  const [section, setSection] = useState<string>("all");
  const [testName, setTestName] = useState<string>(kundli.name || "");
  const [testedReport, setTestedReport] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    setTestName(kundli.name || "");
    setTestedReport(null);
    setErr("");
  }, [kundli.name, kundli.datetime_local, lang]);

  const active = testedReport || r;
  if (!active?.key_details) return null;

  const kd = active.key_details;
  const rad = active.radical;
  const dest = active.destiny;
  const nm = active.name_analysis;
  const pt = active.auspicious_place_time;
  const hc = active.health_career;
  const fr = active.fasts_remedies;

  const lbl = (k: string, en: string, hiText: string) => {
    const v = t(k);
    return v === k ? (hi ? hiText : en) : v;
  };
  const show = (id: string) => section === "all" || section === id;

  const checkCustomName = () => {
    setBusy(true);
    setErr("");
    api("/report/numerology", { ...birthOf(kundli), name: testName, lang, at: nowIn(kundli.tz) })
      .then((res) => setTestedReport(res))
      .catch((e) => setErr(e.message))
      .finally(() => setBusy(false));
  };

  return (
    <div>
      <div className="subtabs noprint" style={{ marginTop: 8, marginBottom: 14 }}>
        {NUM_SECTIONS.map((s) => (
          <button
            key={s.id}
            className={section === s.id ? "on" : ""}
            onClick={() => setSection(s.id)}
          >
            {s.id === "all" ? (hi ? s.hi : s.en) : lbl(s.key, s.en, s.hi)}
          </button>
        ))}
      </div>

      {show("key") && (
        <section style={{ marginBottom: 20 }}>
          <h3>{lbl("num_key_details", "Key Details", "मुख्य विवरण")}</h3>
          <div className="summary" style={{ marginBottom: 12 }}>
            <div className="stat">
              <span>{lbl("num_mulank", "Radical Number (Mulank)", "मूलांक")}</span>
              <b>{kd.radical_number}</b>
              <span>{T(kd.ruling_planet)}</span>
            </div>
            <div className="stat">
              <span>{lbl("num_bhagyank", "Destiny Number (Bhagyank)", "भाग्यांक")}</span>
              <b>{kd.destiny_number}</b>
              <span>{T(kd.destiny_planet)}</span>
            </div>
            <div className="stat">
              <span>{lbl("num_namank", "Name Number", "नामांक")}</span>
              <b>{kd.name_number ? `${kd.name_number} (${kd.name_compound})` : "—"}</b>
              <span>{kd.name_planet ? T(kd.name_planet) : "—"}</span>
            </div>
            <div className="stat">
              <span>{lbl("num_lucky_dates", "Lucky Dates", "शुभ तिथियाँ")}</span>
              <b>{kd.lucky_dates.join(", ")}</b>
              <span>{kd.direction}</span>
            </div>
          </div>

          <div style={{ overflow: "auto" }}>
            <table>
              <tbody>
                <tr>
                  <th>{lbl("num_name", "Name", "नाम")}</th>
                  <td><b>{kd.name}</b></td>
                  <th>{lbl("num_dob", "Date of Birth", "जन्म तिथि")}</th>
                  <td><b>{kd.dob}</b></td>
                </tr>
                <tr>
                  <th>{lbl("num_ruling_planet", "Ruling Planet", "स्वामी ग्रह")}</th>
                  <td>{T(kd.ruling_planet)}</td>
                  <th>{lbl("num_direction", "Favourable Direction", "शुभ दिशा")}</th>
                  <td>{kd.direction}</td>
                </tr>
                <tr>
                  <th>{lbl("num_friendly", "Friendly Numbers", "मित्र अंक")}</th>
                  <td>{kd.friendly_numbers.join(", ")}</td>
                  <th>{lbl("num_neutral", "Neutral Numbers", "सम अंक")}</th>
                  <td>{kd.neutral_numbers.join(", ") || "—"}</td>
                </tr>
                <tr>
                  <th>{lbl("num_enemy", "Enemy Numbers", "शत्रु अंक")}</th>
                  <td>{kd.enemy_numbers.join(", ") || "—"}</td>
                  <th>{lbl("num_lucky_days", "Auspicious Days", "शुभ वार (दिन)")}</th>
                  <td>{kd.lucky_days}</td>
                </tr>
                <tr>
                  <th>{lbl("num_lucky_colors", "Lucky Colors", "शुभ रंग")}</th>
                  <td>{kd.lucky_colors}</td>
                  <th>{lbl("num_lucky_gem", "Lucky Gemstone", "शुभ रत्न")}</th>
                  <td>{kd.lucky_gem} · <span className="note">{kd.lucky_metal}</span></td>
                </tr>
                <tr>
                  <th>{lbl("num_deity", "Presiding Deity", "आराध्य देव")}</th>
                  <td>{kd.deity}</td>
                  <th>{lbl("num_mantra", "Mantra", "मंत्र")}</th>
                  <td>{kd.mantra}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {show("radical") && (
        <section style={{ marginBottom: 20 }}>
          <h3>{lbl("num_mulank", "Radical Number (Mulank)", "मूलांक")} — {rad.number} ({T(rad.planet)})</h3>
          <div className="finding benefic">
            <h4>{lbl("num_ruling_planet", "Ruling Planet", "स्वामी ग्रह")}: {T(rad.planet)} · {lbl("num_mulank", "Mulank", "मूलांक")} {rad.number}</h4>
            <p>{rad.summary}</p>
            <ul>
              {rad.points.map((ptText: string, i: number) => <li key={i}>{ptText}</li>)}
            </ul>
          </div>
        </section>
      )}

      {show("destiny") && (
        <section style={{ marginBottom: 20 }}>
          <h3>{lbl("num_bhagyank", "Destiny Number (Bhagyank)", "भाग्यांक")} — {dest.number} ({T(dest.planet)})</h3>
          <div className={`finding ${dest.compatibility?.code === "friendly" ? "benefic" : dest.compatibility?.code === "enemy" ? "challenging" : "mixed"}`}>
            <h4>
              {lbl("num_bhagyank", "Destiny Number", "भाग्यांक")} {dest.number} ({T(dest.planet)})
              {dest.compatibility?.code && dest.compatibility.code !== "none" && (
                <> <span className={`chip ${COMP_CHIP[dest.compatibility.code] || "gray"}`}>{dest.compatibility.label}</span></>
              )}
            </h4>
            <p>{dest.summary}</p>
            <p className="note" style={{ fontWeight: 500 }}>{dest.synergy_with_radical}</p>
            <ul>
              {dest.points.map((ptText: string, i: number) => <li key={i}>{ptText}</li>)}
            </ul>
          </div>
        </section>
      )}

      {show("name") && (
        <section style={{ marginBottom: 20 }}>
          <h3>{lbl("num_namank", "Name Number", "नामांक")}</h3>
          <div className="card" style={{ padding: "14px 16px", marginBottom: 12 }}>
            <div className="summary" style={{ marginBottom: 10 }}>
              <div className="stat">
                <span>{lbl("num_chaldean", "Chaldean System", "चाल्डियन पद्धति")}</span>
                <b>{nm.chaldean_number || "—"}</b>
                <span>{lbl("num_compound", "Compound Total", "संयुक्त योग")}: {nm.chaldean_compound || "—"}</span>
              </div>
              <div className="stat">
                <span>{lbl("num_pythagorean", "Pythagorean System", "पाइथागोरियन पद्धति")}</span>
                <b>{nm.pythagorean_number || "—"}</b>
                <span>{lbl("num_compound", "Compound Total", "संयुक्त योग")}: {nm.pythagorean_compound || "—"}</span>
              </div>
              <div className="stat">
                <span>{lbl("num_vs_mulank", "Harmony with Mulank", "मूलांक से तालमेल")}</span>
                <b><span className={`chip ${COMP_CHIP[nm.vs_radical?.code] || "gray"}`}>{nm.vs_radical?.label || "—"}</span></b>
              </div>
              <div className="stat">
                <span>{lbl("num_vs_bhagyank", "Harmony with Bhagyank", "भाग्यांक से तालमेल")}</span>
                <b><span className={`chip ${COMP_CHIP[nm.vs_destiny?.code] || "gray"}`}>{nm.vs_destiny?.label || "—"}</span></b>
              </div>
            </div>

            <p style={{ marginTop: 0 }}>{nm.verdict}</p>
            {nm.summary && <p className="note">{nm.summary}</p>}

            {nm.chaldean_letters?.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8, marginBottom: 10 }}>
                {nm.chaldean_letters.map((l: any, idx: number) => (
                  <span key={idx} className="chip gray">{l.char} = {l.value}</span>
                ))}
              </div>
            )}

            <div className="noprint" style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--line)" }}>
              <label style={{ display: "block", marginBottom: 6, fontWeight: 600 }}>
                {lbl("num_test_name", "Test Another Name / Spelling", "अन्य नाम या वर्तनी जाँचें")}
              </label>
              <div className="btnrow" style={{ alignItems: "center" }}>
                <input
                  type="text"
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") checkCustomName(); }}
                  placeholder={hi ? "अंग्रेज़ी अक्षरों (A–Z) में नाम लिखें" : "Enter name using A–Z letters"}
                  style={{ maxWidth: 280 }}
                />
                <button className="on" disabled={busy} onClick={checkCustomName}>
                  {busy ? "…" : lbl("num_test_btn", "Check Name", "नाम जाँचें")}
                </button>
                {testedReport && (
                  <button
                    className="ghost"
                    onClick={() => { setTestName(kundli.name || ""); setTestedReport(null); setErr(""); }}
                  >
                    {lbl("num_reset_name", "Reset to Profile Name", "मूल नाम पर वापस जाएँ")}
                  </button>
                )}
              </div>
              {err && <p className="err" style={{ display: "block", marginTop: 6 }}>{err}</p>}
            </div>
          </div>
        </section>
      )}

      {show("place_time") && (
        <section style={{ marginBottom: 20 }}>
          <h3>{lbl("num_place_time", "Auspicious Place & Time", "शुभ स्थान एवं समय")}</h3>
          <div className="grid2">
            <div className="finding">
              <h4>{lbl("num_places", "Auspicious Places", "शुभ स्थान एवं परिवेश")} · {pt.direction}</h4>
              <p>{pt.places}</p>
              <div className="src">{lbl("num_direction", "Direction", "दिशा")}: {pt.direction} ({lbl("num_bhagyank", "Bhagyank", "भाग्यांक")}: {pt.destiny_direction})</div>
            </div>
            <div className="finding">
              <h4>{lbl("num_times", "Auspicious Time Periods", "शुभ समय एवं अवधि")}</h4>
              <p>{pt.times}</p>
              <div className="src">{lbl("num_lucky_days", "Auspicious Days", "शुभ वार")}: {pt.lucky_days} · {lbl("num_lucky_dates", "Lucky Dates", "शुभ तिथियाँ")}: {pt.lucky_dates.join(", ")}</div>
            </div>
          </div>
        </section>
      )}

      {show("health_career") && (
        <section style={{ marginBottom: 20 }}>
          <h3>{lbl("num_health_career", "Health & Career (Numerology)", "स्वास्थ्य एवं करियर (अंक ज्योतिष)")}</h3>
          <div className="grid2">
            <div className="finding">
              <h4>{lbl("num_health", "Health & Vitality", "स्वास्थ्य एवं जीवनशैली")}</h4>
              <p>{hc.health}</p>
            </div>
            <div className="finding">
              <h4>{lbl("num_career", "Career & Professions", "करियर एवं व्यवसाय")}</h4>
              <p>{hc.career}</p>
              {hc.destiny_career && hc.destiny_career !== hc.career && (
                <p className="note"><b>{lbl("num_bhagyank", "Destiny", "भाग्यांक")}:</b> {hc.destiny_career}</p>
              )}
            </div>
          </div>
        </section>
      )}

      {show("remedies") && (
        <section style={{ marginBottom: 14 }}>
          <h3>{lbl("num_fasts_remedies", "Fasts & Remedies (Numerology)", "व्रत एवं उपाय (अंक ज्योतिष)")}</h3>
          <div className="finding benefic">
            <h4>{lbl("num_fast_day", "Recommended Fast", "शुभ व्रत")}</h4>
            <p>{fr.fast}</p>
            <p><b>{lbl("num_deity", "Presiding Deity", "आराध्य देव")}:</b> {fr.deity} · <b>{lbl("num_mantra", "Mantra", "मंत्र")}:</b> {fr.mantra}</p>
            <p><b>{lbl("num_lucky_gem", "Lucky Gemstone", "शुभ रत्न")}:</b> {fr.gem} · <b>{lbl("num_lucky_metal", "Lucky Metal", "शुभ धातु")}:</b> {fr.metal}</p>
            <b>{lbl("num_remedies", "Remedies & Precautions", "उपाय एवं सावधानियाँ")}:</b>
            <ul>
              {fr.remedies.map((rem: string, i: number) => <li key={i}>{rem}</li>)}
            </ul>
          </div>
        </section>
      )}

      <p className="note">{active.source}</p>
    </div>
  );
}
