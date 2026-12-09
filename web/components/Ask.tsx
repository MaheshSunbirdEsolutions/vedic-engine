"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { ApiError, api, birthOf, nowIn, type Kundli as K } from "@/lib/api";
import { useI18n } from "@/lib/i18n";

type Item = { q: string; lang: string; at: string; r?: any; err?: string };

const EXAMPLES: Record<string, string[]> = {
  en: ["When will I get a promotion?", "When is a good time for marriage?", "What does Saturn in my 2nd house mean?",
       "What remedies should I do for my career?", "Do I have Kaal Sarp dosha?", "Which mahavidya should I worship for Saturn?"],
  hi: ["मेरी शादी कब होगी?", "नौकरी में तरक्की कब होगी?", "मेरे दूसरे भाव में शनि का क्या फल है?",
       "करियर के लिए क्या उपाय करूँ?", "क्या मेरी कुंडली में कालसर्प दोष है?", "शनि के लिए कौन सा मंदिर जाऊँ?"],
  ta: ["எனக்கு பதவி உயர்வு எப்போது கிடைக்கும்?", "திருமணத்திற்கு நல்ல நேரம் எப்போது?", "என் 2-ம் வீட்டில் சனி இருப்பதன் பலன் என்ன?",
       "தொழில் வளர்ச்சிக்கு என்ன பரிகாரம் செய்ய வேண்டும்?", "என் ஜாதகத்தில் காலசர்ப்ப தோஷம் உள்ளதா?", "சனிக்கு எந்த கோவில் வழிபட வேண்டும்?"],
  te: ["నాకు ప్రమోషన్ ఎప్పుడు వస్తుంది?", "వివాహానికి మంచి సమయం ఎప్పుడు?", "నా 2వ భావంలో శని ఫలితం ఏమిటి?",
       "కెరీర్ కోసం నేను ఏ పరిహారాలు చేయాలి?", "నా జాతకంలో కాలసర్ప దోషం ఉందా?", "శని కోసం ఏ దేవాలయాన్ని దర్శించాలి?"],
  bn: ["আমার পদোন্নতি কবে হবে?", "বিবাহের উপযুক্ত সময় কবে?", "আমার ২য় ভাবে শনির ফল কী?",
       "কর্মজীবনের জন্য কী প্রতিকার করব?", "আমার কুষ্ঠিতে কি কালসর্প দোষ আছে?", "শনির জন্য কোন মন্দির পূজা করব?"],
  gu: ["મને પ્રમોશન ક્યારે મળશે?", "લગ્ન માટે સારો સમય ક્યારે છે?", "મારા 2જા ભાવમાં શનિનું શું ફળ છે?",
       "કારકિર્દી માટે મારે કયા ઉપાય કરવા જોઈએ?", "શું મારી કુંડળીમાં કાળસર્પ દોષ છે?", "શનિ માટે કયું મંદિર પૂજવું જોઈએ?"],
  kn: ["ನನಗೆ ಬಡ್ತಿ ಯಾವಾಗ ಸಿಗುತ್ತದೆ?", "ವಿವಾಹಕ್ಕೆ ಉತ್ತಮ ಸಮಯ ಯಾವಾಗ?", "ನನ್ನ 2ನೇ ಮನೆಯಲ್ಲಿ ಶನಿ ಫಲ ಏನು?",
       "ವೃತ್ತಿಜೀವನಕ್ಕೆ ನಾನು ಯಾವ ಪರಿಹಾರ ಮಾಡಬೇಕು?", "ನನ್ನ ಜಾತಕದಲ್ಲಿ ಕಾಲಸರ್ಪ ದೋಷ ಇದೆಯೇ?", "ಶನಿಗೆ ಯಾವ ದೇವಾಲಯವನ್ನು ಪೂಜಿಸಬೇಕು?"],
  ml: ["എനിക്ക് പ്രമോഷൻ എപ്പോൾ ലഭിക്കും?", "വിവാഹത്തിന് നല്ല സമയം എപ്പോഴാണ്?", "എന്റെ 2-ാം ഭാവത്തിലെ ശനിയുടെ ഫലം എന്താണ്?",
       "കരിയറിനായി ഞാൻ എന്ത് പരിഹാരം ചെയ്യണം?", "എന്റെ ജാതകത്തിൽ കാളസർപ്പ ദോഷം ഉണ്ടോ?", "ശനിക്ക് ഏത് ക്ഷേത്രത്തിൽ പ്രാർത്ഥിക്കണം?"],
  mr: ["मला बढती कधी मिळेल?", "लग्नासाठी चांगला काळ कधी आहे?", "माझ्या २ऱ्या भावात शनीचे काय फळ आहे?",
       "करिअरसाठी मी कोणते उपाय करावेत?", "माझ्या कुंडलीत कालसर्प दोष आहे का?", "शनीसाठी कोणत्या मंदिरात जावे?"],
};

/** Tiny Markdown subset for AI answers: paragraphs, "- " bullets, **bold**, ### headings. */
function Md({ text }: { text: string }) {
  const inline = (s: string) => s.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : <Fragment key={i}>{p}</Fragment>);
  const blocks = text.split(/\n{2,}/);
  return (<>{blocks.map((b, i) => {
    const lines = b.split("\n").filter((l) => l.trim());
    if (lines.length && lines.every((l) => /^\s*([-*]|\d+\.)\s/.test(l)))
      return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*([-*]|\d+\.)\s/, ""))}</li>)}</ul>;
    if (/^#{1,4}\s/.test(b)) return <h4 key={i}>{inline(b.replace(/^#{1,4}\s/, ""))}</h4>;
    return <p key={i}>{lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}{inline(l)}</Fragment>)}</p>;
  })}</>);
}

export default function Ask({ kundli }: { kundli: K }) {
  const { t, lang } = useI18n();
  const { isLoaded, isSignedIn, userId } = useAuth();
  const router = useRouter();
  const store = `ask:${userId || "anon"}:${kundli.id || kundli.datetime_local}`;
  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [st, setSt] = useState<any>(null);
  const [useAi, setUseAi] = useState(true);
  const [imgs, setImgs] = useState<Record<string, number>>({});
  const top = useRef<HTMLDivElement>(null);
  const goSignIn = () => router.push(`/sign-in?redirect_url=${encodeURIComponent(window.location.pathname + window.location.search)}`);

  useEffect(() => {
    api("/books/status").then(setImgs).catch(() => {});
    api("/ask/status").then(setSt).catch(() => {});
    try { setItems(JSON.parse(localStorage.getItem(store) || "[]")); } catch { /* storage unavailable */ }
  }, [store]);
  const persist = (x: Item[]) => { setItems(x); try { localStorage.setItem(store, JSON.stringify(x.slice(0, 30))); } catch { /* ignore */ } };

  const submit = async (question: string) => {
    if (!isSignedIn) { goSignIn(); return; }
    const qq = question.trim();
    if (qq.length < 2 || busy) return;
    setBusy(true);
    const it: Item = { q: qq, lang, at: new Date().toISOString() };
    try {
      it.r = await api("/ask", { ...birthOf(kundli), lang, at: nowIn(kundli.tz), question: qq, use_ai: useAi });
    } catch (e: any) {
      if (e instanceof ApiError && e.status === 401) { setBusy(false); goSignIn(); return; }
      it.err = e.message;
    }
    persist([it, ...items]);
    setQ(""); setBusy(false);
    top.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="ask">
      <h2>{t("ask_title")}</h2>
      <p className="note">{t("ask_intro")}</p>
      {isLoaded && !isSignedIn && (
        <div className="finding mixed noprint" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <span>{t("ask_sign_in") === "ask_sign_in" ? (lang === "hi" ? "अपनी कुंडली के बारे में प्रश्न पूछने के लिए साइन इन करें।" : "Sign in to ask questions about your chart.") : t("ask_sign_in")}</span>
          <Link href="/sign-in" className="btn">{t("sign_in") === "sign_in" ? (lang === "hi" ? "साइन इन" : "Sign in") : t("sign_in")}</Link>
        </div>
      )}
      <div className="ask-box noprint">
        <textarea rows={3} value={q} placeholder={t("ask_placeholder")} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit(q); }} />
        <div className="btnrow" style={{ alignItems: "center", marginTop: 8 }}>
          <button onClick={() => submit(q)} disabled={busy || q.trim().length < 2}>{busy ? t("ask_thinking") : t("ask_button")}</button>
          {st?.ai && <label className="ask-toggle"><input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} /> {t("ask_use_ai")}</label>}
          <span className="note" style={{ marginLeft: "auto" }}>
            {st ? (st.ai ? `${t("ask_ai_on")} (${st.model})` : t("ask_ai_off")) : ""}
          </span>
        </div>
        <div className="ask-examples">
          {(EXAMPLES[lang] || EXAMPLES.en).map((x) => <button key={x} className="chip gray" onClick={() => submit(x)} disabled={busy}>{x}</button>)}
        </div>
      </div>

      <div ref={top} />
      {busy && <div className="empty">{t("ask_thinking")}</div>}
      {items.length === 0 && !busy && <div className="empty">{t("ask_empty")}</div>}
      {items.map((it, i) => (
        <div key={it.at + i} className="ask-item">
          <div className="ask-q">❓ {it.q} <span className="note">· {new Date(it.at).toLocaleString()}</span></div>
          {it.err && <p className="err" style={{ display: "block" }}>{it.err}</p>}
          {it.r && <Answer r={it.r} imgs={imgs} />}
        </div>))}
      {items.length > 0 && <p className="noprint"><button className="ghost" onClick={() => persist([])}>{t("ask_clear")}</button></p>}
    </div>
  );
}

function Answer({ r, imgs }: { r: any; imgs: Record<string, number> }) {
  const { t } = useI18n();
  const [more, setMore] = useState(r.mode !== "ai");
  return (
    <div className="ask-a">
      {r.mode === "ai" && <div className="ask-ai"><Md text={r.ai_text} /><div className="src">{t("ask_ai_written")} · {r.model}</div></div>}
      {r.ai_error && <p className="note">⚠ {t("ask_ai_failed")}: {r.ai_error}</p>}
      {r.mode === "ai" && <p><a href="#" onClick={(e) => { e.preventDefault(); setMore((x) => !x); }}>{more ? t("ask_hide_details") : t("ask_show_details")}</a></p>}
      {more && <>
        {r.sections.map((s: any, i: number) => (
          <div key={i} className={`finding ${s.verdict === "strong" ? "benefic" : s.verdict === "weak" ? "challenging" : s.verdict ? "mixed" : ""}`}>
            <h4>{s.title}</h4>{s.paras.map((p: string, j: number) => <p key={j}>{p}</p>)}
          </div>))}
        {r.remedies.length > 0 && <>
          <h4>{t("ask_remedies")}</h4>
          {r.remedies.map((x: any) => (
            <div key={x.planet} className="finding mixed"><h4>{x.planet}</h4><p className="note">{x.approach}</p>
              <ol>{x.steps.map((s: string, j: number) => <li key={j}>{s}</li>)}</ol></div>))}
        </>}
      </>}
      {r.refs.length > 0 && <>
        <h4>{t("ask_books")}</h4>
        <ul className="ask-refs">
          {r.refs.map((x: any, i: number) => (
            <li key={i}>
              <b>{x.title}</b>, {x.image && imgs[x.book] ? <a href={x.image} target="_blank" rel="noopener noreferrer">{x.page_label}</a> : x.page_label}
              {x.why && <> – {x.why}</>}
              {x.snippet && <div className="ask-snip">{x.snippet}</div>}
            </li>))}
        </ul>
      </>}
      <p className="note">{r.note}</p>
    </div>
  );
}
