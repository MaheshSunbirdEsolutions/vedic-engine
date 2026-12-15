"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";

const KARAKAS = [
  ["AK", "Atmakaraka", "Highest degree · Soul, core purpose & Karakamsa"],
  ["AmK", "Amatyakaraka", "2nd highest · Career, advisors & status"],
  ["BK", "Bhratrukaraka", "3rd highest · Siblings, courage & mentors"],
  ["MK", "Matrukaraka", "4th highest · Mother, home & inner peace"],
  ["PK", "Putrakaraka", "5th highest · Children, creativity & intellect"],
  ["GK", "Gnatikaraka", "6th highest · Obstacles, competition & health"],
  ["DK", "Darakaraka", "Lowest degree · Spouse & partnerships"],
];

export default function JaiminiAstrologyPage() {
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
            Jaimini Astrology: Chara Karaka &amp; Chara Dasha
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#57423C]">
            Authored by Maharishi Jaimini in the <i>Upadesha Sutras</i>, Jaimini Astrology is a sign-based (Rashi) system that complements Parashari Jyotish. Instead of fixed planetary rulerships alone, it uses movable significators (Chara Karakas), Rashi Drishti (sign aspects), Arudha Padas, and sign-based Chara Dasha periods.
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            02 · Significators
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Chara Karakas (Movable Significators)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            Planets (Sun through Saturn) are ranked by their degree within a sign—from highest to lowest—to assign 7 movable life significators.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#DEC0B7] text-xs text-[#8B716A]">
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Karaka</th>
                  <th className="py-2">Rank &amp; Domain</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DEC0B7]/50">
                {KARAKAS.map(([code, name, desc]) => (
                  <tr key={code}>
                    <td className="py-2 pr-4 font-semibold text-[#9A3412]">{code}</td>
                    <td className="py-2 pr-4 font-medium">{name}</td>
                    <td className="py-2 text-[#57423C]">{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            03 · Devata &amp; D9
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Karakamsa &amp; Isht Devata
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            The sign occupied by the Atmakaraka (AK) in the D9 Navamsa chart is called <b>Karakamsa</b>. Counting from Karakamsa, the 12th house reveals your <b>Isht Devata</b>, the 9th reveals <b>Dharma Devata</b>, and the 6th from Amatyakaraka reveals <b>Palana Devata</b>.
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            04 · Manifestation
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Arudha Padas &amp; Upapada Lagna (UL)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            Arudha Padas (AL, A2–A12) show how the world perceives each house&apos;s affairs. In particular, <b>Upapada Lagna (UL, A12)</b> is used for marriage and spouse analysis, while <b>Rajyapada (A10)</b> reflects career standing.
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            05 · Timing
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Chara Dasha &amp; Rashi Drishti
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            Unlike Nakshatra-based Vimshottari Dasha, <b>Chara Dasha</b> is a sign-based timing system where each Rashi rules a period whose length is calculated from the distance between the sign and its lord, interpreted through Rashi Drishti (mutual sign aspects).
          </p>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
