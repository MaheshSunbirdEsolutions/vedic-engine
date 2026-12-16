"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "./LandingHeader";
import { LandingFooter } from "./LandingFooter";

const HERO_BG = "/landing/hero-bg.jpg";
const IMG_SURYA = "/landing/surya-yantra.jpg";
const IMG_PANCHANG = "/landing/panchang-diya.jpg";
const IMG_YANTRA = "/landing/navagraha-yantra.jpg";

const PLANET_ROWS = [
  { p: "लग्न", nak: "चित्रा 04°15′", color: "text-[#9A3412]" },
  { p: "सूर्य", nak: "हस्त 26°41′", color: "text-[#241916]" },
  { p: "चन्द्र", nak: "धनिष्ठा 18°09′", color: "text-[#0F766E]" },
  { p: "मंगल", nak: "पुष्य 11°58′", color: "text-[#241916]" },
  { p: "बुध", nak: "स्वाति 11°04′", color: "text-[#241916]" },
  { p: "गुरु", nak: "विशाखा 18°55′", color: "text-[#241916]" },
  { p: "शनि", nak: "शतभिषा 12°36′", color: "text-[#241916]" },
];

export default function LandingPage() {
  const { isSignedIn } = useAuth();
  const [chartStyle, setChartStyle] = useState<"north" | "south">("north");
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [astroOpen, setAstroOpen] = useState(false);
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

      {/* Hero Section with Background Image */}
      <section className="relative overflow-hidden border-b border-[#DEC0B7] bg-[#FFF8F6]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={HERO_BG}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#FFF8F6]/85 via-[#FFF8F6]/50 to-[#FFF8F6]/20" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-6 py-14 lg:grid-cols-12 lg:py-20">
          {/* Left Copy */}
          <div className="lg:col-span-6">
            <div className="mb-3 text-xs font-medium tracking-wide text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
              {hi ? "निरयण पंचांग · लाहिड़ी 24°12′38″" : "Sidereal Ephemeris · Lahiri 24°12′38″"}
            </div>
            <h1
              className="text-4xl font-bold leading-[1.08] tracking-tight text-[#241916] sm:text-5xl lg:text-[54px]"
              style={{ fontFamily: "var(--font-display), Georgia, serif" }}
            >
              {hi ? "खगोलीय सटीकता और शास्त्रीय ज्योतिष का संगम।" : "Astronomical precision meets classical Jyotish."}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#57423C]">
              {hi
                ? "स्पष्टता के लिए निर्मित एक शांत और सटीक यंत्र में निरयण जन्म कुंडली, विंशोत्तरी दशा और स्थानीय पंचांग की गणना करें।"
                : "Calculate sidereal birth charts, Vimshottari Dasha timelines, and horizon-accurate Panchang intervals in a quiet instrument built for clarity."}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/sign-in"
                className="inline-flex items-center gap-2 rounded-lg bg-[#781F00] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#9A3412] no-underline"
              >
                {hi ? "✦ जन्म कुंडली खोलें" : "✦ Open Birth Chart"}
              </Link>
              <a
                href="#dasha"
                className="inline-flex items-center rounded-lg border border-[#DEC0B7] bg-white px-5 py-3 text-sm font-semibold text-[#241916] hover:border-[#9A3412] no-underline"
              >
                {hi ? "पंचांग देखें" : "Explore Ephemeris"}
              </a>
            </div>

            <div className="mt-8 grid max-w-md grid-cols-3 gap-6 border-t border-[#DEC0B7]/70 pt-5">
              <div>
                <div className="text-sm font-bold text-[#241916]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>D1–D60</div>
                <div className="mt-0.5 text-xs text-[#57423C]">{hi ? "वर्ग कुंडलियाँ" : "Divisional charts"}</div>
              </div>
              <div>
                <div className="text-sm font-bold text-[#241916]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>0.01″</div>
                <div className="mt-0.5 text-xs text-[#57423C]">{hi ?"स्विस पंचांग" :"Swiss ephemeris"}</div>
              </div>
              <div>
                <div className="text-sm font-bold text-[#241916]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>27</div>
                <div className="mt-0.5 text-xs text-[#57423C]">{hi ?" नक्षत्र पाद" :"Nakshatra padas"}</div>
              </div>
            </div>
          </div>

          {/* Right Kundli Card */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-[#DEC0B7] bg-white/95 p-5 shadow-md backdrop-blur">
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DEC0B7] pb-3">
                <div>
                  <h2 className="text-lg font-bold text-[#241916]">जन्म कुण्डली (D1) · उदाहरण</h2>
                  <p className="text-xs text-[#8B716A]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    14 अक्टूबर 1994 · 06:42 IST · जयपुर
                  </p>
                </div>
                <div className="relative z-10 inline-flex overflow-hidden rounded-full border border-[#DEC0B7] bg-[#FFF8F6] text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setChartStyle("north")}
                    className={`cursor-pointer px-3 py-1 transition ${chartStyle === "north" ? "bg-[#781F00] text-white" : "text-[#57423C]"}`}
                  >
                    उत्तर भारतीय
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartStyle("south")}
                    className={`cursor-pointer px-3 py-1 transition ${chartStyle === "south" ? "bg-[#781F00] text-white" : "text-[#57423C]"}`}
                  >
                    दक्षिण भारतीय
                  </button>
                </div>
              </header>

              <div className="mt-4 grid items-center gap-5 sm:grid-cols-12">
                <div className="sm:col-span-7">
                  {chartStyle === "north" ? (
                    <svg viewBox="0 0 260 260" className="mx-auto w-full max-w-[260px] rounded-md border border-[#DEC0B7] bg-[#FFF8F6]">
                      <path d="M130 10L190 70L130 130L70 70Z" fill="#FBEADF" opacity="0.8" />
                      <rect x="10" y="10" width="240" height="240" fill="none" stroke="#9A3412" strokeWidth="1.5" />
                      <path d="M10 10L250 250M250 10L10 250M130 10L250 130L130 250L10 130Z" fill="none" stroke="#9A3412" strokeWidth="1" />
                      <text x="130" y="64" fontSize="9" fontWeight="700" fill="#9A3412" textAnchor="middle">लग्न 04°</text>
                      <text x="130" y="78" fontSize="8" fill="#241916" textAnchor="middle">सूर्य 26° · बुध 11°</text>
                      <text x="70" y="34" fontSize="8" fill="#241916" textAnchor="middle">गुरु 18°</text>
                      <text x="70" y="46" fontSize="8" fill="#241916" textAnchor="middle">राहु 21°</text>
                      <text x="54" y="133" fontSize="9" fontWeight="600" fill="#0F766E" textAnchor="middle">चन्द्र 18°</text>
                      <text x="206" y="133" fontSize="8" fill="#241916" textAnchor="middle">मंगल 11°</text>
                      <text x="130" y="196" fontSize="8" fill="#241916" textAnchor="middle">शुक्र 08°</text>
                      <text x="70" y="232" fontSize="8" fill="#241916" textAnchor="middle">शनि (व) 12°</text>
                      <text x="190" y="232" fontSize="8" fill="#241916" textAnchor="middle">केतु 21°</text>
                    </svg>
                  ) : (
                    <svg viewBox="0 0 260 260" className="mx-auto w-full max-w-[260px] rounded-md border border-[#DEC0B7] bg-[#FFF8F6]">
                      <rect x="10" y="10" width="240" height="240" fill="none" stroke="#9A3412" strokeWidth="1.5" />
                      <path d="M70 10V250M130 10V70M190 10V250M10 70H250M10 130H70M190 130H250M10 190H250M130 190V250" fill="none" stroke="#9A3412" strokeWidth="1" />
                      <rect x="130" y="190" width="60" height="60" fill="#FBEADF" opacity="0.8" />
                      <text x="15" y="21" fontSize="6.5" fill="#9A7B62">मीन</text>
                      <text x="75" y="21" fontSize="6.5" fill="#9A7B62">मेष</text>
                      <text x="100" y="42" fontSize="8" fill="#241916" textAnchor="middle">केतु 21°</text>
                      <text x="135" y="21" fontSize="6.5" fill="#9A7B62">वृष</text>
                      <text x="195" y="21" fontSize="6.5" fill="#9A7B62">मिथुन</text>
                      <text x="195" y="81" fontSize="6.5" fill="#9A7B62">कर्क</text>
                      <text x="220" y="103" fontSize="8" fill="#241916" textAnchor="middle">मंगल 11°</text>
                      <text x="195" y="141" fontSize="6.5" fill="#9A7B62">सिंह</text>
                      <text x="195" y="201" fontSize="6.5" fill="#9A7B62">कन्या</text>
                      <text x="135" y="201" fontSize="6.5" fontWeight="700" fill="#9A3412">तुला · लग्न</text>
                      <text x="160" y="220" fontSize="7.5" fontWeight="600" fill="#241916" textAnchor="middle">सूर्य 26°</text>
                      <text x="160" y="233" fontSize="7.5" fontWeight="600" fill="#241916" textAnchor="middle">बुध 11°</text>
                      <text x="75" y="201" fontSize="6.5" fill="#9A7B62">वृश्चिक</text>
                      <text x="100" y="220" fontSize="7.5" fill="#241916" textAnchor="middle">गुरु 18°</text>
                      <text x="100" y="233" fontSize="7.5" fill="#241916" textAnchor="middle">राहु 21°</text>
                      <text x="15" y="201" fontSize="6.5" fill="#9A7B62">धनु</text>
                      <text x="15" y="141" fontSize="6.5" fill="#9A7B62">मकर</text>
                      <text x="40" y="163" fontSize="8" fontWeight="600" fill="#0F766E" textAnchor="middle">चन्द्र 18°</text>
                      <text x="15" y="81" fontSize="6.5" fill="#9A7B62">कुंभ</text>
                      <text x="40" y="103" fontSize="7.5" fill="#241916" textAnchor="middle">शनि (व) 12°</text>
                      <text x="130" y="134" fontSize="11" fontWeight="700" fill="#9A3412" textAnchor="middle">राशि कुण्डली</text>
                    </svg>
                  )}
                </div>

                <div className="sm:col-span-5">
                  <div className="mb-1.5 flex justify-between border-b border-[#DEC0B7] pb-1 text-[11px] font-semibold text-[#8B716A]">
                    <span>ग्रह</span>
                    <span>नक्षत्र · अंश</span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {PLANET_ROWS.map((row) => (
                      <div key={row.p} className="flex items-center justify-between border-b border-[#DEC0B7]/40 pb-1 last:border-b-0">
                        <span className={`font-semibold ${row.color}`}>{row.p}</span>
                        <span className="text-[11px] text-[#57423C]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{row.nak}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              
            </div>
          </div>
        </div>
      </section>

      {/* Two Editorial Image Cards */}
      <section className="border-b border-[#DEC0B7] bg-[#FFF8F6] py-14">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 md:grid-cols-2">
          <article>
            <div className="overflow-hidden rounded-2xl border border-[#DEC0B7] bg-white shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={IMG_SURYA}
                alt="Antique Indian brass astrolabe, carved Surya Yantra, and palm-leaf Janam Patrika manuscript in warm morning light"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
                style={{ display: "block", width: "100%", objectFit: "cover" }}
              />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#241916]">{hi ? "सूर्य सिद्धांत एवं जन्म पत्रिका" : "Surya Siddhanta & Janam Patrika"}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#57423C]">
              {hi
                ? "भारत की शास्त्रीय वेधशाला परंपरा पर आधारित—ताड़पत्र जन्म पत्रिका गणित को स्पष्ट, प्रमाणित ग्रह स्थिति में बदलता है।"
                : "Rooted in India's classical observatory tradition—translating palm-leaf Janam Patrika mathematics into clear, verifiable planetary coordinates."}
            </p>
          </article>

          <article>
            <div className="overflow-hidden rounded-2xl border border-[#DEC0B7] bg-white shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={IMG_PANCHANG}
                alt="Traditional Indian Panchang almanac beside a lit brass oil diya and fresh marigold petals on warm sandstone"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
                style={{ display: "block", width: "100%", objectFit: "cover" }}
              />
            </div>
            <h3 className="mt-4 text-lg font-bold text-[#241916]">{hi ? "पवित्र पंचांग एवं मुहूर्त" : "Sacred Panchang & Muhurta"}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#57423C]">
              {hi
                ? "दैनिक अनुष्ठान और शुभ समय के लिए निर्मित—प्रातः संध्या सूर्योदय और एकादशी तिथि से अभिजीत मुहूर्त व राहुकाल तक।"
                : "Designed for daily ritual and auspicious timing—from morning Sandhya sunrise and Ekadashi Tithi to Abhijit Muhurta and Rahu Kalam."}
            </p>
          </article>
        </div>
      </section>

      {/* Core Calculations: Vimshottari Dasha & Daily Panchang */}

<section id="dasha" className="border-b border-[#DEC0B7] bg-[#FFF1ED] py-16">
  <div className="mx-auto max-w-7xl px-6">

    {/* Section Heading */}
    <div className="grid items-end gap-6 border-b border-[#DEC0B7] pb-8 md:grid-cols-12">
      <div className="md:col-span-7">
        <div className="text-xs font-medium text-[#8B716A]">
          {hi ? "मुख्य गणनाएँ" : "Core Calculations"}
        </div>

        <h2 className="mt-2 text-3xl font-bold text-[#241916] sm:text-4xl">
          {hi
            ? "हर दशा चक्र और पंचांग एक ही स्थान पर।"
            : "Every cycle and horizon window in one place."}
        </h2>
      </div>

      <p className="text-sm leading-relaxed text-[#57423C] md:col-span-5">
        {hi
          ? "दैनिक ग्रह दशा और स्थानीय मुहूर्त देखने वाले ज्योतिषियों के लिए निर्मित। स्पष्ट और सटीक सारणीबद्ध विवरण।"
          : "Built for practitioners who check planetary periods and local Muhurta daily — clean and accurate tabular details."}
      </p>
    </div>

    <div className="mt-8 grid gap-8 lg:grid-cols-12">

      {/* Vimshottari Dasha */}
      <div className="lg:col-span-6">
        <div className="mb-3 flex items-baseline justify-between">
          <div>
            <h3 className="text-base font-bold text-[#241916]">
              {hi ? "विंशोत्तरी दशा" : "Vimshottari Dasha"}
            </h3>

            <p className="text-xs text-[#57423C]">
              {hi
                ? "जन्म के समय शेष दशा: मंगल ३ वर्ष ११ माह १४ दिन"
                : "Balance at birth: Mars 3y 11m 14d · 365.2425d solar year"}
            </p>
          </div>

          <span className="text-xs text-[#0F766E]">
            {hi ? "१२० वर्षीय चक्र" : "120-year cycle"}
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#DEC0B7] bg-white">

          <div className="grid grid-cols-12 border-b border-[#DEC0B7] bg-[#FFF8F6] px-4 py-2.5 text-[11px] font-semibold text-[#8B716A]">
            <span className="col-span-5">
              {hi ? "महादशा · अंतर्दशा" : "Mahadasha · Bhukti"}
            </span>

            <span className="col-span-4">
              {hi ? "प्रगति" : "Progress"}
            </span>

            <span className="col-span-3 text-right">
              {hi ? "समय अवधि" : "Window"}
            </span>
          </div>

          <div className="divide-y divide-[#DEC0B7]/60 text-xs">

            {[
              {
                name: hi ? "गुरु · शनि" : "Jupiter · Saturn",
                date: "2024 – 2027",
                progress: "w-3/4",
                active: true
              },
              {
                name: hi ? "गुरु · बुध" : "Jupiter · Mercury",
                date: "2027 – 2029",
                progress: "w-0",
                active: false
              },
              {
                name: hi ? "शनि · शनि" : "Saturn · Saturn",
                date: "2031 – 2034",
                progress: "w-0",
                active: false
              }
            ].map((item, index) => (
              <div
                key={index}
                className="grid grid-cols-12 items-center px-4 py-3"
              >
                <span className={`col-span-5 ${item.active ? "font-semibold text-[#241916]" : "text-[#57423C]"}`}>
                  ● {item.name}
                </span>

                <div className="col-span-4 pr-3">
                  <div className="h-1.5 w-full rounded-full bg-[#F4DED8]">
                    <div className={`h-1.5 rounded-full bg-[#0F766E] ${item.progress}`} />
                  </div>
                </div>

                <span className="col-span-3 text-right text-[#57423C]">
                  {item.date}
                </span>
              </div>
            ))}

          </div>
        </div>
      </div>

      {/* Daily Panchang */}
      <div className="lg:col-span-6">

        <div className="mb-3 flex items-baseline justify-between">
          <div>
            <h3 className="text-base font-bold text-[#241916]">
              {hi ? "दैनिक पंचांग" : "Daily Panchang"}
            </h3>

            <p className="text-xs text-[#57423C]">
              {hi
                ? "स्थानीय सूर्योदय और मध्याह्न के अनुसार गणना"
                : "Computed for local sunrise and solar noon"}
            </p>
          </div>

          <span className="text-xs text-[#8B716A]">
            Jaipur · 26.91°N
          </span>
        </div>

        <div className="grid grid-cols-3 overflow-hidden rounded-xl border border-[#DEC0B7] bg-white">

          {[
            {
              title: hi ? "तिथि" : "Tithi",
              value: hi ? "शुक्ल चतुर्थी" : "Shukla Chaturthi",
              detail: hi ? "समाप्ति 18:42" : "Ends 18:42"
            },
            {
              title: hi ? "नक्षत्र" : "Nakshatra",
              value: hi ? "रोहिणी" : "Rohini",
              detail: hi ? "पाद 2 · 16°18′" : "Pada 2 · 16°18′"
            },
            {
              title: hi ? "योग" : "Yoga",
              value: hi ? "सौभाग्य" : "Saubhagya",
              detail: hi ? "समाप्ति 22:15" : "Until 22:15"
            },
            {
              title: hi ? "सूर्योदय" : "Sunrise",
              value: "07:04 AM",
              detail: hi ? "दिगंश 114°" : "Azimuth 114°"
            },
            {
              title: hi ? "अभिजीत मुहूर्त" : "Abhijit Muhurta",
              value: "11:51 – 12:36",
              detail: hi ? "सौर मध्याह्न" : "Solar noon"
            },
            {
              title: hi ? "राहु काल" : "Rahu Kalam",
              value: "15:02 – 16:26",
              detail: hi ? "स्थानीय क्षितिज" : "Local horizon"
            }
          ].map((item, index) => (
            <div
              key={index}
              className="border-b border-r border-[#DEC0B7] p-3.5"
            >
              <div className="text-[11px] text-[#8B716A]">
                {item.title}
              </div>

              <div className="mt-1 text-sm font-bold text-[#241916]">
                {item.value}
              </div>

              <div className="mt-1 text-[11px] text-[#0F766E]">
                {item.detail}
              </div>
            </div>
          ))}

        </div>
      </div>
    </div>

    {/* Bottom Three Features */}
    <div className="mt-10 grid gap-8 border-t border-[#DEC0B7] pt-8 md:grid-cols-3">

      <div>
        <h4 className="text-sm font-bold text-[#241916]">
          {hi ? "विभागीय वर्ग (D1–D60)" : "Divisional Vargas (D1–D60)"}
        </h4>

        <p className="mt-1.5 text-xs leading-relaxed text-[#57423C]">
          {hi
            ? "जन्म राशि कुंडली की तुलना नवांश (D9), दशांश (D10) और षष्ट्यांश कुंडली के साथ करें।"
            : "Compare natal Rashi placements with Navamsha (D9), Dashamsha (D10), and Shashtiamsha."}
        </p>
      </div>

      <div>
        <h4 className="text-sm font-bold text-[#241916]">
          {hi ? "अनुकूलन योग्य अयनांश" : "Configurable Ayanamsa"}
        </h4>

        <p className="mt-1.5 text-xs leading-relaxed text-[#57423C]">
          {hi
            ? "लाहिड़ी, रमन और कृष्णमूर्ति (KP) अयनांश के बीच चयन करें।"
            : "Switch between True Citra Paksha (Lahiri), Raman, and Krishnamurti (KP) sidereal reference frames."}
        </p>
      </div>

      <div>
        <h4 className="text-sm font-bold text-[#241916]">
          {hi ? "ऑफलाइन गणना प्रणाली" : "Offline-Ready Ephemeris"}
        </h4>

        <p className="mt-1.5 text-xs leading-relaxed text-[#57423C]">
          {hi
            ? "गणनाएँ बिना किसी अकाउंट की आवश्यकता के, सीधे आपके डिवाइस (लोकल) पर JPL DE431 पंचांग (एफेमेरिस) तालिकाओं के आधार पर की जाती हैं।।"
            : "Calculations run locally against JPL DE431 ephemeris tables with no account required."}
        </p>
      </div>

    </div>
  </div>
</section>


      {/* Create Chart Section */}
      <section id="create-chart" className="bg-[#FFF8F6] py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-start gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={IMG_YANTRA}
                alt="Classical Indian Navagraha Yantra line art printed in terracotta ink on handmade parchment"
                referrerPolicy="no-referrer"
                className="h-20 w-20 shrink-0 rounded-md border border-[#DEC0B7] object-cover"
              />
              <div>
                <div className="text-xs font-medium text-[#0F766E]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                  {hi ? "जन्म पत्रिका" : "Janam Patrika"}
                </div>
                <h2
                  className="mt-1 text-3xl font-bold leading-tight text-[#241916] sm:text-4xl"
                  style={{ fontFamily: "var(--font-display), Georgia, serif" }}
                >
                  {hi ? "सेकंडों में अपनी जन्म कुंडली बनाएँ।" : "Cast your birth chart in seconds."}
                </h2>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#57423C]">
              {hi
                ? "अपना निरयण लग्न, चंद्र नक्षत्र और वर्तमान महादशा देखने के लिए जन्म विवरण दर्ज करें और वेब पर ज्योतिष लैब खोलें।"
                : "Enter your birth details to preview your sidereal Lagna, Moon Nakshatra, and current Mahadasha—or open Jyotish Lab on web."}
            </p>
            <div className="mt-5 flex items-center gap-5 text-xs text-[#57423C]">
              <span>{hi ? "🖥 वेब वेधशाला" : "🖥 Web Observatory"}</span>
            </div>
            <div className="mt-6">
              <Link
                href="/sign-in"
                className="inline-block rounded-lg bg-[#781F00] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#9A3412] no-underline"
              >
                {hi ? "निःशुल्क कुंडली बनाएँ" : "Generate Free Kundli"}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="mx-auto max-w-md overflow-hidden rounded-2xl border border-[#DEC0B7] bg-white shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/landing/kundli-preview.png"
                alt="Jyotish Lab Birth Chart Preview"
                className="block w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <LandingFooter />
    </div>
  );
}
