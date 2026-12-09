"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { api, birthOf, nowIn, type Kundli as K } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import { ChartStylePicker, Kundli, NorthChart, SIGNS, useLabels, type ChartStyle } from "./Charts";
import { AstroSketchWheel, WesternWheel } from "./AstroCharts";
import { KpCuspAspectsTable } from "./KpTab";
import PrintTab from "./PrintTab";

const DASHA_SYS_CACHE = new Map<string, any>();
const CHART_DETAILS_CACHE = new Map<string, any>();
const YOGINI_HI: Record<string, string> = {
  Mangala: "मंगला", Pingala: "पिंगला", Dhanya: "धान्या", Bhramari: "भ्रामरी",
  Bhadrika: "भद्रिका", Ulka: "उल्का", Siddha: "सिद्धा", Sankata: "संकटा",
};

const DIG: Record<string, string> = { exalted: "good", own: "good", moolatrikona: "good", debilitated: "bad", enemy: "bad" };
const NAT: Record<string, string> = { benefic: "good", challenging: "bad", mixed: "mixed", favorable: "good", neutral: "gray" };
const AV_PLANETS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];
const AV_CONTRIBS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Lagna"];
const SHODASH_ORDER = ["D1", "D2", "D3", "D4", "D7", "D9", "D10", "D12", "D16", "D20", "D24", "D27", "D30", "D40", "D45", "D60"];
const NAT_FRIENDS: Record<string, string[]> = {
  Sun: ["Moon", "Mars", "Jupiter"],
  Moon: ["Sun", "Mercury"],
  Mars: ["Sun", "Moon", "Jupiter"],
  Mercury: ["Sun", "Venus"],
  Jupiter: ["Sun", "Moon", "Mars"],
  Venus: ["Mercury", "Saturn"],
  Saturn: ["Mercury", "Venus"],
};
const NAT_ENEMIES: Record<string, string[]> = {
  Sun: ["Venus", "Saturn"],
  Moon: [],
  Mars: ["Mercury"],
  Mercury: ["Moon"],
  Jupiter: ["Mercury", "Venus"],
  Venus: ["Sun", "Moon"],
  Saturn: ["Sun", "Moon", "Mars"],
};
const MAITRI_CHIP: Record<string, string> = {
  great_friend: "good",
  friend: "good",
  neutral: "gray",
  enemy: "mixed",
  great_enemy: "bad",
  self: "gray",
};
function buildClientFriendship(planets: Record<string, any>) {
  const natural: Record<string, Record<string, string>> = {};
  const temporary: Record<string, Record<string, string>> = {};
  const panchadha: Record<string, Record<string, string>> = {};
  const panMap: Record<number, string> = { 2: "great_friend", 1: "friend", 0: "neutral", "-1": "enemy", "-2": "great_enemy" };
  for (const p1 of AV_PLANETS) {
    natural[p1] = {};
    temporary[p1] = {};
    panchadha[p1] = {};
    const s1 = (planets[p1]?.sign_index ?? 1) - 1;
    for (const p2 of AV_PLANETS) {
      if (p1 === p2) {
        natural[p1][p2] = temporary[p1][p2] = panchadha[p1][p2] = "self";
        continue;
      }
      const nv = NAT_FRIENDS[p1]?.includes(p2) ? 1 : (NAT_ENEMIES[p1]?.includes(p2) ? -1 : 0);
      const s2 = (planets[p2]?.sign_index ?? 1) - 1;
      const diff = ((s2 - s1 + 12) % 12) + 1;
      const tv = [2, 3, 4, 10, 11, 12].includes(diff) ? 1 : -1;
      natural[p1][p2] = nv === 1 ? "friend" : nv === -1 ? "enemy" : "neutral";
      temporary[p1][p2] = tv === 1 ? "friend" : "enemy";
      panchadha[p1][p2] = panMap[nv + tv];
    }
  }
  return { planets: AV_PLANETS, natural, temporary, panchadha };
}

const SIGN_LORDS_12 = ["Mars", "Venus", "Mercury", "Moon", "Sun", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Saturn", "Jupiter"];
const EXALT_LON: Record<string, number> = { Sun: 10, Moon: 33, Mars: 298, Mercury: 165, Jupiter: 95, Venus: 357, Saturn: 200 };
const NAISARGIKA_7: Record<string, number> = { Sun: 60, Moon: 51.43, Venus: 42.86, Jupiter: 34.29, Mercury: 25.71, Mars: 17.14, Saturn: 8.57 };
const REQ_SHAD_7: Record<string, number> = { Sun: 390, Moon: 360, Mars: 300, Mercury: 420, Jupiter: 390, Venus: 330, Saturn: 300 };
const MEAN_SPD_5: Record<string, number> = { Mars: 0.524, Mercury: 1.383, Jupiter: 0.083, Venus: 1.202, Saturn: 0.0335 };
const WDAY_LORDS = ["Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Sun"];
const HORA_SEQ = ["Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars"];
const V_SCORE: Record<string, number> = { moolatrikona: 45, own: 30, great_friend: 22.5, friend: 15, neutral: 7.5, enemy: 3.75, great_enemy: 1.875 };

function angDist(a: number, b: number) {
  return Math.abs((((a - b) + 180) % 360 + 360) % 360 - 180);
}

function drishtiVirupa(planet: string, diffDeg: number) {
  const d = ((diffDeg % 360) + 360) % 360;
  if (d < 30 || d >= 300) return 0;
  let base = 0;
  if (d < 60) base = (d - 30) * 0.5;
  else if (d < 90) base = 15 + (d - 60);
  else if (d < 120) base = 45 - (d - 90) * 0.5;
  else if (d < 150) base = 30 + (d - 120);
  else if (d <= 210) base = 60 - Math.abs(d - 180) * 2;
  if (planet === "Mars" && ((d >= 90 && d <= 120) || (d >= 210 && d <= 240))) base = 60;
  else if (planet === "Jupiter" && ((d >= 120 && d <= 150) || (d >= 240 && d <= 270))) base = 60;
  else if (planet === "Saturn" && ((d >= 60 && d <= 90) || (d >= 270 && d <= 300))) base = 60;
  return Math.max(0, Math.min(60, base));
}

function buildClientBala(c: any, kundli?: K) {
  if (!c?.planets) return null;
  const pls = c.planets;
  const fr = (c.friendship || buildClientFriendship(pls)).panchadha;
  const cusps = c.chalit?.cusps || [];
  const madhya = cusps.length === 12
    ? cusps.map((cs: any) => cs.madhya_lon)
    : Array.from({ length: 12 }, (_, i) => ((c.lagna.longitude + i * 30) % 360));
  const ascLon = c.lagna.longitude ?? 0;
  const mcLon = madhya[9], icLon = madhya[3], dscLon = madhya[6];
  const moonLon = pls.Moon.longitude, sunLon = pls.Sun.longitude;
  const elong = (((moonLon - sunLon) % 360) + 360) % 360;
  const pakshaDeg = elong <= 180 ? elong : 360 - elong;
  const moonWax = elong <= 180;
  const isBen = (p: string) => p === "Jupiter" || p === "Venus" || p === "Mercury" || (p === "Moon" && moonWax);

  const dt = kundli?.datetime_local ? new Date(kundli.datetime_local) : new Date();
  const hr = isNaN(dt.getTime()) ? 12 : dt.getHours() + dt.getMinutes() / 60;
  const isDay = hr >= 6 && hr < 18;
  const nataFrac = 1 - Math.abs(hr - 12) / 12;
  const pyWday = isNaN(dt.getTime()) ? 0 : (dt.getDay() + 6) % 7;
  const varaLord = WDAY_LORDS[pyWday];
  const horaLord = HORA_SEQ[(HORA_SEQ.indexOf(varaLord) + Math.floor(((hr - 6 + 24) % 24))) % 7];
  const tribhagaLord = isDay ? ["Mercury", "Sun", "Saturn"][Math.min(2, Math.floor((hr - 6) / 4))] : ["Moon", "Venus", "Mars"][Math.min(2, Math.floor(((hr - 18 + 24) % 24) / 4))];

  const totals: Record<string, number> = {};
  const shadbala = AV_PLANETS.map((p) => {
    const pv = pls[p];
    const lp = pv.longitude ?? ((pv.sign_index - 1) * 30 + 15);
    const uchcha = (180 - angDist(lp, EXALT_LON[p])) / 3;
    let sapta = 0;
    for (const dKey of ["D1", "D2", "D3", "D7", "D9", "D12", "D30"]) {
      const sgName = dKey === "D1" ? pv.sign : pv.vargas?.[dKey];
      const si = SIGNS.indexOf(sgName);
      const lord = si >= 0 ? SIGN_LORDS_12[si] : p;
      sapta += (dKey === "D1" && pv.dignity === "moolatrikona")
        ? V_SCORE.moolatrikona
        : (lord === p ? V_SCORE.own : (V_SCORE[fr[p]?.[lord] || "neutral"] ?? 7.5));
    }
    const wantEven = p === "Moon" || p === "Venus";
    const oja = (((pv.sign_index - 1) % 2 === 0) !== wantEven ? 15 : 0) + ((SIGNS.indexOf(pv.vargas?.D9 || pv.sign) % 2 === 0) !== wantEven ? 15 : 0);
    const chH = pv.chalit_house ?? pv.house;
    const kendradi = [1, 4, 7, 10].includes(chH) ? 60 : [2, 5, 8, 11].includes(chH) ? 30 : 15;
    const dec = Math.floor((lp % 30) / 10);
    const drek = ((p === "Sun" || p === "Jupiter" || p === "Mars") && dec === 0) || ((p === "Saturn" || p === "Mercury") && dec === 1) || ((p === "Moon" || p === "Venus") && dec === 2) ? 15 : 0;
    const sthana = +(uchcha + sapta + oja + kendradi + drek).toFixed(2);

    const zero = (p === "Sun" || p === "Mars") ? icLon : (p === "Jupiter" || p === "Mercury") ? dscLon : (p === "Moon" || p === "Venus") ? mcLon : ascLon;
    const dig = +(angDist(lp, zero) / 3).toFixed(2);

    const natonnata = p === "Mercury" ? 60 : (p === "Sun" || p === "Jupiter" || p === "Venus" ? 60 * nataFrac : 60 * (1 - nataFrac));
    const pakVal = pakshaDeg / 3;
    const paksha = (isBen(p) ? pakVal : 60 - pakVal) * (p === "Moon" ? 2 : 1);
    const tri = (p === "Jupiter" || p === tribhagaLord) ? 60 : 0;
    const vmv = (p === varaLord ? 45 : 0) + (p === horaLord ? 60 : 0);
    const decl = 23.45 * Math.sin(((lp + (c.ayanamsa?.value ?? 24)) * Math.PI) / 180);
    let ayana = p === "Mercury" ? 30 + (Math.abs(decl) / 23.45) * 30 : (p === "Moon" || p === "Saturn") ? 30 - (decl / 23.45) * 30 : 30 + (decl / 23.45) * 30;
    ayana = Math.max(0, Math.min(60, ayana)) * (p === "Sun" ? 2 : 1);
    const kala = +(natonnata + paksha + tri + vmv + ayana).toFixed(2);

    let cheshta = 30;
    const spd = pv.speed ?? 0;
    if (p === "Sun") cheshta = +(ayana / 2).toFixed(2);
    else if (p === "Moon") cheshta = +(paksha / 2).toFixed(2);
    else {
      const ms = MEAN_SPD_5[p];
      cheshta = spd < 0 ? 60 : Math.abs(spd) < ms * 0.25 ? 15 : spd > ms * 1.15 ? 45 : spd >= ms * 0.75 ? 30 : 20;
    }
    const naisargika = NAISARGIKA_7[p];
    let drik = 0;
    for (const o of AV_PLANETS) {
      if (o === p) continue;
      const v = drishtiVirupa(o, lp - (pls[o].longitude ?? 0));
      drik += isBen(o) ? v / 4 : -v / 4;
    }
    drik = +drik.toFixed(2);
    const total = +(sthana + dig + kala + cheshta + naisargika + drik).toFixed(2);
    totals[p] = total;
    const req = REQ_SHAD_7[p];
    return {
      planet: p, sthana, dig, kala, cheshta, naisargika, drik,
      total, rupas: +(total / 60).toFixed(2), required: req, required_rupas: +(req / 60).toFixed(2),
      ratio: +(total / req).toFixed(2), strong: total >= req, rank: 1,
    };
  });
  [...shadbala].sort((a, b) => b.total - a.total).forEach((r, i) => { r.rank = i + 1; });

  const bhavabala = madhya.map((mLon: number, hIdx: number) => {
    const house = hIdx + 1;
    const si = Math.floor((((mLon % 360) + 360) % 360) / 30);
    const lord = SIGN_LORDS_12[si];
    const adhipati = +(totals[lord] ?? 300).toFixed(2);
    const ideal = [2, 5, 6, 10].includes(si) ? 1 : [3, 11].includes(si) ? 4 : si === 7 ? 7 : 10;
    const hDist = Math.abs((((house - ideal + 6) % 12 + 12) % 12) - 6);
    const bDig = +((6 - hDist) * 10).toFixed(2);
    let bDrik = 0;
    for (const o of AV_PLANETS) {
      const v = drishtiVirupa(o, mLon - (pls[o].longitude ?? 0));
      bDrik += (o === "Jupiter" || o === "Mercury") ? v : (isBen(o) ? v / 4 : -v / 4);
    }
    bDrik = +bDrik.toFixed(2);
    const total = +(adhipati + bDig + bDrik).toFixed(2);
    return { house, sign: SIGNS[si], lord, bhavadhipati: adhipati, bhava_dig: bDig, bhava_drik: bDrik, total, rupas: +(total / 60).toFixed(2), rank: 1 };
  });
  [...bhavabala].sort((a, b) => b.total - a.total).forEach((r, i) => { r.rank = i + 1; });
  return { shadbala, bhavabala, strongest_planet: [...shadbala].sort((a, b) => a.rank - b.rank)[0].planet, strongest_house: [...bhavabala].sort((a, b) => a.rank - b.rank)[0].house };
}

const LK_PLANET_ORDER = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn", "Rahu", "Ketu"];
const PAKKA_GHAR_9: Record<string, number[]> = {
  Sun: [1], Moon: [4], Mars: [3, 8], Mercury: [7], Jupiter: [2],
  Venus: [7], Saturn: [8], Rahu: [12], Ketu: [6],
};

function buildClientLalKitab(c: any) {
  if (!c?.planets) return null;
  const natal_houses: Record<string, number> = {};
  const planets: any[] = [];
  for (const p of LK_PLANET_ORDER) {
    const pv = c.planets[p];
    if (!pv) continue;
    const h = pv.house;
    natal_houses[p] = h;
    planets.push({
      planet: p,
      house: h,
      pakka_ghar: (PAKKA_GHAR_9[p] || []).includes(h),
      title_hi: "",
      theme: "",
    });
  }
  const occupied = new Set(Object.values(natal_houses));
  const empty_houses = Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => !occupied.has(h));
  return { planets, varshphal: { natal_houses }, empty_houses, pakka_ghar_map: PAKKA_GHAR_9 };
}

function LkHousesChart({ houses }: { houses: Record<string, number> }) {
  const { abbr } = useI18n();
  const bySign: Record<number, string[]> = {};
  for (let i = 0; i < 12; i++) bySign[i] = [];
  for (const [p, h] of Object.entries(houses)) {
    if (h >= 1 && h <= 12) bySign[h - 1].push(abbr(p));
  }
  return <NorthChart lagna={0} bySign={bySign} />;
}
export const isCurrent = (p: { start: string; end: string }) => { const n = new Date(); return new Date(p.start) <= n && n < new Date(p.end); };

export function VimshottariView({ d }: { d: any }) {
  const { t, T, fmtD } = useI18n();
  const [openMd, setOpenMd] = useState<Record<number, boolean>>(() => Object.fromEntries((d?.mahadashas || []).map((m: any, i: number) => [i, isCurrent(m)])));
  const [openAd, setOpenAd] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {};
    (d?.mahadashas || []).forEach((m: any, i: number) => (m.sub || []).forEach((a: any, j: number) => { if (isCurrent(a)) o[`${i}-${j}`] = true; }));
    return o;
  });
  const [openPd, setOpenPd] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {};
    (d?.mahadashas || []).forEach((m: any, i: number) => (m.sub || []).forEach((a: any, j: number) => (a.sub || []).forEach((p: any, k: number) => {
      if (isCurrent(p)) o[`${i}-${j}-${k}`] = true;
    })));
    return o;
  });
  if (!d) return null;
  return (
    <>
      <div className="summary">
        <div className="stat"><span>{t("birth_dasha")}</span><b>{T(d.birth_dasha.lord)} · {d.birth_dasha.balance_years.toFixed(2)} {t("yrs_left")}</b></div>
        <div className="stat"><span>{t("running_now")}</span><b>{d.current.map(T).join(" / ") || "—"}</b></div>
      </div>
      <p className="note">{t("dasha_hint")}</p>
      <div style={{ overflow: "auto" }}>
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
      </div>
    </>
  );
}

export function CharaDashaView({ chara }: { chara: any }) {
  const { t, T, fmtD, lang } = useI18n();
  const [openChara, setOpenChara] = useState<Record<number, boolean>>(() => {
    const o: Record<number, boolean> = {};
    (chara?.mahadashas || []).forEach((m: any, i: number) => { if (isCurrent(m)) o[i] = true; });
    return o;
  });
  if (!chara) return null;
  return (
    <div>
      <div className="summary">
        <div className="stat"><span>{lang === "hi" ? "दशा क्रम" : "Sequence"}</span><b>{chara.direction === "direct" ? (lang === "hi" ? "सीधा (सव्य)" : "Direct") : (lang === "hi" ? "उल्टा (अपसव्य)" : "Reverse")}</b></div>
        <div className="stat"><span>{t("running_now")}</span><b>{chara.current.map(T).join(" / ") || "—"}</b></div>
      </div>
      <div style={{ marginBottom: 14 }}>
        <span className="note" style={{ marginRight: 8 }}>{lang === "hi" ? "चर कारक:" : "Chara Karakas:"}</span>
        {Object.entries<string>(chara.karakas).map(([k, p]) => (
          <span key={k} className="chip gray">{k}: {T(p)}</span>
        ))}
      </div>
      <p className="note">{lang === "hi" ? "अंतरदशा देखने के लिए किसी राशि दशा पर क्लिक करें।" : "Click any Rashi Mahadasha to expand its 12 Antardashas."}</p>
      <div style={{ overflow: "auto" }}>
        <table><tbody>
          <tr><th>{t("period")}</th><th>{t("lord")}</th><th>{lang === "hi" ? "अवधि" : "Years"}</th><th>{t("start")}</th><th>{t("end")}</th></tr>
          {chara.mahadashas.map((md: any, i: number) => [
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
  );
}

export function YoginiDashaView({ yogini }: { yogini: any }) {
  const { t, T, fmtD, lang } = useI18n();
  const [openYogMd, setOpenYogMd] = useState<Record<number, boolean>>(() => {
    const o: Record<number, boolean> = {};
    (yogini?.mahadashas || []).forEach((m: any, i: number) => { if (isCurrent(m)) o[i] = true; });
    return o;
  });
  const [openYogAd, setOpenYogAd] = useState<Record<string, boolean>>(() => {
    const o: Record<string, boolean> = {};
    (yogini?.mahadashas || []).forEach((m: any, i: number) => {
      (m.sub || []).forEach((a: any, j: number) => { if (isCurrent(a)) o[`${i}-${j}`] = true; });
    });
    return o;
  });
  if (!yogini) return null;
  const yog = (name: string) => (lang === "hi" ? (YOGINI_HI[name] || name) : name);
  return (
    <div>
      <div className="summary">
        <div className="stat"><span>{t("birth_dasha")}</span><b>{yog(yogini.birth_dasha.yogini)} ({T(yogini.birth_dasha.lord)}) · {yogini.birth_dasha.balance_years.toFixed(2)} {t("yrs_left")}</b></div>
        <div className="stat"><span>{t("running_now")}</span><b>{yogini.current.map((c: any) => `${yog(c.yogini)} (${T(c.lord)})`).join(" / ") || "—"}</b></div>
      </div>
      <p className="note">{t("dasha_hint")}</p>
      <div style={{ overflow: "auto" }}>
        <table><tbody>
          <tr><th>{t("period")}</th><th>{t("lord")}</th><th>{lang === "hi" ? "अवधि" : "Years"}</th><th>{t("start")}</th><th>{t("end")}</th></tr>
          {yogini.mahadashas.map((md: any, i: number) => [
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
  );
}

export function JaiminiChartsView({
  j,
  c,
  style,
  setStyle,
}: {
  j: any;
  c: any;
  style: ChartStyle;
  setStyle?: (s: ChartStyle) => void;
}) {
  const { t, T, lang } = useI18n();
  const labels = useLabels();
  if (!j?.karakamsa || !j?.swamsa || !j?.arudha_chart) return null;

  const lbl = (k: string, en: string, hi: string) => (t(k) === k ? (lang === "hi" ? hi : en) : t(k));
  const lagnaIdx = c.lagna.sign_index - 1;
  const km = j.karakamsa;
  const sw = j.swamsa;
  const ac = j.arudha_chart;
  const retro = Object.fromEntries(Object.entries<any>(c.planets).map(([p, v]) => [p, v.retrograde && !["Rahu", "Ketu"].includes(p)]));

  const kmSigns = Object.fromEntries(Object.entries<any>(km.planets).map(([p, v]) => [p, v.sign_index - 1]));
  const swSigns = Object.fromEntries(Object.entries<any>(sw.planets).map(([p, v]) => [p, v.sign_index - 1]));
  const arBySignIdx: Record<number, string[]> = Object.fromEntries(
    SIGNS.map((s, i) => [i, ac.by_sign?.[s] || []]),
  );
  const alIdx = SIGNS.indexOf(ac.al_sign);

  return (
    <div>
      <div className="summary">
        <div className="stat"><span>{lang === "hi" ? "आत्मकारक (AK)" : "Atmakaraka (AK)"}</span><b>{T(km.atmakaraka)}</b></div>
        <div className="stat"><span>{lang === "hi" ? "कारकांश / स्वांश लग्न" : "Karakamsa / Swamsa Lagna"}</span><b>{T(km.lagna_sign)}</b></div>
        <div className="stat"><span>{lang === "hi" ? "आरूढ़ लग्न (AL)" : "Arudha Lagna (AL)"}</span><b>{T(ac.al_sign)}</b></div>
        <div className="stat"><span>{lang === "hi" ? "उपपद लग्न (UL)" : "Upapada Lagna (UL)"}</span><b>{T(ac.ul_sign)}</b></div>
        <div className="stat"><span>{lang === "hi" ? "इष्ट देवता संकेतक (12वाँ स्वांश)" : "Ishta Indicator (12th Swamsa)"}</span><b>{T(sw.ishta_sign)} · {(sw.ishta_planets || []).map(T).join(", ")}</b></div>
      </div>

      {setStyle && <ChartStylePicker style={style} setStyle={setStyle} />}

      <div className="charts" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", marginBottom: 16 }}>
        <div className="chartbox">
          <div className="cap">{lbl("karakamsa_chart", "Karakamsa Chart (D1 from AK D9)", "कारकांश कुंडली (AK नवांश से D1)")} · {T(km.lagna_sign)}</div>
          <Kundli style={style} lagna={km.lagna_sign_index - 1} bySign={labels(kmSigns, retro)} centerLabel={lang === "hi" ? "कारकांश" : "Karakamsa"} />
        </div>
        <div className="chartbox">
          <div className="cap">{lbl("swamsa_chart", "Swamsa Chart (D9 from AK D9)", "स्वांश कुंडली (AK नवांश से D9)")} · {T(sw.lagna_sign)}</div>
          <Kundli style={style} lagna={sw.lagna_sign_index - 1} bySign={labels(swSigns)} centerLabel={lang === "hi" ? "स्वांश" : "Swamsa"} />
        </div>
        <div className="chartbox">
          <div className="cap">{lbl("arudha_chart", "Arudha Padas Chart (AL–UL)", "आरूढ़ पद चक्र (AL–UL)")}</div>
          <Kundli style={style} lagna={lagnaIdx} bySign={arBySignIdx} centerLabel={lang === "hi" ? "आरूढ़ पद" : "Arudha Padas"} />
        </div>
        <div className="chartbox">
          <div className="cap">{lbl("arudha_lagna_chart", "Arudha Lagna (AL) Chart", "आरूढ़ लग्न (AL) कुंडली")} · {T(ac.al_sign)}</div>
          <Kundli style={style} lagna={alIdx >= 0 ? alIdx : lagnaIdx} bySign={labels(kmSigns, retro)} centerLabel="AL" />
        </div>
      </div>

      <h3>{lang === "hi" ? "कारकांश एवं स्वांश में ग्रह स्थिति" : "Karakamsa & Swamsa Planetary Houses"}</h3>
      <div style={{ overflow: "auto", marginBottom: 16 }}>
        <table><tbody>
          <tr>
            <th>{t("graha")}</th>
            <th>{lang === "hi" ? "चर कारक" : "Karaka"}</th>
            <th>{t("sign")} (D1)</th>
            <th>{lang === "hi" ? "राशि भाव" : "Rashi H"}</th>
            <th>{lang === "hi" ? "कारकांश भाव" : "Karakamsa H"}</th>
            <th>D9 {t("sign")}</th>
            <th>{lang === "hi" ? "स्वांश भाव" : "Swamsa H"}</th>
          </tr>
          {Object.entries<any>(km.planets).map(([p, kv]) => {
            const sv = sw.planets?.[p];
            return (
              <tr key={p}>
                <td><b>{T(p)}</b></td>
                <td>{kv.karaka ? <span className="chip">{kv.karaka}</span> : <span className="note">—</span>}</td>
                <td>{T(kv.sign)}</td>
                <td>{kv.rashi_house}</td>
                <td><b>{kv.house}</b></td>
                <td>{sv ? T(sv.sign) : "—"}</td>
                <td><b>{sv ? sv.house : "—"}</b></td>
              </tr>
            );
          })}
        </tbody></table>
      </div>

      <div className="grid2">
        <div>
          <h3>{t("karakas")}</h3>
          <div style={{ overflow: "auto" }}>
            <table><tbody>
              <tr><th>{lang === "hi" ? "कारक" : "Karaka"}</th><th>{t("graha")}</th><th>{t("meaning")}</th></tr>
              {Object.entries<any>(j.karakas).map(([k, v]) => (
                <tr key={k}><td><b>{k}</b></td><td>{T(v.planet)}</td><td className="note">{v.meaning}</td></tr>
              ))}
            </tbody></table>
          </div>
        </div>
        <div>
          <h3>{t("arudhas")}</h3>
          <div style={{ overflow: "auto" }}>
            <table><tbody>
              <tr><th>{lang === "hi" ? "पद" : "Pada"}</th><th>{t("sign")}</th><th>{lang === "hi" ? "लग्न से" : "From Lagna"}</th><th>{lang === "hi" ? "AL से" : "From AL"}</th><th>{t("occupants")}</th></tr>
              {ac.rows.map((rw: any) => (
                <tr key={rw.pada}>
                  <td><b>{rw.pada}</b></td>
                  <td>{T(rw.sign)}</td>
                  <td>{t("house")} {rw.house_from_lagna}</td>
                  <td>{rw.house_from_al}</td>
                  <td className="note">{rw.occupants.map(T).join(", ") || "—"}</td>
                </tr>
              ))}
            </tbody></table>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ChartTab({ c, d, kundli }: { c: any; d?: any; kundli?: K }) {
  const { t, T, abbr, lang } = useI18n();
  const labels = useLabels();
  const topRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<ChartStyle>("north");
  const [westernStyle, setWesternStyle] = useState<"wheel" | ChartStyle>("wheel");
  const [sec, setSec] = useState<"lagna" | "chalit" | "ashtakvarga" | "prasthara" | "madhya" | "kp_cusp" | "friendship" | "bala" | "vargas" | "vim" | "chara" | "yogini" | "lalkitab" | "jaimini" | "sarvatobhadra" | "western" | "astro_sketch" | "upagraha" | "transit">("lagna");
  const [avPlanet, setAvPlanet] = useState<string>("Sun");
  const [maitriMode, setMaitriMode] = useState<"panchadha" | "natural" | "temporary" | "all">("panchadha");

  const birthKey = kundli ? `${kundli.datetime_local}|${kundli.tz}|${kundli.lat}|${kundli.lon}|${kundli.settings?.ayanamsa || "lahiri"}|${kundli.settings?.node || "mean"}|${lang}` : "";
  const [details, setDetails] = useState<any>(() => (birthKey ? CHART_DETAILS_CACHE.get(birthKey) ?? null : null));
  const [detErr, setDetErr] = useState("");

  useEffect(() => {
    if (!kundli || !birthKey) return;
    if (sec !== "chara" && sec !== "yogini" && sec !== "lalkitab" && sec !== "western" && sec !== "upagraha" && sec !== "transit" && sec !== "kp_cusp" && sec !== "bala") return;
    const cached = CHART_DETAILS_CACHE.get(birthKey);
    const needDetails = !cached || (sec === "bala" && !c.bala && !cached.bala);
    if (!needDetails && cached && cached.kp_cusp_aspects && cached.yogini && cached.lalkitab) { setDetails(cached); setDetErr(""); return; }
    let cancelled = false;
    setDetErr("");
    const body = { ...birthOf(kundli), lang, at: nowIn(kundli.tz) };
    (needDetails ? api("/chart/details", body) : Promise.resolve(cached))
      .then(async (res) => {
        if (!res?.kp_cusp_aspects) {
          const kp = await api("/report/kp", body);
          res = { ...res, kp_cusp_aspects: kp?.cusp_aspects };
        }
        if (!res?.yogini) {
          const sys = await api("/dasha/systems", body);
          res = { ...res, yogini: sys?.yogini };
        }
        if (!res?.lalkitab) {
          const lk = await api("/report/lal-kitab", body);
          res = { ...res, lalkitab: lk };
        }
        if (CHART_DETAILS_CACHE.size >= 20) {
          const oldest = CHART_DETAILS_CACHE.keys().next().value;
          if (oldest !== undefined) CHART_DETAILS_CACHE.delete(oldest);
        }
        CHART_DETAILS_CACHE.set(birthKey, res);
        if (!cancelled) setDetails(res);
      })
      .catch((e: any) => { if (!cancelled) setDetErr(e.message); });
    return () => { cancelled = true; };
  }, [sec, birthKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const show = (k: typeof sec) => sec === k;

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
  const shortSign = (s: string) => (lang === "en" ? s.slice(0, 3) : T(s));
  const av = c.ashtakavarga;
  const madhyaRows = c.bhav_madhya_aspects || [];
  const prList = avPlanet === "ALL" ? AV_PLANETS : [avPlanet];

  const menuItems: { id: typeof sec | "print_pdf"; label: string; onClick?: () => void }[] = [
    { id: "lagna", label: lbl("chart_lagna_chandra", "Lagna & Chandra Charts", "लग्न एवं चन्द्र कुंडलियाँ") },
    { id: "chalit", label: lbl("chalit_table_chart", "Chalit Table & Chart", "चलित कुंडली एवं तालिका") },
    { id: "prasthara", label: lbl("prasthara_title", "Prastharashtakvarga Table", "प्रस्ताराष्टकवर्ग तालिका") },
    { id: "ashtakvarga", label: lbl("ashtakvarga_table", "Ashtakvarga Table", "अष्टकवर्ग तालिका") },
    { id: "madhya", label: lbl("aspect_bhav_madhya", "Aspect On Bhav Madhya", "भाव मध्य पर दृष्टि") },
    ...(kundli ? [{ id: "kp_cusp" as const, label: lbl("kp_cusp_aspects", "Aspect On KP Cusp", "कृष्णमूर्ति पद्धति भाव दृष्टि") }] : []),
    { id: "vargas", label: lbl("shodashvarga", "Shodashvarga Charts", "षोडशवर्ग कुंडलियाँ") },
    { id: "friendship", label: lbl("friendship_table", "Friendship Table", "मैत्री चक्र") },
    ...(d ? [{ id: "vim" as const, label: lbl("dasha_vimshottari", "Vimshottari Dasha", "विंशोत्तरी दशा") }] : []),
    { id: "bala", label: lbl("bala_title", "Shad Bala & Bhav Bala", "षड्बल एवं भाव बल") },
    ...(kundli ? [
      { id: "chara" as const, label: lbl("dasha_chara", "Char Dasha", "चर दशा") },
      { id: "yogini" as const, label: lbl("dasha_yogini", "Yogini Dasha", "योगिनी दशा") },
      { id: "western" as const, label: lbl("western_system", "Western System", "पाश्चात्य पद्धति (सायन)") },
      { id: "astro_sketch" as const, label: lbl("astro_sketch", "Astro Sketch", "एस्ट्रो स्केच (दृश्य कुंडली)") },
      { id: "upagraha" as const, label: lbl("upagraha_chart", "Satellite Chart (Upagrahas)", "उपग्रह चक्र (धूम, गुलिक, मांदी आदि)") },
      { id: "sarvatobhadra" as const, label: lbl("print_sarvatobhadra", "Print Sarvatobhadra Chakra", "सर्वतोभद्र चक्र (प्रिंट)") },
      { id: "transit" as const, label: lbl("transit_today", "Transit Today", "आज का गोचर") },
    ] : []),
    { id: "lalkitab", label: lbl("lalkitab_chart_houses", "Lal Kitab Chart & Planets Houses", "लाल किताब कुंडली एवं ग्रह भाव") },
    ...(c.jaimini ? [{ id: "jaimini" as const, label: lbl("jaimini_charts", "Jaimini (Karakamsa, Swamsa & Arudha)", "जैमिनी (कारकांश, स्वांश एवं आरूढ़)") }] : []),
    { id: "print_pdf", label: t("print"), onClick: () => window.print() },
  ];

  return (
    <div ref={topRef}>
      {show("lagna") && (
        <>
          <div className="summary">
            <div className="stat"><span>{t("lagna")}</span><b>{T(c.lagna.sign)} {c.lagna.degree_in_sign}</b></div>
            <div className="stat"><span>{t("moon_sign")}</span><b>{T(m.sign)}</b></div>
            <div className="stat"><span>{t("nakshatra")}</span><b>{T(m.nakshatra.name)} · {t("pada")} {m.nakshatra.pada}</b></div>
            <div className="stat"><span>{t("ayanamsa")} ({c.ayanamsa.name})</span><b>{c.ayanamsa.dms}</b></div>
            <div className="stat"><span>{t("doshas")}</span><b>
              {ds.manglik.present && <span className="chip bad">{t("manglik")}</span>}
              {!ds.manglik.present && ds.manglik.cancelled && <span className="chip good" title={ds.manglik.cancellations?.map((x: any) => lang === "hi" ? x.hi : x.en).join(" ")}>{t("manglik")} ({t("cancelled")})</span>}
              {ds.kaal_sarp.present && <span className="chip bad">{t("kaal_sarp")}{ds.kaal_sarp.type ? ` · ${lang === "hi" ? ds.kaal_sarp.type_hi : ds.kaal_sarp.type}` : ""}</span>}
              {!ds.kaal_sarp.present && ds.kaal_sarp.cancelled && <span className="chip good" title={ds.kaal_sarp.cancellations?.map((x: any) => lang === "hi" ? x.hi : x.en).join(" ")}>{t("kaal_sarp")} ({t("cancelled")})</span>}
              {!ds.manglik.present && !ds.manglik.cancelled && !ds.kaal_sarp.present && !ds.kaal_sarp.cancelled && <span className="chip good">{t("none")}</span>}</b></div>
          </div>
          <ChartStylePicker style={style} setStyle={setStyle} />
          <div className="charts" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))" }}>
            <div className="chartbox"><div className="cap">{t("d1")}</div><Kundli style={style} lagna={lagnaIdx} bySign={planetLabels} centerLabel={lang === "hi" ? "राशि / लग्न" : "Rashi / Lagna"} /></div>
            <div className="chartbox"><div className="cap">{lbl("chandra_chart", "Chandra Chart (Moon Chart)", "चन्द्र कुंडली (राशि चक्र)")} · {T(m.sign)}</div><Kundli style={style} lagna={moonIdx} bySign={planetLabels} centerLabel={lang === "hi" ? "चन्द्र कुंडली" : "Chandra"} /></div>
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
        </>
      )}

      {show("chalit") && (
        <div>
          <h3>{lbl("chalit_table_chart", "Chalit Table & Chart", "चलित कुंडली एवं तालिका")}</h3>
          <p className="note">
            {lang === "hi"
              ? "श्रीपति भाव चलित कुंडली, भाव आरंभ (संधि) एवं भाव मध्य स्पष्ट तथा राशि से भाव परिवर्तन तालिका।"
              : "Sripati Bhava Chalit chart, Bhava Sandhi (start), Bhava Madhya (midpoint) cusps, and Rashi-to-Chalit house shifts."}
          </p>
          <ChartStylePicker style={style} setStyle={setStyle} />
          <div className="charts" style={{ maxWidth: 820, margin: "0 auto 14px" }}>
            <div className="chartbox"><div className="cap">{lbl("chalit_chart", "Bhava Chalit Chart (Sripati)", "भाव चलित कुंडली (श्रीपति)")}</div><Kundli style={style} lagna={lagnaIdx} bySign={labels(chalitMap, retro)} centerLabel={lang === "hi" ? "भाव चलित" : "Chalit"} /></div>
            <div className="chartbox"><div className="cap">{t("d1")}</div><Kundli style={style} lagna={lagnaIdx} bySign={planetLabels} centerLabel={lang === "hi" ? "राशि / लग्न" : "Rashi / Lagna"} /></div>
          </div>

          {c.chalit && (
            <p style={{ marginTop: 8 }}>
              <b>{lbl("chalit_shifts", "Chalit House Shifts", "भाव चलित परिवर्तन")}:</b>{" "}
              {c.chalit.shifted.length === 0
                ? <span className="note">{lbl("no_chalit_shifts", "All planets remain in the same house as the Lagna chart.", "सभी ग्रह लग्न कुंडली के समान भाव में ही स्थित हैं।")}</span>
                : c.chalit.shifted.map((s: any) => (
                  <span key={s.planet} className="chip mixed">{T(s.planet)}: H{s.rashi_house} → H{s.chalit_house}</span>
                ))}
            </p>
          )}

          {c.chalit?.cusps && (
            <>
              <h3>{lbl("bhava_cusps", "Bhava Chalit Cusps (Sripati)", "भाव चलित स्पष्ट (श्रीपति कस्प)")}</h3>
              <div style={{ overflow: "auto" }}><table><tbody>
                <tr>
                  <th>{t("house")}</th>
                  <th>{lbl("bhava_sandhi", "Start (Sandhi)", "भाव आरंभ (संधि)")}</th>
                  <th>{lbl("bhava_madhya", "Midpoint (Madhya)", "भाव मध्य")}</th>
                  <th>{t("lord")}</th>
                  <th>{t("occupants")}</th>
                </tr>
                {c.chalit.cusps.map((cs: any) => (
                  <tr key={cs.house}>
                    <td><b>{cs.house}</b></td>
                    <td>{T(cs.sandhi_sign)} {cs.sandhi_deg}</td>
                    <td>{T(cs.madhya_sign)} {cs.madhya_deg}</td>
                    <td>{T(cs.lord)}</td>
                    <td>{cs.planets.map(T).join(", ") || "—"}</td>
                  </tr>
                ))}
              </tbody></table></div>
            </>
          )}

          <h3 style={{ marginTop: 18 }}>{lbl("chalit_house", "Chalit House", "चलित भाव")} — {t("positions")}</h3>
          <div style={{ overflow: "auto" }}><table><tbody>
            <tr>
              <th>{t("graha")}</th>
              <th>{t("sign")}</th>
              <th>{t("degree")}</th>
              <th>{t("house")}</th>
              <th>{lbl("chalit_house", "Chalit House", "चलित भाव")}</th>
              <th>{lbl("status", "Status", "स्थिति")}</th>
            </tr>
            {Object.entries<any>(c.planets).map(([p, v]) => {
              const chH = v.chalit_house ?? v.house;
              const shifted = chH !== v.house;
              return (
                <tr key={p}>
                  <td><b>{T(p)}</b></td>
                  <td>{T(v.sign)}</td>
                  <td>{v.degree_in_sign}</td>
                  <td>{v.house}</td>
                  <td><b>{chH}</b></td>
                  <td><span className={`chip ${shifted ? "mixed" : "good"}`}>{shifted ? `${lbl("chalit_shifted", "Shifted", "परिवर्तित")} (H${v.house} → H${chH})` : lbl("chalit_same", "Same", "अपरिवर्तित")}</span></td>
                </tr>
              );
            })}
          </tbody></table></div>
        </div>
      )}

      {show("friendship") && (() => {
        const fr = c.friendship || buildClientFriendship(c.planets);
        const relLabel = (code: string) => {
          if (code === "self") return "—";
          if (code === "great_friend") return lbl("great_friend", "Great Friend", "अधिमित्र");
          if (code === "great_enemy") return lbl("great_enemy", "Great Enemy", "अधिशत्रु");
          if (code === "friend") return lang === "hi" ? "मित्र" : "Friend";
          if (code === "enemy") return lang === "hi" ? "शत्रु" : "Enemy";
          return lang === "hi" ? "सम" : "Neutral";
        };
        const renderMatrix = (title: string, matrix: Record<string, Record<string, string>>) => (
          <div style={{ marginBottom: 18 }}>
            <h4>{title}</h4>
            <div style={{ overflow: "auto" }}>
              <table><tbody>
                <tr>
                  <th>{t("graha")}</th>
                  {fr.planets.map((p: string) => <th key={p}>{T(p)}</th>)}
                </tr>
                {fr.planets.map((p1: string) => (
                  <tr key={p1}>
                    <td><b>{T(p1)}</b></td>
                    {fr.planets.map((p2: string) => {
                      const code = matrix[p1]?.[p2] || "neutral";
                      return (
                        <td key={p2}>
                          {code === "self"
                            ? <span className="note">—</span>
                            : <span className={`chip ${MAITRI_CHIP[code] || "gray"}`}>{relLabel(code)}</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody></table>
            </div>
          </div>
        );
        return (
          <div>
            <h3>{lbl("friendship_table", "Friendship Table", "मैत्री चक्र")}</h3>
            <p className="note">{lbl("friendship_note", "BPHS 5-Fold Planetary Friendship combining Permanent and Temporary relationships.", "बृहत्पाराशर होराशास्त्र के अनुसार नैसर्गिक, तात्कालिक एवं पंचधा ग्रह मैत्री तालिका।")}</p>
            <div className="subtabs noprint" style={{ marginBottom: 12 }}>
              <button className={maitriMode === "panchadha" ? "on" : ""} onClick={() => setMaitriMode("panchadha")}>{lbl("panchadha_maitri", "5-Fold Friendship", "पंचधा मैत्री")}</button>
              <button className={maitriMode === "natural" ? "on" : ""} onClick={() => setMaitriMode("natural")}>{lbl("naisargika_maitri", "Permanent Friendship", "नैसर्गिक मैत्री")}</button>
              <button className={maitriMode === "temporary" ? "on" : ""} onClick={() => setMaitriMode("temporary")}>{lbl("tatkalika_maitri", "Temporary Friendship", "तात्कालिक मैत्री")}</button>
              <button className={maitriMode === "all" ? "on" : ""} onClick={() => setMaitriMode("all")}>{lang === "hi" ? "सभी तालिकाएँ" : "All 3 Tables"}</button>
            </div>
            {(maitriMode === "panchadha" || maitriMode === "all") && renderMatrix(lbl("panchadha_maitri", "5-Fold Friendship", "पंचधा मैत्री"), fr.panchadha)}
            {(maitriMode === "natural" || maitriMode === "all") && renderMatrix(lbl("naisargika_maitri", "Permanent Friendship", "नैसर्गिक मैत्री"), fr.natural)}
            {(maitriMode === "temporary" || maitriMode === "all") && renderMatrix(lbl("tatkalika_maitri", "Temporary Friendship", "तात्कालिक मैत्री"), fr.temporary)}
          </div>
        );
      })()}

      {show("ashtakvarga") && av && (() => {
        const savBySign: Record<number, string[]> = Object.fromEntries(
          Array.from({ length: 12 }, (_, i) => [i, [String(av.sav[i])]]),
        );
        return (
          <div>
            <h3>{lbl("ashtakvarga_table", "Ashtakvarga Table", "अष्टकवर्ग तालिका")}</h3>
            <p className="note">{lbl("ashtakvarga_note", "Complete Bhinnashtakavarga (BAV) bindus for all 7 planets and total Sarvashtakavarga (SAV) points across all 12 signs & houses.", "सभी 7 ग्रहों के भिन्नाष्टकवर्ग (BAV) बिंदु एवं सभी 12 राशियों व भावों में कुल सर्वाष्टकवर्ग (SAV) बल।")}</p>
            <ChartStylePicker style={style} setStyle={setStyle} />
            <div className="charts" style={{ maxWidth: 380, margin: "0 auto 14px", gridTemplateColumns: "1fr" }}>
              <div className="chartbox">
                <div className="cap">{t("sav")}</div>
                <Kundli style={style} lagna={lagnaIdx} bySign={savBySign} centerLabel="SAV" />
              </div>
            </div>

            <div style={{ overflow: "auto", marginBottom: 18 }}>
              <table><tbody>
                <tr>
                  <th>{t("graha")}</th>
                  {SIGNS.map((s) => <th key={s}>{shortSign(s)}</th>)}
                  <th>Σ</th>
                </tr>
                {AV_PLANETS.map((p) => {
                  const row: number[] = av.bav?.[p] || [];
                  const total = row.reduce((a, b) => a + b, 0);
                  return (
                    <tr key={p}>
                      <td><b>{T(p)}</b></td>
                      {row.map((val, i) => (
                        <td key={i} style={val >= 5 ? { color: "var(--good)", fontWeight: 700 } : val <= 2 ? { color: "var(--bad)", fontWeight: 700 } : undefined}>
                          {val}
                        </td>
                      ))}
                      <td><b>{total}</b></td>
                    </tr>
                  );
                })}
                <tr className="cur">
                  <td><b>SAV (Σ)</b></td>
                  {av.sav.map((x: number, i: number) => (
                    <td key={i} style={x >= 30 ? { color: "var(--good)", fontWeight: 700 } : x < 25 ? { color: "var(--bad)", fontWeight: 700 } : { fontWeight: 700 }}>
                      {x}
                    </td>
                  ))}
                  <td><b>{av.sav.reduce((a: number, b: number) => a + b, 0)}</b></td>
                </tr>
              </tbody></table>
            </div>

            <h4>{t("sav")} — {t("houses_title")}</h4>
            <div style={{ overflow: "auto" }}>
              <table><tbody>
                <tr>
                  <th>{t("house")}</th>
                  <th>{t("sign")}</th>
                  <th>{t("lord")}</th>
                  <th>{lang === "hi" ? "सर्वाष्टकवर्ग (SAV)" : "SAV Bindus"}</th>
                  <th>{lbl("status", "Status", "स्थिति")}</th>
                </tr>
                {c.houses.map((h: any) => {
                  const pts = av.sav[SIGNS.indexOf(h.sign)] ?? 0;
                  const cls = pts >= 30 ? "good" : pts < 25 ? "bad" : "mixed";
                  const txt = pts >= 30
                    ? (lang === "hi" ? "अत्यंत शुभ (≥30)" : "Strong (≥30)")
                    : pts < 25
                      ? (lang === "hi" ? "सावधान (<25)" : "Weak (<25)")
                      : (lang === "hi" ? "संतुलित (25–29)" : "Balanced (25–29)");
                  return (
                    <tr key={h.house}>
                      <td><b>{h.house}</b></td>
                      <td>{T(h.sign)}</td>
                      <td>{T(h.lord)}</td>
                      <td><b>{pts}</b></td>
                      <td><span className={`chip ${cls}`}>{txt}</span></td>
                    </tr>
                  );
                })}
              </tbody></table>
            </div>
          </div>
        );
      })()}

      {show("prasthara") && av?.prasthara && (
        <div>
          <h3>{lbl("prasthara_title", "Prastharashtakvarga Table", "प्रस्ताराष्टकवर्ग तालिका")}</h3>
          <p className="note">{lbl("prasthara_note", "8-contributor (Sun to Saturn & Lagna) bindu matrix (0/1) for each planet's Bhinnashtakavarga and total Sarvashtakavarga.", "प्रत्येक ग्रह के भिन्नाष्टकवर्ग हेतु सूर्य से शनि एवं लग्न (8 योगदानकर्ता) की 0/1 बिंदु तालिका तथा सर्वाष्टकवर्ग योग।")}</p>
          <div className="subtabs noprint" style={{ marginBottom: 12 }}>
            {AV_PLANETS.map((p) => (
              <button key={p} className={avPlanet === p ? "on" : ""} onClick={() => setAvPlanet(p)}>{T(p)} ({av.prasthara[p]?.grand_total})</button>
            ))}
            <button className={avPlanet === "ALL" ? "on" : ""} onClick={() => setAvPlanet("ALL")}>{lang === "hi" ? "सभी (7 ग्रह)" : "All 7 Planets"}</button>
          </div>
          {prList.map((p) => {
            const pr = av.prasthara[p];
            if (!pr) return null;
            return (
              <div key={p} style={{ marginBottom: 18 }}>
                <h4>{T(p)} — {lang === "hi" ? "कुल बिंदु" : "Total Bindus"}: {pr.grand_total}</h4>
                <div style={{ overflow: "auto" }}>
                  <table><tbody>
                    <tr>
                      <th>{lbl("contributor", "Contributor", "योगदानकर्ता")}</th>
                      {SIGNS.map((s) => <th key={s}>{shortSign(s)}</th>)}
                      <th>Σ</th>
                    </tr>
                    {AV_CONTRIBS.map((ct) => {
                      const row: number[] = pr.contributors[ct] || [];
                      return (
                        <tr key={ct}>
                          <td><b>{T(ct)}</b></td>
                          {row.map((val, i) => <td key={i} style={val ? { fontWeight: 700, color: "var(--good)" } : { color: "#b39a82" }}>{val}</td>)}
                          <td><b>{row.reduce((a, b) => a + b, 0)}</b></td>
                        </tr>
                      );
                    })}
                    <tr className="cur">
                      <td><b>{lang === "hi" ? "योग (BAV)" : "Total (BAV)"}</b></td>
                      {pr.totals.map((tot: number, i: number) => <td key={i} style={tot >= 5 ? { color: "var(--good)", fontWeight: 700 } : tot <= 2 ? { color: "var(--bad)", fontWeight: 700 } : { fontWeight: 700 }}>{tot}</td>)}
                      <td><b>{pr.grand_total}</b></td>
                    </tr>
                  </tbody></table>
                </div>
              </div>
            );
          })}
          <h3>{t("sav")}</h3>
          <div style={{ overflow: "auto" }}><table><tbody>
            <tr>{SIGNS.map((s) => <th key={s}>{shortSign(s)}</th>)}<th>Σ</th></tr>
            <tr>{av.sav.map((x: number, i: number) => <td key={i} style={x >= 30 ? { color: "var(--good)", fontWeight: 700 } : x < 25 ? { color: "var(--bad)", fontWeight: 700 } : {}}>{x}</td>)}<td><b>{av.sav.reduce((a: number, b: number) => a + b, 0)}</b></td></tr>
          </tbody></table></div>
        </div>
      )}

      {show("madhya") && (
        <div>
          <h3>{lbl("aspect_bhav_madhya", "Aspect On Bhav Madhya", "भाव मध्य पर दृष्टि")}</h3>
          <p className="note">{lbl("aspect_madhya_note", "Orb aspects and Parashari Drishti cast by natal planets onto each Sripati Bhav Madhya (house midpoint).", "प्रत्येक श्रीपति भाव मध्य पर जन्मकालीन ग्रहों की अंश दृष्टि एवं पराशरीय दृष्टि।")}</p>
          <div style={{ overflow: "auto" }}>
            <table><tbody>
              <tr>
                <th>{t("house")}</th>
                <th>{lbl("bhava_madhya", "Midpoint (Madhya)", "भाव मध्य")}</th>
                <th>{t("graha")}</th>
                <th>{t("sign")}</th>
                <th>{lbl("aspect_type", "Aspect", "दृष्टि")}</th>
                <th>{lbl("orb", "Orb", "अंतर (ऑर्ब)")}</th>
                <th>{lbl("status", "Status", "स्थिति")}</th>
              </tr>
              {madhyaRows.map((x: any, i: number) => (
                <tr key={`${x.house}-${x.planet}-${x.aspect}-${i}`}>
                  <td><b>{x.house}</b></td>
                  <td>{T(x.madhya_sign)} {x.madhya_deg}</td>
                  <td><b>{T(x.planet)}</b></td>
                  <td className="note">{T(x.planet_sign)} ({t("house")} {x.planet_house})</td>
                  <td>{T(x.aspect)}</td>
                  <td className="note">{x.orb_dms}</td>
                  <td><span className={`chip ${NAT[x.nature] || "gray"}`}>{T(x.nature)}</span></td>
                </tr>
              ))}
            </tbody></table>
          </div>
        </div>
      )}

      {show("vargas") && (
        <div>
          <h3>{lbl("shodashvarga", "Shodashvarga Charts", "षोडशवर्ग कुंडलियाँ")}</h3>
          <p className="note">{lbl("shodashvarga_note", "All 16 classical Parashari divisional charts (D1–D60) with their names and life domains.", "पराशरीय ज्योतिष की सभी 16 विभागीय वर्ग कुंडलियाँ (D1 से D60) नाम व विषय सहित।")}</p>
          <ChartStylePicker style={style} setStyle={setStyle} />
          <div className="mini" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14 }}>
            {SHODASH_ORDER.filter((D) => c.vargas?.[D]).map((D) => {
              const vMap = Object.fromEntries(Object.entries<string>(c.vargas[D].planets).map(([p, s]) => [p, SIGNS.indexOf(s)]));
              const vLagna = SIGNS.indexOf(c.vargas[D].lagna);
              return (
                <div key={D} className="chartbox">
                  <div className="cap">{lbl(`varga_${D}`, D, D)}</div>
                  <Kundli style={style} lagna={vLagna} bySign={labels(vMap)} centerLabel={D} />
                </div>
              );
            })}
          </div>
          <h3 style={{ marginTop: 18 }}>{t("vargas_all")}</h3>
          <div style={{ overflow: "auto" }}><table><tbody>
            <tr><th>{t("graha")}</th>{SHODASH_ORDER.filter((D) => c.vargas?.[D]).map((D) => <th key={D}>{D}</th>)}</tr>
            <tr><td><b>{T("Lagna")}</b></td>{SHODASH_ORDER.filter((D) => c.vargas?.[D]).map((D) => <td key={D}>{shortSign(c.vargas[D].lagna)}</td>)}</tr>
            {Object.keys(c.planets).map((p) => (
              <tr key={p}><td><b>{T(p)}</b></td>{SHODASH_ORDER.filter((D) => c.vargas?.[D]).map((D) => <td key={D}>{shortSign(c.vargas[D].planets[p])}</td>)}</tr>
            ))}
          </tbody></table></div>
        </div>
      )}

      {show("vim") && d && (
        <div>
          <VimshottariView d={d} />
        </div>
      )}

      {(sec === "chara" || sec === "yogini" || sec === "lalkitab" || sec === "western" || sec === "upagraha" || sec === "transit" || sec === "kp_cusp") && detErr && <p className="err" style={{ display: "block" }}>{detErr}</p>}
      {((sec === "chara" || sec === "western" || sec === "upagraha" || sec === "transit") && !details && !detErr) || (sec === "kp_cusp" && !details?.kp_cusp_aspects && !detErr) || (sec === "yogini" && !details?.yogini && !detErr)
        ? <div className="empty">{t("loading")}</div>
        : null}

      {show("bala") && (() => {
        const bala = c.bala || details?.bala || buildClientBala(c, kundli);
        if (!bala) return null;
        return (
          <div>
            <h3>{lbl("bala_title", "Shad Bala & Bhav Bala", "षड्बल एवं भाव बल")}</h3>
            <p className="note">{lbl("bala_note", "Parashari six-fold planetary strength and 12-house Bhava Bala in Shashtiamshas and Rupas.", "पराशरीय षड्बल (6-स्तरीय ग्रह बल) एवं द्वादश भाव बल — षष्ट्यांश व रूप में।")}</p>
            <div className="summary">
              <div className="stat"><span>{t("strongest")}</span><b>{T(bala.strongest_planet)}</b></div>
              <div className="stat"><span>{lang === "hi" ? "सबसे बली भाव" : "Strongest House"}</span><b>{t("house")} {bala.strongest_house}</b></div>
            </div>

              <div style={{ marginBottom: 18 }}>
                <h4>{lbl("shadbala_table", "Shad Bala Table", "षड्बल तालिका")}</h4>
                <div style={{ overflow: "auto" }}>
                  <table><tbody>
                    <tr>
                      <th>{t("graha")}</th>
                      <th>{lbl("sthana_bala", "Sthana", "स्थान")}</th>
                      <th>{lbl("dig_bala", "Dig", "दिग्")}</th>
                      <th>{lbl("kala_bala", "Kala", "काल")}</th>
                      <th>{lbl("cheshta_bala", "Cheshta", "चेष्टा")}</th>
                      <th>{lbl("naisargika_bala", "Naisargika", "नैसर्गिक")}</th>
                      <th>{lbl("drik_bala", "Drik", "दृक्")}</th>
                      <th>{lang === "hi" ? "कुल" : "Total"}</th>
                      <th>{lbl("total_rupas", "Rupas", "रूप")}</th>
                      <th>{lbl("min_req", "Required", "न्यूनतम")}</th>
                      <th>{lbl("ratio_lbl", "Ratio", "अनुपात")}</th>
                      <th>#</th>
                      <th>{lbl("status", "Status", "स्थिति")}</th>
                    </tr>
                    {bala.shadbala.map((r: any) => (
                      <tr key={r.planet}>
                        <td><b>{T(r.planet)}</b></td>
                        <td>{r.sthana.toFixed(1)}</td>
                        <td>{r.dig.toFixed(1)}</td>
                        <td>{r.kala.toFixed(1)}</td>
                        <td>{r.cheshta.toFixed(1)}</td>
                        <td>{r.naisargika.toFixed(1)}</td>
                        <td>{r.drik.toFixed(1)}</td>
                        <td><b>{r.total.toFixed(1)}</b></td>
                        <td><b>{r.rupas.toFixed(2)}</b></td>
                        <td className="note">{r.required_rupas.toFixed(2)}</td>
                        <td>{r.ratio.toFixed(2)}</td>
                        <td>{r.rank}</td>
                        <td><span className={`chip ${r.strong ? "good" : "mixed"}`}>{r.strong ? (lang === "hi" ? "बली" : "Strong") : (lang === "hi" ? "कम" : "Low")}</span></td>
                      </tr>
                    ))}
                  </tbody></table>
                </div>
              </div>

              <div>
                <h4>{lbl("bhavabala_table", "Bhav Bala Table", "भाव बल तालिका")}</h4>
                <div style={{ overflow: "auto" }}>
                  <table><tbody>
                    <tr>
                      <th>{t("house")}</th>
                      <th>{t("sign")}</th>
                      <th>{t("lord")}</th>
                      <th>{lbl("bhavadhipati_bala", "Bhavadhipati", "भावाधिपति")}</th>
                      <th>{lbl("bhava_dig_bala", "Bhava Dig", "भाव दिग्")}</th>
                      <th>{lbl("bhava_drik_bala", "Bhava Drik", "भाव दृक्")}</th>
                      <th>{lang === "hi" ? "कुल" : "Total"}</th>
                      <th>{lbl("total_rupas", "Rupas", "रूप")}</th>
                      <th>#</th>
                    </tr>
                    {bala.bhavabala.map((h: any) => (
                      <tr key={h.house}>
                        <td><b>{h.house}</b></td>
                        <td>{T(h.sign)}</td>
                        <td>{T(h.lord)}</td>
                        <td>{h.bhavadhipati.toFixed(1)}</td>
                        <td>{h.bhava_dig.toFixed(1)}</td>
                        <td>{h.bhava_drik.toFixed(1)}</td>
                        <td><b>{h.total.toFixed(1)}</b></td>
                        <td><b>{h.rupas.toFixed(2)}</b></td>
                        <td>{h.rank}</td>
                      </tr>
                    ))}
                  </tbody></table>
                </div>
              </div>
          </div>
        );
      })()}

      {show("kp_cusp") && details?.kp_cusp_aspects && (
        <div>
          <KpCuspAspectsTable cuspAspects={details.kp_cusp_aspects} />
        </div>
      )}

      {show("chara") && details?.chara && (
        <div>
          <CharaDashaView chara={details.chara} />
        </div>
      )}

      {show("yogini") && details?.yogini && (
        <div>
          <YoginiDashaView yogini={details.yogini} />
        </div>
      )}

      {show("lalkitab") && (() => {
        const lk = details?.lalkitab || buildClientLalKitab(c);
        if (!lk) return null;
        const vp = lk.varshphal || {};
        const natalHouses: Record<string, number> = vp.natal_houses || Object.fromEntries(Object.entries<any>(c.planets).map(([p, v]) => [p, v.house]));
        const annualHouses: Record<string, number> | undefined = vp.annual_houses;
        const hasAnnual = Boolean(annualHouses && Object.keys(annualHouses).length > 0);
        const pakkaMap: Record<string, number[]> = lk.pakka_ghar_map || PAKKA_GHAR_9;
        const rows: any[] = (lk.planets || []).length
          ? lk.planets
          : LK_PLANET_ORDER.filter((p) => c.planets?.[p]).map((p) => ({
            planet: p,
            house: natalHouses[p],
            annual_house: annualHouses?.[p],
            pakka_ghar: (pakkaMap[p] || []).includes(natalHouses[p]),
          }));
        const emptyHouses: number[] = lk.empty_houses || Array.from({ length: 12 }, (_, i) => i + 1).filter((h) => !Object.values(natalHouses).includes(h));
        const pakkaPlanets = rows.filter((r) => r.pakka_ghar).map((r) => T(r.planet));
        return (
          <div>
            <h3>{lbl("lalkitab_chart_houses", "Lal Kitab Chart & Planets Houses", "लाल किताब कुंडली एवं ग्रह भाव")}</h3>
            <p className="note">{t("lk_note")}</p>
            <div className="summary">
              {lk.age != null && <div className="stat"><span>{t("age_running")}</span><b>{lk.age}</b></div>}
              <div className="stat"><span>{t("pakka")}</span><b>{pakkaPlanets.join(", ") || t("none")}</b></div>
              <div className="stat"><span>{t("empty_houses")}</span><b>{emptyHouses.length ? emptyHouses.join(", ") : t("none")}</b></div>
            </div>
            <div className="charts" style={{ maxWidth: hasAnnual ? 820 : 400, margin: "0 auto 14px", gridTemplateColumns: hasAnnual ? undefined : "1fr" }}>
              <div className="chartbox">
                <div className="cap">{t("lk_chart")}</div>
                <LkHousesChart houses={natalHouses} />
              </div>
              {hasAnnual && annualHouses && (
                <div className="chartbox">
                  <div className="cap">{t("lk_annual")}{lk.age != null ? ` (${t("age_running")} ${lk.age})` : ""}</div>
                  <LkHousesChart houses={annualHouses} />
                </div>
              )}
            </div>

            <h3>{lbl("lk_planets_table", "Planets & Lal Kitab Houses", "ग्रह एवं लाल किताब घर")}</h3>
            <div style={{ overflow: "auto", marginBottom: 16 }}>
              <table><tbody>
                <tr>
                  <th>{t("graha")}</th>
                  <th>{lbl("lk_natal_house", "Natal House", "जन्म घर")}</th>
                  {hasAnnual && <th>{lbl("lk_annual_house", "Varshphal House", "वर्षफल घर")}{lk.age != null ? ` (${lk.age})` : ""}</th>}
                  <th>{lbl("lk_pakka_ghar", "Pakka Ghar", "पक्का घर")}</th>
                  <th>{t("sign")} (D1)</th>
                  <th>{lang === "hi" ? "पुस्तक शीर्षक / विषय" : "Lal Kitab Theme"}</th>
                </tr>
                {rows.map((r: any) => {
                  const p = r.planet;
                  const pv = c.planets?.[p];
                  const nh = r.house ?? natalHouses[p];
                  const ah = r.annual_house ?? annualHouses?.[p];
                  const pkList = pakkaMap[p] || [];
                  const isPakka = r.pakka_ghar ?? pkList.includes(nh);
                  return (
                    <tr key={p}>
                      <td><b>{T(p)}</b></td>
                      <td>
                        <b>{t("house")} {nh}</b>{" "}
                        {isPakka && <span className="chip good">{lbl("lk_pakka_ghar", "Pakka Ghar", "पक्का घर")}</span>}
                      </td>
                      {hasAnnual && (
                        <td>
                          {ah != null ? (
                            <>
                              {t("house")} {ah}
                              {ah !== nh && <span className="chip mixed" style={{ marginLeft: 6 }}>H{nh} → H{ah}</span>}
                            </>
                          ) : "—"}
                        </td>
                      )}
                      <td>{pkList.map((h) => `${t("house")} ${h}`).join(", ") || "—"}</td>
                      <td className="note">{pv ? `${T(pv.sign)} ${pv.degree_in_sign}` : "—"}</td>
                      <td className="note">
                        {lang === "hi" ? (
                          <>
                            {r.title_hi && <b>{r.title_hi}</b>}
                            {r.theme ? (r.title_hi ? ` · ${r.theme}` : r.theme) : (!r.title_hi ? "—" : "")}
                          </>
                        ) : (r.theme || "—")}
                      </td>
                    </tr>
                  );
                })}
              </tbody></table>
            </div>

            <h3>{lbl("lk_houses_table", "Houses & Occupants (1–12)", "द्वादश घर एवं स्थित ग्रह (1–12)")}</h3>
            <div style={{ overflow: "auto" }}>
              <table><tbody>
                <tr>
                  <th>{t("house")}</th>
                  <th>{lbl("lk_pakka_ghar", "Pakka Ghar", "पक्का घर")}</th>
                  <th>{lbl("lk_natal_house", "Natal House", "जन्म घर")}</th>
                  {hasAnnual && <th>{lbl("lk_annual_house", "Varshphal House", "वर्षफल घर")}</th>}
                </tr>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => {
                  const pakkaOwners = LK_PLANET_ORDER.filter((p) => (pakkaMap[p] || []).includes(h));
                  const natalOcc = LK_PLANET_ORDER.filter((p) => natalHouses[p] === h);
                  const annualOcc = hasAnnual && annualHouses ? LK_PLANET_ORDER.filter((p) => annualHouses[p] === h) : [];
                  return (
                    <tr key={h}>
                      <td><b>{t("house")} {h}</b></td>
                      <td className="note">{pakkaOwners.map(T).join(", ") || "—"}</td>
                      <td>
                        {natalOcc.length
                          ? natalOcc.map((p) => <span key={p} className={`chip ${(pakkaMap[p] || []).includes(h) ? "good" : "gray"}`}>{T(p)}</span>)
                          : <span className="chip mixed">{lang === "hi" ? "सोया घर (खाली)" : "Sleeping (Empty)"}</span>}
                      </td>
                      {hasAnnual && (
                        <td>
                          {annualOcc.length
                            ? annualOcc.map((p) => <span key={p} className={`chip ${(pakkaMap[p] || []).includes(h) ? "good" : "gray"}`}>{T(p)}</span>)
                            : <span className="note">—</span>}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody></table>
            </div>
          </div>
        );
      })()}

      {show("western") && details?.western && (() => {
        const w = details.western;
        const wBySign: Record<number, string[]> = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i, []]));
        Object.entries<any>(w.planets).forEach(([p, pv]) => {
          const shortW = lang === "hi" ? (T(p) === p ? p.slice(0, 2) : T(p).slice(0, 2)) : (p === "North Node" ? "NN" : p === "South Node" ? "SN" : p.slice(0, 2));
          wBySign[pv.sign_index - 1].push(shortW + (pv.retrograde ? (lang === "en" ? "ᴿ" : "(व)") : ""));
        });
        const elSum = Object.values<number>(w.elements || {}).reduce((a, b) => a + b, 0) || 1;
        const modSum = Object.values<number>(w.modalities || {}).reduce((a, b) => a + b, 0) || 1;
        return (
          <div>
            <h3>{lbl("western_system", "Western System", "पाश्चात्य पद्धति (सायन)")}</h3>
            <p className="note">{lbl("western_note", "Tropical (Sayana) zodiac planetary longitudes, Placidus house cusps, and major inter-planetary orb aspects.", "सायन (ट्रॉपिकल) राशि चक्र में ग्रह स्थिति, प्लैसिडस भाव कस्प एवं प्रमुख अंश दृष्टियाँ।")}</p>
            <div className="summary">
              <div className="stat"><span>ASC / DC</span><b>{T(w.ascendant.sign)} {w.ascendant.degree}</b>{w.dc && <span>DC: {T(w.dc.sign)} {w.dc.degree}</span>}</div>
              <div className="stat"><span>MC / IC</span><b>{T(w.mc.sign)} {w.mc.degree}</b>{w.ic && <span>IC: {T(w.ic.sign)} {w.ic.degree}</span>}</div>
              <div className="stat"><span>{lang === "hi" ? "राशि / भाव पद्धति" : "Zodiac / Houses"}</span><b>{lang === "hi" ? "सायन (ट्रॉपिकल)" : w.zodiac}</b><span>{w.house_system}</span></div>
              {w.dominant_element && (
                <div className="stat"><span>{lang === "hi" ? "प्रमुख तत्व / गुण" : "Dominant Element / Mode"}</span><b>{w.dominant_element}</b><span>{w.dominant_modality}</span></div>
              )}
            </div>
            <div className="noprint" style={{ marginBottom: 10 }}>
              <span className="note">{t("chart_style")} </span>
              <button className="ghost" onClick={() => setWesternStyle("wheel")}>{westernStyle === "wheel" ? <b>{lbl("western_wheel", "Western Wheel (Circular)", "पाश्चात्य चक्र (गोलाकार)")}</b> : lbl("western_wheel", "Western Wheel (Circular)", "पाश्चात्य चक्र (गोलाकार)")}</button>
              <button className="ghost" onClick={() => setWesternStyle("north")}>{westernStyle === "north" ? <b>{t("north")}</b> : t("north")}</button>
              <button className="ghost" onClick={() => setWesternStyle("south")}>{westernStyle === "south" ? <b>{t("south")}</b> : t("south")}</button>
              <button className="ghost" onClick={() => setWesternStyle("east")}>{westernStyle === "east" ? <b>{t("east")}</b> : t("east")}</button>
            </div>
            {westernStyle === "wheel" ? (
              <div className="card" style={{ padding: 14, marginBottom: 16 }}>
                <WesternWheel western={w} />
              </div>
            ) : (
              <div className="charts" style={{ maxWidth: 400, margin: "0 auto 14px", gridTemplateColumns: "1fr" }}>
                <div className="chartbox">
                  <div className="cap">{lbl("western_system", "Western Chart", "पाश्चात्य चक्र")}</div>
                  <Kundli style={westernStyle} lagna={w.ascendant.sign_index - 1} bySign={wBySign} centerLabel="Sayana" />
                </div>
              </div>
            )}
            {w.elements && w.modalities && (
              <div className="grid2" style={{ marginBottom: 16 }}>
                <div className="finding">
                  <h4>{lang === "hi" ? "तत्व संतुलन (Elements)" : "Element Balance"}</h4>
                  {Object.entries<number>(w.elements).map(([el, cnt]) => (
                    <div key={el} style={{ marginTop: 6 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}><span>{el}</span><b>{cnt} ({Math.round((cnt / elSum) * 100)}%)</b></div>
                      <div className="bar"><i style={{ width: `${(cnt / elSum) * 100}%` }} /></div>
                    </div>
                  ))}
                </div>
                <div className="finding">
                  <h4>{lang === "hi" ? "गुण एवं गोलार्ध संतुलन" : "Modality & Hemisphere Emphasis"}</h4>
                  {Object.entries<number>(w.modalities).map(([md, cnt]) => (
                    <div key={md} style={{ marginTop: 6 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}><span>{md}</span><b>{cnt} ({Math.round((cnt / modSum) * 100)}%)</b></div>
                      <div className="bar"><i style={{ width: `${(cnt / modSum) * 100}%` }} /></div>
                    </div>
                  ))}
                  {w.hemispheres && (
                    <p className="note" style={{ marginTop: 10 }}>
                      East {w.hemispheres.eastern} / West {w.hemispheres.western} · North (Below) {w.hemispheres.northern} / South (Above) {w.hemispheres.southern}
                    </p>
                  )}
                </div>
              </div>
            )}
            <h3>{t("positions")}</h3>
            <div style={{ overflow: "auto" }}><table><tbody>
              <tr><th>{t("graha")}</th><th>{t("sign")}</th><th>{t("degree")}</th><th>{t("house")}</th><th>{lang === "hi" ? "तत्व / गुण" : "Element / Mode"}</th><th>{lbl("status", "Motion", "गति")}</th></tr>
              {Object.entries<any>(w.planets).map(([p, pv]) => (
                <tr key={p}>
                  <td><b>{T(p)}</b></td>
                  <td>{T(pv.sign)}</td>
                  <td>{pv.degree_in_sign}</td>
                  <td>{pv.house}</td>
                  <td className="note">{pv.element ? `${pv.element} · ${pv.modality}` : "—"}</td>
                  <td>{pv.retrograde ? <span className="chip mixed">{lang === "hi" ? "वक्री" : "Retrograde"}</span> : <span className="chip good">{lang === "hi" ? "मार्गी" : "Direct"}</span>}</td>
                </tr>
              ))}
            </tbody></table></div>
            <h3>{lbl("bhava_cusps", "Placidus House Cusps", "प्लैसिडस भाव स्पष्ट")}</h3>
            <div style={{ overflow: "auto" }}><table><tbody>
              <tr><th>{t("house")}</th><th>{t("sign")}</th><th>{t("degree")}</th><th>{t("lord")}</th><th>{t("occupants")}</th></tr>
              {w.cusps.map((cs: any) => (
                <tr key={cs.house}><td>{cs.house}</td><td>{T(cs.sign)}</td><td>{cs.degree}</td><td>{T(cs.lord)}</td><td>{cs.planets.map(T).join(", ") || "—"}</td></tr>
              ))}
            </tbody></table></div>
            {w.aspects?.length > 0 && (
              <>
                <h3>{lbl("aspect_type", "Major Aspects", "प्रमुख ग्रह दृष्टियाँ")}</h3>
                <div style={{ overflow: "auto" }}><table><tbody>
                  <tr><th>{t("graha")} 1</th><th>{lbl("aspect_type", "Aspect", "दृष्टि")}</th><th>{t("graha")} 2</th><th>{lbl("orb", "Orb", "अंतर")}</th><th>{lbl("status", "Nature", "स्वभाव")}</th></tr>
                  {w.aspects.map((a: any, i: number) => (
                    <tr key={i}>
                      <td><b>{T(a.planet1)}</b></td>
                      <td>{T(a.aspect)}</td>
                      <td><b>{T(a.planet2)}</b></td>
                      <td className="note">{a.orb_dms}</td>
                      <td><span className={`chip ${NAT[a.nature] || "gray"}`}>{T(a.nature)}</span></td>
                    </tr>
                  ))}
                </tbody></table></div>
              </>
            )}
          </div>
        );
      })()}

      {show("astro_sketch") && (() => {
        const elems = ["Fire", "Earth", "Air", "Water"];
        const elemHi: Record<string, string> = { Fire: "अग्नि", Earth: "पृथ्वी", Air: "वायु", Water: "जल" };
        const mods = ["Movable", "Fixed", "Dual"];
        const modHi: Record<string, string> = { Movable: "चर", Fixed: "स्थिर", Dual: "द्विस्वभाव" };
        const elCnt: Record<string, number> = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
        const modCnt: Record<string, number> = { Movable: 0, Fixed: 0, Dual: 0 };
        elCnt[elems[lagnaIdx % 4]] += 2;
        modCnt[mods[lagnaIdx % 3]] += 2;
        Object.values<any>(c.planets).forEach((pv) => {
          const si = pv.sign_index - 1;
          elCnt[elems[si % 4]] += 1;
          modCnt[mods[si % 3]] += 1;
        });
        const totalEl = Object.values(elCnt).reduce((a, b) => a + b, 0) || 1;
        const sav: number[] = av?.sav || [];
        const bala = c.bala || details?.bala || buildClientBala(c, kundli);
        const shadbalaRows: any[] = bala?.shadbala || [];
        const maxRupa = Math.max(8, ...shadbalaRows.map((x) => Number(x.rupas || 0)));
        const maxSav = Math.max(40, ...sav);
        const mdCur = d?.current?.[0]?.lord;
        const adCur = d?.current?.[1]?.lord;
        return (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h3 style={{ marginTop: 0 }}>{lbl("astro_sketch", "Astro Sketch", "एस्ट्रो स्केच (दृश्य कुंडली)")}</h3>
              <button className="btn light noprint" onClick={() => window.print()}>{t("print")}</button>
            </div>
            <p className="note">{lbl("astro_sketch_note", "Visual horoscope sketch combining D1/D9/Chandra charts, 360° Sidereal Zodiac & Nakshatra wheel, elemental balance, Shad Bala & Ashtakavarga strength graphs.", "लग्न/नवांश/चन्द्र चक्र, 360° निरयण राशि एवं नक्षत्र मंडल, तत्व संतुलन, षड्बल एवं सर्वाष्टकवर्ग ग्राफ़ का समग्र दृश्य रूप।")}</p>

            <div className="summary">
              <div className="stat"><span>{t("lagna")}</span><b>{T(c.lagna.sign)} {c.lagna.degree_in_sign}</b></div>
              <div className="stat"><span>{t("moon_sign")}</span><b>{T(m.sign)} · {T(m.nakshatra.name)} ({m.nakshatra.pada})</b></div>
              {c.jaimini?.karakas?.AK && <div className="stat"><span>{lang === "hi" ? "आत्मकारक (AK)" : "Atmakaraka (AK)"}</span><b>{T(c.jaimini.karakas.AK.planet)}</b></div>}
              {bala?.strongest_planet && <div className="stat"><span>{lang === "hi" ? "सबसे बलवान ग्रह" : "Strongest Graha"}</span><b>{T(bala.strongest_planet)}</b></div>}
              {mdCur && <div className="stat"><span>{t("running_now")}</span><b>{T(mdCur)}{adCur ? ` / ${T(adCur)}` : ""}</b></div>}
              <div className="stat"><span>{t("doshas")}</span><b>
                {ds.manglik.present && <span className="chip bad">{t("manglik")}</span>}
                {!ds.manglik.present && ds.manglik.cancelled && <span className="chip good">{t("manglik")} ({t("cancelled")})</span>}
                {ds.kaal_sarp.present && <span className="chip bad">{t("kaal_sarp")}</span>}
                {!ds.kaal_sarp.present && ds.kaal_sarp.cancelled && <span className="chip good">{t("kaal_sarp")} ({t("cancelled")})</span>}
                {!ds.manglik.present && !ds.manglik.cancelled && !ds.kaal_sarp.present && !ds.kaal_sarp.cancelled && <span className="chip good">{t("none")}</span>}</b></div>
            </div>

            <div className="grid2" style={{ alignItems: "start", marginBottom: 16 }}>
              <div className="card" style={{ padding: 14 }}>
                <div className="cap" style={{ textAlign: "center", fontWeight: 650, marginBottom: 6 }}>
                  {lang === "hi" ? "360° निरयण राशि एवं नक्षत्र मंडल" : "360° Sidereal Zodiac & Nakshatra Mandala"}
                </div>
                <AstroSketchWheel chart={c} />
              </div>
              <div style={{ display: "grid", gap: 12 }}>
                <div className="charts" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
                  <div className="chartbox"><div className="cap">{t("d1")}</div><Kundli style={style} lagna={lagnaIdx} bySign={planetLabels} centerLabel="D1" /></div>
                  <div className="chartbox"><div className="cap">{t("d9")}</div><Kundli style={style} lagna={SIGNS.indexOf(c.vargas.D9.lagna)} bySign={labels(d9)} centerLabel="D9" /></div>
                </div>
                <div className="finding">
                  <h4>{lang === "hi" ? "तत्व एवं गुण संतुलन (Elements & Modalities)" : "Element & Modality Sketch"}</h4>
                  <div className="grid2" style={{ gap: 12 }}>
                    <div>
                      {elems.map((el) => (
                        <div key={el} style={{ marginTop: 6 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}><span>{lang === "hi" ? elemHi[el] : el}</span><b>{elCnt[el]} ({Math.round((elCnt[el] / totalEl) * 100)}%)</b></div>
                          <div className="bar"><i style={{ width: `${(elCnt[el] / totalEl) * 100}%` }} /></div>
                        </div>
                      ))}
                    </div>
                    <div>
                      {mods.map((md) => (
                        <div key={md} style={{ marginTop: 6 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}><span>{lang === "hi" ? modHi[md] : md}</span><b>{modCnt[md]} ({Math.round((modCnt[md] / totalEl) * 100)}%)</b></div>
                          <div className="bar"><i style={{ width: `${(modCnt[md] / totalEl) * 100}%` }} /></div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid2">
              {shadbalaRows.length > 0 && (
                <div className="card" style={{ padding: 14 }}>
                  <h4 style={{ margin: "0 0 10px" }}>{lang === "hi" ? "षड्बल शक्ति ग्राफ़ (Rupas)" : "Shad Bala Planetary Strength Sketch (Rupas)"}</h4>
                  {shadbalaRows.map((row: any) => {
                    const pct = Math.min(100, (Number(row.rupas || 0) / maxRupa) * 100);
                    return (
                      <div key={row.planet} style={{ marginBottom: 8 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                          <span><b>{T(row.planet)}</b> <span className="note">({lang === "hi" ? "अपेक्षित" : "req"} {row.required_rupas})</span></span>
                          <b>{Number(row.rupas).toFixed(2)} {row.strong ? "✓" : ""}</b>
                        </div>
                        <div className="bar">
                          <i style={{ width: `${pct}%`, background: row.strong ? "var(--good)" : "var(--mixed)" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
              {sav.length === 12 && (
                <div className="card" style={{ padding: 14 }}>
                  <h4 style={{ margin: "0 0 10px" }}>{lang === "hi" ? "सर्वाष्टकवर्ग (SAV) भाव-बल ग्राफ़" : "Sarvashtakavarga (SAV) 12-House Bindu Sketch"}</h4>
                  {Array.from({ length: 12 }, (_, h) => {
                    const signIdx = (lagnaIdx + h) % 12;
                    const pts = sav[signIdx] ?? 0;
                    const pct = Math.min(100, (pts / maxSav) * 100);
                    return (
                      <div key={h} style={{ marginBottom: 6 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                          <span><b>H{h + 1}</b> · {T(SIGNS[signIdx])}</span>
                          <b>{pts}</b>
                        </div>
                        <div className="bar">
                          <i style={{ width: `${pct}%`, background: pts >= 28 ? "var(--good)" : pts < 25 ? "var(--bad)" : "var(--accent)" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {show("upagraha") && details?.upagraha && (() => {
        const ug = details.upagraha;
        const rows: any[] = ug.upagrahas || [];
        const byUpa: Record<number, string[]> = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i, []]));
        const combined: Record<number, string[]> = Object.fromEntries(
          Array.from({ length: 12 }, (_, i) => [i, [...(planetLabels[i] || [])]]),
        );
        rows.forEach((u) => {
          const code = lang === "hi" ? u.abbr_hi : u.abbr_en;
          byUpa[u.sign_index - 1].push(code);
          combined[u.sign_index - 1].push(code);
        });
        const findUpa = (n: string) => rows.find((u) => u.name === n);
        const gu = findUpa("Gulika"), md = findUpa("Mandi"), dh = findUpa("Dhuma");
        return (
          <div>
            <h3>{lbl("upagraha_chart", "Satellite Chart (Upagrahas)", "उपग्रह चक्र (धूम, गुलिक, मांदी आदि)")}</h3>
            <p className="note">{lbl("upagraha_note", "11 classical BPHS Upagrahas: 5 Sun-based Aprakasha Grahas (Dhuma, Vyatipata, Parivesha, Indrachapa, Upaketu) & 6 Day/Night Kalavelas (Gulika, Mandi, Kala, Mrityu, Ardhaprahara, Yamaghantaka).", "बृहत्पाराशर होराशास्त्र के 11 उपग्रह: 5 अप्रकाश ग्रह (धूम, व्यतिपात, परिवेश, इन्द्रचाप, उपकेतु) व 6 कालवेला (गुलिक, मांदी, काल, मृत्यु, अर्धप्रहर, यमघंटक)।")}</p>
            <div className="summary">
              <div className="stat">
                <span>{lang === "hi" ? "जन्म काल / वार" : "Birth Span / Vara"}</span>
                <b>{ug.birth_period === "day" ? (lang === "hi" ? "दिनमान (Day)" : "Daytime (Dinamana)") : (lang === "hi" ? "रात्रिमान (Night)" : "Nighttime (Ratrimana)")}</b>
                <span>{T(ug.vedic_vara)} · {ug.span_start?.slice(11, 16)}–{ug.span_end?.slice(11, 16)}</span>
              </div>
              {gu && <div className="stat"><span>{lang === "hi" ? "गुलिक (Gulika)" : "Gulika (Saturn start)"}</span><b>{T(gu.sign)} · H{gu.house_from_lagna}</b><span>{gu.degree_in_sign}</span></div>}
              {md && <div className="stat"><span>{lang === "hi" ? "मांदी (Mandi)" : "Mandi (Saturn mid)"}</span><b>{T(md.sign)} · H{md.house_from_lagna}</b><span>{md.degree_in_sign}</span></div>}
              {dh && <div className="stat"><span>{lang === "hi" ? "धूम (Dhuma)" : "Dhuma (Smoke)"}</span><b>{T(dh.sign)} · H{dh.house_from_lagna}</b><span>{dh.degree_in_sign}</span></div>}
            </div>
            <ChartStylePicker style={style} setStyle={setStyle} />
            <div className="charts" style={{ maxWidth: 820, margin: "0 auto 14px" }}>
              <div className="chartbox"><div className="cap">{lang === "hi" ? "उपग्रह कुंडली (सभी 11 उपग्रह)" : "Upagraha Chart (11 Satellites)"}</div><Kundli style={style} lagna={lagnaIdx} bySign={byUpa} centerLabel={lang === "hi" ? "उपग्रह" : "Upagraha"} /></div>
              <div className="chartbox"><div className="cap">{lang === "hi" ? "लग्न + उपग्रह संयुक्त कुंडली" : "Natal D1 + Upagraha Overlay"}</div><Kundli style={style} lagna={lagnaIdx} bySign={combined} centerLabel={lang === "hi" ? "लग्न + उपग्रह" : "D1 + Upa"} /></div>
            </div>
            <div style={{ overflow: "auto" }}><table><tbody>
              <tr>
                <th>{lang === "hi" ? "उपग्रह" : "Satellite (Upagraha)"}</th>
                <th>{lang === "hi" ? "वर्ग" : "Group"}</th>
                <th>{t("sign")}</th>
                <th>{t("degree")}</th>
                <th>{t("nakshatra")}</th>
                <th>{lbl("from_lagna", "From Lagna", "लग्न भाव")}</th>
                <th>{lbl("from_moon", "From Moon", "चन्द्र भाव")}</th>
                <th>{lang === "hi" ? "गणना / समय" : "Formula / Time"}</th>
                <th>{lbl("status", "Nature", "स्वभाव")}</th>
              </tr>
              {rows.map((u: any) => (
                <tr key={u.name}>
                  <td><b>{T(u.name) !== u.name ? T(u.name) : (lang === "hi" ? `${u.name_hi} (${u.name})` : u.name)}</b><div className="note">{lang === "hi" ? u.note_hi : u.note_en}</div></td>
                  <td><span className="chip gray">{u.category === "aprakasha" ? lbl("upa_aprakasha", "Aprakasha", "अप्रकाश") : lbl("upa_kalavela", "Kalavela", "कालवेला")}</span></td>
                  <td>{T(u.sign)}</td>
                  <td>{u.degree_in_sign}</td>
                  <td>{T(u.nakshatra)} ({u.pada})</td>
                  <td><b>H{u.house_from_lagna}</b></td>
                  <td>H{u.house_from_moon}</td>
                  <td className="note">{u.formula}{u.time ? ` · ${u.time.slice(11, 16)}` : ""}</td>
                  <td><span className={`chip ${NAT[u.nature] || "gray"}`}>{T(u.nature) !== u.nature ? T(u.nature) : (u.nature === "favorable" ? "Favorable" : u.nature === "challenging" ? "Challenging" : "Mixed")}</span></td>
                </tr>
              ))}
            </tbody></table></div>
            {ug.conjunctions?.length > 0 && (
              <div className="finding mixed" style={{ marginTop: 14 }}>
                <h4>{lang === "hi" ? "जन्म ग्रहों से युति (Conjunctions)" : "Natal Planet Conjunctions with Upagrahas"}</h4>
                <ul style={{ margin: "4px 0 0 18px" }}>
                  {ug.conjunctions.map((cj: any) => (
                    <li key={cj.upagraha}>
                      <b>{lang === "hi" ? cj.upagraha_hi : cj.upagraha}</b> ({T(cj.sign)}, H{cj.house}): {cj.planets.map(T).join(", ")}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="note" style={{ marginTop: 10 }}>{ug.source}</p>
          </div>
        );
      })()}

      {show("transit") && details?.transit_today && (() => {
        const tr = details.transit_today;
        const trMap: Record<number, string[]> = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i, []]));
        tr.planets.forEach((p: any) => {
          trMap[p.sign_index - 1].push(abbr(p.planet) + (p.retrograde ? (lang === "en" ? "ᴿ" : "(व)") : ""));
        });
        return (
          <div>
            <h3>{lbl("transit_today", "Transit Today", "आज का गोचर")} ({tr.as_of.slice(0, 10)})</h3>
            <p className="note">{lbl("transit_note", "Current sidereal planetary transits (Gochara) relative to natal Lagna, Moon sign (Chandra), and Ashtakavarga bindus.", "वर्तमान ग्रह गोचर की स्थिति, जन्म लग्न व चन्द्र राशि से भाव तथा अष्टकवर्ग बिंदु।")}</p>
            <ChartStylePicker style={style} setStyle={setStyle} />
            <div className="charts" style={{ maxWidth: 820, margin: "0 auto 14px" }}>
              <div className="chartbox"><div className="cap">{lbl("from_lagna", "Transit on Natal Lagna", "जन्म लग्न से गोचर")} ({T(tr.natal_lagna)})</div><Kundli style={style} lagna={lagnaIdx} bySign={trMap} centerLabel={lang === "hi" ? "गोचर लग्न" : "Transit Lagna"} /></div>
              <div className="chartbox"><div className="cap">{lbl("from_moon", "Transit on Natal Moon", "चन्द्र लग्न से गोचर")} ({T(tr.natal_moon)})</div><Kundli style={style} lagna={moonIdx} bySign={trMap} centerLabel={lang === "hi" ? "गोचर चन्द्र" : "Transit Moon"} /></div>
            </div>
            <div style={{ overflow: "auto" }}><table><tbody>
              <tr>
                <th>{t("graha")}</th>
                <th>{t("sign")}</th>
                <th>{t("degree")}</th>
                <th>{t("nakshatra")}</th>
                <th>{lbl("from_lagna", "From Lagna", "लग्न से भाव")}</th>
                <th>{lbl("from_moon", "From Moon", "चन्द्र से भाव")}</th>
                <th>{lang === "hi" ? "अष्टकवर्ग (BAV)" : "BAV Bindus"}</th>
                <th>{lbl("status", "Status", "स्थिति")}</th>
              </tr>
              {tr.planets.map((p: any) => (
                <tr key={p.planet}>
                  <td><b>{T(p.planet)}</b>{p.retrograde && <span className="chip gray"> {lang === "en" ? "R" : "वक्री"}</span>}</td>
                  <td>{T(p.sign)}</td>
                  <td>{p.degree_in_sign}</td>
                  <td>{T(p.nakshatra)} ({p.pada})</td>
                  <td>{p.house_from_lagna}</td>
                  <td>{p.house_from_moon}</td>
                  <td>{p.bindus ?? "—"}</td>
                  <td><span className={`chip ${p.favourable ? "good" : "mixed"}`}>{p.favourable ? (T("favorable") !== "favorable" ? T("favorable") : "Favorable") : (T("challenging") !== "challenging" ? T("challenging") : "Care")}</span></td>
                </tr>
              ))}
            </tbody></table></div>
          </div>
        );
      })()}

      {show("sarvatobhadra") && kundli && (
        <div>
          <PrintTab kundli={kundli} />
        </div>
      )}

      {show("jaimini") && c.jaimini && (
        <div>
          <h3>{lbl("jaimini_charts", "Jaimini (Karakamsa, Swamsa & Arudha)", "जैमिनी (कारकांश, स्वांश एवं आरूढ़)")}</h3>
          <p className="note">{lbl("jaimini_note", "Classical Jaimini charts anchored to Atmakaraka's Navamsa (Karakamsa in D1, Swamsa in D9), plotted Arudha Padas (AL–UL), and 8 Chara Karakas.", "आत्मकारक के नवांश से कारकांश (D1) एवं स्वांश (D9) कुंडलियाँ, आरूढ़ पद चक्र (AL–UL) तथा 8 चर कारक।")}</p>
          <JaiminiChartsView j={c.jaimini} c={c} style={style} setStyle={setStyle} />
        </div>
      )}

      <div className="chart-menu noprint" style={{ marginTop: 22, marginBottom: 0 }}>
        {menuItems.map((it) => (
          <button
            key={it.id}
            className={sec === it.id ? "on" : ""}
            onClick={() => {
              if (it.onClick) { it.onClick(); return; }
              setSec(it.id as typeof sec);
              topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <span className="chk" aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2.2 6.2L4.8 8.8L9.8 3.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>{it.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function DashaTab({ d, kundli }: { d: any; kundli?: K }) {
  const { t, T, fmtD, lang } = useI18n();
  const [sys, setSys] = useState<"vim" | "chara" | "yogini" | "lalkitab">("vim");
  const birthKey = kundli ? `${kundli.datetime_local}|${kundli.tz}|${kundli.lat}|${kundli.lon}|${kundli.settings?.ayanamsa || "lahiri"}|${kundli.settings?.node || "mean"}|${lang}` : "";
  const [extra, setExtra] = useState<any>(() => (birthKey ? DASHA_SYS_CACHE.get(birthKey) ?? null : null));
  const [extraErr, setExtraErr] = useState("");
  const [openLkMd, setOpenLkMd] = useState<Record<number, boolean>>({});

  const lbl = (k: string, en: string, hi: string) => {
    const v = t(k);
    return v === k ? (lang === "hi" ? hi : en) : v;
  };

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
          <button className={sys === "chara" ? "on" : ""} onClick={() => setSys("chara")}>{lbl("dasha_chara", "Char Dasha", "चर दशा")}</button>
          <button className={sys === "yogini" ? "on" : ""} onClick={() => setSys("yogini")}>{lbl("dasha_yogini", "Yogini Dasha", "योगिनी दशा")}</button>
          <button className={sys === "lalkitab" ? "on" : ""} onClick={() => setSys("lalkitab")}>{lbl("dasha_lalkitab", "Lal Kitab Dasha", "लाल किताब दशा")}</button>
        </div>
      )}

      {sys === "vim" && <VimshottariView d={d} />}

      {sys !== "vim" && extraErr && <p className="err" style={{ display: "block" }}>{extraErr}</p>}
      {sys !== "vim" && !extra && !extraErr && <div className="empty">{t("loading")}</div>}

      {sys === "chara" && extra?.chara && <CharaDashaView chara={extra.chara} />}

      {sys === "yogini" && extra?.yogini && <YoginiDashaView yogini={extra.yogini} />}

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
