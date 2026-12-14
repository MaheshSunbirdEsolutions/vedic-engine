"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { LandingHeader } from "../LandingHeader";
import { LandingFooter } from "../LandingFooter";

export default function ContactUsPage() {
  const { isSignedIn } = useAuth();
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#FFF8F6] text-[#241916]" style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}>
      <LandingHeader lang={lang} switchLang={switchLang} authHref={authHref} isSignedIn={isSignedIn} />

      <main className="mx-auto max-w-6xl px-6 py-12" style={{ display: "block" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(280px, 1fr) minmax(320px, 1.55fr)",
            gap: "2rem",
            alignItems: "stretch",
          }}
        >
          {/* Left Card: Contact Information */}
          <section
            className="rounded-2xl p-8 text-white shadow-sm"
            style={{
              background: "linear-gradient(145deg, #2D5A52 0%, #781F00 100%)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "2rem",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                {hi ? "संपर्क जानकारी" : "Contact Information"}
              </h1>
              <p className="text-sm leading-relaxed text-white/85">
                {hi
                  ? "फॉर्म भरें और हमारी टीम २४ घंटे के भीतर आपसे संपर्क करेगी।"
                  : "Fill out the form and our team will get back to you within 24 hours."}
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm">
                  ✉
                </span>
                <div>
                  <div className="text-xs font-semibold text-white/80">
                    {hi ? "ईमेल पता" : "Email Address"}
                  </div>
                  <a href="mailto:office@sunbirdesolutions.com" className="text-sm font-medium text-white no-underline hover:underline">
                    office@sunbirdesolutions.com
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm">
                  ✦
                </span>
                <div>
                  <div className="text-xs font-semibold text-white/80">
                    {hi ? "संगठन" : "Organization"}
                  </div>
                  <div className="text-sm font-medium text-white">
                    Sunbirde Solutions (Jyotish Lab)
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm">
                  ◷
                </span>
                <div>
                  <div className="text-xs font-semibold text-white/80">
                    {hi ? "सहायता समय" : "Support Hours"}
                  </div>
                  <div className="text-sm font-medium text-white">
                    {hi ? "सोमवार – शनिवार, सुबह १०:०० – शाम ६:०० (IST)" : "Mon – Sat, 10:00 AM – 6:00 PM IST"}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Right Card: Contact Form */}
          <section className="rounded-2xl border border-[#DEC0B7] bg-white p-8 shadow-sm">
            {submitted ? (
              <div className="rounded-xl border border-[#0F766E]/30 bg-[#F0FDFA] p-5 text-sm text-[#0F766E]">
                {hi
                  ? "धन्यवाद! आपका संदेश प्राप्त हो गया है। हम शीघ्र ही आपसे संपर्क करेंगे।"
                  : "Thank you! Your message has been recorded. Our team will get back to you shortly."}
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "1rem",
                  }}
                >
                  <div>
                    <label className="block text-xs font-semibold text-[#241916] mb-1.5">
                      {hi ? "आपका नाम" : "Your Name"}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={hi ? "अपना नाम लिखें" : "John Doe"}
                      className="w-full rounded-lg border border-[#DEC0B7] bg-[#FFF8F6] px-3.5 py-2.5 text-sm text-[#241916]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#241916] mb-1.5">
                      {hi ? "ईमेल पता" : "Email Address"}
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-[#DEC0B7] bg-[#FFF8F6] px-3.5 py-2.5 text-sm text-[#241916]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#241916] mb-1.5">
                    {hi ? "विषय" : "Subject"}
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={hi ? "हम आपकी क्या सहायता कर सकते हैं?" : "How can we help you?"}
                    className="w-full rounded-lg border border-[#DEC0B7] bg-[#FFF8F6] px-3.5 py-2.5 text-sm text-[#241916]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#241916] mb-1.5">
                    {hi ? "संदेश" : "Message"}
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={hi ? "अपना संदेश यहाँ लिखें..." : "Write your message here..."}
                    className="w-full rounded-lg border border-[#DEC0B7] bg-[#FFF8F6] px-3.5 py-2.5 text-sm text-[#241916]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-full bg-[#781F00] px-6 py-3 text-sm font-semibold text-white cursor-pointer transition hover:bg-[#5E1800]"
                  style={{ border: "none" }}
                >
                  {hi ? "संदेश भेजें" : "Send Message"}
                </button>
              </form>
            )}
          </section>
        </div>
      </main>

      <LandingFooter />
    </div>
  );
}
