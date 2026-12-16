"use client";

import { useEffect, useState } from "react";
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

const VARGAS_HI = [
  ["D1", "राशि", "शरीर और समग्र जीवन पथ"],
  ["D2", "होरा", "धन और संसाधन"],
  ["D3", "द्रेष्काण", "भाई-बहन और साहस"],
  ["D4", "चतुर्थांश", "संपत्ति और भाग्य"],
  ["D7", "सप्तांश", "संतान और संतति"],
  ["D9", "नवमांश", "जीवनसाथी, धर्म और आंतरिक बल"],
  ["D10", "दशमांश", "करियर और व्यवसाय"],
  ["D12", "द्वादशांश", "माता-पिता और वंश"],
  ["D16", "षोडशांश", "वाहन और सुख-सुविधाएँ"],
  ["D20", "विंशांश", "आध्यात्मिक प्रगति"],
  ["D24", "चतुर्विंशांश", "शिक्षा और ज्ञान"],
  ["D27", "भांश", "शक्ति और सहनशक्ति"],
  ["D30", "त्रिशांश", "अरिष्ट और कष्ट"],
  ["D40", "खवेदांश", "मातृ पक्ष की विरासत"],
  ["D45", "अक्षवेदांश", "पितृ पक्ष की विरासत"],
  ["D60", "षष्ट्यांश", "पूर्व कर्म और सूक्ष्म जड़ें"],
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
    <div className="min-h-screen text-[#241916]" style={{ backgroundColor: "#FFF8F6", fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
      <LandingHeader lang={lang} switchLang={switchLang} authHref={authHref} isSignedIn={isSignedIn} />

      {/* 1. Dark Celestial Hero */}
      <section className="px-6 py-10 text-center" style={{ borderBottom: "1px solid #DEC0B7" }}>
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl text-[#9A3412]" style={{ border: "1px solid #DEC0B7", backgroundColor: "#FDE8E1" }}>
            ☉
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9A3412]">
            {hi ? "०१ · आधार · BPHS" : "01 · Foundation · BPHS"}
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-[#241916] sm:text-5xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            {hi ? "पाराशरी ज्योतिष: BPHS और मुख्य विधियाँ" : "Parashari Astrology: BPHS & Core Methods"}
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#57423C]">
            {hi
              ? "महर्षि पाराशर के बृहत् पाराशर होरा शास्त्र (BPHS) पर आधारित पाराशरी ज्योतिष वैदिक कुंडली की आधारभूत प्रणाली है।"
              : "Rooted in Maharishi Parashara's Brihat Parashara Hora Shastra (BPHS), Parashari Astrology is the foundational system of Vedic horoscopy."}
          </p>
        </div>
      </section>

      {/* 2. Split Image & Overview */}
      <section className="px-6 py-14" style={{ backgroundColor: "#FFF1ED", borderBottom: "1px solid #DEC0B7" }}>
        <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <img
              src="/landing/bphs.jpg"
              alt="Brihat Parashara Hora Shastra"
              className="w-full rounded-xl object-cover"
              style={{ maxHeight: "280px", border: "1px solid #DEC0B7" }}
            />
          </div>
          <div className="space-y-4 md:col-span-7">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#9A3412]">
              {hi ? "०२ · वर्ग कुंडलियाँ" : "02 · Harmonics"}
            </div>
            <h2 className="text-2xl font-bold text-[#241916] sm:text-3xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "षोडशवर्ग – १६ विभागीय कुंडलियाँ (D1–D60)" : "Shodashvarga – 16 Divisional Charts (D1–D60)"}
            </h2>
            <p className="text-sm leading-relaxed text-[#57423C]">
              {hi
                ? "BPHS जन्म राशि कुंडली से परे जीवन के विशिष्ट क्षेत्रों की जांच के लिए प्रत्येक ३०° राशि को १६ विशेष वर्ग कुंडलियों में विभाजित करता है।"
                : "BPHS divides each 30° zodiac sign into 16 specialized divisional charts to examine specific areas of life beyond the natal Rashi chart."}
            </p>
          </div>
        </div>
      </section>

      {/* 3. 16 Vargas Grid */}
      <section className="px-6 py-14" style={{ borderBottom: "1px solid #DEC0B7" }}>
        <div className="mx-auto grid max-w-5xl gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(hi ? VARGAS_HI : VARGAS).map(([code, name, domain]) => (
            <div key={code} className="rounded-xl p-4" style={{  backgroundColor: "#FFFFFF", border: "1px solid #DEC0B7" }}>
              <div className="text-xs font-bold text-[#9A3412]">{code} · {name}</div>
              <div className="mt-1 text-xs text-[#57423C]">{domain}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Three Celestial Pillars */}
      <section className="px-6 py-14 pb-24 mb-4" style={{ backgroundColor: "#FFF1ED" }}>
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
          {[
            [hi ? "०३ · विंशोत्तरी दशा" : "03 · Vimshottari Dasha", hi ? "चंद्र नक्षत्र पर आधारित १२०-वर्षीय महादशा, अंतरदशा और प्रत्यंतरदशा चक्र।" : "120-year Mahadasha, Antardasha, and Pratyantardasha cycle anchored to the Moon's Nakshatra."],
            [hi ? "०४ · षड्बल एवं अष्टकवर्ग" : "04 · Shad Bala & Ashtakavarga", hi ? "स्थान, दिग्, काल, चेष्टा, नैसर्गिक व दृग्बल तथा गोचर हेतु बिंदु (BAV/SAV) गणना।" : "Six-fold planetary strength plus Bhinnashtakavarga and Sarvashtakavarga transit bindus."],
            [hi ? "०५ · ग्रह दृष्टि एवं योग" : "05 · Graha Drishti & Yogas", hi ? "७वीं दृष्टि, विशेष दृष्टियाँ (मंगल ४/८, गुरु ५/९, शनि ३/१०), राजयोग और धन योग।" : "7th-house and special planetary aspects forming Raja Yogas and Dhana Yogas."],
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
