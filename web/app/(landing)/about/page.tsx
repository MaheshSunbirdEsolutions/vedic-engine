"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";

export default function AboutUsPage() {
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

      <main className="mx-auto max-w-3xl px-6 py-12 space-y-8" style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
        <div className="space-y-3 border-b border-[#DEC0B7] pb-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#241916] sm:text-4xl">
            {hi ? "हमारे बारे में: ज्योतिष लैब" : "About Us: Jyotish Lab"}
          </h1>
          <p className="text-base leading-relaxed text-[#57423C]">
            {hi
              ? "ज्योतिष लैब एक आधुनिक, शास्त्रीय-सटीक वैदिक ज्योतिष इंजन है जिसे प्राचीन भारतीय खगोलीय ग्रंथों और आधुनिक गणनात्मक सटीकता को एक साथ लाने के लिए बनाया गया है।"
              : "Jyotish Lab is a modern, scripture-faithful Vedic astrology engine built to unite ancient Indian astronomical traditions with modern computational precision."}
          </p>
        </div>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-xl font-bold text-[#241916]">
            {hi ? "१. हमारा उद्देश्य एवं दृष्टिकोण" : "1. Our Mission & Vision"}
          </h2>
          <p className="text-sm leading-relaxed text-[#57423C]">
            {hi
              ? "हमारा उद्देश्य प्रत्येक जिज्ञासु, छात्र और ज्योतिषी को बिना किसी जटिलता के प्रामाणिक वैदिक कुंडली, दशा, गोचर और पंचांग गणना उपलब्ध कराना है—ताकि हर विश्लेषण का आधार केवल अनुमान नहीं, बल्कि मूल संस्कृत ग्रंथ और सटीक खगोलीय गणित हो।"
              : "Our mission is to make authentic Vedic horoscopy, Dasha timing, transit analysis, and daily Panchang accessible to learners, practitioners, and everyday seekers—grounded in classical Sanskrit treatises and exact astronomical math rather than guesswork."}
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-xl font-bold text-[#241916]">
            {hi ? "२. बहु-प्रणाली ज्योतिष इंजन" : "2. Multi-System Astrological Engine"}
          </h2>
          <p className="text-sm leading-relaxed text-[#57423C]">
            {hi
              ? "ज्योतिष लैब एक ही मंच पर भारतीय ज्योतिष की पाँच प्रमुख धाराओं को एकीकृत करता है:"
              : "Jyotish Lab integrates five major traditions of Indian astrology within a single unified engine:"}
          </p>
          <ul className="list-disc pl-5 text-sm text-[#57423C] space-y-1.5">
            <li><strong>{hi ? "पाराशरी ज्योतिष:" : "Parashari Astrology:"}</strong> {hi ? "१६ षोडशवर्ग कुंडलियाँ, विंशोत्तरी दशा, अष्टकवर्ग और षड्बल।" : "16 Shodashvarga divisional charts, Vimshottari Dasha, Ashtakavarga, and Shadbala."}</li>
            <li><strong>{hi ? "जैमिनी ज्योतिष:" : "Jaimini Astrology:"}</strong> {hi ? "चर कारक, कारकांश, आरूढ़ पद और चर दशा।" : "Chara Karakas, Karakamsha, Arudha Padas, and sign-based Chara Dasha."}</li>
            <li><strong>{hi ? "के.पी. ज्योतिष:" : "KP Astrology:"}</strong> {hi ? "नक्षत्र स्वामी, उप-स्वामी (Sub-Lord) और भाव संधि विश्लेषण।" : "Nakshatra Lords, Sub-Lords, and Placidus cuspal analysis."}</li>
            <li><strong>{hi ? "लाल किताब:" : "Lal Kitab:"}</strong> {hi ? "पक्का घर, ९ कर्मिक ऋण (Rins) और सरल ४०-दिवसीय उपाय।" : "Pakka Ghar house analysis, 9 karmic Rins, and simple 40-day Upay."}</li>
            <li><strong>{hi ? "ताजिक (वर्षफल):" : "Tajika (Varshaphal):"}</strong> {hi ? "वार्षिक सौर-वापसी कुंडली, मुंथा, वर्षेश और ताजिक योग।" : "Annual solar-return charts, Muntha, Varshesh, and Tajika Yogas."}</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-xl font-bold text-[#241916]">
            {hi ? "३. प्रमुख विशेषताएँ एवं खगोलीय सटीकता" : "3. Key Features & Astronomical Precision"}
          </h2>
          <ul className="list-disc pl-5 text-sm text-[#57423C] space-y-1.5">
            <li><strong>{hi ? "सटीक गणना:" : "High-Precision Ephemeris:"}</strong> {hi ? "लाहिड़ी चित्रा पक्ष अयनांश के साथ सटीक ग्रह देशांतर, उत्तर और दक्षिण भारतीय कुंडली चार्ट।" : "Accurate planetary longitudes with Lahiri Chitra Paksha ayanamsha, rendered in both North and South Indian chart styles."}</li>
            <li><strong>{hi ? "दैनिक पंचांग एवं मिलान:" : "Daily Panchang & Compatibility:"}</strong> {hi ? "तिथि, नक्षत्र, योग, करण, राहु काल, अभिजीत मुहूर्त और अष्टकूट गुण मिलान।" : "Real-time Tithi, Nakshatra, Yoga, Karana, Rahu Kalam, Abhijit Muhurat, and Ashtakoota Kundli matching."}</li>
            <li><strong>{hi ? "द्विभाषी समर्थन:" : "Bilingual Experience:"}</strong> {hi ? "संपूर्ण वेबसाइट और रिपोर्ट अंग्रेजी तथा हिन्दी दोनों भाषाओं में उपलब्ध हैं।" : "Full support for both English and Hindi across reports, charts, and educational pages."}</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-xl font-bold text-[#241916]">
            {hi ? "४. शास्त्रीय एवं ग्रंथ आधार" : "4. Scriptural & Classical Foundation"}
          </h2>
          <p className="text-sm leading-relaxed text-[#57423C]">
            {hi
              ? "ज्योतिष लैब का प्रत्येक नियम और गणना प्राचीन भारतीय ग्रंथों—बृहत् पाराशर होरा शास्त्र (BPHS), जैमिनी उपदेश सूत्र, भृगु संहिता, सूर्य सिद्धांत और तंत्र शास्त्र—से सीधे प्रेरित है।"
              : "Every rule, Yoga, Dasha, and remedy in Jyotish Lab is grounded in classical Sanskrit treatises—including Brihat Parashara Hora Shastra (BPHS), Jaimini Upadesha Sutras, Bhrigu Samhita, Surya Siddhanta, and Tantra Shastra."}
          </p>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-xl font-bold text-[#241916]">
            {hi ? "५. यह मंच किसके लिए है?" : "5. Who Jyotish Lab Is Built For"}
          </h2>
          <ul className="list-disc pl-5 text-sm text-[#57423C] space-y-1.5">
            <li><strong>{hi ? "सामान्य जिज्ञासु:" : "Everyday Seekers:"}</strong> {hi ? "सरल भाषा में अपनी जन्म कुंडली, दशा, दोष और दैनिक पंचांग समझने के लिए।" : "Clear, accessible birth charts, Dasha timelines, Dosha checks, and daily Panchang."}</li>
            <li><strong>{hi ? "ज्योतिष विद्यार्थी:" : "Students of Jyotish:"}</strong> {hi ? "षोडशवर्ग, अष्टकवर्ग, षड्बल और चर कारक जैसे शास्त्रीय सिद्धांतों का तुलनात्मक अध्ययन करने के लिए।" : "Structured exploration of Shodashvarga, Ashtakavarga, Shadbala, and Chara Karakas."}</li>
            <li><strong>{hi ? "अनुभवी ज्योतिषी:" : "Practicing Astrologers:"}</strong> {hi ? "तेज, सटीक और बहु-प्रणाली कुंडली विश्लेषण व रिपोर्ट तैयार करने के लिए।" : "Fast, accurate multi-system chart calculation and structured report generation."}</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-xl font-bold text-[#241916]">
            {hi ? "६. संपर्क एवं पारदर्शिता" : "6. Contact & Transparency"}
          </h2>
          <p className="text-sm leading-relaxed text-[#57423C]">
            {hi
              ? "ज्योतिष लैब (Sunbirde Solutions द्वारा संचालित) आपकी गोपनीयता का सम्मान करता है। किसी भी प्रश्न, सुझाव या सहायता के लिए आप हमसे office@sunbirdesolutions.com पर संपर्क कर सकते हैं।"
              : "Jyotish Lab (operated by Sunbirde Solutions) respects your privacy and keeps your birth data secure. For questions, feedback, or support, reach out to us at office@sunbirdesolutions.com."}
          </p>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
