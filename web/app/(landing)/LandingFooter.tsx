"use client";

import Link from "next/link";

export function LandingFooter() {
  return (
    <footer
      className="w-full border-t border-[#DEC0B7] bg-[#FFF8F6]"
      style={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 40, padding: "1rem 0" }}
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-4 px-6 text-xs text-[#57423C]">
        <span>Jyotish Lab</span>
        <span>·</span>
        <Link href="/about" className="text-[#9A3412] underline">
          About Us
        </Link>
        <span>·</span>
        <Link href="/privacy-policy" className="text-[#9A3412] underline">
          Privacy Policy
        </Link>
        <span>·</span>
        <Link href="/terms-of-service" className="text-[#9A3412] underline">
          Terms of Service
        </Link>
        <span>·</span>
        <a href="mailto:office@sunbirdesolutions.com" className="text-[#9A3412] underline">
          office@sunbirdesolutions.com
        </a>
      </div>
    </footer>
  );
}
