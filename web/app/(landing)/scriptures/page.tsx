"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

  const scriptures = [
    {
      num: "01",
      tag: hi ? "ज्योतिष शास्त्र" : "Jyotish Shastra",
      title: hi ? "बृहत् पाराशर होरा शास्त्र (BPHS)" : "Brihat Parashara Hora Shastra (BPHS)",
      author: hi ? "महर्षि पाराशर" : "Maharishi Parashara",
      history: hi
        ? "महर्षि पाराशर और उनके शिष्य मैत्रेय के बीच संवाद के रूप में संकलित, BPHS वैदिक ज्योतिष का मूलभूत संस्कृत विश्वकोश है। यह ग्रहों के स्वभाव, भावों के फल, षोडशवर्ग, बल गणना और दशा समय-निर्धारण को व्यवस्थित करता है।"
        : "Compiled as a sacred dialogue between Maharishi Parashara and his disciple Maitreya, BPHS is the foundational Sanskrit encyclopaedia of Vedic astrology. It systematizes planetary nature, house significations, divisional harmonics, strength calculations, and dasha timing.",
    },
    {
      num: "02",
      tag: hi ? "सूत्र परंपरा" : "Sutra Tradition",
      title: hi ? "जैमिनी उपदेश सूत्र" : "Jaimini Upadesha Sutras",
      author: hi ? "महर्षि जैमिनी" : "Maharishi Jaimini",
      history: hi
        ? "महर्षि जैमिनी द्वारा रचित ये संक्षिप्त सूत्र पाराशरी भाव-स्वामित्व से भिन्न राशि-आधारित ज्योतिष प्रणाली प्रस्तुत करते हैं। इसमें ग्रहों के अंश के आधार पर चर कारक, कारकांश, आरूढ़ पद और चर दशा का वर्णन है।"
        : "Authored by Maharishi Jaimini, these terse aphorisms present a sign-based (Rashi) system of astrology distinct from Parashari house-lordship. It introduces movable Chara Karakas determined by planetary longitude within a sign, Karakamsha, Arudha Padas, and Chara Dasha.",
    },
    {
      num: "03",
      tag: hi ? "संहिता परंपरा" : "Samhita Tradition",
      title: hi ? "भृगु संहिता" : "Bhrigu Samhita",
      author: hi ? "महर्षि भृगु" : "Maharishi Bhrigu",
      history: hi
        ? "सप्तर्षियों में से एक महर्षि भृगु को समर्पित, भृगु संहिता लग्न और ग्रहों की भाव स्थिति के अनुसार व्यवस्थित जन्म कुंडलियों का एक प्राचीन संकलन है, जिसे ताड़पत्र और मुद्रित हिंदी संस्करणों में संरक्षित किया गया है।"
        : "Attributed to Maharishi Bhrigu, one of the Saptarishis, the Bhrigu Samhita is an ancient compilation of natal horoscopes organized by Ascendant (Lagna) and planetary house placements, preserved on palm-leaf and printed Hindi editions.",
    },
    {
      num: "04",
      tag: hi ? "खगोलीय सिद्धांत" : "Astronomical Siddhanta",
      title: hi ? "सूर्य सिद्धांत" : "Surya Siddhanta",
      author: hi ? "शास्त्रीय भारतीय खगोल विज्ञान" : "Classical Indian Astronomy",
      history: hi
        ? "सूर्य सिद्धांत (शाब्दिक अर्थ 'सूर्य ग्रंथ') भारतीय खगोल विज्ञान (सिद्धांत ज्योतिष) का एक मूलभूत संस्कृत ग्रंथ है जो ग्रहों की स्थिति, ग्रहण और पारंपरिक भारतीय कैलेंडर (पंचांग) की गणना के गणितीय और खगोलीय नियम प्रदान करता है। लगभग ५०० श्लोकों वाले १४ अध्यायों में रचित यह ग्रंथ कुंडली व्याख्या की पुस्तक न होकर वैदिक ज्योतिष के गणितीय इंजन के रूप में कार्य करता है।"
        : "The Surya Siddhanta (literally \"Sun Treatise\") is a foundational Sanskrit treatise on Indian astronomy (Siddhanta Jyotish) that provides the mathematical and astronomical rules used to calculate planetary positions, eclipses, and the traditional Indian calendar (Panchang). Composed in 14 chapters containing roughly 500 verses, it serves as the mathematical engine behind Vedic astrology rather than a book of horoscope interpretations.",
    },
    {
      num: "05",
      tag: hi ? "तंत्र एवं आगम" : "Tantra & Agama",
      title: hi ? "तंत्र शास्त्र एवं दश महाविद्या" : "Tantra Shastra & Dasha Mahavidya",
      author: hi ? "शास्त्रीय आगम" : "Classical Agamas",
      history: hi
        ? "तंत्र शास्त्र संस्कृत आध्यात्मिक ग्रंथों (आगम और निगम) का एक विशाल संग्रह है जो अनुष्ठानिक पूजा, मंत्र, यंत्र और योगिक रूपांतरण पर केंद्रित है, जबकि दश महाविद्या ('दस महान ज्ञान देवियाँ') शाक्त तंत्र में पूजित आदि पराशक्ति के दस उग्र और करुणामय रूप हैं, जो वैदिक ज्योतिष में नवग्रहों से जुड़े हुए हैं।"
        : "Tantra Shastra is a vast body of Sanskrit spiritual treatises (Agamas and Nigamas) centered on ritual worship, mantra, yantra, and yogic transformation, while the Dasha Mahavidyas (\"Ten Great Wisdom Goddesses\") are ten fierce and nurturing manifestations of the Divine Mother (Adi Parashakti) worshipped within Shakta Tantra and connected to the nine planets (Navagrahas) in Vedic astrology.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFF8F6] text-[#241916]" style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
      <LandingHeader lang={lang} switchLang={switchLang} authHref={authHref} isSignedIn={isSignedIn} />

      <main className="mx-auto max-w-3xl px-6 py-12 space-y-8" style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
        <div
          className="border-b border-[#DEC0B7] pb-8"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "2rem",
            alignItems: "center",
          }}
        >
                    <img
            src="/landing/surya-yantra.jpg"
            alt="Brihat Parashara Hora Shastra (BPHS)"
            className="w-full rounded-2xl border border-[#DEC0B7] object-cover shadow-sm"
            style={{ maxHeight: "300px" }}
          />
          <div className="space-y-3">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "शास्त्रीय आधार · ५ मूल परंपराएँ" : "Scriptural Foundation · 5 Core Traditions"}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#241916] sm:text-4xl">
              {hi ? "ज्योतिष लैब में प्रयुक्त शास्त्र" : "Scriptures Used in Jyotish Lab."}
            </h1>
            <p className="text-base leading-relaxed text-[#57423C]">
              {hi
                ? "इस इंजन को शक्ति देने वाले प्रत्येक शास्त्रीय ग्रंथ, सिद्धांत, तंत्र और स्तोत्र का पूर्ण ऐतिहासिक संदर्भ।"
                : "Full historical context of every classical scripture, Siddhanta, Tantra, and Stotra powering this engine."}
            </p>
          </div>


        </div>

        <div className="space-y-6" style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
          {scriptures.map((s) => (
            <section key={s.num} className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm space-y-2">

              <div className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
                {s.num} · {s.tag}
              </div>
              <h2 className="text-xl font-bold text-[#241916]">{s.title}</h2>
              <div className="text-xs font-medium text-[#9A3412]">{s.author}</div>
              <p className="text-sm leading-relaxed text-[#57423C] pt-1">{s.history}</p>
              {s.num === "01" && (
                <div className="mt-4 space-y-4 border-t border-[#E5D5C5] pt-4 text-sm text-[#57423C]">
                  <div>
                    <h3 className="font-bold text-[#241916]">
                      {hi ? "१. दो मुख्य खंड (९७–१०१ अध्याय)" : "1. Two Main Sections (Khandas · 97–101 Chapters)"}
                    </h3>
                    <p className="mt-1 leading-relaxed">
                      {hi
                        ? "पारंपरिक संस्करणों में पांडुलिपि के अनुसार BPHS को दो मुख्य खंडों में विभाजित किया गया है:"
                        : "Traditional editions divide the BPHS into two main sections (Khandas), typically spanning 97 to 101 chapters depending on the manuscript:"}
                    </p>
                    <ul className="mt-2 list-disc pl-5 space-y-1.5">
                      <li>
                        <strong>{hi ? "पूर्व खंड (प्रथम भाग):" : "Purva Khanda (First Part):"}</strong>{" "}
                        {hi
                          ? "मूलभूत सिद्धांतों—ब्रह्मांड विज्ञान, ग्रहों के गुण, राशियाँ, षोडशवर्ग, भाव फल, योग और ग्रह बल—पर केंद्रित है।"
                          : "Focuses on foundational principles—cosmology, planetary traits, zodiac signs, divisional charts, house significations, planetary combinations (Yogas), and planetary strengths."}
                      </li>
                      <li>
                        <strong>{hi ? "उत्तर खंड (द्वितीय भाग):" : "Uttara Khanda (Second Part):"}</strong>{" "}
                        {hi
                          ? "फलादेश समय-निर्धारण और व्यावहारिक विश्लेषण—दशा प्रणालियाँ, गोचर मूल्यांकन (अष्टकवर्ग), वार्षिक कुंडली, स्त्री जातक, शारीरिक लक्षण और शांति उपायों—पर केंद्रित है।"
                          : "Focuses on predictive timing and applied analysis—Dasha systems, transit evaluations (Ashtakavarga), annual charts, female horoscopy, bodily marks, and remedial rituals (Shanti)."}
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-bold text-[#241916]">
                      {hi ? "२. BPHS में सिखाए गए मुख्य ज्योतिषीय सिद्धांत" : "2. Core Astrological Frameworks Taught in BPHS"}
                    </h3>
                    <ul className="mt-2 list-disc pl-5 space-y-2">
                      <li>
                        <strong>{hi ? "ब्रह्मांड विज्ञान एवं कर्म (अध्याय १–२):" : "Cosmology & Karma (Chapters 1–2):"}</strong>{" "}
                        {hi
                          ? "बताता है कि नवग्रह किस प्रकार पूर्व कर्मों के फल देने वाले ब्रह्मांडीय माध्यम हैं, और प्रत्येक ग्रह को भगवान विष्णु के एक विशेष अवतार से जोड़ता है।"
                          : "Explains how the nine planets (Nava Grahas) act as cosmic agents delivering the results of past karma, linking each planet to a specific Avatar of Lord Vishnu."}
                      </li>
                      <li>
                        <strong>{hi ? "ग्रह, राशियाँ एवं विशेष लग्न (अध्याय ३–५):" : "Grahas, Rashis & Special Lagnas (Chapters 3–5):"}</strong>{" "}
                        {hi
                          ? "ग्रहों और १२ राशियों के स्वभाव, मैत्री, उच्च/नीच अंश और तत्वों को परिभाषित करता है। साथ ही होरा लग्न (धन), घटिका लग्न (सत्ता/अधिकार) और भाव लग्न जैसे विशेष लग्नों का परिचय देता है।"
                          : "Defines the nature, friendships, exaltation/debilitation degrees, and elemental qualities of the planets and 12 zodiac signs, and introduces Special Ascendants like Hora Lagna (wealth), Ghatika Lagna (power/authority), and Bhava Lagna."}
                      </li>
                      <li>
                        <strong>{hi ? "षोडशवर्ग – १६ विभागीय कुंडलियाँ (अध्याय ६–७):" : "Shodashavarga – The 16 Divisional Charts (Chapters 6–7):"}</strong>{" "}
                        {hi
                          ? "प्रत्येक ३०° राशि को सूक्ष्म वर्गों में विभाजित करके जीवन के विशिष्ट क्षेत्रों का अध्ययन सिखाता है—जैसे D-1 (राशि: समग्र जीवन), D-9 (नवमांश: विवाह, धर्म व आंतरिक बल), D-10 (दशमांश: करियर व प्रतिष्ठा), और D-60 (षष्ट्यांश: गहन कर्म व जुड़वां कुंडली)।"
                          : "Teaches how to divide each 30° sign into finer harmonic charts: D-1 (Rashi: overall life & body), D-9 (Navamsha: marriage, dharma & inner strength), D-10 (Dashamsha: career & public status), and D-60 (Shashtiamsha: deep karmic patterns)."}
                      </li>
                      <li>
                        <strong>{hi ? "षड्बल – छह-गुना ग्रह बल:" : "Shadbala – Six-Fold Planetary Strength:"}</strong>{" "}
                        {hi
                          ? "छह आयामों—स्थान बल, दिग्बल, काल बल, चेष्टा बल, नैसर्गिक बल और दृग्बल—में ग्रह की वास्तविक शक्ति मापने के सटीक गणितीय सूत्र प्रदान करता है।"
                          : "Provides exact mathematical formulas to measure a planet's true power across six dimensions: positional (Sthana), directional (Dig), temporal (Kala), motional (Cheshta), natural (Naisargika), and aspectual (Drik) strength."}
                      </li>
                      <li>
                        <strong>{hi ? "योग – ग्रहों के संयोजन:" : "Yogas – Planetary Combinations:"}</strong>{" "}
                        {hi
                          ? "राजयोग (सत्ता व नेतृत्व), धन योग (संपत्ति), पंच महापुरुष योग (महान व्यक्तित्व), और अरिष्ट/दरिद्र योग (चुनौतियाँ) जैसे सैकड़ों ग्रह योगों का संकलन करता है।"
                          : "Catalogs hundreds of specific planetary alignments—such as Raja Yogas (power and leadership), Dhana Yogas (wealth), Pancha Mahapurusha Yogas (great personalities), and Arishta/Daridra Yogas (challenges)."}
                      </li>
                      <li>
                        <strong>{hi ? "दशा प्रणालियाँ – घटनाओं का समय:" : "Dasha Systems – Timing of Events:"}</strong>{" "}
                        {hi
                          ? "४० से अधिक सशर्त और सार्वभौमिक दशा प्रणालियों का विवरण देता है, जिनमें चंद्र नक्षत्र पर आधारित १२०-वर्षीय विंशोत्तरी दशा को प्रमुख सार्वभौमिक समय-निर्धारण प्रणाली बताया गया है।"
                          : "Details over 40 conditional and universal planetary period systems, with Vimshottari Dasha (the 120-year cycle based on the Moon's Nakshatra) highlighted as the primary universal timing tool."}
                      </li>
                      <li>
                        <strong>{hi ? "अष्टकवर्ग – गोचर स्कोरिंग प्रणाली:" : "Ashtakavarga – Transit Scoring System:"}</strong>{" "}
                        {hi
                          ? "बिंदु (Bindu) आधारित एक ग्रिड जो प्रत्येक ग्रह के लिए हर राशि की शुभता को अंकों में मापता है, जिससे गोचर (Transit) का सटीक मूल्यांकन किया जा सके।"
                          : "A point-based (Bindu) grid that quantifies the auspiciousness of each zodiac sign for every planet, allowing astrologers to accurately judge planetary transits (Gochar)."}
                      </li>
                    </ul>
                  </div>
                </div>
              )}
              {s.num === "02" && (
                <div className="mt-4 space-y-4 border-t border-[#E5D5C5] pt-4 text-sm text-[#57423C]">
                  <div>
                    <h3 className="font-bold text-[#241916]">
                      {hi ? "१. अनूठी शैली एवं ग्रंथ संरचना" : "1. Unique Style & Textual Structure"}
                    </h3>
                    <ul className="mt-2 list-disc pl-5 space-y-1.5">
                      <li>
                        <strong>{hi ? "गूढ़ सूत्र शैली:" : "Cryptic Sutra Format:"}</strong>{" "}
                        {hi
                          ? "BPHS के वर्णनात्मक श्लोकों के विपरीत, जैमिनी ने कटपयादि संख्या-कूट (Katapayadi cipher) में रचित अत्यंत संक्षिप्त संस्कृत सूत्रों का प्रयोग किया है, जहाँ अक्षर संख्याओं का प्रतिनिधित्व करते हैं।"
                          : "Unlike BPHS, Jaimini uses ultra-condensed Sanskrit rules encoded with the Katapayadi numerical cipher—where Sanskrit syllables represent numbers used to calculate planetary periods, sign strengths, and house counts."}
                      </li>
                      <li>
                        <strong>{hi ? "संरचना:" : "Structure:"}</strong>{" "}
                        {hi
                          ? "उपलब्ध संस्करणों में ४ अध्याय और प्रत्येक में ४ पाद हैं, यद्यपि परंपरा के अनुसार मूल ग्रंथ में ८ अध्याय थे।"
                          : "Available editions organize the surviving text into 4 Adhyayas (chapters), each divided into 4 Padas (quarters), though tradition holds the original work spanned 8 chapters."}
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-bold text-[#241916]">
                      {hi ? "२. प्रमुख ज्योतिषीय तकनीकें" : "2. Core Astrological Techniques Introduced"}
                    </h3>
                    <ul className="mt-2 list-disc pl-5 space-y-2">
                      <li>
                        <strong>{hi ? "राशि दृष्टि (Sign Aspects):" : "Rashi Drishti (Sign Aspects):"}</strong>{" "}
                        {hi
                          ? "चर राशियाँ स्थिर राशियों को (निकटवर्ती को छोड़कर), स्थिर राशियाँ चर राशियों को, और द्विस्वभाव राशियाँ परस्पर एक-दूसरे को देखती हैं।"
                          : "Movable (Chara) signs aspect fixed (Sthira) signs (except the adjacent one), fixed signs aspect movable signs, and dual (Dwiswabhava) signs mutually aspect one another."}
                      </li>
                      <li>
                        <strong>{hi ? "चर कारक (Variable Significators):" : "Chara Karakas (Variable Significators):"}</strong>{" "}
                        {hi
                          ? "ग्रह अपने अंश (डिग्री) के अनुसार अस्थायी भूमिका निभाते हैं—सर्वाधिक अंश वाला आत्मकारक (आत्मा) से लेकर न्यूनतम अंश वाला दारकारक (जीवनसाथी) तक।"
                          : "Planets take on temporary life roles based on their longitude degrees—from Atmakaraka (soul, highest degree) down to Darakaraka (spouse, lowest degree)."}
                      </li>
                      <li>
                        <strong>{hi ? "कारकांश एवं स्वांश:" : "Karakamsha & Swamsha:"}</strong>{" "}
                        {hi
                          ? "D-9 नवमांश कुंडली में आत्मकारक की राशि से करियर, आध्यात्मिक झुकाव (इष्ट देवता) और गहन कर्मों का विश्लेषण किया जाता है।"
                          : "Evaluates the sign occupied by the Atmakaraka in the D-9 Navamsha chart to pinpoint career aptitudes, spiritual inclinations (Ishta Devata), and deep karmic desires."}
                      </li>
                      <li>
                        <strong>{hi ? "आरूढ़ पद (Arudha Padas):" : "Arudha Padas (Manifestation Points):"}</strong>{" "}
                        {hi
                          ? "प्रत्येक १२ भावों के लिए प्रतिबिंब बिंदु—जैसे सामाजिक छवि के लिए आरूढ़ लग्न और विवाह के लिए उपपद लग्न।"
                          : "Mathematical reflection points for each of the 12 houses (such as Arudha Lagna for public image/status and Upapada Lagna for marriage and spouse)."}
                      </li>
                      <li>
                        <strong>{hi ? "अर्गला (Planetary Intervention):" : "Argala (Planetary Intervention):"}</strong>{" "}
                        {hi
                          ? "मापता है कि किसी भाव या ग्रह से २, ४ और ११वें भाव में स्थित ग्रह उसके फल को कैसे समर्थित या बाधित करते हैं।"
                          : "Measures how planets in specific houses (like the 2nd, 4th, and 11th from a house or planet) decisively support or obstruct its results."}
                      </li>
                      <li>
                        <strong>{hi ? "राशि दशाएँ (Sign-Based Timing):" : "Rashi Dashas (Sign-Based Timing):"}</strong>{" "}
                        {hi
                          ? "चर दशा, नारायण दशा और शूल दशा (स्वास्थ्य व आयु के लिए) जैसी राशि-आधारित दशा प्रणालियाँ।"
                          : "Introduces sign-based period systems such as Chara Dasha, Narayana Dasha, and Shoola Dasha (used for timing health crises and longevity)."}
                      </li>
                    </ul>
                  </div>
                </div>
              )}
              {s.num === "03" && (
                <div className="mt-4 space-y-3 border-t border-[#E5D5C5] pt-4 text-sm text-[#57423C]">
                  <ul className="list-disc pl-5 space-y-2">
                    <li>
                      <strong>{hi ? "कर्मिक एवं पूर्व-संकलित फलादेश:" : "Karmic & Pre-Compiled Readings:"}</strong>{" "}
                      {hi
                        ? "मानक ग्रंथों के विपरीत जो केवल कुंडली गणना के नियम देते हैं, परंपरा के अनुसार महर्षि भृगु ने ग्रहों के संयोजनों के आधार पर लाखों पूर्व-लिखित कुंडली फलादेश संकलित किए, जिनमें पूर्व-जन्म के कर्म, वर्तमान जीवन की घटनाएँ और भविष्य के पड़ाव दर्ज हैं।"
                        : "Unlike standard treatises that only provide mathematical rules to calculate a horoscope from scratch, tradition holds that Maharshi Bhrigu compiled millions of pre-written horoscope readings based on planetary permutations, documenting past-life karma, current life events, and future milestones."}
                    </li>
                    <li>
                      <strong>{hi ? "पांडुलिपि संरक्षण:" : "Manuscript Preservation:"}</strong>{" "}
                      {hi
                        ? "परंपरागत रूप से संस्कृत में भोजपत्र पर लिखी गई ये पांडुलिपियाँ भारत के विभिन्न ऐतिहासिक केंद्रों—विशेष रूप से होशियारपुर (पंजाब), वाराणसी और राजस्थान—में संरक्षित हैं।"
                        : "Traditionally written on Bhojpatra (birch bark) in Sanskrit, surviving manuscripts are scattered across historic centers in India—most notably Hoshiarpur (Punjab), Varanasi, and parts of Rajasthan."}
                    </li>
                    <li>
                      <strong>{hi ? "ज्योतिषीय पद्धति (भृगु नंदी नाड़ी):" : "Astrological Methodology (Bhrigu Nandi Nadi):"}</strong>
                      <ul className="mt-1.5 list-disc pl-5 space-y-1.5">
                        <li>
                          <strong>{hi ? "ग्रह युति एवं त्रिकोण संबंध:" : "Planetary Conjunctions & Directional Links:"}</strong>{" "}
                          {hi
                            ? "एक ही राशि या त्रिकोण (१, ५, ९ भाव) में स्थित ग्रहों के संयोजन से करियर, धन और पारिवारिक वंश का विश्लेषण।"
                            : "Analyzing how planets sitting in the same sign or trine (1st, 5th, and 9th houses) combine to shape career, wealth, and family lineage."}
                        </li>
                        <li>
                          <strong>{hi ? "सक्रियण आयु (भृगु चक्र पद्धति):" : "Activation Ages (Bhrigu Chakra Paddhati):"}</strong>{" "}
                          {hi
                            ? "विशिष्ट आयु वर्ष (जैसे २२, २४, २८, ३२, ३६ और ४२ वर्ष) जब ग्रह और भाव स्वाभाविक रूप से जीवन की प्रमुख घटनाओं को सक्रिय करते हैं।"
                            : "Specific ages at which planets and houses naturally trigger major life events (such as ages 22, 24, 28, 32, 36, and 42)."}
                        </li>
                        <li>
                          <strong>{hi ? "कर्मिक उपाय:" : "Karmic Remedies (Upayas):"}</strong>{" "}
                          {hi
                            ? "पूर्व-जन्म के कर्मिक अवरोधों (ऋणानुबंधन) को दूर करने के लिए सरल, लक्षित आध्यात्मिक और दान-संबंधी उपाय।"
                            : "Simple, targeted spiritual and charitable remedies designed to resolve past-life karmic blocks (Rinanubandhana)."}
                        </li>
                      </ul>
                    </li>
                  </ul>
                </div>
              )}
              {s.num === "04" && (
                <div className="mt-4 space-y-4 border-t border-[#E5D5C5] pt-4 text-sm text-[#57423C]">
                  <div>
                    <h3 className="font-bold text-[#241916]">
                      {hi ? "१. उत्पत्ति एवं रचयिता" : "1. Origins & Authorship"}
                    </h3>
                    <ul className="mt-2 list-disc pl-5 space-y-1.5">
                      <li>
                        <strong>{hi ? "पारंपरिक विवरण:" : "Traditional Account:"}</strong>{" "}
                        {hi
                          ? "प्रारंभिक श्लोकों के अनुसार यह ज्ञान सत्ययुग के अंत में सूर्य देव के एक दूत द्वारा मयासुर (असुर मय) को प्रदान किया गया था।"
                          : "The opening verses state that the knowledge was revealed by an emissary of Surya (the Sun God) to Mayasura (Asura Maya) at the end of the Satya Yuga."}
                      </li>
                      <li>
                        <strong>{hi ? "ऐतिहासिक काल-निर्धारण:" : "Historical Dating:"}</strong>{" "}
                        {hi
                          ? "आधुनिक विद्वान उपलब्ध ग्रंथ को ४थी–५वीं शताब्दी ईस्वी (लगभग ८वीं शताब्दी में संशोधित) का मानते हैं; ११वीं शताब्दी के विद्वान अल-बरूनी ने इसका संपादन आर्यभट प्रथम के शिष्य लाटदेव को बताया।"
                          : "Modern scholars date the extant text to the 4th–5th century CE (with revisions around the 8th century CE), and 11th-century scholar Al-Biruni attributed its redaction to Latadeva, a student of Aryabhata I."}
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="font-bold text-[#241916]">
                      {hi ? "२. प्रमुख खगोलीय एवं गणितीय विषय" : "2. Core Astronomical & Mathematical Topics"}
                    </h3>
                    <ul className="mt-2 list-disc pl-5 space-y-2">
                      <li>
                        <strong>{hi ? "ग्रहों की गति (Planetary Motions):" : "Planetary Motions:"}</strong>{" "}
                        {hi
                          ? "सूर्य, चंद्र, बुध, शुक्र, मंगल, बृहस्पति और शनि के मध्य (मध्य-गति) और स्पष्ट (स्फुट-गति) देशांतर तथा वक्री गति की गणना के सूत्र।"
                          : "Formulas to compute both mean (Madhya-gati) and true (Sphuta-gati) longitudes of the Sun, Moon, Mercury, Venus, Mars, Jupiter, and Saturn, including retrograde motions."}
                      </li>
                      <li>
                        <strong>{hi ? "त्रिकोणमिति (Trigonometry):" : "Trigonometry:"}</strong>{" "}
                        {hi
                          ? "खगोलीय गोलों और कक्षाओं के मॉडल के लिए ज्या (sine), कोज्या (cosine) और ज्या सारणियों का प्रारंभिक व्यवस्थित उपयोग।"
                          : "Early systematic use of trigonometric functions—including Jya (sine), Kojya (cosine), and sine tables—to model celestial spheres and orbits."}
                      </li>
                      <li>
                        <strong>{hi ? "काल गणना एवं ब्रह्मांडीय चक्र:" : "Timekeeping & Cosmic Cycles:"}</strong>{" "}
                        {hi
                          ? "सूक्ष्म इकाइयों (प्राण, विनाड़ी, नाड़ी) से लेकर विशाल युगों (४३,२०,००० सौर वर्षों का चतुर्युग, मन्वंतर, कल्प) तक का वर्णन, जो तिथि, नक्षत्र और पंचांग का आधार है।"
                          : "Defines time from tiny units (Prana, Vinadi, Nadi) up to vast cosmic eras (Chaturyuga of 4,320,000 solar years, Manvantara, and Kalpa), forming the basis for Tithi, Nakshatra, and Panchang calculations."}
                      </li>
                      <li>
                        <strong>{hi ? "ग्रहण एवं पृथ्वी के आयाम:" : "Eclipses & Earth's Dimensions:"}</strong>{" "}
                        {hi
                          ? "पृथ्वी को १,६०० योजन (लगभग ८,००० मील) व्यास का गोला बताता है और सूर्य व चंद्र ग्रहण के समय व अवधि की ज्यामितीय गणना देता है।"
                          : "Describes the Earth as a sphere with a diameter of 1,600 Yojanas (roughly 8,000 miles) and gives geometric methods to calculate the timing and duration of solar and lunar eclipses."}
                      </li>
                      <li>
                        <strong>{hi ? "खगोलीय यंत्र (Astronomical Instruments):" : "Astronomical Instruments:"}</strong>{" "}
                        {hi
                          ? "स्थानीय समय और अक्षांश मापने के लिए गोल-यंत्र (armillary sphere), शंकु (gnomon) और जल घड़ियों का विवरण।"
                          : "Details observational tools such as the armillary sphere (Gola-yantra), gnomon (Shanku), and water clocks for measuring local time and latitude."}
                      </li>
                    </ul>
                  </div>
                </div>
              )}
              {s.num === "05" && (
                <div className="mt-4 space-y-4 border-t border-[#E5D5C5] pt-4 text-sm text-[#57423C]">
                  <div>
                    <h3 className="font-bold text-[#241916]">
                      {hi ? "१. तंत्र शास्त्र (गूढ़ एवं उपचारात्मक परंपरा)" : "1. Tantra Shastra (Esoteric & Remedial Tradition)"}
                    </h3>
                    <ul className="mt-2 list-disc pl-5 space-y-2">
                      <li>
                        <strong>{hi ? "अर्थ एवं संरचना:" : "Meaning & Structure:"}</strong>{" "}
                        {hi
                          ? "'तन' (विस्तार करना) और 'त्र' (मुक्ति दिलाना) से व्युत्पन्न, तंत्र शास्त्र मंत्र (पवित्र ध्वनि), यंत्र (पवित्र ज्यामिति), मुद्रा (हाथों के संकेत) और न्यास (अनुष्ठानिक स्थापना) के माध्यम से ब्रह्मांडीय ऊर्जा (शक्ति) को प्रवाहित करने की व्यावहारिक विधियाँ प्रदान करता है।"
                          : "Derived from Tan (to expand) and Tra (to liberate), Tantra Shastra offers practical methods to channel cosmic energy (Shakti) through Mantra (sacred sound), Yantra (sacred geometry), Mudra (gestures), and Nyasa (ritual placement)."}
                      </li>
                      <li>
                        <strong>{hi ? "वैदिक ज्योतिष में भूमिका:" : "Role in Vedic Astrology:"}</strong>{" "}
                        {hi
                          ? "ज्योतिष में तंत्र उपायों (Upayas) के सर्वोच्च स्तर के रूप में कार्य करता है। जब सामान्य रत्न या दान गहन कर्मिक अवरोधों को दूर करने के लिए पर्याप्त नहीं होते, तब शास्त्रीय ग्रंथ ग्रह दोषों को शांत करने के लिए विशिष्ट तांत्रिक मंत्र, यंत्र और इष्ट देवता साधना का निर्देश देते हैं।"
                          : "In Jyotish, Tantra serves as the highest tier of remedial measures (Upayas). When standard planetary gemstones or charity are not enough to resolve deep karmic blocks, classical texts prescribe specific Tantric mantras, yantras, and deity worship (Ishta Devata Sadhana) to harmonize planetary afflictions."}
                      </li>
                    </ul>
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
