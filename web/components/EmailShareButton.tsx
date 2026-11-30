"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { api, birthOf, type Kundli } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

type Props = {
  kind: "rashi" | "kundli";
  sign?: string;
  kundli?: Kundli;
  userEmail?: string;
  lockToUserEmail?: boolean;
  tz: string;
  lat: number;
  lon: number;
  day: string;
};

type SubLang = "en" | "hi" | "hinglish";

type SubscriptionState = {
  active: boolean;
  to_email: string;
  kind: "rashi" | "kundli";
  sign?: string;
  kundli_id?: string;
  kundli_name?: string;
  tz: string;
  lang: string;
  send_time: string;
  send_hour: number;
  send_minute: number;
  last_sent_date?: string;
  last_error?: string;
  next_send_label?: string;
  smtp_configured?: boolean;
  items?: SubscriptionState[];
};

export default function EmailShareButton({
  kind,
  sign = "Aries",
  kundli,
  userEmail,
  tz,
  lat,
  lon,
  day,
}: Props) {
  const { t, T, lang } = useI18n();
  const lbl = (key: string, en: string, hi: string) => {
    const v = t(key);
    return !v || v === key ? (lang === "hi" ? hi : en) : v;
  };

  const [panel, setPanel] = useState<"none" | "email" | "sub">("none");
  const [st, setSt] = useState<any>(null);
  const [sub, setSub] = useState<SubscriptionState | null>(null);
  const [toEmail, setToEmail] = useState(userEmail || "");
  const [sendTime, setSendTime] = useState("07:00");
  const [subTz, setSubTz] = useState(tz || "Asia/Kolkata");
  const [emailLang, setEmailLang] = useState<SubLang>(lang === "hi" ? "hi" : "en");
  const [alsoSubscribe, setAlsoSubscribe] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [preview, setPreview] = useState<{ subject: string; text: string; html?: string } | null>(null);

  const targetEmail = toEmail.trim();

  useEffect(() => {
    if (userEmail) setToEmail((prev) => prev || userEmail);
  }, [userEmail]);

  useEffect(() => {
    if (tz) setSubTz((prev) => prev || tz);
  }, [tz]);

  useEffect(() => {
    let cancelled = false;
    api<SubscriptionState>("/subscriptions/horoscope")
      .then((s) => {
        if (cancelled) return;
        setSub(s);
        if (s.tz) setSubTz(s.tz);
        if (s.send_time) setSendTime(s.send_time);
        if (s.lang === "en" || s.lang === "hi" || s.lang === "hinglish") setEmailLang(s.lang);
        if (s.to_email) setToEmail((prev) => prev || s.to_email);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [userEmail]);

  useEffect(() => {
    if (panel !== "none" && !st) {
      api("/email/status").then(setSt).catch(() => {});
    }
  }, [panel, st]);

  const basePayload = (overrideEmail?: string) => ({
    to_email: (overrideEmail ?? targetEmail).trim(),
    kind,
    sign,
    kundli_id: kundli?.id || "",
    name: kundli?.name || "",
    ...(kundli ? birthOf(kundli) : { tz, lat, lon }),
    lang: emailLang,
    day,
  });

  const langDisplay = (code?: string) => {
    if (code === "hinglish") return lbl("lang_hinglish", "Hinglish (English + Hindi)", "हिंग्लिश (English + हिन्दी)");
    if (code === "hi") return "हिन्दी (Hindi)";
    return "English";
  };

  const send = async () => {
    if (!targetEmail) {
      setErr(t("email_need_to"));
      return;
    }
    setBusy(true); setErr(""); setMsg("");
    try {
      const r = await api("/email/horoscope", basePayload());
      setSt(r.status);
      let statusLine = `✓ ${t("email_sent_ok")} ${(r.to || []).join(", ")}`;
      if (alsoSubscribe) {
        const saved = await api<SubscriptionState>(
          "/subscriptions/horoscope",
          {
            ...basePayload(),
            tz: (subTz || tz || "Asia/Kolkata").trim(),
            send_time: sendTime || "07:00",
            active: true,
          },
          "PUT",
        );
        setSub(saved);
        statusLine += ` · ${lbl("sub_btn", "Daily Subscription", "दैनिक सब्सक्रिप्शन")} (${saved.send_time})`;
      }
      setMsg(statusLine);
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const togglePreview = async () => {
    if (preview) { setPreview(null); return; }
    setBusy(true); setErr("");
    try {
      setPreview(await api("/email/horoscope", { ...basePayload(), preview_only: true }));
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const saveSubscription = async (active: boolean, emailOverride?: string) => {
    const emailVal = (emailOverride ?? targetEmail).trim();
    if (active && !emailVal) {
      setErr(t("email_need_to"));
      return;
    }
    setBusy(true); setErr(""); setMsg("");
    try {
      const saved = await api<SubscriptionState>(
        "/subscriptions/horoscope",
        {
          ...basePayload(emailVal),
          tz: (subTz || tz || "Asia/Kolkata").trim(),
          send_time: sendTime || "07:00",
          active,
        },
        "PUT",
      );
      setSub(saved);
      setMsg(
        active
          ? `✓ ${lbl("sub_saved_on", "Daily horoscope subscription saved for", "दैनिक राशिफल सब्सक्रिप्शन इस समय के लिए सहेजा गया:")} ${saved.send_time} (${saved.tz}) · ${emailVal}`
          : lbl("sub_saved_off", "Subscription unsubscribed.", "सब्सक्रिप्शन बंद कर दिया गया।"),
      );
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const activeItems = (sub?.items || []).filter((it) => it.active);
  const subActive = activeItems.length > 0 || Boolean(sub?.active);
  const targetSubscribed = Boolean(
    targetEmail && activeItems.some((it) => it.to_email.toLowerCase() === targetEmail.toLowerCase()),
  );
  const badgeTime = activeItems[0]?.send_time || sub?.send_time || sendTime;

  return (
    <div className="noprint" style={{ marginTop: 8, marginBottom: 12 }}>
      <div className="btnrow" style={{ alignItems: "center" }}>
        <button
          type="button"
          className="btn light"
          onClick={() => { setErr(""); setMsg(""); setPanel((p) => (p === "email" ? "none" : "email")); }}
        >
          ✉ {t("email_share_btn")}{targetEmail ? ` (${targetEmail})` : ""}
        </button>
        <button
          type="button"
          className="btn light"
          onClick={() => { setErr(""); setMsg(""); setPanel((p) => (p === "sub" ? "none" : "sub")); }}
        >
          🔔 {lbl("sub_btn", "Daily Subscription", "दैनिक सब्सक्रिप्शन")}{" "}
          <span className={`chip ${subActive ? "good" : "gray"}`} style={{ marginLeft: 4 }}>
            {subActive
              ? `${lbl("sub_on", "ON", "चालू")} · ${badgeTime}${activeItems.length > 1 ? ` (${activeItems.length})` : ""}`
              : lbl("sub_off", "OFF", "बंद")}
          </span>
        </button>
        {panel !== "none" && st && (
          <span className={`chip ${st.configured ? "good" : "mixed"}`}>
            {st.configured ? `${t("email_smtp_ready")} (${st.host})` : t("email_smtp_missing")}
          </span>
        )}
      </div>

      {panel === "email" && (
        <div className="finding mixed" style={{ marginTop: 10 }}>
          <div className="kheader" style={{ marginBottom: 6 }}>
            <h4 style={{ margin: 0 }}>{t("email_title")}</h4>
            <span className="note">
              {kind === "rashi" ? T(sign) : (kundli?.name || t("by_kundli"))} · {day}
            </span>
          </div>

          <div className="btnrow" style={{ alignItems: "end" }}>
            <div style={{ flex: 2, minWidth: 210 }}>
              <label>{t("email_to")}</label>
              <input
                type="text"
                inputMode="email"
                value={toEmail}
                placeholder={t("email_to_ph")}
                onChange={(e) => setToEmail(e.target.value)}
              />
            </div>
            <div style={{ flex: 1, minWidth: 165 }}>
              <label>{lbl("sub_lang", "Email language", "ईमेल की भाषा")}</label>
              <select value={emailLang} onChange={(e) => setEmailLang(e.target.value as SubLang)}>
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="hinglish">{lbl("lang_hinglish", "Hinglish (English + Hindi)", "हिंग्लिश (English + हिन्दी)")}</option>
              </select>
            </div>
            <button type="button" className="btn" disabled={busy || !targetEmail} onClick={send}>
              {busy ? t("email_sending") : t("email_send")}
            </button>
            <button type="button" className="ghost" disabled={busy} onClick={togglePreview}>
              {t("email_preview")}
            </button>
            {(targetSubscribed || subActive) && (
              <button
                type="button"
                className="btn danger"
                disabled={busy}
                onClick={() => saveSubscription(false, targetSubscribed ? targetEmail : activeItems[0]?.to_email)}
              >
                {lbl("sub_unsub", "Unsubscribe", "बंद करें")}
              </button>
            )}
          </div>

          <div className="btnrow" style={{ alignItems: "center", marginTop: 10 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, margin: 0, cursor: "pointer", fontSize: 13 }}>
              <input
                type="checkbox"
                checked={alsoSubscribe}
                onChange={(e) => setAlsoSubscribe(e.target.checked)}
                style={{ width: "auto" }}
              />
              <span>{lbl("sub_auto_chk", "Also subscribe for daily automatic email at", "इस कस्टम समय पर रोज़ाना अपने-आप ईमेल भी चालू करें:")}</span>
            </label>
            <input
              type="time"
              value={sendTime}
              onChange={(e) => setSendTime(e.target.value)}
              style={{ width: "auto", padding: "5px 8px" }}
            />
          </div>

          {st && !st.configured && (
            <p className="note" style={{ marginTop: 8, marginBottom: 0 }}>{t("email_env_hint")}</p>
          )}
          {err && <p className="err" style={{ display: "block" }}>{err}</p>}
          {msg && <p style={{ color: "var(--good)", fontWeight: 600, marginTop: 8, marginBottom: 0 }}>{msg}</p>}

          {preview && (
            <div style={{ marginTop: 10 }}>
              <div className="note" style={{ marginBottom: 4 }}><b>Subject:</b> {preview.subject}</div>
              {preview.html ? (
                <iframe
                  title="Email preview"
                  srcDoc={preview.html}
                  sandbox=""
                  style={{ width: "100%", height: 320, border: "1px solid var(--line)", borderRadius: 8, background: "#faf7f2" }}
                />
              ) : (
                <pre style={{ margin: 0, padding: 10, background: "#faf7f2", border: "1px solid var(--line)", borderRadius: 8, whiteSpace: "pre-wrap", fontSize: 12.5 }}>
                  {preview.text}
                </pre>
              )}
            </div>
          )}
        </div>
      )}

      {panel === "sub" && (
        <div className={`finding ${subActive ? "benefic" : "mixed"}`} style={{ marginTop: 10 }}>
          <div className="kheader" style={{ marginBottom: 6 }}>
            <h4 style={{ margin: 0 }}>
              {lbl("sub_title", "Daily Horoscope Email Subscription (Custom Time)", "दैनिक राशिफल ईमेल सब्सक्रिप्शन (कस्टम समय)")}
            </h4>
            <span className="note">
              {kind === "rashi" ? T(sign) : (kundli?.name || t("by_kundli"))} · {sendTime}
            </span>
          </div>

          <div className="btnrow" style={{ alignItems: "end" }}>
            <div style={{ flex: 2, minWidth: 200 }}>
              <label>{t("email_to")}</label>
              <input
                type="text"
                inputMode="email"
                value={toEmail}
                placeholder={t("email_to_ph")}
                onChange={(e) => setToEmail(e.target.value)}
              />
            </div>
            <div style={{ minWidth: 120 }}>
              <label>{lbl("sub_time", "Delivery time", "भेजने का समय")}</label>
              <input
                type="time"
                value={sendTime}
                onChange={(e) => setSendTime(e.target.value)}
              />
            </div>
            <div style={{ flex: 1, minWidth: 150 }}>
              <label>{lbl("sub_tz", "Time zone", "समय क्षेत्र")}</label>
              <input
                value={subTz}
                placeholder="Asia/Kolkata"
                onChange={(e) => setSubTz(e.target.value)}
              />
            </div>
            <div style={{ flex: 1, minWidth: 165 }}>
              <label>{lbl("sub_lang", "Email language", "ईमेल की भाषा")}</label>
              <select value={emailLang} onChange={(e) => setEmailLang(e.target.value as SubLang)}>
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="hinglish">{lbl("lang_hinglish", "Hinglish (English + Hindi)", "हिंग्लिश (English + हिन्दी)")}</option>
              </select>
            </div>
            <button type="button" className="btn" disabled={busy || !targetEmail} onClick={() => saveSubscription(true)}>
              {busy ? lbl("sub_saving", "Saving…", "सहेजा जा रहा है…") : lbl("sub_save", "Subscribe / Save time", "सब्सक्राइब / समय सहेजें")}
            </button>
          </div>

          {activeItems.length > 0 && (
            <div style={{ marginTop: 10 }}>
              <div className="note" style={{ marginBottom: 4 }}>
                <b>{lbl("sub_list_title", "Active daily subscribers", "सक्रिय दैनिक सब्सक्राइबर")}:</b>
              </div>
              {activeItems.map((it) => (
                <div key={it.to_email} className="btnrow" style={{ justifyContent: "space-between", padding: "4px 0", fontSize: 13 }}>
                  <span>
                    <b>{it.to_email}</b> · <b>{it.send_time}</b> ({it.tz}) · {langDisplay(it.lang)}
                    {it.kundli_name ? ` · ${it.kundli_name}` : ""}
                    {it.next_send_label ? ` · ${lbl("sub_next", "Next email", "अगला ईमेल")}: ${it.next_send_label}` : ""}
                    {it.last_sent_date ? ` · ${lbl("sub_last_sent", "Last sent", "अंतिम भेजा गया")}: ${it.last_sent_date}` : ""}
                  </span>
                  <button
                    type="button"
                    className="btn danger"
                    style={{ padding: "3px 8px", fontSize: 12 }}
                    disabled={busy}
                    onClick={() => saveSubscription(false, it.to_email)}
                  >
                    {lbl("sub_unsub", "Unsubscribe", "बंद करें")}
                  </button>
                </div>
              ))}
            </div>
          )}

          {sub?.last_error && (
            <p className="err" style={{ display: "block" }}>{sub.last_error}</p>
          )}
          {st && !st.configured && (
            <p className="note" style={{ marginTop: 8, marginBottom: 0 }}>{t("email_env_hint")}</p>
          )}
          {err && <p className="err" style={{ display: "block" }}>{err}</p>}
          {msg && <p style={{ color: "var(--good)", fontWeight: 600, marginTop: 8, marginBottom: 0 }}>{msg}</p>}
        </div>
      )}
    </div>
  );
}
