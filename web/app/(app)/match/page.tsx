"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { ApiError, api, birthOf, type Kundli } from "@/lib/api";
import { useI18n } from "@/lib/i18n";
import BirthForm from "@/components/BirthForm";

function Person({
  title,
  saved,
  value,
  onChange,
  onSaveNew,
  onEdit,
  onDelete,
  busy,
}: {
  title: string;
  saved: Kundli[];
  value: Kundli | null;
  onChange: (k: Kundli | null) => void;
  onSaveNew: (k: Kundli) => Promise<void> | void;
  onEdit: (orig: Kundli, updated: Kundli) => Promise<void> | void;
  onDelete: (k: Kundli) => Promise<void> | void;
  busy?: boolean;
}) {
  const { t } = useI18n();
  const [mode, setMode] = useState<"none" | "new" | "edit">("none");

  return (
    <div className="card">
      <h2>{title}</h2>
      <label>{t("choose_saved")}</label>
      <select
        value={value?.id || ""}
        onChange={(e) => {
          setMode("none");
          onChange(saved.find((k) => k.id === e.target.value) || null);
        }}
      >
        <option value="">—</option>
        {saved.map((k) => (
          <option key={k.id} value={k.id}>
            {k.name} · {k.datetime_local.slice(0, 10)}
          </option>
        ))}
      </select>

      {value && (
        <p className="note" style={{ marginTop: 8, marginBottom: 6 }}>
          {value.name} · {value.datetime_local.replace("T", " ")} · {value.place || value.tz}
          {!value.id && <span className="chip mixed" style={{ marginLeft: 6 }}>{t("unsaved")}</span>}
        </p>
      )}

      <div className="btnrow" style={{ marginTop: 6 }}>
        {value && !value.id && (
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => void onSaveNew(value)}
          >
            {t("save")}
          </button>
        )}
        {value && (
          <>
            <button
              type="button"
              className="btn light"
              disabled={busy}
              onClick={() => setMode((m) => (m === "edit" ? "none" : "edit"))}
            >
              {mode === "edit" ? t("cancel") : t("edit")}
            </button>
            <button
              type="button"
              className="btn danger"
              disabled={busy}
              onClick={() => {
                setMode("none");
                void onDelete(value);
              }}
            >
              {value.id ? t("delete") : t("remove")}
            </button>
          </>
        )}
        <button
          type="button"
          className="ghost"
          disabled={busy}
          onClick={() => setMode((m) => (m === "new" ? "none" : "new"))}
        >
          {mode === "new" ? t("cancel") : `+ ${t("new_kundli")} …`}
        </button>
      </div>

      {mode === "edit" && value && (
        <div style={{ marginTop: 10 }}>
          <BirthForm
            key={`edit-${value.id || "manual"}-${value.updated_at || value.datetime_local}`}
            initial={value}
            compact
            submitLabel={value.id ? t("update") : "OK"}
            onSubmit={async (nk) => {
              await onEdit(value, nk);
              setMode("none");
            }}
            onCancel={() => setMode("none")}
          />
        </div>
      )}

      {mode === "new" && (
        <div style={{ marginTop: 10 }}>
          <BirthForm
            key="new"
            compact
            submitLabel="OK"
            onSubmit={(k) => {
              onChange(k);
              setMode("none");
            }}
            onCancel={() => setMode("none")}
          />
        </div>
      )}
    </div>
  );
}

export default function Match() {
  const { t, T, lang } = useI18n();
  const { isLoaded, isSignedIn, userId } = useAuth();
  const router = useRouter();
  const [saved, setSaved] = useState<Kundli[]>([]);
  const [g, setG] = useState<Kundli | null>(null);
  const [b, setB] = useState<Kundli | null>(null);
  const [m, setM] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [err, setErr] = useState("");
  const flash = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 2200); };

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) { setSaved([]); return; }
    api<Kundli[]>("/kundlis")
      .then(setSaved)
      .catch((e) => {
        if (!(e instanceof ApiError && e.status === 401)) setErr(t("engine_down"));
      });
  }, [isLoaded, isSignedIn, userId, t]);

  const matchPair = async (groom: Kundli, bride: Kundli) => {
    setM(await api("/match", { groom: birthOf(groom), bride: birthOf(bride) }));
  };

  const run = async () => {
    if (!g) return setErr(t("complete_groom"));
    if (!b) return setErr(t("complete_bride"));
    setErr("");
    try {
      await matchPair(g, b);
    } catch (e: any) {
      setErr(e.message);
    }
  };

  const handleSaveNew = async (side: "groom" | "bride", k: Kundli) => {
    setErr("");
    if (!isSignedIn) {
      router.push(`/sign-in?redirect_url=${encodeURIComponent("/match")}`);
      return;
    }
    setBusy(true);
    try {
      const created = await api<Kundli>("/kundlis", k);
      setSaved((prev) => [created, ...prev]);
      if (side === "groom") setG(created);
      else setB(created);
      flash(t("saved_ok"));
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleEdit = async (side: "groom" | "bride", orig: Kundli, nk: Kundli) => {
    setErr("");
    const merged: Kundli = { ...nk, id: orig.id };
    let next = merged;
    if (orig.id && isSignedIn) {
      setBusy(true);
      try {
        next = await api<Kundli>(`/kundlis/${orig.id}`, merged, "PUT");
        setSaved((prev) => prev.map((it) => (it.id === orig.id ? next : it)));
        flash(t("saved_ok"));
      } catch (e: any) {
        setErr(e.message);
        setBusy(false);
        return;
      } finally {
        setBusy(false);
      }
    }
    const nextG = side === "groom" || (orig.id && g?.id === orig.id) ? next : g;
    const nextB = side === "bride" || (orig.id && b?.id === orig.id) ? next : b;
    setG(nextG);
    setB(nextB);
    if (m && nextG && nextB) {
      try {
        await matchPair(nextG, nextB);
      } catch (e: any) {
        setErr(e.message);
      }
    }
  };

  const handleDelete = async (side: "groom" | "bride", k: Kundli) => {
    setErr("");
    if (k.id) {
      if (!confirm(t("confirm_delete"))) return;
      setBusy(true);
      try {
        await api(`/kundlis/${k.id}`, undefined, "DELETE");
        setSaved((prev) => prev.filter((it) => it.id !== k.id));
        if (g?.id === k.id) setG(null);
        if (b?.id === k.id) setB(null);
        setM(null);
      } catch (e: any) {
        setErr(e.message);
      } finally {
        setBusy(false);
      }
    } else {
      if (side === "groom") setG(null);
      else setB(null);
      setM(null);
    }
  };

  const ok = m && m.total >= 18;
  return (
    <div className="page"><section className="card">
      <h2>{t("tab_match")}</h2>
      {isLoaded && !isSignedIn && (
        <p className="note" style={{ marginBottom: 12 }}>
          {lang === "hi" ? "सहेजी गई कुंडलियाँ चुनने के लिए " : "To pick from your saved kundlis, "}
          <Link href="/sign-in?redirect_url=%2Fmatch">{lang === "hi" ? "साइन इन करें" : "sign in"}</Link>
          {lang === "hi" ? " (या नीचे जन्म विवरण सीधे भरें)।" : " (or enter birth details manually below)."}
        </p>
      )}
      <div className="grid2">
        <Person
          title={t("groom")}
          saved={saved}
          value={g}
          onChange={(k) => { setG(k); setM(null); }}
          onSaveNew={(k) => handleSaveNew("groom", k)}
          onEdit={(orig, nk) => handleEdit("groom", orig, nk)}
          onDelete={(k) => handleDelete("groom", k)}
          busy={busy}
        />
        <Person
          title={t("bride")}
          saved={saved}
          value={b}
          onChange={(k) => { setB(k); setM(null); }}
          onSaveNew={(k) => handleSaveNew("bride", k)}
          onEdit={(orig, nk) => handleEdit("bride", orig, nk)}
          onDelete={(k) => handleDelete("bride", k)}
          busy={busy}
        />
      </div>
      <button className="btn" style={{ marginTop: 12 }} onClick={run} disabled={busy}>{t("match_btn")}</button>
      {err && <p className="err" style={{ display: "block" }}>{err}</p>}
      {toast && <div className="toast">{toast}</div>}
      {m && <div style={{ marginTop: 18 }}>
        <div className="summary">
          <div className="stat">
            <span>{t("guna_milan")}</span>
            <div className="big">{m.total}<span style={{ fontSize: 18, color: "var(--muted)" }}> / 36</span></div>
            {m.raw_total != null && m.raw_total !== m.total && <span className="note">{t("raw_score")}: {m.raw_total} / 36</span>}
          </div>
          <div className="stat"><span>{t("verdict")}</span><b><span className={`chip ${ok ? "good" : "bad"}`}>{t(ok ? "acceptable" : "below")}</span></b></div>
          <div className="stat"><span>{t("doshas")}</span><b>
            {m.doshas.nadi_dosha && <span className="chip bad">{t("nadi_dosha")}</span>}
            {!m.doshas.nadi_dosha && m.doshas.nadi_cancelled && <span className="chip good">{t("nadi_dosha")} ({t("cancelled")})</span>}
            {m.doshas.bhakoot_dosha && <span className="chip bad">{t("bhakoot_dosha")}</span>}
            {!m.doshas.bhakoot_dosha && m.doshas.bhakoot_cancelled && <span className="chip good">{t("bhakoot_dosha")} ({t("cancelled")})</span>}
            {!m.doshas.nadi_dosha && !m.doshas.nadi_cancelled && !m.doshas.bhakoot_dosha && !m.doshas.bhakoot_cancelled && <span className="chip good">{t("none")}</span>}</b></div>
          <div className="stat">
            <span>{t("manglik_gb")}</span>
            <b>{t(m.manglik.groom ? "yes" : "no")} / {t(m.manglik.bride ? "yes" : "no")}</b>
            {m.manglik.reason_en && (
              <span className={`chip ${m.manglik.compatible ? "good" : "bad"}`} style={{ marginTop: 4 }}>
                {m.manglik.mutual_cancellation ? t("cancelled") : m.manglik.compatible ? t("compatible") : t("manglik")}
              </span>
            )}
          </div>
        </div>
        <table><tbody>
          <tr><th>{t("koota")}</th><th>{t("groom")}</th><th>{t("bride")}</th><th>{t("score")}</th></tr>
          {Object.entries<any>(m.kootas).map(([k, v]) => <tr key={k}><td><b>{T(k) === k ? k.replace("_", " ").replace(/^./, (c: string) => c.toUpperCase()) : T(k)}</b>{v.cancelled && <span className="chip good" style={{ marginLeft: 6 }}>{t("cancelled")}</span>}</td>
            <td>{v.groom ? T(v.groom) : "—"}</td><td>{v.bride ? T(v.bride) : "—"}</td><td><b>{v.score}</b> / {v.max}{v.cancelled && v.raw_score != null ? <span className="note"> ({v.raw_score} → {v.score})</span> : null}</td></tr>)}
        </tbody></table>
        {(m.doshas.nadi_cancelled || m.doshas.bhakoot_cancelled || m.manglik.mutual_cancellation || m.manglik.groom_detail?.cancelled || m.manglik.bride_detail?.cancelled) && (
          <div className="finding benefic" style={{ marginTop: 12 }}>
            <h4>{t("parihara_title")}</h4>
            <ul style={{ margin: "4px 0 0 18px" }}>
              {(m.doshas.nadi_cancellations || []).map((c: any) => {
                const ck = `cancel_${c.id}`;
                return <li key={`n-${c.id}`}><b>{t("nadi_dosha")}:</b> {t(ck) !== ck ? t(ck) : (lang === "hi" ? c.hi : c.en)}</li>;
              })}
              {(m.doshas.bhakoot_cancellations || []).map((c: any) => {
                const ck = `cancel_${c.id}`;
                return <li key={`b-${c.id}`}><b>{t("bhakoot_dosha")}:</b> {t(ck) !== ck ? t(ck) : (lang === "hi" ? c.hi : c.en)}</li>;
              })}
              {m.manglik.mutual_cancellation && (
                <li><b>{t("manglik")}:</b> {lang === "hi" ? m.manglik.reason_hi : m.manglik.reason_en}</li>
              )}
              {m.manglik.groom_detail?.cancelled && (m.manglik.groom_detail.cancellations || []).map((c: any) => {
                const ck = `cancel_${c.id}`;
                return <li key={`mg-${c.id}`}><b>{t("manglik")} ({t("groom")}):</b> {t(ck) !== ck ? t(ck) : (lang === "hi" ? c.hi : c.en)}</li>;
              })}
              {m.manglik.bride_detail?.cancelled && (m.manglik.bride_detail.cancellations || []).map((c: any) => {
                const ck = `cancel_${c.id}`;
                return <li key={`mb-${c.id}`}><b>{t("manglik")} ({t("bride")}):</b> {t(ck) !== ck ? t(ck) : (lang === "hi" ? c.hi : c.en)}</li>;
              })}
            </ul>
          </div>
        )}
        <p className="note">{t("match_note")}</p>
      </div>}
    </section></div>
  );
}
