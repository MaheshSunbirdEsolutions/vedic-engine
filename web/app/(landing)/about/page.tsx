"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";



function CountUp({ target }: { target: number }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const duration = 2000;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setVal(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return <>{val}</>;
}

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

      {/* 1. Editorial Split Hero */}
      <section className="border-b border-[#DEC0B7] bg-[#FFF8F6] px-6 py-12">
        <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <img
              src="/landing/indian-astrology.jpg"
              alt="Jyotish Lab"
              className="w-full rounded-2xl border border-[#DEC0B7] object-cover shadow-md"
              style={{ maxHeight: "320px" }}
            />
          </div>
          <div className="space-y-4 md:col-span-7">
            <span className="inline-block rounded-full bg-[#FDE8E1] px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "हमारे बारे में" : "About Us"}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#241916] sm:text-4xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "ज्योतिष लैब: प्राचीन शास्त्र और सटीक खगोल गणित" : "Jyotish Lab: Classical Scriptures Meet Precision"}
            </h1>
            <p className="text-sm leading-relaxed text-[#57423C]">
              {hi
                ? "ज्योतिष लैब एक आधुनिक, शास्त्रीय-सटीक वैदिक ज्योतिष इंजन है। हमारा उद्देश्य प्रत्येक जिज्ञासु, विद्यार्थी और ज्योतिषी को बिना किसी जटिलता के प्रामाणिक कुंडली, दशा, गोचर और पंचांग गणना उपलब्ध कराना है।"
                : "Jyotish Lab is a modern, scripture-faithful Vedic astrology engine built to unite ancient Indian astronomical traditions with modern computational precision—making authentic horoscopy, Dasha timing, and Panchang accessible to all."}
            </p>
            <div className="pt-1">
              <Link
                href="/indian-astrology"
                className="inline-block rounded-lg bg-[#781F00] px-5 py-2.5 text-xs font-semibold text-white no-underline hover:bg-[#5E1800]"
              >
                {hi ? "भारतीय ज्योतिष जानें →" : "Explore Indian Astrology →"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Stats Strip */}
      <section className="border-b border-[#DEC0B7] bg-[#FFF1ED] px-6 py-10">
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-6 text-center sm:grid-cols-4">
          {[
            [5, hi ? "ज्योतिष प्रणालियाँ" : "Astrology Systems"],
            [16, hi ? "षोडशवर्ग कुंडलियाँ" : "Divisional Vargas"],
            [120, hi ? "वर्षीय विंशोत्तरी दशा" : "Year Dasha Cycle"],
            [2, hi ? "अंग्रेजी एवं हिन्दी" : "Bilingual Modes"],
          ].map(([num, label]) => (
            <div key={String(label)} className="flex flex-col items-center gap-2">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#DEC0B7] bg-white text-xl font-extrabold text-[#781F00] shadow-sm">
                <CountUp target={Number(num)} />
              </span>
              <span className="text-xs font-semibold text-[#57423C]">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Multi-System Engine */}
      <section className="border-b border-[#DEC0B7] bg-[#FFF8F6] px-6 py-12">
        <div className="mx-auto grid max-w-5xl items-center gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "बहु-प्रणाली इंजन" : "Unified Engine"}
            </div>
            <h2 className="text-2xl font-bold text-[#241916] sm:text-3xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "पाँच प्रमुख ज्योतिष परंपराएँ एक मंच पर" : "Five Classical Traditions in One Place"}
            </h2>
            <p className="text-sm leading-relaxed text-[#57423C]">
              {hi
                ? "हर नियम और गणना बृहत् पाराशर होरा शास्त्र (BPHS), जैमिनी उपदेश सूत्र, भृगु संहिता, सूर्य सिद्धांत और तंत्र शास्त्र से सीधे प्रेरित है।"
                : "Every rule, Yoga, Dasha, and remedy is grounded in Brihat Parashara Hora Shastra, Jaimini Upadesha Sutras, Bhrigu Samhita, Surya Siddhanta, and Tantra Shastra."}
            </p>
            <Link
              href="/scriptures"
              className="inline-block rounded-full border border-[#781F00] px-4 py-2 text-xs font-semibold text-[#781F00] no-underline hover:bg-[#781F00] hover:text-white"
            >
              {hi ? "शास्त्र देखें →" : "View Scriptures →"}
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 md:col-span-7">
            {[
              [hi ? "पाराशरी ज्योतिष" : "Parashari Astrology", hi ? "१६ षोडशवर्ग, विंशोत्तरी दशा, अष्टकवर्ग और षड्बल।" : "16 Shodashvarga charts, Vimshottari Dasha, Ashtakavarga & Shadbala."],
              [hi ? "जैमिनी ज्योतिष" : "Jaimini Astrology", hi ? "चर कारक, कारकांश, आरूढ़ पद और चर दशा।" : "Chara Karakas, Karakamsha, Arudha Padas & Chara Dasha."],
              [hi ? "के.पी. ज्योतिष" : "KP Astrology", hi ? "नक्षत्र स्वामी, उप-स्वामी और प्लेसिडस भाव संधि।" : "Nakshatra Lords, Sub-Lords & Placidus cuspal analysis."],
              [hi ? "लाल किताब एवं ताजिक" : "Lal Kitab & Tajika", hi ? "पक्का घर, ९ ऋण, ४०-दिवसीय उपाय और वर्षफल।" : "Pakka Ghar, 9 Rins, 40-day Upay & annual Varshaphal."],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-[#DEC0B7] bg-white p-4 shadow-sm">
                <div className="text-sm font-bold text-[#9A3412]">{title}</div>
                <p className="mt-1 text-xs leading-relaxed text-[#57423C]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Who It's Built For */}
      <section className="border-b border-[#DEC0B7] bg-[#FFF1ED] px-6 py-12">
        <div className="mx-auto max-w-5xl space-y-6">
          <h2 className="text-center text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            {hi ? "यह मंच किसके लिए बनाया गया है?" : "Who Jyotish Lab Is Built For"}
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              [hi ? "सामान्य जिज्ञासु" : "Everyday Seekers", hi ? "सरल भाषा में अपनी जन्म कुंडली, दशा, दोष और दैनिक पंचांग समझने के लिए।" : "Clear birth charts, Dasha timelines, Dosha checks, and daily Panchang."],
              [hi ? "ज्योतिष विद्यार्थी" : "Students of Jyotish", hi ? "षोडशवर्ग, अष्टकवर्ग, षड्बल और चर कारक का तुलनात्मक अध्ययन करने के लिए।" : "Structured exploration of Shodashvarga, Ashtakavarga, Shadbala & Chara Karakas."],
              [hi ? "अनुभवी ज्योतिषी" : "Practicing Astrologers", hi ? "तेज, सटीक और बहु-प्रणाली कुंडली विश्लेषण व रिपोर्ट तैयार करने के लिए।" : "Fast, accurate multi-system chart calculation and structured report generation."],
            ].map(([title, desc]) => (
              <div key={title} className="border-l-2 border-[#9A3412] pl-4">
                <div className="text-sm font-bold text-[#241916]">{title}</div>
                <p className="mt-1 text-xs leading-relaxed text-[#57423C]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Contact & Transparency */}
      <section className="bg-[#FFF8F6] px-6 py-12 pb-24 text-center">
        <div className="mx-auto max-w-2xl space-y-3">
          <h2 className="text-xl font-bold text-[#241916]">
            {hi ? "संपर्क एवं पारदर्शिता" : "Contact & Transparency"}
          </h2>
          <p className="text-sm leading-relaxed text-[#57423C]">
            {hi
              ? "ज्योतिष लैब (Sunbirde Solutions द्वारा संचालित) आपकी गोपनीयता का सम्मान करता है। किसी भी प्रश्न या सहायता के लिए हमसे संपर्क करें।"
              : "Jyotish Lab (operated by Sunbirde Solutions) respects your privacy and keeps your birth data secure."}
          </p>
          <div className="pt-2">
            <Link
              href="/contact"
              className="inline-block rounded-lg bg-[#781F00] px-5 py-2.5 text-xs font-semibold text-white no-underline hover:bg-[#5E1800]"
            >
              {hi ? "संपर्क करें →" : "Contact Us →"}
            </Link>
          </div>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
}
