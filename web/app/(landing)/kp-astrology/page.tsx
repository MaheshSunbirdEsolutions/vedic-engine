"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";

const KP_STEPS = [
  ["Level 1", "Planet in the Nakshatra (Star) of an Occupant", "Strongest significator of the house"],
  ["Level 2", "Occupant of the House", "Direct planetary presence in the Placidus house"],
  ["Level 3", "Planet in the Nakshatra (Star) of the House Lord", "Connects through the house owner's star"],
  ["Level 4", "Lord (Owner) of the House", "Base significator of the house"],
];

export default function KpAstrologyPage() {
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
            KP Astrology: Nakshatra &amp; Sub-Lord Precision
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#57423C]">
            Developed by Prof. K.S. Krishnamurti, Krishnamurti Paddhati (KP) is a stellar astrology system that refines every 13°20′ Nakshatra into 9 unequal <b>Sub-Lords</b> (249 subdivisions across the zodiac) using Vimshottari Dasha proportions.
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            02 · Sub-Lord Principle
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Nakshatra Lord (Star) &amp; Sub-Lord
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            In KP, a planet delivers the results of its <b>Nakshatra (Star) Lord</b>, while its <b>Sub-Lord</b> decides whether the promise is favourable, delayed, or denied. Similarly, the <b>Cuspal Sub-Lord</b> of each Placidus house governs whether that house&apos;s matters fructify.
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            03 · House System
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Placidus House Cusps &amp; KP Ayanamsha
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            KP uses the unequal <b>Placidus</b> house division based on exact birth latitude and sidereal time, paired with the Krishnamurti Ayanamsha, so twin births minutes apart can have different Cuspal Sub-Lords.
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            04 · Significators
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            4-Step House Significators
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#DEC0B7] text-xs text-[#8B716A]">
                  <th className="py-2 pr-4">Priority</th>
                  <th className="py-2 pr-4">Rule</th>
                  <th className="py-2">Meaning</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DEC0B7]/50">
                {KP_STEPS.map(([lvl, rule, meaning]) => (
                  <tr key={lvl}>
                    <td className="py-2 pr-4 font-semibold text-[#9A3412]">{lvl}</td>
                    <td className="py-2 pr-4 font-medium">{rule}</td>
                    <td className="py-2 text-[#57423C]">{meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            05 · Timing
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Ruling Planets &amp; KP Today
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            KP Ruling Planets (Day Lord, Moon Sign/Star/Sub Lord, and Lagna Sign/Star/Sub Lord at the moment of query) confirm which Dasha–Bhukti–Antara periods will trigger an event.
          </p>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
