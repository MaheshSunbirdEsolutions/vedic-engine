"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";

export default function ScripturesPage() {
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

      {/* 1. Warm Editorial Hero */}
      <section className="border-b border-[#DEC0B7] bg-[#FFF8F6] px-6 py-14">
        <div
          className="mx-auto max-w-5xl" style={{ 
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "2.5rem",
            alignItems: "center",
          }}
        >
          <div className="space-y-4">
            <span className="inline-block rounded-full bg-[#FDE8E1] px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[#9A3412]">
              {hi ? "शास्त्रीय आधार · ५ मूल परंपराएँ" : "Scriptural Foundation · 5 Core Traditions"}
            </span>
            <h1
              className="text-4xl font-extrabold tracking-tight text-[#241916] sm:text-5xl"
              style={{ fontFamily: "var(--font-display), Georgia, serif" }}
            >
              {hi ? "ज्योतिष लैब में प्रयुक्त शास्त्र" : "Scriptures Used in Jyotish Lab."}
            </h1>
            <p className="text-base leading-relaxed text-[#57423C]">
              {hi
                ? "इस इंजन को शक्ति देने वाले प्रत्येक शास्त्रीय ग्रंथ, सिद्धांत, संहिता और तंत्र का पूर्ण ऐतिहासिक संदर्भ।"
                : "Full historical context of every classical scripture, Siddhanta, Samhita, and Tantra powering this engine."}
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {[
                ["#bphs", hi ? "०१. बृहत् पाराशर" : "01. BPHS"],
                ["#jaimini", hi ? "०२. जैमिनी सूत्र" : "02. Jaimini"],
                ["#bhrigu", hi ? "०३. भृगु संहिता" : "03. Bhrigu"],
                ["#surya", hi ? "०४. सूर्य सिद्धांत" : "04. Surya Siddhanta"],
                ["#tantra", hi ? "०५. तंत्र शास्त्र" : "05. Tantra"],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  className="rounded-full border border-[#DEC0B7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#781F00] no-underline hover:bg-[#FFF1ED]"
                >
                  {label}
                </a>
              ))}
            </div>
          </div>

          <img
            src="/landing/bphs.jpg"
            alt="Brihat Parashara Hora Shastra (BPHS)"
            className="w-full rounded-2xl border border-[#DEC0B7] object-cover shadow-md"
            style={{ maxHeight: "340px" }}
          />
        </div>
      </section>

      {/* 2. Dark Cosmic Band — 01. BPHS */}
      <section id="bphs" className="border-b border-[#DEC0B7] bg-[#FFF1ED]  px-6 py-12 px-md-12 py-md-24 text-[#241916]">
        <div style={{ maxWidth: "64rem", margin: "0 auto" }} className=" space-y-10">
          <div style={{ textAlign: "center", maxWidth: "46rem", margin: "0 auto" }}>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#9A3412]">
              {hi ? "०१ · ज्योतिष शास्त्र · महर्षि पाराशर" : "01 · Jyotish Shastra · Maharishi Parashara"}
            </div>
            <h2
              className="mt-2 text-3xl font-bold text-[#241916] sm:text-4xl"
              style={{ fontFamily: "var(--font-display), Georgia, serif" }}
            >
              {hi ? "बृहत् पाराशर होरा शास्त्र (BPHS)" : "Brihat Parashara Hora Shastra (BPHS)"}
            </h2>
            <p className="my-3 text-sm leading-relaxed text-[#241916]/80">
              {hi
                ? "महर्षि पाराशर और उनके शिष्य मैत्रेय के बीच संवाद के रूप में संकलित, BPHS वैदिक ज्योतिष का मूलभूत संस्कृत विश्वकोश है।"
                : "Compiled as a sacred dialogue between Maharishi Parashara and his disciple Maitreya, BPHS is the foundational Sanskrit encyclopaedia of Vedic astrology."}
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1.5rem",
              alignItems: "stretch",
            }}
          >
            {/* Left: Purva & Uttara Khanda */}
            <div className="rounded-2xl p-6 space-y-4" style={{ backgroundColor: "#FFFFFF", border: "1px solid #DEC0B7" }}>
              <div className="text-xs font-bold uppercase tracking-wider text-[#9A3412]">
                {hi ? "दो मुख्य खंड (९७–१०१ अध्याय)" : "Two Main Khandas (97–101 Chapters)"}
              </div>
              <div className="space-y-3 text-sm text-[#241916]/85">
                <div>
                  <div className="font-bold text-[#241916]">{hi ? "पूर्व खंड (प्रथम भाग)" : "Purva Khanda (First Part)"}</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#241916]/75">
                    {hi
                      ? "ब्रह्मांड विज्ञान, ग्रहों के गुण, राशियाँ, षोडशवर्ग, भाव फल, योग और ग्रह बल पर केंद्रित।"
                      : "Cosmology, planetary traits, zodiac signs, divisional charts, house significations, Yogas, and planetary strengths."}
                  </p>
                </div>
                <div className="border-t border-white/10 pt-3">
                  <div className="font-bold text-[#241916]">{hi ? "उत्तर खंड (द्वितीय भाग)" : "Uttara Khanda (Second Part)"}</div>
                  <p className="mt-1 text-xs leading-relaxed text-[#241916]/75">
                    {hi
                      ? "दशा प्रणालियाँ, गोचर मूल्यांकन (अष्टकवर्ग), वार्षिक कुंडली, स्त्री जातक और शांति उपायों पर केंद्रित।"
                      : "Predictive timing—Dasha systems, Ashtakavarga transits, annual charts, female horoscopy, and remedial Shanti rituals."}
                  </p>
                </div>
              </div>
            </div>

            {/* Center: Sacred Emblem */}
            <div
              className="rounded-2xl p-6 text-center"
              style={{
                background: "radial-gradient(circle at center, rgba(154,52,18,0.08) 0%, #FFFFFF 70%)",
                border: "1px solid #DEC0B7",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "1rem",
              }}
            >
              <span
                className="flex items-center justify-center rounded-full text-3xl text-[#9A3412]"
                style={{ width: "72px", height: "72px", border: "1px solid #9A3412", backgroundColor: "#FDE8E1" }}
              >
                ☉
              </span>
              <div className="text-base font-bold text-[#241916]">
                {hi ? "७ मुख्य ज्योतिषीय स्तंभ" : "7 Core Frameworks"}
              </div>
              <p className="text-xs leading-relaxed text-[#241916]/75">
                {hi
                  ? "षोडशवर्ग (D1–D60), षड्बल, अष्टकवर्ग, राजयोग और १२०-वर्षीय विंशोत्तरी दशा।"
                  : "Shodashvarga (D1–D60), Shadbala, Ashtakavarga, Raja Yogas, and 120-year Vimshottari Dasha."}
              </p>
            </div>

            {/* Right: 7 Frameworks List */}
            <div className="rounded-2xl p-6 space-y-2.5" style={{ backgroundColor: "#FFFFFF", border: "1px solid #DEC0B7" }}>
              <div className="text-xs font-bold uppercase tracking-wider text-[#9A3412]">
                {hi ? "मुख्य सिद्धांत" : "Core Pillars"}
              </div>
              <ul className="space-y-2 text-xs text-[#241916]/80" style={{ listStyle: "none", padding: 0, margin: 0 }}>
                <li>✦ <strong>{hi ? "ब्रह्मांड एवं कर्म:" : "Cosmology & Karma:"}</strong> {hi ? "नवग्रह और विष्णु अवतार" : "Navagrahas & Vishnu Avatars"}</li>
                <li>✦ <strong>{hi ? "विशेष लग्न:" : "Special Lagnas:"}</strong> {hi ? "होरा, घटिका और भाव लग्न" : "Hora, Ghatika & Bhava Lagna"}</li>
                <li>✦ <strong>{hi ? "षोडशवर्ग:" : "Shodashavarga:"}</strong> {hi ? "D-1, D-9, D-10, D-60" : "16 Divisional Charts (D1–D60)"}</li>
                <li>✦ <strong>{hi ? "षड्बल:" : "Shadbala:"}</strong> {hi ? "६-गुना ग्रह बल" : "6-Fold Planetary Strength"}</li>
                <li>✦ <strong>{hi ? "योग एवं दशा:" : "Yogas & Dasha:"}</strong> {hi ? "राजयोग व विंशोत्तरी दशा" : "Raja Yogas & 40+ Dashas"}</li>
                <li>✦ <strong>{hi ? "अष्टकवर्ग:" : "Ashtakavarga:"}</strong> {hi ? "गोचर बिंदु स्कोरिंग" : "Bindu Transit Scoring"}</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Editorial Split Band — 02. Jaimini */}
      <section id="jaimini" className="border-b border-[#DEC0B7] bg-[#FFF8F6] px-6 py-16">
        <div
          className="mx-auto max-w-5xl" style={{ 
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: "2.5rem",
            alignItems: "center",
          }}
        >
          <div className="space-y-4">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "०२ · सूत्र परंपरा · महर्षि जैमिनी" : "02 · Sutra Tradition · Maharishi Jaimini"}
            </div>
            <h2 className="text-3xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "जैमिनी उपदेश सूत्र" : "Jaimini Upadesha Sutras"}
            </h2>
            <p className="text-sm leading-relaxed text-[#57423C]">
              {hi
                ? "महर्षि जैमिनी द्वारा रचित ये संक्षिप्त सूत्र कटपयादि संख्या-कूट में निबद्ध हैं और ४ अध्यायों (प्रत्येक में ४ पाद) में राशि-आधारित ज्योतिष प्रस्तुत करते हैं।"
                : "Ultra-condensed Sanskrit sutras encoded with the Katapayadi numerical cipher across 4 Adhyayas, presenting a sign-based (Rashi) system distinct from Parashari house-lordship."}
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "1rem" }}>
            {[
              [hi ? "राशि दृष्टि" : "Rashi Drishti", hi ? "चर, स्थिर और द्विस्वभाव राशियों की दृष्टि।" : "Sign-based aspects by modality."],
              [hi ? "चर कारक" : "Chara Karakas", hi ? "अंश के अनुसार आत्मकारक से दारकारक।" : "Atmakaraka to Darakaraka by degree."],
              [hi ? "कारकांश एवं स्वांश" : "Karakamsha", hi ? "D-9 नवमांश में आत्मकारक से इष्ट देवता।" : "Atmakaraka in D-9 for Ishta Devata."],
              [hi ? "आरूढ़ पद" : "Arudha Padas", hi ? "आरूढ़ लग्न और उपपद लग्न।" : "Arudha Lagna & Upapada Lagna."],
              [hi ? "अर्गला" : "Argala", hi ? "२, ४, ११वें भाव से ग्रहों का समर्थन।" : "Intervention from 2nd, 4th, 11th houses."],
              [hi ? "राशि दशाएँ" : "Rashi Dashas", hi ? "चर दशा, नारायण दशा और शूल दशा।" : "Chara, Narayana & Shoola Dasha."],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-[#DEC0B7] bg-white p-4 shadow-sm">
                <div className="text-sm font-bold text-[#9A3412]">{title}</div>
                <p className="mt-1 text-xs leading-relaxed text-[#57423C]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Warm Tinted Band — 03. Bhrigu Samhita */}
      <section id="bhrigu" className="border-b border-[#DEC0B7] bg-[#FFF1ED] px-6 py-16">
        <div style={{ maxWidth: "64rem", margin: "0 auto" }} className=" space-y-8">
          <div style={{ textAlign: "center", maxWidth: "44rem", margin: "0 auto" }}>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "०३ · संहिता परंपरा · महर्षि भृगु" : "03 · Samhita Tradition · Maharishi Bhrigu"}
            </div>
            <h2 className="mt-2 text-3xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "भृगु संहिता" : "Bhrigu Samhita"}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#57423C]">
              {hi
                ? "भोजपत्र पर संस्कृत में रचित लाखों पूर्व-संकलित कुंडलियों का प्राचीन ग्रंथ, जो होशियारपुर, वाराणसी और राजस्थान में संरक्षित है।"
                : "Ancient compilation of pre-written natal horoscopes on Bhojpatra in Sanskrit, preserved across Hoshiarpur, Varanasi, and Rajasthan."}
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.25rem" }}>
            {[
              ["01", hi ? "पूर्व-संकलित फलादेश" : "Pre-Compiled Readings", hi ? "पूर्व-जन्म कर्म और भविष्य के पड़ावों का संकलन।" : "Documents past-life karma and future milestones."],
              ["02", hi ? "भृगु नंदी नाड़ी" : "Bhrigu Nandi Nadi", hi ? "समान राशि और १-५-९ त्रिकोण में ग्रह युति।" : "Planetary conjunctions in signs and 1-5-9 trines."],
              ["03", hi ? "भृगु चक्र पद्धति" : "Activation Ages", hi ? "२२, २४, २८, ३२, ३६ और ४२ वर्ष में प्रमुख घटनाएँ।" : "Key activation ages: 22, 24, 28, 32, 36, and 42."],
              ["04", hi ? "कर्मिक उपाय" : "Karmic Remedies", hi ? "ऋणानुबंधन दूर करने के सरल आध्यात्मिक उपाय।" : "Targeted spiritual remedies for Rinanubandhana."],
            ].map(([num, title, desc]) => (
              <div key={num} className="rounded-2xl border border-[#DEC0B7] bg-white p-5 shadow-sm">
                <div className="text-xs font-bold text-[#9A3412]">{num}</div>
                <div className="mt-1 text-sm font-bold text-[#241916]">{title}</div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57423C]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Dark Cosmic Band — 04. Surya Siddhanta */}
      <section id="surya" className="border-b border-[#DEC0B7] bg-[#FFF1ED] px-6 py-12 text-[#241916]">
        <div style={{ maxWidth: "64rem", margin: "0 auto" }} className=" space-y-8">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "2.5rem",
              alignItems: "center",
            }}
          >
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-widest text-[#9A3412]">
                {hi ? "०४ · खगोलीय सिद्धांत · १४ अध्याय" : "04 · Astronomical Siddhanta · 14 Chapters"}
              </div>
              <h2 className="text-3xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
                {hi ? "सूर्य सिद्धांत" : "Surya Siddhanta"}
              </h2>
              <p className="text-sm leading-relaxed text-[#241916]/80">
                {hi
                  ? "लगभग ५०० श्लोकों वाला १४ अध्यायों का मूलभूत संस्कृत ग्रंथ जो ग्रहों की स्थिति, ग्रहण और पंचांग गणना का गणितीय इंजन है।"
                  : "A 14-chapter (~500 verses) Sanskrit treatise serving as the mathematical engine for planetary longitudes, eclipses, and Panchang."}
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>{[
                [hi ? "उत्पत्ति एवं काल:" : "Origins & Dating:", hi ? "मयासुर को प्रदत्त; ४थी–५वीं शताब्दी ईस्वी (लाटदेव द्वारा संपादित)।" : "Revealed to Mayasura; 4th–5th century CE (redacted by Latadeva)."],
                [hi ? "ग्रह गति एवं त्रिकोणमिति:" : "Motions & Trigonometry:", hi ? "मध्य/स्फुट गति, ज्या (sine) और कोज्या (cosine) सारणियाँ।" : "Mean/true planetary motions, Jya (sine) and Kojya (cosine) tables."],
                [hi ? "काल चक्र एवं ग्रहण:" : "Time Cycles & Eclipses:", hi ? "चतुर्युग (४३,२०,००० वर्ष), १,६०० योजन पृथ्वी और गोल-यंत्र।" : "Chaturyuga cycles, 1,600-Yojana Earth, eclipses, and Gola-yantra."],
              ].map(([label, text]) => (
                <div key={label} className="rounded-xl p-4" style={{ backgroundColor: "#FFFFFF", border: "1px solid #DEC0B7" }}>
                  <span className="text-xs font-bold text-[#9A3412]">{label} </span>
                  <span className="text-xs text-[#241916]/85">{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. Warm Editorial Band — 05. Tantra Shastra */}
      <section id="tantra" className="bg-[#FFF8F6] px-6 py-16" style={{ paddingBottom: "5rem" }}>
        <div style={{ maxWidth: "64rem", margin: "0 auto" }} className=" space-y-6">
          <div style={{ textAlign: "center", maxWidth: "44rem", margin: "0 auto" }}>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "०५ · तंत्र एवं आगम" : "05 · Tantra & Agama"}
            </div>
            <h2 className="mt-2 text-3xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "तंत्र शास्त्र एवं दश महाविद्या" : "Tantra Shastra & Dasha Mahavidya"}
            </h2>
            <p className="my-2 text-sm leading-relaxed text-[#57423C]">
              {hi
                ? "आगम और निगम ग्रंथों में मंत्र, यंत्र, मुद्रा और दश महाविद्याओं के माध्यम से नवग्रह दोषों के आध्यात्मिक निवारण का वर्णन है।"
                : "Agama and Nigama treatises channeling cosmic Shakti through Mantra, Yantra, Mudra, and the ten Wisdom Goddesses connected to the Navagrahas."}
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem" }}>
            <div className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
              <div className="text-sm font-bold text-[#9A3412]">{hi ? "अर्थ एवं संरचना" : "Meaning & Structure"}</div>
              <p className="mt-2 text-xs leading-relaxed text-[#57423C]">
                {hi
                  ? "'तन' (विस्तार) और 'त्र' (मुक्ति) से व्युत्पन्न—मंत्र, यंत्र, मुद्रा और न्यास के माध्यम से ऊर्जा का प्रवाह।"
                  : "Derived from Tan (expand) and Tra (liberate)—channeling Shakti via Mantra, Yantra, Mudra, and Nyasa."}
              </p>
            </div>
            <div className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
              <div className="text-sm font-bold text-[#9A3412]">{hi ? "वैदिक ज्योतिष में भूमिका" : "Role in Vedic Astrology"}</div>
              <p className="mt-2 text-xs leading-relaxed text-[#57423C]">
                {hi
                  ? "गहन कर्मिक अवरोधों को दूर करने के लिए विशिष्ट तांत्रिक मंत्र, यंत्र और इष्ट देवता साधना।"
                  : "Highest tier of Upayas—prescribing Tantric mantras, yantras, and Ishta Devata Sadhana for deep planetary afflictions."}
              </p>
            </div>
          </div>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
}
