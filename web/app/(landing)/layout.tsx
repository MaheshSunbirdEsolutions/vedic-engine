import type { Metadata } from "next";
import "./landing.css";

export const metadata: Metadata = {
  title: "Jyotish Lab — Precision Vedic Astrology",
  description: "Precision Vedic astrology: Swiss Ephemeris Kundli, Vimshottari & Chara Dasha, Shodashvarga, Ashtakavarga, KP, Lal Kitab & Remedies.",
};

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="landing-root">
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
      />
      {children}
    </div>
  );
}
