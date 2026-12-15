"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";

export default function LalKitabPage() {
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

      <main className="mx-auto max-w-3xl px-6 py-12 space-y-10" style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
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
              {hi ? "९ ऋण · उपाय · भाव विश्लेषण" : "9 Rins · Upay · House Analysis"}
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#241916] sm:text-4xl">
              {hi ? "लाल किताब ज्योतिष: ९ ऋण, उपाय और भाव विश्लेषण" : "Lal Kitab: 9 Rins, Upay and House Analysis"}
            </h1>
            <p className="text-base leading-relaxed text-[#57423C]">
              {hi
                ? "लाल किताब (Pt. रूप चंद जोशी द्वारा संकलित) ज्योतिष की एक अनूठी प्रणाली है जो जन्म कुंडली में ग्रहों के भाव-आधारित फल (अर्थात पक्का घर), ९ ऋण (कर्ज), और सरल, व्यावहारिक उपायों (Upay) पर केंद्रित है।"
                : "Lal Kitab (compiled by Pt. Roop Chand Joshi) is a distinct system of Vedic astrology focused on house-based planetary results (Pakka Ghar), 9 Rins (karmic debts), and simple, practical remedies (Upay)."}
            </p>
          </div>

          <img
            src="/landing/lal-kitab.jpg"
            alt="Lal Kitab"
            className="w-full rounded-2xl border border-[#DEC0B7] object-cover shadow-sm"
            style={{ maxHeight: "300px" }}
          />
        </div>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-xl font-bold text-[#241916]">
            {hi ? "१. ९ ऋण (Karmic Debts / 9 Rins)" : "1. The 9 Rins (Karmic Debts)"}
          </h2>
          <p className="text-sm leading-relaxed text-[#57423C]">
            {hi
              ? "लाल किताब के अनुसार, कुंडली में कुछ विशेष ग्रहों की स्थिति पिछले जन्म या परिवार से जुड़े कर्मिक ऋण (Rin) को दर्शाती है। प्रत्येक ऋण के लिए संबंधित ग्रह से जुड़ा सामूहिक या पारिवारिक उपाय किया जाता है।"
              : "According to Lal Kitab, specific planetary placements in the natal chart indicate karmic debts (Rins) carried from past actions or ancestral patterns. Each Rin has a specific planetary trigger and a collective/family-based remedy."}
          </p>
          <ul className="list-disc pl-5 text-sm text-[#57423C] space-y-1.5">
            <li><strong>{hi ? "पितृ ऋण (गुरु/सूर्य):" : "Pitra Rin (Ancestral Debt):"}</strong> {hi ? "२, ५, ९, १२ भावों में शुक्र, बुध या राहु से जुड़ा।" : "Linked to Venus, Mercury, or Rahu in houses 2, 5, 9, or 12."}</li>
            <li><strong>{hi ? "स्वयं का ऋण (शुक्र/सूर्य):" : "Self Debt (Swayam Rin):"}</strong> {hi ? "५वें भाव में शुक्र या कमजोर सूर्य।" : "Venus in the 5th house or afflicted Sun."}</li>
            <li><strong>{hi ? "मातृ ऋण (चंद्र):" : "Matri Rin (Mother's Debt):"}</strong> {hi ? "चौथे भाव में केतु।" : "Ketu in the 4th house."}</li>
            <li><strong>{hi ? "स्त्री ऋण (शुक्र/राहु):" : "Stri Rin (Spouse Debt):"}</strong> {hi ? "२ या ७ भाव में सूर्य, चंद्र या राहु।" : "Sun, Moon, or Rahu in the 2nd or 7th house."}</li>
            <li><strong>{hi ? "अन्य ऋण:" : "Other Rins:"}</strong> {hi ? "संबंधी ऋण (बुध), कन्या/बहन ऋण (बुध/चंद्र), निर्दयी ऋण (शनि/राहु), अजन्मा ऋण (सूर्य/राहु) और दैवीय ऋण (बृहस्पति/केतु)।" : "Relatives Rin, Sister/Daughter Rin, Cruelty Rin (Saturn/Rahu), Unborn Rin, and Divine/God Rin."}</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-xl font-bold text-[#241916]">
            {hi ? "२. भाव विश्लेषण एवं पक्का घर (House Analysis & Pakka Ghar)" : "2. House Analysis & Pakka Ghar"}
          </h2>
          <p className="text-sm leading-relaxed text-[#57423C]">
            {hi
              ? "लाल किताब में मेष (१) को हमेशा पहला भाव मानकर 'काल पुरुष कुंडली' के आधार पर १२ भावों का विश्लेषण किया जाता है। प्रत्येक ग्रह का एक 'पक्का घर' होता है, जहाँ वह सबसे मजबूत फल देता है।"
              : "Lal Kitab fixes Aries (1) as the 1st house (Kaal Purush chart) and evaluates all 12 houses through fixed house-lordship and planetary friendships. Every planet has a 'Pakka Ghar' (permanent house) where its significations are strongest."}
          </p>
          <ul className="list-disc pl-5 text-sm text-[#57423C] space-y-1.5">
            <li><strong>{hi ? "सोया हुआ ग्रह / घर:" : "Sleeping Planet / House:"}</strong> {hi ? "यदि किसी भाव में कोई ग्रह न हो और उस पर दृष्टि भी न हो, तो वह भाव 'सोया हुआ' माना जाता है।" : "A house with no planets and no aspects is considered dormant until activated by transit or Varshaphal."}</li>
            <li><strong>{hi ? "टकराव और दृष्टि:" : "Planetary Aspects & Takrav:"}</strong> {hi ? "लाल किताब में १-७, ४-१०, ३-११ और ५-९ की विशेष दृष्टियाँ प्रयोग की जाती हैं।" : "Uses distinct Lal Kitab aspects (e.g., 1st–7th, 4th–10th, 3rd–11th, 5th–9th) to judge benefic or malefic outcomes."}</li>
          </ul>
        </section>

        <section className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-xl font-bold text-[#241916]">
            {hi ? "३. लाल किताब के उपाय (Upay / Remedies)" : "3. Lal Kitab Upay (Remedies)"}
          </h2>
          <p className="text-sm leading-relaxed text-[#57423C]">
            {hi
              ? "लाल किताब के उपाय सरल, किफायती और दैनिक जीवन से जुड़े होते हैं—जैसे जल प्रवाह, दान, पक्षियों या जानवरों को भोजन देना, और घर के वास्तु व व्यवहार में सुधार।"
              : "Lal Kitab remedies are simple, accessible, and rooted in everyday life—such as flowing items in running water, specific donations, feeding animals/birds, and behavioral or household adjustments."}
          </p>
          <ul className="list-disc pl-5 text-sm text-[#57423C] space-y-1.5">
            <li><strong>{hi ? "नियम:" : "Core Rules:"}</strong> {hi ? "उपाय दिन के उजाले में किए जाते हैं, एक समय में एक ही मुख्य उपाय शुरू किया जाता है, और ४० या ४३ दिनों तक नियमित रूप से किया जाता है।" : "Remedies are performed during daytime, one primary remedy is started at a time, and typically continued for 40 or 43 days."}</li>
            <li><strong>{hi ? "ज्योतिष लैब में उपयोग:" : "In Jyotish Lab:"}</strong> {hi ? "हमारा इंजन आपकी कुंडली के अनुसार सक्रिय ऋण, भावों की स्थिति और ४०-दिवसीय सरल उपाय योजना तैयार करता है।" : "Our engine evaluates active Rins, house-wise planetary strength, and generates a structured 40-day simple remedy plan."}</li>
          </ul>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
