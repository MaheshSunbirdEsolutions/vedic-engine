"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Props = {
  lang: "en" | "hi";
  switchLang: (l: "en" | "hi") => void;
  authHref: string;
  isSignedIn: boolean | undefined;
};

export function LandingHeader({ lang, switchLang, authHref, isSignedIn }: Props) {
  const [astroOpen, setAstroOpen] = useState(false);
  const pathname = usePathname();
  const hi = lang === "hi";

  const isAstroActive =
    pathname === "/indian-astrology" ||
    pathname === "/parashari-astrology" ||
    pathname === "/jaimini-astrology" ||
    pathname === "/kp-astrology" ||
    pathname === "/tajika-astrology";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#DEC0B7] bg-[#FFF8F6]/95 backdrop-blur">
      <div
        className="mx-auto flex w-full max-w-7xl items-center justify-between gap-8 px-6"
        style={{ height: "64px" }}
      >
        <Link href= "/" className="flex items-center gap-3 no-underline">
          <span
            className="text-base font-bold text-white"
            style={{
              backgroundColor: "#8E2808",
              width: "36px",
              height: "36px",
              borderRadius: "9999px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            ॐ
          </span>
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
            <span
              className="text-lg font-bold tracking-tight text-[#241916]"
              style={{ fontFamily: "var(--font-display), Georgia, serif" }}
            >
              Jyotish Lab
            </span>
            <span className="text-[11px] text-[#57423C]">
              Vedic Engine · local test console
            </span>
          </div>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          <div
            className="relative"
            onMouseEnter={() => setAstroOpen(true)}
            onMouseLeave={() => setAstroOpen(false)}
          >
            <div className="flex items-center gap-1">
              <Link
                href="/indian-astrology"
                className={`text-sm no-underline ${isAstroActive ? "font-semibold text-[#9A3412]" : "font-medium text-[#57423C] hover:text-[#9A3412]"}`}
              >
                {hi ? "भारतीय ज्योतिष" : "Indian Astrology"}
              </Link>
              <button
                type="button"
                onClick={() => setAstroOpen((prev) => !prev)}
                className={`text-[10px] cursor-pointer ${isAstroActive ? "text-[#9A3412]" : "text-[#57423C] hover:text-[#9A3412]"}`}
                style={{ background: "transparent", border: "none", padding: 0 }}
                aria-expanded={astroOpen}
                aria-label="Toggle Indian Astrology menu"
              >
                ▾
              </button>
            </div>
            {astroOpen && (
              <div className="absolute left-0 top-full pt-2 z-50 min-w-[210px]">
                <div
                  className="rounded-xl border border-[#E5D5C5] bg-white shadow-md py-1.5"
                  style={{ display: "flex", flexDirection: "column" }}
                >
                  <Link
                    href="/parashari-astrology"
                    onClick={() => setAstroOpen(false)}
                    className="px-4 py-2 text-sm text-[#57423C] hover:bg-[#FFF7ED] hover:text-[#9A3412] no-underline block"
                  >
                    {hi ? "पाराशरी ज्योतिष" : "Parashari Astrology"}
                  </Link>
                  <Link
                    href="/jaimini-astrology"
                    onClick={() => setAstroOpen(false)}
                    className="px-4 py-2 text-sm text-[#57423C] hover:bg-[#FFF7ED] hover:text-[#9A3412] no-underline block"
                  >
                    {hi ? "जैमिनी ज्योतिष" : "Jaimini Astrology"}
                  </Link>
                  <Link
                    href="/kp-astrology"
                    onClick={() => setAstroOpen(false)}
                    className="px-4 py-2 text-sm text-[#57423C] hover:bg-[#FFF7ED] hover:text-[#9A3412] no-underline block"
                  >
                    {hi ? "के.पी. ज्योतिष" : "KP Astrology"}
                  </Link>
                  <Link
                    href="/tajika-astrology"
                    onClick={() => setAstroOpen(false)}
                    className="px-4 py-2 text-sm text-[#57423C] hover:bg-[#FFF7ED] hover:text-[#9A3412] no-underline block"
                  >
                    {hi ? "ताजिक (वर्षफल)" : "Tajika Astrology"}
                  </Link>
                </div>
              </div>
            )}
          </div>
          <Link
            href="/lal-kitab"
            className={`text-sm no-underline ${pathname === "/lal-kitab" ? "font-semibold text-[#9A3412]" : "font-medium text-[#57423C] hover:text-[#9A3412]"}`}
          >
            {hi ? "लाल किताब" : "Lal Kitab"}
          </Link>
          <Link
            href="/scriptures"
            className={`text-sm no-underline ${pathname === "/scriptures" ? "font-semibold text-[#9A3412]" : "font-medium text-[#57423C] hover:text-[#9A3412]"}`}
          >
            {hi ? "शास्त्र" : "Scriptures"}
          </Link>
          <Link
            href="/contact"
            className={`text-sm no-underline ${pathname === "/contact" ? "font-semibold text-[#9A3412]" : "font-medium text-[#57423C] hover:text-[#9A3412]"}`}
          >
            {hi ? "संपर्क करें" : "Contact Us"}
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <div className="inline-flex overflow-hidden rounded-full border border-[#DEC0B7] bg-white text-xs font-semibold">
            <button
              type="button"
              onClick={() => switchLang("en")}
              className={`cursor-pointer px-3 py-1 transition ${!hi ? "bg-[#781F00] text-white" : "text-[#57423C]"}`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => switchLang("hi")}
              className={`cursor-pointer px-3 py-1 transition ${hi ? "bg-[#781F00] text-white" : "text-[#57423C]"}`}
            >
              हिन्दी
            </button>
          </div>
          <Link
            href={authHref}
            className="rounded-lg bg-[#781F00] px-4 py-2 text-xs font-semibold text-white no-underline transition hover:bg-[#5E1800]"
          >
            {isSignedIn ? (hi ? "डैशबोर्ड पर जाएं" : "Go to Dashboard") : (hi ? "साइन इन" : "Sign In")}
          </Link>
        </div>
      </div>
    </header>
  );
}
