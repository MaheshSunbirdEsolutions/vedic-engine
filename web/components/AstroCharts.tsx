"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useI18n } from "@/lib/i18n";
import { SIGNS } from "./Charts";

const SIGN_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];
const SIGN_SHORT = ["Ari", "Tau", "Gem", "Can", "Leo", "Vir", "Lib", "Sco", "Sag", "Cap", "Aqu", "Pis"];
const ELEM_FILL = ["#fdebe1", "#eef3e2", "#e8f1f8", "#e5f3f2"]; // Fire, Earth, Air, Water

const PLANET_GLYPHS: Record<string, string> = {
  Sun: "☉",
  Moon: "☽",
  Mars: "♂",
  Mercury: "☿",
  Jupiter: "♃",
  Venus: "♀",
  Saturn: "♄",
  Uranus: "♅",
  Neptune: "♆",
  Pluto: "♇",
  "North Node": "☊",
  "South Node": "☋",
  Rahu: "☊",
  Ketu: "☋",
};

const ASPECT_COLOR: Record<string, { stroke: string; dash?: string }> = {
  Trine: { stroke: "#2f7d4f" },
  Sextile: { stroke: "#2b6cb0", dash: "4 3" },
  Square: { stroke: "#b23b3b" },
  Opposition: { stroke: "#c53030", dash: "6 3" },
  Conjunction: { stroke: "#c2571a" },
};

const NAK_NAMES_SHORT = [
  "Ashw", "Bhar", "Krit", "Rohi", "Mrig", "Ardr", "Puna", "Push", "Ashl",
  "Magh", "PPha", "UPha", "Hast", "Chit", "Swat", "Vish", "Anur", "Jyes",
  "Mula", "PAsh", "UAsh", "Shra", "Dhan", "Shat", "PBha", "UBha", "Reva",
];

function polar(cx: number, cy: number, r: number, svgDeg: number): [number, number] {
  const rad = (svgDeg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function arcSector(cx: number, cy: number, r1: number, r2: number, degA: number, degB: number): string {
  const [x1, y1] = polar(cx, cy, r2, degA);
  const [x2, y2] = polar(cx, cy, r2, degB);
  const [x3, y3] = polar(cx, cy, r1, degB);
  const [x4, y4] = polar(cx, cy, r1, degA);
  // Sector traverses degA -> degB clockwise or ccw; here signs go CCW (decreasing svgDeg)
  const sweepOuter = 0;
  const sweepInner = 1;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r2} ${r2} 0 0 ${sweepOuter} ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${r1} ${r1} 0 0 ${sweepInner} ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
}

function spreadLongitudes<T extends { lon: number }>(items: T[], minGap = 9.5): (T & { plotLon: number })[] {
  const sorted = [...items].sort((a, b) => a.lon - b.lon).map((it) => ({ ...it, plotLon: it.lon }));
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < sorted.length; i++) {
      const next = (i + 1) % sorted.length;
      if (sorted.length < 2) break;
      let diff = (sorted[next].plotLon - sorted[i].plotLon + 360) % 360;
      if (diff < minGap) {
        const push = (minGap - diff) / 2;
        sorted[i].plotLon = (sorted[i].plotLon - push + 360) % 360;
        sorted[next].plotLon = (sorted[next].plotLon + push) % 360;
      }
    }
  }
  return sorted;
}

export function WesternWheel({ western }: { western: any }) {
  const { T, lang } = useI18n();
  const cx = 280;
  const cy = 280;
  const ascLon = Number(western?.ascendant?.longitude ?? 0);
  // Place Ascendant horizontally at 9 o'clock (180° in SVG coordinates); zodiac progresses counter-clockwise.
  const toSvg = (lon: number) => 180 + (ascLon - lon);

  const planets = Object.entries<any>(western?.planets || {}).map(([name, pv]) => ({
    name,
    lon: Number(pv.longitude),
    sign: pv.sign,
    house: pv.house,
    deg: Math.floor(Number(pv.longitude) % 30),
    retro: Boolean(pv.retrograde),
  }));
  const placed = spreadLongitudes(planets, 10.5);
  const cusps: any[] = western?.cusps || [];
  const aspects: any[] = western?.aspects || [];

  return (
    <div style={{ textAlign: "center" }}>
      <svg viewBox="0 0 560 560" style={{ width: "100%", maxWidth: 500, height: "auto" }} aria-label="Western Natal Chart Wheel">
        <circle cx={cx} cy={cy} r={258} fill="#fffdf9" stroke="#c9b9a6" strokeWidth={2} />

        {/* Outer Zodiac 12-Sign Ring */}
        {SIGNS.map((sign, i) => {
          const degA = toSvg(i * 30);
          const degB = toSvg((i + 1) * 30);
          const mid = toSvg(i * 30 + 15);
          const [tx, ty] = polar(cx, cy, 236, mid);
          return (
            <g key={sign}>
              <path d={arcSector(cx, cy, 214, 258, degA, degB)} fill={ELEM_FILL[i % 4]} stroke="#cbb9a4" strokeWidth={1} />
              <text x={tx} y={ty - 5} textAnchor="middle" dominantBaseline="middle" fontSize={15} fill="#2b2420">
                {SIGN_GLYPHS[i]}
              </text>
              <text x={tx} y={ty + 11} textAnchor="middle" dominantBaseline="middle" fontSize={9.5} fontWeight={600} fill="#6b5e53">
                {lang === "hi" ? T(sign).slice(0, 4) : SIGN_SHORT[i]}
              </text>
            </g>
          );
        })}

        {/* 10° tick ring */}
        {Array.from({ length: 36 }, (_, k) => {
          const [x1, y1] = polar(cx, cy, 209, toSvg(k * 10));
          const [x2, y2] = polar(cx, cy, 214, toSvg(k * 10));
          return <line key={k} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#b39a82" strokeWidth={k % 3 === 0 ? 1.5 : 0.8} />;
        })}

        {/* Inner House Circle */}
        <circle cx={cx} cy={cy} r={214} fill="none" stroke="#b39a82" strokeWidth={1.5} />
        <circle cx={cx} cy={cy} r={140} fill="#ffffff" stroke="#d9cfc3" strokeWidth={1.2} />
        <circle cx={cx} cy={cy} r={116} fill="#fffdf9" stroke="#e4dbd0" strokeWidth={1} />

        {/* Placidus House Cusps */}
        {cusps.map((cs, idx) => {
          const nextLon = Number(cusps[(idx + 1) % 12]?.longitude ?? (cs.longitude + 30) % 360);
          const span = (nextLon - Number(cs.longitude) + 360) % 360;
          const midLon = (Number(cs.longitude) + span / 2) % 360;
          const svgAngle = toSvg(Number(cs.longitude));
          const isAxis = cs.house === 1 || cs.house === 4 || cs.house === 7 || cs.house === 10;
          const [x1, y1] = polar(cx, cy, 116, svgAngle);
          const [x2, y2] = polar(cx, cy, isAxis ? 264 : 214, svgAngle);
          const [nx, ny] = polar(cx, cy, 128, toSvg(midLon));
          const axisTag = cs.house === 1 ? "ASC" : cs.house === 7 ? "DC" : cs.house === 10 ? "MC" : cs.house === 4 ? "IC" : null;
          const [ax, ay] = polar(cx, cy, 267, svgAngle);
          return (
            <g key={cs.house}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isAxis ? "#c2571a" : "#cbbba8"}
                strokeWidth={isAxis ? 1.8 : 1}
              />
              <text x={nx} y={ny} textAnchor="middle" dominantBaseline="middle" fontSize={10} fontWeight={600} fill="#7a6f66">
                {cs.house}
              </text>
              {axisTag && (
                <text x={ax} y={ay} textAnchor="middle" dominantBaseline="middle" fontSize={10} fontWeight={700} fill="#c2571a">
                  {axisTag}
                </text>
              )}
            </g>
          );
        })}

        {/* Aspect Chords */}
        {aspects.map((a, i) => {
          const p1 = western?.planets?.[a.planet1];
          const p2 = western?.planets?.[a.planet2];
          if (!p1 || !p2) return null;
          const [x1, y1] = polar(cx, cy, 115, toSvg(Number(p1.longitude)));
          const [x2, y2] = polar(cx, cy, 115, toSvg(Number(p2.longitude)));
          const st = ASPECT_COLOR[a.aspect] || { stroke: "#888" };
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={st.stroke}
              strokeWidth={1.35}
              strokeOpacity={0.78}
              strokeDasharray={st.dash}
            >
              <title>{`${T(a.planet1)} ${T(a.aspect)} ${T(a.planet2)} (${a.orb_dms})`}</title>
            </line>
          );
        })}

        {/* Plotted Tropical Planets */}
        {placed.map((pl) => {
          const [ex, ey] = polar(cx, cy, 214, toSvg(pl.lon));
          const [ix, iy] = polar(cx, cy, 198, toSvg(pl.plotLon));
          const [gx, gy] = polar(cx, cy, 181, toSvg(pl.plotLon));
          const [dx, dy] = polar(cx, cy, 159, toSvg(pl.plotLon));
          const glyph = PLANET_GLYPHS[pl.name] || pl.name.slice(0, 2);
          return (
            <g key={pl.name}>
              <line x1={ex} y1={ey} x2={ix} y2={iy} stroke="#9b8b7b" strokeWidth={0.9} />
              <circle cx={ex} cy={ey} r={2.4} fill="#c2571a" />
              <text x={gx} y={gy} textAnchor="middle" dominantBaseline="middle" fontSize={14} fontWeight={700} fill="#2b2420">
                {glyph}
                <title>{`${T(pl.name)} · ${T(pl.sign)} ${pl.deg}° · H${pl.house}${pl.retro ? " (R)" : ""}`}</title>
              </text>
              <text x={dx} y={dy} textAnchor="middle" dominantBaseline="middle" fontSize={9.5} fill={pl.retro ? "#b23b3b" : "#5a4f45"}>
                {pl.deg}°{pl.retro ? "R" : ""}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="btnrow" style={{ justifyContent: "center", marginTop: 6 }}>
        <span className="chip good" style={{ fontSize: 11 }}>{lang === "hi" ? "त्रिकोण 120°" : "Trine 120°"}</span>
        <span className="chip" style={{ fontSize: 11, background: "#e8f1f8", color: "#2b6cb0" }}>{lang === "hi" ? "षष्ठांश 60°" : "Sextile 60°"}</span>
        <span className="chip bad" style={{ fontSize: 11 }}>{lang === "hi" ? "चतुर्थ 90° / 180°" : "Square 90° / Opp 180°"}</span>
        <span className="chip mixed" style={{ fontSize: 11 }}>{lang === "hi" ? "युति 0°" : "Conjunction 0°"}</span>
      </div>
    </div>
  );
}

const DIG_COLOR: Record<string, string> = {
  exalted: "#2f7d4f",
  moolatrikona: "#2f7d4f",
  own: "#2f7d4f",
  friend: "#4a6fa5",
  neutral: "#5a4f45",
  enemy: "#b23b3b",
  debilitated: "#b23b3b",
};

export function AstroSketchWheel({ chart }: { chart: any }) {
  const { T, abbr, lang } = useI18n();
  const cx = 280;
  const cy = 280;
  const ascIdx = (chart?.lagna?.sign_index ?? 1) - 1;
  const ascLon = ascIdx * 30;
  // Place Sidereal Lagna Rashi start at top-left/left (180°) going counter-clockwise so Houses 1..12 align visually.
  const toSvg = (lon: number) => 180 + (ascLon - lon);
  const moonNakIdx = (chart?.planets?.Moon?.nakshatra?.index ?? 1) - 1;

  const planets = Object.entries<any>(chart?.planets || {}).map(([name, pv]) => ({
    name,
    lon: Number(pv.longitude),
    sign: pv.sign,
    house: pv.house,
    dignity: pv.dignity || "neutral",
    deg: Math.floor(Number(pv.longitude) % 30),
    retro: Boolean(pv.retrograde) && !["Rahu", "Ketu"].includes(name),
  }));
  const placed = spreadLongitudes(planets, 11);

  return (
    <div style={{ textAlign: "center" }}>
      <svg viewBox="0 0 560 560" style={{ width: "100%", maxWidth: 480, height: "auto" }} aria-label="Astro Sketch Sidereal Mandala">
        <circle cx={cx} cy={cy} r={258} fill="#fffdf9" stroke="#c9b9a6" strokeWidth={2} />

        {/* Outer 27 Nakshatra Ring */}
        {Array.from({ length: 27 }, (_, i) => {
          const span = 360 / 27;
          const degA = toSvg(i * span);
          const degB = toSvg((i + 1) * span);
          const mid = toSvg((i + 0.5) * span);
          const [tx, ty] = polar(cx, cy, 240, mid);
          const isJanma = i === moonNakIdx;
          return (
            <g key={i}>
              <path
                d={arcSector(cx, cy, 222, 258, degA, degB)}
                fill={isJanma ? "#fbeadf" : i % 2 === 0 ? "#fcf9f4" : "#f7f1e8"}
                stroke="#d6c8b8"
                strokeWidth={0.8}
              />
              <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" fontSize={8.5} fontWeight={isJanma ? 700 : 500} fill={isJanma ? "#c2571a" : "#7a6f66"}>
                {NAK_NAMES_SHORT[i]}
              </text>
            </g>
          );
        })}

        {/* Middle 12 Rashi & House Ring */}
        {SIGNS.map((sign, i) => {
          const degA = toSvg(i * 30);
          const degB = toSvg((i + 1) * 30);
          const mid = toSvg(i * 30 + 15);
          const houseNo = ((i - ascIdx + 12) % 12) + 1;
          const [tx, ty] = polar(cx, cy, 203, mid);
          const [hx, hy] = polar(cx, cy, 118, mid);
          const [lx1, ly1] = polar(cx, cy, 104, degA);
          const [lx2, ly2] = polar(cx, cy, 184, degA);
          return (
            <g key={sign}>
              <path d={arcSector(cx, cy, 184, 222, degA, degB)} fill={ELEM_FILL[i % 4]} stroke="#c9b9a6" strokeWidth={1} />
              <line x1={lx1} y1={ly1} x2={lx2} y2={ly2} stroke={houseNo === 1 ? "#c2571a" : "#e3d9cc"} strokeWidth={houseNo === 1 ? 1.8 : 0.9} />
              <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle" fontSize={10.5} fontWeight={700} fill="#3e332b">
                {SIGN_GLYPHS[i]} {lang === "hi" ? T(sign).slice(0, 3) : SIGN_SHORT[i]}
              </text>
              <text x={hx} y={hy} textAnchor="middle" dominantBaseline="middle" fontSize={10} fontWeight={600} fill={houseNo === 1 ? "#c2571a" : "#8a7d71"}>
                H{houseNo}
              </text>
            </g>
          );
        })}

        <circle cx={cx} cy={cy} r={104} fill="#fffaf3" stroke="#d5c6b4" strokeWidth={1.5} />

        {/* Sidereal Planets */}
        {placed.map((pl) => {
          const [ex, ey] = polar(cx, cy, 184, toSvg(pl.lon));
          const [ix, iy] = polar(cx, cy, 170, toSvg(pl.plotLon));
          const [gx, gy] = polar(cx, cy, 154, toSvg(pl.plotLon));
          const [dx, dy] = polar(cx, cy, 134, toSvg(pl.plotLon));
          const col = DIG_COLOR[pl.dignity] || "#2b2420";
          return (
            <g key={pl.name}>
              <line x1={ex} y1={ey} x2={ix} y2={iy} stroke="#a69788" strokeWidth={0.9} />
              <circle cx={ex} cy={ey} r={2.6} fill={col} />
              <text x={gx} y={gy} textAnchor="middle" dominantBaseline="middle" fontSize={12} fontWeight={700} fill={col}>
                {abbr(pl.name)}{pl.retro ? "ᴿ" : ""}
                <title>{`${T(pl.name)} · ${T(pl.sign)} ${pl.deg}° · H${pl.house} (${T(pl.dignity)})`}</title>
              </text>
              <text x={dx} y={dy} textAnchor="middle" dominantBaseline="middle" fontSize={9} fill="#6b5e53">
                {pl.deg}°
              </text>
            </g>
          );
        })}

        {/* Center Identity */}
        <text x={cx} y={cy - 16} textAnchor="middle" fontSize={11} fontWeight={600} fill="#7a6f66">
          {lang === "hi" ? "निरयण चक्र" : "Sidereal Mandala"}
        </text>
        <text x={cx} y={cy + 3} textAnchor="middle" fontSize={15} fontWeight={700} fill="#c2571a">
          {T(chart?.lagna?.sign)}
        </text>
        <text x={cx} y={cy + 22} textAnchor="middle" fontSize={11} fill="#4c4239">
          {T(chart?.planets?.Moon?.nakshatra?.name)} ({chart?.planets?.Moon?.nakshatra?.pada})
        </text>
      </svg>
    </div>
  );
}
