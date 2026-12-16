"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";

export default function KPAstrologyPage() {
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
            ★
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9A3412]">
            {hi ? "०१ · कृष्णमूर्ति पद्धति" : "01 · Krishnamurti Paddhati"}
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-[#241916] sm:text-5xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            {hi ? "के.पी. ज्योतिष: नक्षत्र एवं उप-स्वामी (Sub-Lord)" : "KP Astrology: Nakshatra & Sub-Lord"}
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#57423C]">
            {hi
              ? "प्रो. के. एस. कृष्णमूर्ति द्वारा विकसित के.पी. ज्योतिष, प्रत्येक नक्षत्र को विंशोत्तरी दशा के अनुपात में ९ सूक्ष्म उप-विभागों (Sub-Lords) में बाँटकर सटीक भविष्यवाणी करती है।"
              : "Developed by Prof. K. S. Krishnamurti, KP Astrology divides each Nakshatra into 9 unequal Sub-Lord divisions proportional to Vimshottari Dasha years for pinpoint event timing."}
          </p>
        </div>
      </section>

      <section className="px-6 py-14 pb-24" style={{ backgroundColor: "#FFF1ED" }}>
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
          {[
            [hi ? "नक्षत्र स्वामी" : "Star Lord (Nakshatra)", hi ? "यह दर्शाता है कि ग्रह किस विषय या भाव के परिणाम देने के लिए बाध्य है।" : "Shows which house significations a planet is compelled to deliver."],
            [hi ? "उप-स्वामी (Sub-Lord)" : "Sub-Lord", hi ? "अंतिम निर्णायक होता है—यह तय करता है कि घटना घटित होगी या नहीं, और कब होगी।" : "Acts as the final deciding authority—confirming whether the promised event will materialize and when."],
            [hi ? "प्लेसिडस भाव संधि" : "Placidus Cuspal Analysis", hi ? "के.पी. में असमान भावों (Placidus system) और २४९ होरारी अंकों का उपयोग किया जाता है।" : "Uses unequal Placidus house cusps and 249 Horary numbers for precision."],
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
