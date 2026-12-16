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

const NAVAGRAHA_HI = [
  ["सूर्य", "Sun", "अधिकार और आत्मविश्वास"],
  ["चंद्र", "Moon", "मन और भावनाएँ"],
  ["मंगल", "Mars", "ऊर्जा और साहस"],
  ["बुध", "Mercury", "संचार और बुद्धि"],
  ["गुरु", "Jupiter", "ज्ञान और विवेक"],
  ["शुक्र", "Venus", "प्रेम और सुख"],
  ["शनि", "Saturn", "अनुशासन और उत्तरदायित्व"],
  ["राहु", "North Node", "महत्वाकांक्षा और इच्छाएँ"],
  ["केतु", "South Node", "वैराग्य और आध्यात्मिकता"],
];

const RASHIS = [
  ["1", "Mesha", "Aries"], ["2", "Vrishabha", "Taurus"], ["3", "Mithuna", "Gemini"],
  ["4", "Karka", "Cancer"], ["5", "Simha", "Leo"], ["6", "Kanya", "Virgo"],
  ["7", "Tula", "Libra"], ["8", "Vrishchika", "Scorpio"], ["9", "Dhanu", "Sagittarius"],
  ["10", "Makara", "Capricorn"], ["11", "Kumbha", "Aquarius"], ["12", "Meena", "Pisces"],
];

const RASHIS_HI = [
  ["1", "मेष", "Aries"], ["2", "वृषभ", "Taurus"], ["3", "मिथुन", "Gemini"],
  ["4", "कर्क", "Cancer"], ["5", "सिंह", "Leo"], ["6", "कन्या", "Virgo"],
  ["7", "तुला", "Libra"], ["8", "वृश्चिक", "Scorpio"], ["9", "धनु", "Sagittarius"],
  ["10", "मकर", "Capricorn"], ["11", "कुंभ", "Aquarius"], ["12", "मीन", "Pisces"],
];

const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
  "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
  "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

const NAKSHATRAS_HI = [
  "अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा",
  "पुनर्वसु", "पुष्य", "अश्लेषा", "मघा", "पूर्वा फाल्गुनी", "उत्तरा फाल्गुनी",
  "हस्त", "चित्रा", "स्वाति", "विशाखा", "अनुराधा", "ज्येष्ठा",
  "मूल", "पूर्वाषाढ़ा", "उत्तराषाढ़ा", "श्रवण", "धनिष्ठा", "शतभिषा",
  "पूर्वा भाद्रपद", "उत्तरा भाद्रपद", "रेवती",
];

const BHAVAS = [
  ["1st", "Lagna", "Personality & body"],
  ["2nd", "Dhana", "Wealth & family"],
  ["3rd", "Sahaja", "Siblings & courage"],
  ["4th", "Sukha", "Home & mother"],
  ["5th", "Putra", "Education & children"],
  ["6th", "Ari", "Health & rivals"],
  ["7th", "Yuvati", "Marriage & partners"],
  ["8th", "Randhra", "Longevity & change"],
  ["9th", "Dharma", "Fortune & dharma"],
  ["10th", "Karma", "Career & status"],
  ["11th", "Labha", "Income & gains"],
  ["12th", "Vyaya", "Expenses & moksha"],
];

const BHAVAS_HI = [
  ["१ला", "लग्न", "व्यक्तित्व और शरीर"],
  ["२रा", "धन", "संपत्ति और परिवार"],
  ["३रा", "सहज", "भाई-बहन और साहस"],
  ["४था", "सुख", "घर और माता"],
  ["५वां", "पुत्र", "शिक्षा और संतान"],
  ["६ठा", "अरि", "स्वास्थ्य और शत्रु"],
  ["७वां", "युवति", "विवाह और साझेदारी"],
  ["८वां", "रंध्र", "आयु और परिवर्तन"],
  ["९वां", "धर्म", "भाग्य और धर्म"],
  ["१०वां", "कर्म", "करियर और पद"],
  ["११वां", "लाभ", "आय और लाभ"],
  ["१२वां", "व्यय", "खर्च और मोक्ष"],
];

export default function IndianAstrologyPage() {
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

      {/* 1. Editorial Hero */}
      <section className="border-b border-[#DEC0B7] bg-[#FFF8F6] px-6 py-12">
        <div className="mx-auto grid max-w-5xl items-center gap-8 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <span className="inline-block rounded-full bg-[#FDE8E1] px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "०१ · परिचय" : "01 · Introduction"}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#241916] sm:text-4xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "भारतीय ज्योतिष: संपूर्ण इतिहास एवं मूल सिद्धांत" : "Indian Astrology: Complete History & Fundamentals"}
            </h1>
            <p className="text-base leading-relaxed text-[#57423C]">
              {hi
                ? "भारतीय ज्योतिष, जिसे वैदिक ज्योतिष या ज्योतिष शास्त्र भी कहा जाता है, भारत में उत्पन्न एक पारंपरिक ज्योतिष प्रणाली है जो ग्रहों, राशियों, नक्षत्रों और भावों के माध्यम से जीवन का विश्लेषण करती है।"
                : "Indian Astrology, also known as Vedic Astrology or Jyotish Shastra, is a traditional system originating in India that interprets a birth chart (Kundli) through planets, zodiac signs, Nakshatras, and houses."}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                ["#purpose", hi ? "उद्देश्य" : "Purpose"],
                ["#history", hi ? "इतिहास" : "History"],
                ["#elements", hi ? "मुख्य तत्व" : "Core Elements"],
                ["#systems", hi ? "प्रणालियाँ" : "Systems"],
              ].map(([href, label]) => (
                <a key={href} href={href} className="rounded-full border border-[#DEC0B7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#781F00] no-underline hover:bg-[#FFF1ED]">
                  {label}
                </a>
              ))}
            </div>
          </div>
          <div className="md:col-span-5">
            <img
              src="/landing/indian-astrology.jpg"
              alt="Indian Astrology"
              className="w-full rounded-2xl border border-[#DEC0B7] object-cover shadow-md"
              style={{ maxHeight: "300px" }}
            />
          </div>
        </div>
      </section>

      {/* 2. Purpose Strip */}
      <section id="purpose" className="border-b border-[#DEC0B7] bg-[#FFF1ED] px-6 py-10">
        <div className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {[
            [hi ? "व्यक्तित्व" : "Personality", hi ? "स्वभाव और प्रकृति को समझना।" : "Nature & temperament."],
            [hi ? "करियर एवं विवाह" : "Career & Marriage", hi ? "कार्य, विवाह और परिवार का अध्ययन।" : "Profession & family."],
            [hi ? "दशा चक्र" : "Dasha Timing", hi ? "ग्रहों की महादशाओं का समय।" : "Planetary life periods."],
            [hi ? "गोचर" : "Transits (Gochar)", hi ? "वर्तमान ग्रह गोचर का प्रभाव।" : "Planetary movements."],
            [hi ? "उपाय" : "Remedies", hi ? "पारंपरिक ज्योतिषीय उपाय।" : "Traditional remedies."],
          ].map(([title, desc]) => (
            <div key={title} className="border-l-2 border-[#9A3412] pl-3">
              <div className="text-sm font-bold text-[#241916]">{title}</div>
              <p className="mt-1 text-xs leading-relaxed text-[#57423C]">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. History & Origin Timeline */}
      <section id="history" className="border-b border-[#DEC0B7] bg-[#FFF8F6] px-6 py-12">
        <div className="mx-auto max-w-5xl space-y-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "०२ · इतिहास एवं उत्पत्ति" : "02 · History & Origin"}
            </div>
            <h2 className="mt-1 text-2xl font-bold text-[#241916] sm:text-3xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "भारतीय ज्योतिष का इतिहास और उत्पत्ति" : "History and Origin of Indian Astrology"}
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              [hi ? "वैदिक काल" : "Vedic Period", hi ? "प्राचीन वैदिक साहित्य में समय, ऋतुओं, आकाशीय अवलोकनों और खगोलीय ज्ञान का उल्लेख मिलता है।" : "Ancient Vedic literature contains references to time, seasons, celestial observations and astronomical knowledge."],
              [hi ? "वेदांग ज्योतिष" : "Vedanga Jyotisha", hi ? "खगोल विज्ञान और पंचांग गणना से संबंधित एक महत्वपूर्ण प्राचीन ग्रंथ।" : "An important ancient text related to astronomy and calendar calculations."],
              [hi ? "शास्त्रीय काल" : "Classical Period", hi ? "कुंडली-आधारित ज्योतिष और गणितीय खगोल विज्ञान का और अधिक विकास हुआ।" : "Horoscope-based astrology and mathematical astronomy developed further."],
              [hi ? "बृहत् पाराशर होरा शास्त्र" : "Brihat Parashara Hora Shastra", hi ? "पाराशरी ज्योतिष का एक प्रमुख शास्त्रीय संदर्भ ग्रंथ।" : "An important classical reference for Parashari astrology."],
              [hi ? "जैमिनी उपदेश सूत्र" : "Jaimini Upadesha Sutras", hi ? "जैमिनी ज्योतिष से संबंधित एक महत्वपूर्ण ग्रंथ।" : "An important text associated with Jaimini astrology."],
              [hi ? "वराहमिहिर" : "Varahamihira", hi ? "बृहत् संहिता और बृहत् जातक जैसे ग्रंथों के रचयिता प्राचीन भारतीय खगोलशास्त्री एवं ज्योतिषी।" : "An ancient Indian astronomer and astrologer associated with works such as Brihat Samhita and Brihat Jataka."],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-[#DEC0B7] bg-white p-4 shadow-sm">
                <div className="text-sm font-bold text-[#9A3412]">{title}</div>
                <p className="mt-1 text-xs leading-relaxed text-[#57423C]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Main Elements (Tables & Pills) */}
      <section id="elements" className="border-b border-[#DEC0B7] bg-[#FFF1ED] px-6 py-12">
        <div className="mx-auto max-w-5xl space-y-10">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "०३ · मूल तत्व" : "03 · Fundamentals"}
            </div>
            <h2 className="mt-1 text-2xl font-bold text-[#241916] sm:text-3xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "भारतीय ज्योतिष के मुख्य तत्व" : "Main Elements of Indian Astrology"}
            </h2>
          </div>

          <div className="grid gap-8 lg:grid-cols-2">
            {/* Navagraha */}
            <div className="rounded-2xl border border-[#DEC0B7] bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-[#9A3412]">{hi ? "अ. नवग्रह – नौ ग्रह" : "A. Navagraha – Nine Planets"}</h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#DEC0B7] text-[#8B716A]">
                      <th className="py-2 pr-3">{hi ? "ग्रह" : "Graha"}</th>
                      <th className="py-2 pr-3">{hi ? "नाम" : "English"}</th>
                      <th className="py-2">{hi ? "संबंध" : "Association"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DEC0B7]/50">
                    {(hi ? NAVAGRAHA_HI : NAVAGRAHA).map(([g, en, assoc]) => (
                      <tr key={g}>
                        <td className="py-2 pr-3 font-semibold">{g}</td>
                        <td className="py-2 pr-3">{en}</td>
                        <td className="py-2 text-[#57423C]">{assoc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 12 Rashis */}
            <div className="rounded-2xl border border-[#DEC0B7] bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-[#9A3412]">{hi ? "ब. १२ राशियाँ" : "B. 12 Rashis – Zodiac Signs"}</h3>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#DEC0B7] text-[#8B716A]">
                      <th className="py-2 pr-3">{hi ? "क्र." : "No."}</th>
                      <th className="py-2 pr-3">{hi ? "संस्कृत नाम" : "Sanskrit"}</th>
                      <th className="py-2">{hi ? "अंग्रेजी नाम" : "English"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#DEC0B7]/50">
                    {(hi ? RASHIS_HI : RASHIS).map(([n, sa, en]) => (
                      <tr key={n}>
                        <td className="py-2 pr-3 font-semibold">{n}</td>
                        <td className="py-2 pr-3">{sa}</td>
                        <td className="py-2 text-[#57423C]">{en}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 27 Nakshatras */}
          <div className="rounded-2xl border border-[#DEC0B7] bg-white p-5 shadow-sm">
            <h3 className="text-base font-bold text-[#9A3412]">{hi ? "स. २७ नक्षत्र" : "C. 27 Nakshatras"}</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {(hi ? NAKSHATRAS_HI : NAKSHATRAS).map((n, i) => (
                <span key={n} className="rounded-full border border-[#DEC0B7] bg-[#FFF8F6] px-3 py-1 text-xs font-medium text-[#57423C]">
                  {i + 1}. {n}
                </span>
              ))}
            </div>
          </div>

          {/* 12 Bhavas */}
          <div>
            <h3 className="mb-3 text-base font-bold text-[#9A3412]">{hi ? "द. १२ भाव (ज्योतिषीय घर)" : "D. 12 Bhavas – Astrological Houses"}</h3>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {(hi ? BHAVAS_HI : BHAVAS).map(([h, sa, rep]) => (
                <div key={h} className="rounded-xl border border-[#DEC0B7] bg-white p-3.5 shadow-sm">
                  <div className="text-xs font-bold text-[#9A3412]">{h} · {sa}</div>
                  <div className="mt-1 text-xs text-[#57423C]">{rep}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Main Systems */}
      <section id="systems" className="bg-[#FFF8F6] px-6 py-12 pb-24">
        <div className="mx-auto max-w-5xl space-y-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "०४ · परंपराएँ" : "04 · Traditions"}
            </div>
            <h2 className="mt-1 text-2xl font-bold text-[#241916] sm:text-3xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "भारतीय ज्योतिष की मुख्य प्रणालियाँ" : "Main Systems of Indian Astrology"}
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              ["/parashari-astrology", hi ? "पाराशरी" : "Parashari", hi ? "षोडशवर्ग, षड्बल और विंशोत्तरी दशा।" : "Shodashvarga, Shadbala & Vimshottari."],
              ["/jaimini-astrology", hi ? "जैमिनी" : "Jaimini", hi ? "चर कारक, आरूढ़ पद और चर दशा।" : "Chara Karaka, Arudha & Chara Dasha."],
              ["/kp-astrology", hi ? "के.पी." : "KP Astrology", hi ? "नक्षत्र स्वामी, उप-स्वामी और प्लेसिडस।" : "Star Lord, Sub-Lord & Placidus."],
              ["/lal-kitab", hi ? "लाल किताब" : "Lal Kitab", hi ? "पक्का घर, ९ ऋण और सरल उपाय।" : "Pakka Ghar, 9 Rins & Upay."],
              ["/tajika-astrology", hi ? "ताजिक" : "Tajika", hi ? "वार्षिक वर्षफल, मुंथा और वर्षेश।" : "Varshaphal, Muntha & Varshesh."],
            ].map(([href, title, desc]) => (
              <Link
                key={href}
                href={href}
                className="rounded-2xl border border-[#DEC0B7] bg-white p-4 no-underline shadow-sm transition hover:border-[#9A3412]"
              >
                <div className="text-sm font-bold text-[#9A3412]">{title} →</div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57423C]">{desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
}
