"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";

export default function TajikaAstrologyPage() {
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
            Tajika Astrology: Annual Horoscope (Varshaphala)
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#57423C]">
            Codified in Acharya Nilakantha&apos;s <i>Tajika Nilakanthi</i>, Tajika Astrology is the classical Indian system of annual horoscopy (Varshaphala). It casts a fresh chart every year to forecast the themes, opportunities, and turning points of that specific year of life.
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            02 · Annual Chart
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Varshaphala &amp; Tithi Pravesha
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            The Varshaphala chart is cast for the exact moment each year when the Sun returns to its natal longitude (Solar Return), while Tithi Pravesha casts the annual lunar-return chart when the Sun–Moon elongation matches birth.
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            03 · Year Significators
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Muntha &amp; Varshesh (Year Lord)
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-[#57423C]">
            <li><b className="text-[#9A3412]">Muntha:</b> Progresses one sign per year from the natal Lagna; its house placement in the annual chart highlights the focal area of the year.</li>
            <li><b className="text-[#9A3412]">Varshesh (Lord of the Year):</b> Selected from five office-bearers (Pancha Adhikaris) based on Panchavargiya Bala to govern the overall tone of the year.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            04 · Tajika Yogas
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Tajika Aspects &amp; Yogas
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            Tajika uses orb-based planetary aspects (deeply tied to degrees) to form 16 classical Tajika Yogas—such as <b>Ithasala</b> (applying aspect bringing success), <b>Ishrafa</b> (separating aspect), <b>Nakta</b>, and <b>Yamaya</b>.
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            05 · Annual Timing
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Mudda Dasha &amp; Year-Wise Predictions
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
            Mudda Dasha compresses the 120-year Vimshottari proportions into a single 365-day solar year, allowing month-by-month timing inside the annual Varshaphala report.
          </p>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
