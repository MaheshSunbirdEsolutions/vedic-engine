"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";

const KARAKAS = [
  ["AK", "Atmakaraka", "Highest degree · Soul, self & life purpose"],
  ["AmK", "Amatyakaraka", "2nd highest · Career, status & profession"],
  ["BK", "Bhratrikaraka", "3rd highest · Siblings, guru & courage"],
  ["MK", "Matrikaraka", "4th highest · Mother, home & happiness"],
  ["PK", "Putrakaraka", "5th highest · Children, intellect & creativity"],
  ["GK", "Gnatikaraka", "6th highest · Obstacles, rivals & health"],
  ["DK", "Darakaraka", "Lowest degree · Spouse & partnerships"],
];

const KARAKAS_HI = [
  ["AK", "आत्मकारक", "सर्वाधिक अंश · आत्मा, स्वयं और जीवन उद्देश्य"],
  ["AmK", "अमात्यकारक", "दूसरा सर्वाधिक · करियर, पद और व्यवसाय"],
  ["BK", "भ्रातृकारक", "तीसरा सर्वाधिक · भाई-बहन, गुरु और साहस"],
  ["MK", "मातृकारक", "चौथा सर्वाधिक · माता, घर और सुख"],
  ["PK", "पुत्रकारक", "पांचवां सर्वाधिक · संतान, बुद्धि और रचनात्मकता"],
  ["GK", "ज्ञातिकारक", "छठा सर्वाधिक · बाधाएँ, शत्रु और स्वास्थ्य"],
  ["DK", "दारकारक", "न्यूनतम अंश · जीवनसाथी और साझेदारी"],
];

export default function JaiminiAstrologyPage() {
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

      <section className="px-6 py-12 text-center" style={{ borderBottom: "1px solid #DEC0B7" }}>
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl text-[#9A3412]" style={{ border: "1px solid #DEC0B7", backgroundColor: "#FDE8E1" }}>
            ☽
          </div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9A3412]">
            {hi ? "०१ · सूत्र परंपरा" : "01 · Sutra Tradition"}
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-[#241916] sm:text-5xl" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
            {hi ? "जैमिनी ज्योतिष: चर कारक एवं चर दशा" : "Jaimini Astrology: Chara Karaka & Chara Dasha"}
          </h1>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[#57423C]">
            {hi
              ? "महर्षि जैमिनी के उपदेश सूत्रों पर आधारित जैमिनी ज्योतिष एक राशि-आधारित प्रणाली है जो चर कारक, राशि दृष्टि, कारकांश, आरूढ़ पद और चर दशा का उपयोग करती है।"
              : "Rooted in Maharishi Jaimini's Upadesha Sutras, Jaimini Astrology is a sign-based (Rashi) system using variable Chara Karakas, Rashi Drishti, Karakamsha, Arudha Padas, and Chara Dasha."}
          </p>
        </div>
      </section>

      <section className="px-6 py-14" style={{ backgroundColor: "#FFF1ED", borderBottom: "1px solid #DEC0B7" }}>
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="text-center">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#9A3412]">{hi ? "०२ · चर कारक" : "02 · Variable Significators"}</div>
            <h2 className="mt-1 text-2xl font-bold text-[#241916]" style={{ fontFamily: "var(--font-display), Georgia, serif" }}>
              {hi ? "७ चर कारक (अंश के आधार पर)" : "7 Chara Karakas (Ranked by Longitude)"}
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {(hi ? KARAKAS_HI : KARAKAS).map(([code, name, desc]) => (
              <div key={code} className="rounded-xl p-4 text-center" style={{ backgroundColor: "#FFF8F6", border: "1px solid #DEC0B7" }}>
                <div className="text-sm font-bold text-[#9A3412]">{code} · {name}</div>
                <p className="mt-1.5 text-xs text-[#57423C]">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-16 pb-28 mb-4">
        <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-2">
          <div className="rounded-xl p-6 text-center" style={{ backgroundColor: "#FFFFFF", border: "1px solid #DEC0B7" }}>
            <div className="text-sm font-bold text-[#9A3412]">{hi ? "०३ · चर दशा" : "03 · Chara Dasha"}</div>
            <p className="mt-2 text-xs leading-relaxed text-[#57423C]">
              {hi ? "चर दशा ग्रहों के बजाय राशियों के माध्यम से जीवन की घटनाओं का समय बताती है।" : "Chara Dasha times life events through zodiac signs rather than planets."}
            </p>
          </div>
          <div className="rounded-xl p-6 text-center" style={{ backgroundColor: "#FFFFFF", border: "1px solid #DEC0B7" }}>
            <div className="text-sm font-bold text-[#9A3412]">{hi ? "०४ · कारकांश एवं इष्ट देवता" : "04 · Karakamsha & Ishta Devata"}</div>
            <p className="mt-2 text-xs leading-relaxed text-[#57423C]">
              {hi ? "D-9 नवमांश में आत्मकारक की राशि आत्मा की आध्यात्मिक दिशा और करियर क्षमता दर्शाती है।" : "The sign occupied by Atmakaraka in D-9 Navamsha reveals spiritual inclination and career potential."}
            </p>
          </div>
        </div>
      </section>

      <LandingFooter />
    </div>
  );
}
