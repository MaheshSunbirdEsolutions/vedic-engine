"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth, useUser } from "@clerk/nextjs";
import { api, type Kundli } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

export default function AccountPage() {
  const { lang } = useI18n();
  const { isLoaded, isSignedIn, userId, signOut } = useAuth();
  const { user } = useUser();
  const router = useRouter();
  const hi = lang === "hi";
  const L = (en: string, h: string) => (hi ? h : en);

  const [kundliCount, setKundliCount] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let cancelled = false;
    api<Kundli[]>("/kundlis")
      .then((rows) => { if (!cancelled) setKundliCount(rows.length); })
      .catch(() => { if (!cancelled) setKundliCount(null); });
    return () => { cancelled = true; };
  }, [isLoaded, isSignedIn]);

  const email = user?.primaryEmailAddress?.emailAddress || user?.emailAddresses?.[0]?.emailAddress || "";

  const handleDelete = async () => {
    setErr("");
    setDeleting(true);
    try {
      const res = await api<{ deleted: string; clerk_deleted: boolean }>("/me", undefined, "DELETE");
      if (!res.clerk_deleted && user?.delete) {
        await user.delete();
      }
      try {
        if (userId) localStorage.removeItem(`jyotish_horoscope_kid:${userId}`);
      } catch {
        // Ignore storage errors in restricted browsers.
      }
      try {
        await signOut({ redirectUrl: "/sign-in" });
      } catch {
        // Fallback full navigation ensures Clerk cookies/client state reset after deletion.
        window.location.assign("/sign-in");
      }
      router.replace("/sign-in");
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
      setDeleting(false);
    }
  };

  return (
    <div className="page legal-page">
      {!isLoaded ? (
        <section className="card">
          <p className="note">{L("Loading account…", "खाता लोड हो रहा है…")}</p>
        </section>
      ) : !isSignedIn ? (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>{L("Account & Deletion", "खाता व खाता हटाना")}</h2>
          <p>
            {L(
              "Sign in to manage or permanently delete your Jyotish Lab account, profile, saved Kundlis, and horoscope email subscriptions.",
              "अपना ज्योतिष लैब खाता, प्रोफ़ाइल, सहेजी गई कुंडलियाँ और राशिफल ईमेल सदस्यता प्रबंधित करने या स्थायी रूप से हटाने के लिए साइन इन करें।",
            )}
          </p>
          <div className="btnrow">
            <Link href="/sign-in?redirect_url=%2Faccount" className="btn">
              {L("Sign in", "साइन इन")}
            </Link>
            <Link href="/privacy-policy" className="btn light">
              {L("Privacy Policy", "गोपनीयता नीति")}
            </Link>
          </div>
          <p className="note" style={{ marginTop: 14 }}>
            {L(
              "Unable to access your account? Email office@sunbirdesolutions.com from your registered address to request deletion.",
              "खाते तक पहुँच नहीं है? हटाने के अनुरोध के लिए अपने पंजीकृत ईमेल से office@sunbirdesolutions.com पर लिखें।",
            )}
          </p>
        </section>
      ) : (
        <div className="klist" style={{ gap: 16 }}>
          <section className="card">
            <h2 style={{ marginTop: 0 }}>{L("Account Details", "खाता विवरण")}</h2>
            {user?.fullName ? <p style={{ margin: "4px 0" }}><b>{user.fullName}</b></p> : null}
            {email ? <p className="note" style={{ margin: "4px 0" }}>{email}</p> : null}
            {kundliCount !== null ? (
              <p className="note" style={{ margin: "8px 0 0" }}>
                {L(`Saved birth charts: ${kundliCount}`, `सहेजी गई कुंडलियाँ: ${kundliCount}`)}
              </p>
            ) : null}
          </section>

          <section className="card" style={{ borderColor: "var(--bad)" }}>
            <h2 style={{ marginTop: 0, color: "var(--bad)" }}>
              {L("Delete Account Permanently", "खाता स्थायी रूप से हटाएँ")}
            </h2>
            <p>
              {L(
                "Deleting your account permanently erases your Clerk login, profile details, all saved Kundlis, and daily horoscope email subscriptions. This cannot be undone.",
                "अपना खाता हटाने पर आपका लॉगिन, प्रोफ़ाइल विवरण, सभी सहेजी गई कुंडलियाँ और दैनिक राशिफल ईमेल सदस्यताएँ स्थायी रूप से मिट जाएँगी। इसे वापस नहीं लाया जा सकता।",
              )}
            </p>

            {!confirming ? (
              <button
                type="button"
                className="btn danger"
                onClick={() => { setErr(""); setConfirming(true); }}
              >
                {L("Delete account", "खाता हटाएँ")}
              </button>
            ) : (
              <div style={{ display: "grid", gap: 10, padding: 12, borderRadius: 8, background: "var(--bad-soft)" }}>
                <p style={{ margin: 0, color: "var(--bad)", fontWeight: 600 }}>
                  {L(
                    "Confirm permanent deletion? You will be returned to the sign-in screen.",
                    "क्या आप स्थायी रूप से खाता हटाना चाहते हैं? इसके बाद आप साइन-इन स्क्रीन पर लौट जाएँगे।",
                  )}
                </p>
                <div className="btnrow">
                  <button
                    type="button"
                    className="btn danger"
                    disabled={deleting}
                    onClick={() => void handleDelete()}
                  >
                    {deleting ? L("Deleting account…", "खाता हटाया जा रहा है…") : L("Yes, delete permanently", "हाँ, स्थायी रूप से हटाएँ")}
                  </button>
                  <button
                    type="button"
                    className="btn light"
                    disabled={deleting}
                    onClick={() => { setConfirming(false); setErr(""); }}
                  >
                    {L("Cancel", "रद्द करें")}
                  </button>
                </div>
              </div>
            )}
            {err ? <div className="err" style={{ display: "block" }}>{err}</div> : null}
          </section>
        </div>
      )}
    </div>
  );
}
