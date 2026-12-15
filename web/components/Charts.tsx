"use client";
// North and South Indian kundli drawings (SVG). `bySign[signIndex]` = labels to place in that sign.
import { useI18n } from "@/lib/i18n";

export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const SIGN_COLOR = ["#c2410c", "#15803d", "#1d4ed8", "#7e22ce"]; // Fire, Earth, Air, Water

const RETRO_MARK: Record<string, string> = {
  en: "ᴿ", hi: "(व)", mr: "(व)", ta: "(வ)", te: "(వ)", bn: "(ব)", gu: "(વ)", kn: "(ವ)", ml: "(വ)",
};

export function useLabels() {
  const { abbr, lang } = useI18n();
  return (planetSigns: Record<string, number>, retro?: Record<string, boolean>) => {
    const by: Record<number, string[]> = {};
    for (let i = 0; i < 12; i++) by[i] = [];
    const mark = RETRO_MARK[lang] || "ᴿ";
    for (const [p, s] of Object.entries(planetSigns)) by[s].push(abbr(p) + (retro?.[p] ? mark : ""));
    return by;
  };
}

const H: number[][][] = [
  [[200, 0], [300, 100], [200, 200], [100, 100], [200, 95]], [[0, 0], [200, 0], [100, 100], [100, 38]],
  [[0, 0], [100, 100], [0, 200], [36, 104]], [[0, 200], [100, 100], [200, 200], [100, 300], [100, 195]],
  [[0, 200], [100, 300], [0, 400], [36, 302]], [[0, 400], [100, 300], [200, 400], [100, 365]],
  [[200, 400], [100, 300], [200, 200], [300, 300], [200, 300]], [[200, 400], [300, 300], [400, 400], [300, 365]],
  [[400, 400], [300, 300], [400, 200], [364, 302]], [[400, 200], [300, 300], [200, 200], [300, 100], [300, 195]],
  [[400, 200], [300, 100], [400, 0], [364, 104]], [[400, 0], [300, 100], [200, 0], [300, 38]],
];
const N = [[200, 180], [100, 82], [82, 104], [180, 200], [82, 300], [100, 322], [200, 224], [300, 322], [318, 300], [220, 200], [318, 104], [300, 82]];

export function NorthChart({ lagna, bySign }: { lagna: number; bySign: Record<number, string[]> }) {
  const { t } = useI18n();
  return (
    <svg className="kundli" viewBox="-6 -6 412 412">
      <defs>
        <linearGradient id="kundli-bg-n" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fffdf8" />
          <stop offset="100%" stopColor="#f9f0e2" />
        </linearGradient>
      </defs>
      <rect x={-3} y={-3} width={406} height={406} rx={6} fill="url(#kundli-bg-n)" stroke="#b57c4a" strokeWidth={2.2} />
      <rect x={2} y={2} width={396} height={396} rx={3} fill="none" stroke="#decbb6" strokeWidth={1} />
      <path d="M200 0L300 100L200 200L100 100Z" fill="#fbeadf" opacity={0.75} />
      <path d="M0 0L400 400M400 0L0 400M200 0L400 200L200 400L0 200Z" fill="none" stroke="#c3a588" strokeWidth={1.4} />
      {H.map((h, i) => {
        const sign = (lagna + i) % 12, a = h[h.length - 1], labels = bySign[sign] || [];
        const cols = labels.length > 3 ? 2 : 1;
        return (
          <g key={i}>
            <text x={N[i][0]} y={N[i][1]} fontSize={11.5} fontWeight={700} fill={SIGN_COLOR[sign % 4]} textAnchor="middle">{sign + 1}</text>
            {i === 0 && <text x={200} y={58} fontSize={10.5} fill="#b84a14" textAnchor="middle" fontWeight={700} letterSpacing={0.5}>{t("asc")}</text>}
            {labels.map((x, k) => {
              const col = k % cols, rw = Math.floor(k / cols);
              const px = a[0] + (cols === 2 ? (col ? 18 : -18) : 0), py = a[1] + rw * 15 - (Math.ceil(labels.length / cols) - 1) * 7.5;
              return <text key={k} x={px} y={py} fontSize={13} fontWeight={650} fill="#241c17" textAnchor="middle" dominantBaseline="middle">{x}</text>;
            })}
          </g>
        );
      })}
    </svg>
  );
}

const POS: Record<number, [number, number]> = { 11: [0, 0], 0: [1, 0], 1: [2, 0], 2: [3, 0], 3: [3, 1], 4: [3, 2], 5: [3, 3], 6: [2, 3], 7: [1, 3], 8: [0, 3], 9: [0, 2], 10: [0, 1] };

export function SouthChart({ lagna, bySign, centerLabel }: { lagna: number; bySign: Record<number, string[]>; centerLabel?: string }) {
  const { t, T, lang } = useI18n();
  return (
    <svg className="kundli" viewBox="-6 -6 412 412">
      <defs>
        <linearGradient id="kundli-bg-s" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fffdf8" />
          <stop offset="100%" stopColor="#f9f0e2" />
        </linearGradient>
      </defs>
      <rect x={-3} y={-3} width={406} height={406} rx={6} fill="url(#kundli-bg-s)" stroke="#b57c4a" strokeWidth={2.2} />
      {Object.entries(POS).map(([sg, [c, r]]) => {
        const s = +sg, x = c * 100, y = r * 100, labels = bySign[s] || [];
        return (
          <g key={s}>
            <rect x={x} y={y} width={100} height={100} fill={s === lagna ? "#fbeadf" : "none"} stroke="#c3a588" strokeWidth={1.2} />
            <text x={x + 6} y={y + 15} fontSize={10.5} fontWeight={700} fill={SIGN_COLOR[s % 4]}>{lang === "en" ? SIGNS[s].slice(0, 3) : T(SIGNS[s])}</text>
            {s === lagna && <text x={x + 94} y={y + 15} fontSize={10.5} fill="#b84a14" textAnchor="end" fontWeight={700}>{t("asc")}</text>}
            {labels.map((p, k) => <text key={k} x={x + 50 + (k % 2 ? 22 : -22) * (labels.length > 1 ? 1 : 0)} y={y + 42 + Math.floor(k / 2) * 17} fontSize={13} fontWeight={650} fill="#241c17" textAnchor="middle">{p}</text>)}
          </g>
        );
      })}
      <rect x={106} y={106} width={188} height={188} rx={4} fill="#fcf5ea" stroke="#decbb6" strokeWidth={1} />
      <text x={200} y={200} fontSize={14} fontWeight={650} textAnchor="middle" dominantBaseline="middle" fill="#6d5543">{centerLabel || t("rashi")}</text>
    </svg>
  );
}

// East Indian (Bengali / Oriya / Assamese) fixed-sign chart: 3x3 grid with diagonally split corners, counter-clockwise from top-center Aries.
const E_T = 400 / 3;
const EAST_CELLS: { sign: number; poly: string; lx: number; ly: number; cx: number; cy: number; tri?: boolean }[] = [
  { sign: 0, poly: `${E_T},0 ${2 * E_T},0 ${2 * E_T},${E_T} ${E_T},${E_T}`, lx: 200, ly: 16, cx: 200, cy: 70 },
  { sign: 1, poly: `0,0 ${E_T},0 ${E_T},${E_T}`, lx: 92, ly: 16, cx: 92, cy: 48, tri: true },
  { sign: 2, poly: `0,0 ${E_T},${E_T} 0,${E_T}`, lx: 24, ly: 122, cx: 44, cy: 86, tri: true },
  { sign: 3, poly: `0,${E_T} ${E_T},${E_T} ${E_T},${2 * E_T} 0,${2 * E_T}`, lx: 66, ly: 150, cx: 66, cy: 204 },
  { sign: 4, poly: `0,${2 * E_T} ${E_T},${2 * E_T} 0,400`, lx: 24, ly: 282, cx: 44, cy: 316, tri: true },
  { sign: 5, poly: `${E_T},${2 * E_T} ${E_T},400 0,400`, lx: 92, ly: 390, cx: 92, cy: 356, tri: true },
  { sign: 6, poly: `${E_T},${2 * E_T} ${2 * E_T},${2 * E_T} ${2 * E_T},400 ${E_T},400`, lx: 200, ly: 284, cx: 200, cy: 338 },
  { sign: 7, poly: `${2 * E_T},${2 * E_T} 400,400 ${2 * E_T},400`, lx: 308, ly: 390, cx: 308, cy: 356, tri: true },
  { sign: 8, poly: `${2 * E_T},${2 * E_T} 400,${2 * E_T} 400,400`, lx: 376, ly: 282, cx: 356, cy: 316, tri: true },
  { sign: 9, poly: `${2 * E_T},${E_T} 400,${E_T} 400,${2 * E_T} ${2 * E_T},${2 * E_T}`, lx: 334, ly: 150, cx: 334, cy: 204 },
  { sign: 10, poly: `${2 * E_T},${E_T} 400,0 400,${E_T}`, lx: 376, ly: 122, cx: 356, cy: 86, tri: true },
  { sign: 11, poly: `${2 * E_T},0 400,0 ${2 * E_T},${E_T}`, lx: 308, ly: 16, cx: 308, cy: 48, tri: true },
];

export function EastChart({ lagna, bySign, centerLabel }: { lagna: number; bySign: Record<number, string[]>; centerLabel?: string }) {
  const { t, T, lang } = useI18n();
  return (
    <svg className="kundli" viewBox="-6 -6 412 412">
      <defs>
        <linearGradient id="kundli-bg-e" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fffdf8" />
          <stop offset="100%" stopColor="#f9f0e2" />
        </linearGradient>
      </defs>
      <rect x={-3} y={-3} width={406} height={406} rx={6} fill="url(#kundli-bg-e)" stroke="#b57c4a" strokeWidth={2.2} />
      {EAST_CELLS.map((cell) => {
        const s = cell.sign, labels = bySign[s] || [];
        const cols = cell.tri || labels.length <= 2 ? 1 : 2;
        return (
          <g key={s}>
            <polygon points={cell.poly} fill={s === lagna ? "#fbeadf" : "none"} stroke="#c3a588" strokeWidth={1.2} />
            <text x={cell.lx} y={cell.ly} fontSize={10} fontWeight={700} fill={SIGN_COLOR[s % 4]} textAnchor="middle">
              {lang === "en" ? SIGNS[s].slice(0, 3) : T(SIGNS[s])}{s === lagna ? ` · ${t("asc")}` : ""}
            </text>
            {labels.map((p, k) => {
              const col = k % cols, rw = Math.floor(k / cols);
              const px = cell.cx + (cols === 2 ? (col ? 22 : -22) : 0);
              const py = cell.cy + rw * 14 - (Math.ceil(labels.length / cols) - 1) * 7;
              return <text key={k} x={px} y={py} fontSize={cell.tri ? 11.5 : 12.5} fontWeight={650} fill="#241c17" textAnchor="middle" dominantBaseline="middle">{p}</text>;
            })}
          </g>
        );
      })}
      <rect x={E_T} y={E_T} width={E_T} height={E_T} fill="#fcf5ea" stroke="#c3a588" strokeWidth={1.2} />
      <rect x={E_T + 5} y={E_T + 5} width={E_T - 10} height={E_T - 10} rx={3} fill="none" stroke="#decbb6" strokeWidth={1} />
      <text x={200} y={200} fontSize={13.5} fontWeight={650} textAnchor="middle" dominantBaseline="middle" fill="#6d5543">{centerLabel || t("rashi")}</text>
    </svg>
  );
}

export type ChartStyle = "north" | "south" | "east";

export function Kundli({ style, lagna, bySign, centerLabel }: { style: ChartStyle; lagna: number; bySign: Record<number, string[]>; centerLabel?: string }) {
  if (style === "north") return <NorthChart lagna={lagna} bySign={bySign} />;
  if (style === "east") return <EastChart lagna={lagna} bySign={bySign} centerLabel={centerLabel} />;
  return <SouthChart lagna={lagna} bySign={bySign} centerLabel={centerLabel} />;
}

export function ChartStylePicker({ style, setStyle }: { style: ChartStyle; setStyle: (s: ChartStyle) => void }) {
  const { t, lang } = useI18n();
  const label = (k: ChartStyle) => {
    const v = t(k);
    if (v !== k) return v;
    if (k === "east") return lang === "hi" ? "पूर्व भारतीय" : "East Indian";
    return k;
  };
  return (
    <div className="noprint" style={{ marginBottom: 8 }}>
      <span className="note">{t("chart_style")} </span>
      {(["north", "south", "east"] as const).map((k) => (
        <button key={k} className="ghost" onClick={() => setStyle(k)}>
          {style === k ? <b>{label(k)}</b> : label(k)}
        </button>
      ))}
    </div>
  );
}
