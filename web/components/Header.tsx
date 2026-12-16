"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, useAuth } from "@clerk/nextjs";
import { api } from "@/lib/api";
import { SUPPORTED_LANGS, useI18n } from "@/lib/i18n";

export default function Header() {
  const { t, lang, setLang } = useI18n();
  const { isLoaded, isSignedIn, userId } = useAuth();
  const path = usePathname();
  const nav = [
    { href: "/dashboard", key: "nav_home", on: path === "/dashboard" || path.startsWith("/kundli") },
    { href: "/horoscope", key: "nav_horoscope", on: path.startsWith("/horoscope") },
    { href: "/panchang", key: "nav_panchang", on: path.startsWith("/panchang") },
    { href: "/match", key: "nav_match", on: path.startsWith("/match") },
  ];

  // Ensure the signed-in user's profile row exists in Supabase on first visit.
  useEffect(() => {
    if (isLoaded && isSignedIn && userId) {
      api("/me").catch(() => {});
    }
  }, [isLoaded, isSignedIn, userId]);

  return (
    <header>
      <Link href="/" style={{ display: "flex", alignItems: "center", gap: "12px", textDecoration: "none", color: "inherit" }}>
        <div className="om">ॐ</div>
        <div><h1>Jyotish Lab</h1><div className="sub">{t("app_sub")}</div></div>
      </Link>
      <nav className="nav">
        {nav.map((n) => <Link key={n.href} href={n.href} className={n.on ? "on" : ""}>{t(n.key)}</Link>)}
      </nav>
      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 10 }}>
        <div className="lang" style={{ marginLeft: 0 }}>
          {SUPPORTED_LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              className={lang === l.code ? "on" : ""}
              onClick={() => setLang(l.code)}
            >
              {l.label}
            </button>
          ))}
        </div>
        {isLoaded && !isSignedIn && (
          <Link href="/sign-in" className="btn light" style={{ padding: "6px 12px" }}>
            {t("sign_in") === "sign_in" ? (lang === "hi" ? "साइन इन" : "Sign in") : t("sign_in")}
          </Link>
        )}
        {isLoaded && isSignedIn && (
          <>
            <Link
              href="/account"
              className={path === "/account" ? "btn" : "btn light"}
              style={{ padding: "6px 12px" }}
            >
              {t("nav_account") === "nav_account" ? (lang === "hi" ? "खाता" : "Account") : t("nav_account")}
            </Link>
            <UserButton />
          </>
        )}
      </div>
    </header>
  );
}
