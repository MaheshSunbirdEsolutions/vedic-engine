"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";

const VARGAS = [
  ["D1", "Rashi", "Body & overall life path"],
  ["D2", "Hora", "Wealth & resources"],
  ["D3", "Drekkana", "Siblings & courage"],
  ["D4", "Chaturthamsa", "Property & fortune"],
  ["D7", "Saptamsa", "Children & progeny"],
  ["D9", "Navamsa", "Spouse, dharma & inner strength"],
  ["D10", "Dashamsa", "Career & profession"],
  ["D12", "Dwadashamsa", "Parents & lineage"],
  ["D16", "Shodashamsa", "Vehicles & comforts"],
  ["D20", "Vimsamsa", "Spiritual progress"],
  ["D24", "Chaturvimsamsa", "Education & learning"],
  ["D27", "Bhamsa", "Strengths & endurance"],
  ["D30", "Trimsamsa", "Arishta & misfortunes"],
  ["D40", "Khavedamsa", "Maternal legacy"],
  ["D45", "Akshavedamsa", "Paternal legacy"],
  ["D60", "Shashtiamsa", "Past karma & subtle roots"],
];

export default function ParashariAstrologyPage() {
  const { isSignedIn } = useAuth();
  const [lang, setLang] = useState<"en" | "hi">("en");
  const hi = lang === "hi";
  const authHref = isSignedIn ? "/dashboard" : "/sign-in";

  useEffect(() => {
    try {
      const saved = localStorage.getItem("jyotish_lang");
      if (saved === "hi" || saved === "en") setLang(saved);
    } catch { /* ignore */ }
  }, []);

  const switchLang = (l: "en" | "hi") => {
    setLang(l);
    try { localStorage.setItem("jyotish_lang", l); } catch { /* ignore */ }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F6] text-[#241916]" style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
      <LandingHeader lang={lang} switchLang={switchLang} authHref={authHref} isSignedIn={isSignedIn} />

      <main className="mx-auto max-w-3xl space-y-8 px-6 py-14" style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            01 · Foundation
          </div>
          <h1 className="mt-2 text-3xl font-bold text-[#241916] sm:text-4xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Parashari Astrology: BPHS &amp; Core Methods
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#57423C]">
            Parashari Astrology, rooted in Maharishi Parashara&apos;s <i>Brihat Parashara Hora Shastra (BPHS)</i>, is the foundational system of Vedic horoscopy. It evaluates life through planetary dignities, house lordships, Graha Drishti (aspects), divisional harmonics, and the Vimshottari Dasha timeline.
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            02 · Harmonics
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Shodashvarga – 16 Divisional Charts (D1–D60)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            BPHS divides each 30° zodiac sign into 16 specialized divisional charts to examine specific areas of life beyond the natal Rashi chart.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#DEC0B7] text-xs text-[#8B716A]">
                  <th className="py-2 pr-4">Varga</th>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2">Life Domain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DEC0B7]/50">
                {VARGAS.map(([v, name, dom]) => (
                  <tr key={v}>
                    <td className="py-2 pr-4 font-semibold text-[#9A3412]">{v}</td>
                    <td className="py-2 pr-4 font-medium">{name}</td>
                    <td className="py-2 text-[#57423C]">{dom}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            03 · Timing
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Vimshottari Dasha (120-Year Cycle)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            Anchored to the Moon&apos;s exact Nakshatra degree at birth, Vimshottari Dasha divides a 120-year human lifespan into 9 planetary Mahadashas (Ketu 7y, Venus 20y, Sun 6y, Moon 10y, Mars 7y, Rahu 18y, Jupiter 16y, Saturn 19y, Mercury 17y), further subdivided into Antardasha and Pratyantardasha.
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            04 · Strength &amp; Points
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Shad Bala &amp; Ashtakavarga
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#57423C]">
            <li><b className="text-[#9A3412]">Shad Bala:</b> Six-fold planetary strength (Sthana, Dig, Kala, Cheshta, Naisargika, and Drik Bala) measuring a planet&apos;s capacity to deliver results.</li>
            <li><b className="text-[#9A3412]">Ashtakavarga (BAV &amp; SAV):</b> 8-fold benefic point system producing Bhinnashtakavarga per planet and Sarvashtakavarga totals per sign to judge transit strength.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            05 · Aspects &amp; Yogas
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Graha Drishti, Functional Nature &amp; Yogas
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            Parashari astrology classifies planets as functional benefics, malefics, yogakarakas, or marakas based on the Ascendant (Lagna), and evaluates 7th-house aspects plus special aspects (Mars 4/8, Jupiter 5/9, Saturn 3/10) to identify Rajayogas, Dhana Yogas, and Doshas.
          </p>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
