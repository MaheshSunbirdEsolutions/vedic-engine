"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";

function CountUp({ target, prefix = "" }: { target: number; prefix?: string }) {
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
  return <>{prefix}{val}</>;
}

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

      {/* 1. Editorial Hero */}
      <section className="border-b border-[#DEC0B7] bg-[#FFF8F6] px-6 py-12">
        <div className="mx-auto grid max-w-5xl items-center gap-8 md:grid-cols-12">
          <div className="space-y-4 md:col-span-7">
            <span className="inline-block rounded-full bg-[#FDE8E1] px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "९ ऋण · उपाय · भाव विश्लेषण" : "9 Rins · Upay · House Analysis"}
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#241916] sm:text-4xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "लाल किताब ज्योतिष: ९ ऋण, उपाय और भाव विश्लेषण" : "Lal Kitab: 9 Rins, Upay and House Analysis"}
            </h1>
            <p className="text-base leading-relaxed text-[#57423C]">
              {hi
                ? "लाल किताब (Pt. रूप चंद जोशी द्वारा संकलित) ज्योतिष की एक अनूठी प्रणाली है जो जन्म कुंडली में ग्रहों के भाव-आधारित फल (पक्का घर), ९ ऋण (कर्ज), और सरल उपायों (Upay) पर केंद्रित है।"
                : "Lal Kitab (compiled by Pt. Roop Chand Joshi) is a distinct system of Vedic astrology focused on house-based planetary results (Pakka Ghar), 9 Rins (karmic debts), and simple, practical remedies (Upay)."}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                ["#rins", hi ? "९ ऋण" : "9 Rins"],
                ["#pakka-ghar", hi ? "पक्का घर" : "Pakka Ghar"],
                ["#upay", hi ? "उपाय" : "Upay"],
              ].map(([href, label]) => (
                <a key={href} href={href} className="rounded-full border border-[#DEC0B7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#781F00] no-underline hover:bg-[#FFF1ED]">
                  {label}
                </a>
              ))}
            </div>
          </div>
          <div className="md:col-span-5">
            <img
              src="/landing/lal-kitab.jpg"
              alt="Lal Kitab"
              className="w-full rounded-2xl border border-[#DEC0B7] object-cover shadow-md"
              style={{ maxHeight: "300px" }}
            />
          </div>
        </div>
      </section>

      {/* 2. Stats Strip */}
      <section className="border-b border-[#DEC0B7] bg-[#FFF1ED] px-6 py-10">
        <div className="mx-auto grid max-w-4xl grid-cols-2 gap-6 text-center sm:grid-cols-4">
          {[
            [9, "", hi ? "कर्मिक ऋण (Rins)" : "Karmic Rins"],
            [12, "", hi ? "काल पुरुष भाव" : "Kaal Purush Houses"],
            [40, "", hi ? "दिवसीय उपाय" : "Day Remedy Cycle"],
            [7, "1–", hi ? "विशेष दृष्टियाँ" : "Lal Kitab Aspects"],
          ].map(([num, prefix, label]) => (
            <div key={String(label)} className="flex flex-col items-center gap-2">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-[#DEC0B7] bg-white text-lg font-extrabold text-[#781F00] shadow-sm">
                <CountUp target={Number(num)} prefix={String(prefix)} />
              </span>
              <span className="text-xs font-semibold text-[#57423C]">{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 3. The 9 Rins Split */}
      <section id="rins" className="border-b border-[#DEC0B7] bg-[#FFF8F6] px-6 py-12">
        <div className="mx-auto grid max-w-5xl items-start gap-10 md:grid-cols-12">
          <div className="space-y-3 md:col-span-4">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "०१ · कर्मिक ऋण" : "01 · Karmic Debts"}
            </div>
            <h2 className="text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "९ ऋण (9 Rins)" : "The 9 Rins"}
            </h2>
            <p className="text-sm leading-relaxed text-[#57423C]">
              {hi
                ? "लाल किताब के अनुसार, कुंडली में कुछ विशेष ग्रहों की स्थिति पिछले जन्म या परिवार से जुड़े कर्मिक ऋण (Rin) को दर्शाती है।"
                : "Specific planetary placements in the natal chart indicate karmic debts (Rins) carried from past actions or ancestral patterns."}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 md:col-span-8">
            {[
              [hi ? "पितृ ऋण (गुरु/सूर्य)" : "Pitra Rin (Ancestral)", hi ? "२, ५, ९, १२ भावों में शुक्र, बुध या राहु से जुड़ा।" : "Linked to Venus, Mercury, or Rahu in houses 2, 5, 9, or 12."],
              [hi ? "स्वयं का ऋण (शुक्र/सूर्य)" : "Self Debt (Swayam Rin)", hi ? "५वें भाव में शुक्र या कमजोर सूर्य।" : "Venus in the 5th house or afflicted Sun."],
              [hi ? "मातृ ऋण (चंद्र)" : "Matri Rin (Mother's)", hi ? "चौथे भाव में केतु।" : "Ketu in the 4th house."],
              [hi ? "स्त्री ऋण (शुक्र/राहु)" : "Stri Rin (Spouse)", hi ? "२ या ७ भाव में सूर्य, चंद्र या राहु।" : "Sun, Moon, or Rahu in the 2nd or 7th house."],
              [hi ? "अन्य कर्मिक ऋण" : "Other Karmic Rins", hi ? "संबंधी ऋण, कन्या/बहन ऋण, निर्दयी ऋण, अजन्मा ऋण और दैवीय ऋण।" : "Relatives, Sister/Daughter, Cruelty, Unborn, and Divine Rins."],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-[#DEC0B7] bg-white p-4 shadow-sm">
                <div className="text-sm font-bold text-[#9A3412]">{title}</div>
                <p className="mt-1 text-xs leading-relaxed text-[#57423C]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. House Analysis & Pakka Ghar */}
      <section id="pakka-ghar" className="border-b border-[#DEC0B7] bg-[#FFF1ED] px-6 py-12">
        <div className="mx-auto max-w-5xl space-y-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "०२ · भाव विश्लेषण" : "02 · House Analysis"}
            </div>
            <h2 className="mt-1 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "भाव विश्लेषण एवं पक्का घर" : "House Analysis & Pakka Ghar"}
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
              <div className="text-sm font-bold text-[#9A3412]">{hi ? "सोया हुआ ग्रह / घर" : "Sleeping Planet / House"}</div>
              <p className="mt-2 text-xs leading-relaxed text-[#57423C]">
                {hi
                  ? "यदि किसी भाव में कोई ग्रह न हो और उस पर दृष्टि भी न हो, तो वह भाव 'सोया हुआ' माना जाता है।"
                  : "A house with no planets and no aspects is considered dormant until activated by transit or Varshaphal."}
              </p>
            </div>

            <div className="rounded-2xl border border-[#DEC0B7] bg-white p-6 shadow-sm">
              <div className="text-sm font-bold text-[#9A3412]">{hi ? "टकराव और दृष्टि" : "Planetary Aspects & Takrav"}</div>
              <p className="mt-2 text-xs leading-relaxed text-[#57423C]">
                {hi
                  ? "लाल किताब में १-७, ४-१०, ३-११ और ५-९ की विशेष दृष्टियाँ प्रयोग की जाती हैं।"
                  : "Uses distinct Lal Kitab aspects to judge benefic or malefic outcomes."}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {["1–7", "4–10", "3–11", "5–9"].map((aspect) => (
                  <span key={aspect} className="rounded-full border border-[#DEC0B7] bg-[#FFF8F6] px-3 py-1 text-xs font-semibold text-[#9A3412]">
                    {aspect}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Lal Kitab Upay */}
      <section id="upay" className="bg-[#FFF8F6] px-6 py-12 pb-24">
        <div className="mx-auto max-w-5xl space-y-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#0F766E]">
              {hi ? "०३ · सरल उपाय" : "03 · Remedies"}
            </div>
            <h2 className="mt-1 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "लाल किताब के उपाय (Upay)" : "Lal Kitab Upay (Remedies)"}
            </h2>
          </div>

          <div className="grid gap-8 md:grid-cols-2">
            <div className="border-l-2 border-[#9A3412] pl-4">
              <div className="text-sm font-bold text-[#241916]">{hi ? "मुख्य नियम (Core Rules)" : "Core Rules"}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#57423C]">
                {hi
                  ? "उपाय दिन के उजाले में किए जाते हैं, एक समय में एक ही मुख्य उपाय शुरू किया जाता है, और ४० या ४३ दिनों तक नियमित रूप से किया जाता है।"
                  : "Remedies are performed during daytime, one primary remedy is started at a time, and typically continued for 40 or 43 days."}
              </p>
            </div>
            <div className="border-l-2 border-[#9A3412] pl-4">
              <div className="text-sm font-bold text-[#241916]">{hi ? "ज्योतिष लैब में उपयोग" : "In Jyotish Lab"}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#57423C]">
                {hi
                  ? "हमारा इंजन आपकी कुंडली के अनुसार सक्रिय ऋण, भावों की स्थिति और ४०-दिवसीय सरल उपाय योजना तैयार करता है।"
                  : "Our engine evaluates active Rins, house-wise planetary strength, and generates a structured 40-day simple remedy plan."}
              </p>
            </div>
          </div>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
}
