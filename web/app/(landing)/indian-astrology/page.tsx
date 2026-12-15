"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";

const NAVAGRAHA = [
  ["Surya", "Sun", "Authority and confidence"],
  ["Chandra", "Moon", "Mind and emotions"],
  ["Mangal", "Mars", "Energy and courage"],
  ["Budha", "Mercury", "Communication and intelligence"],
  ["Guru", "Jupiter", "Knowledge and wisdom"],
  ["Shukra", "Venus", "Love and comfort"],
  ["Shani", "Saturn", "Discipline and responsibility"],
  ["Rahu", "North Node", "Ambition and desires"],
  ["Ketu", "South Node", "Detachment and spirituality"],
];

const RASHIS = [
  ["1", "Mesha", "Aries"],
  ["2", "Vrishabha", "Taurus"],
  ["3", "Mithuna", "Gemini"],
  ["4", "Karka", "Cancer"],
  ["5", "Simha", "Leo"],
  ["6", "Kanya", "Virgo"],
  ["7", "Tula", "Libra"],
  ["8", "Vrishchika", "Scorpio"],
  ["9", "Dhanu", "Sagittarius"],
  ["10", "Makara", "Capricorn"],
  ["11", "Kumbha", "Aquarius"],
  ["12", "Meena", "Pisces"],
];

const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
  "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
  "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

const BHAVAS = [
  ["1st", "Lagna", "Personality and physical appearance"],
  ["2nd", "Dhana", "Wealth and family"],
  ["3rd", "Sahaja", "Siblings and courage"],
  ["4th", "Sukha", "Home and mother"],
  ["5th", "Putra", "Education and children"],
  ["6th", "Ari", "Enemies, debts and health"],
  ["7th", "Yuvati", "Marriage and partnerships"],
  ["8th", "Randhra", "Longevity and transformation"],
  ["9th", "Dharma", "Fortune and spirituality"],
  ["10th", "Karma", "Career and profession"],
  ["11th", "Labha", "Income and gains"],
  ["12th", "Vyaya", "Expenses and liberation"],
];

const SYSTEMS = [
  ["1. Parashari Astrology", "A traditional Vedic astrology system that uses Graha Drishti, Bhavas, Yogas, Shadbala and Vimshottari Dasha."],
  ["2. Jaimini Astrology", "Uses concepts such as Chara Karaka, Arudha Pada, Karakamsha and Chara Dasha."],
  ["3. KP Astrology", "Krishnamurti Paddhati focuses on Nakshatra Lords, Sub Lords, Cuspal Analysis and the Placidus house system."],
  ["4. Lal Kitab Astrology", "Studies planetary positions, twelve houses, nine Rins and traditional astrological remedies."],
  ["5. Tajika Astrology", "Used for annual horoscope analysis (Varshaphal), Muntha, Varshesh and Tajika Yogas."],
];

export default function IndianAstrologyPage() {
  const { isSignedIn } = useAuth();
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [astroOpen, setAstroOpen] = useState(false);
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
        <div
          className="border-b border-[#DEC0B7] pb-8"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "2rem",
            alignItems: "center",
          }}
        >
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              01 · Introduction
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#241916] sm:text-4xl">
              Indian Astrology: Complete History &amp; Fundamentals
            </h1>
            <p className="text-base leading-relaxed text-[#57423C]">
              Indian Astrology, also known as Vedic Astrology or Jyotish Shastra, is a traditional astrological system that originated in India. It studies the positions and movements of celestial bodies, including planets, zodiac signs, Nakshatras and astrological houses, to interpret a person&apos;s birth chart (Kundli).
            </p>
          </div>

          <img
            src="/landing/indian-astrology.jpg"
            alt="Indian Astrology"
            className="w-full rounded-2xl border border-[#DEC0B7] object-cover shadow-sm"
            style={{ maxHeight: "300px" }}
          />
        </div>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <ul className="list-disc space-y-1 pl-5 text-sm text-[#57423C]">
            <li>Understanding personality and nature.</li>
            <li>Studying career, marriage and family-related matters.</li>
            <li>Understanding planetary periods (Dasha).</li>
            <li>Studying planetary movements (Gochar).</li>
            <li>Exploring traditional astrological remedies.</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            02 · History &amp; Origin
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            History and Origin of Indian Astrology
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-[#57423C]">
            <li><b className="text-[#9A3412]">Vedic Period:</b> Ancient Vedic literature contains references to time, seasons, celestial observations and astronomical knowledge.</li>
            <li><b className="text-[#9A3412]">Vedanga Jyotisha:</b> An important ancient text related to astronomy and calendar calculations.</li>
            <li><b className="text-[#9A3412]">Classical Period:</b> Horoscope-based astrology and mathematical astronomy developed further.</li>
            <li><b className="text-[#9A3412]">Brihat Parashara Hora Shastra:</b> An important classical reference for Parashari astrology.</li>
            <li><b className="text-[#9A3412]">Jaimini Upadesha Sutras:</b> An important text associated with Jaimini astrology.</li>
            <li><b className="text-[#9A3412]">Varahamihira:</b> An ancient Indian astronomer and astrologer associated with works such as Brihat Samhita and Brihat Jataka.</li>
          </ul>
        </section>

        <section className="space-y-6 rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div>
            <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
              03 · Fundamentals
            </div>
            <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              Main Elements of Indian Astrology
            </h2>
          </div>

          <div>
            <h3 className="text-base font-bold text-[#9A3412]">A. Navagraha – Nine Planets</h3>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DEC0B7] text-xs text-[#8B716A]">
                    <th className="py-2 pr-4">Graha</th>
                    <th className="py-2 pr-4">English Name</th>
                    <th className="py-2">Traditional Association</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DEC0B7]/50">
                  {NAVAGRAHA.map(([g, en, assoc]) => (
                    <tr key={g}>
                      <td className="py-2 pr-4 font-semibold">{g}</td>
                      <td className="py-2 pr-4">{en}</td>
                      <td className="py-2 text-[#57423C]">{assoc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-[#8B716A]">Note: Rahu and Ketu are astronomical lunar nodes, not physical planets.</p>
          </div>

          <div>
            <h3 className="text-base font-bold text-[#9A3412]">B. 12 Rashis – Zodiac Signs</h3>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DEC0B7] text-xs text-[#8B716A]">
                    <th className="py-2 pr-4">No.</th>
                    <th className="py-2 pr-4">Sanskrit Name</th>
                    <th className="py-2">English Name</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DEC0B7]/50">
                  {RASHIS.map(([n, sa, en]) => (
                    <tr key={n}>
                      <td className="py-2 pr-4 font-semibold">{n}</td>
                      <td className="py-2 pr-4">{sa}</td>
                      <td className="py-2 text-[#57423C]">{en}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold text-[#9A3412]">C. 27 Nakshatras</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {NAKSHATRAS.map((n, i) => (
                <span key={n} className="rounded-full border border-[#DEC0B7] bg-[#FFF8F6] px-3 py-1 text-xs font-medium text-[#57423C]">
                  {i + 1}. {n}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-base font-bold text-[#9A3412]">D. 12 Bhavas – Astrological Houses</h3>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#DEC0B7] text-xs text-[#8B716A]">
                    <th className="py-2 pr-4">House</th>
                    <th className="py-2 pr-4">Sanskrit Name</th>
                    <th className="py-2">Represents</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DEC0B7]/50">
                  {BHAVAS.map(([h, sa, rep]) => (
                    <tr key={h}>
                      <td className="py-2 pr-4 font-semibold">{h}</td>
                      <td className="py-2 pr-4">{sa}</td>
                      <td className="py-2 text-[#57423C]">{rep}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
          <div className="text-xs font-semibold text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            04 · Traditions
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            Main Systems of Indian Astrology
          </h2>
          <div className="mt-4 space-y-3">
            {SYSTEMS.map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-[#DEC0B7] bg-[#FFF8F6] p-4">
                <div className="text-sm font-bold text-[#9A3412]">{title}</div>
                <p className="mt-1 text-sm text-[#57423C]">{desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
