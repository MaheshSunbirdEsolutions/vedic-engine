"use client";

import { useEffect, useState } from "react";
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
    <div className="min-h-screen text-[#241916]" style={{ backgroundColor: "#FFF8F6", fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
      <LandingHeader lang={lang} switchLang={switchLang} authHref={authHref} isSignedIn={isSignedIn} />

      <section className="px-6 py-16 text-center" style={{ borderBottom: "1px solid #DEC0B7" }}>
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl text-[#9A3412]" style={{ border: "1px solid #DEC0B7", backgroundColor: "#FDE8E1" }}>
            ☀
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9A3412]">
            {hi ? "०१ · वार्षिक कुंडली" : "01 · Annual Horoscopy"}
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-[#241916] sm:text-5xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            {hi ? "ताजिक ज्योतिष: वर्षफल (वार्षिक कुंडली)" : "Tajika Astrology: Varshaphal (Annual Horoscope)"}
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#57423C]">
            {hi
              ? "ताजिक ज्योतिष (ताजिक नीलकंठी पर आधारित) जन्म के समय के सूर्य अंश पर हर वर्ष सूर्य के लौटने (Solar Return) के क्षण की कुंडली बनाकर पूरे एक वर्ष के फलों का विश्लेषण करता है।"
              : "Tajika Astrology (grounded in Tajika Nilakanthi) casts a Solar Return chart for the exact moment the Sun returns to its natal longitude each year, evaluating annual prospects."}
          </p>
        </div>
      </section>

      <section className="px-6 py-14 pb-24" style={{ backgroundColor: "#FFF1ED" }}>
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
          {[
            [hi ? "मुंथा (Muntha)" : "Muntha", hi ? "हर वर्ष एक राशि आगे बढ़ने वाला विशेष बिंदु जो वर्ष के मुख्य केंद्र-बिंदु को दर्शाता है।" : "A progressed point advancing one sign per year, highlighting the year's primary focus."],
            [hi ? "वर्षेश (Year Lord)" : "Varshesh (Lord of the Year)", hi ? "पंच-वर्गीय बल के आधार पर चुना गया वर्ष का मुख्य स्वामी ग्रह।" : "The ruling planet of the year selected via Pancha-Vargiya Bala."],
            [hi ? "ताजिक योग एवं मुद्द दशा" : "Tajika Yogas & Mudda Dasha", hi ? "इत्थसाल, ईसराफ और ३६५-दिवसीय मुद्द दशा से वर्ष के भीतर सटीक समय का निर्धारण।" : "Uses Itthasala, Easarapha, and the 365-day Mudda Dasha for month-by-month timing."],
          ].map(([title, desc]) => (
            <div key={title} className="rounded-xl p-6 text-center" style={{ backgroundColor: "#FFF8F6", border: "1px solid #DEC0B7" }}>
              <div className="text-sm font-bold text-[#9A3412]">{title}</div>
              <p className="mt-2 text-xs leading-relaxed text-[#57423C]">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <LandingFooter />
    </div>
  );
}
