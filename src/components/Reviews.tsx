"use client";

import { useEffect, useState } from "react";
import type { Review, ReviewMode } from "@/lib/types";
import type { Lang } from "@/lib/i18n";
import { useI18n, useT } from "./I18n";

function Stars({ value }: { value: number }) {
  const t = useT();
  return (
    <span className="rev-stars" role="img" aria-label={t.starsOf(value)}>
      {"★".repeat(value)}
      <span className="rev-stars-off">{"★".repeat(5 - value)}</span>
    </span>
  );
}

const fmt = (time: number, lang: Lang) =>
  new Date(time).toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" });

export function Reviews({ reviews, mode }: { reviews: Review[]; mode: ReviewMode }) {
  const { lang, t } = useI18n();
  const [list, setList] = useState(reviews);
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [writing, setWriting] = useState(false);
  const [done, setDone] = useState<"" | "approved" | "pending">("");

  // El enlace «Reseñas» de la cabecera también abre el panel
  useEffect(() => {
    const check = () => {
      if (window.location.hash === "#resenas") setOpen(true);
    };
    const t = setTimeout(check, 0);
    window.addEventListener("hashchange", check);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", check);
    };
  }, []);

  if (mode === "off" && list.length === 0) return null;

  const avg = list.length ? list.reduce((a, r) => a + r.rating, 0) / list.length : 0;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!rating) return setError(t.errStars);
    if (text.trim().length < 5) return setError(t.errShort);
    setBusy(true);
    try {
      const res = await fetch("/api/resenas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, rating, text, website: trap }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // Los avisos del servidor vienen en español; en otro idioma se muestra uno general
        setError((lang === "es" ? (data.error ?? (data.errors ? String(Object.values(data.errors)[0]) : null)) : null) ?? t.errSendReview);
        return;
      }
      if (data.review) setList((l) => [data.review as Review, ...l]);
      setDone(data.review ? "approved" : "pending");
      setRating(0);
      setName("");
      setText("");
    } catch {
      setError(t.errOffline);
    } finally {
      setBusy(false);
    }
  }

  const label =
    list.length > 0
      ? `${lang === "en" ? avg.toFixed(1) : avg.toFixed(1).replace(".", ",")} · ${t.reviewCount(list.length)}`
      : t.reviews;

  return (
    <section className="rev" id="resenas" aria-label={t.reviews}>
      <button
        type="button"
        className="rev-toggle"
        aria-expanded={open}
        aria-controls="resenas-panel"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="rev-toggle-star" aria-hidden="true">★</span>
        <span>{label}</span>
        <span className="rev-toggle-action">{open ? t.hide : t.seeReviews}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" className={open ? "is-up" : ""}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open ? (
        <div className="rev-panel" id="resenas-panel">
          {list.length > 0 ? (
            <ul className="rev-list">
              {list.map((r) => (
                <li key={r.id} className="rev-item">
                  <div className="rev-top">
                    <strong>{r.name}</strong>
                    <Stars value={r.rating} />
                  </div>
                  <p>{r.text}</p>
                  <time className="rev-date" dateTime={new Date(r.createdAt).toISOString()}>{fmt(r.createdAt, lang)}</time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rev-empty">{t.noReviews}</p>
          )}

          {mode !== "off" ? (
            done ? (
              <p className="rev-thanks" role="status">
                {done === "pending"
                  ? t.thanksPending
                  : t.thanks}
              </p>
            ) : !writing ? (
              <button type="button" className="rev-write" onClick={() => setWriting(true)}>
                {t.writeReview}
              </button>
            ) : (
              <form className="rev-form" onSubmit={send} noValidate>
                <fieldset className="rev-rate">
                  <legend>{t.yourRating}</legend>
                  <div role="radiogroup" aria-label={t.stars}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={rating === n}
                        aria-label={t.nStars(n)}
                        className={n <= rating ? "is-on" : ""}
                        onClick={() => setRating(n)}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="rev-field">
                  <span>{t.nameOptional}</span>
                  <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
                </label>
                <label className="rev-field">
                  <span>{t.yourOpinion}</span>
                  <textarea value={text} maxLength={600} rows={3} onChange={(e) => setText(e.target.value)} />
                </label>
                <div className="rev-trap" aria-hidden="true">
                  <label>
                    Web
                    <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
                  </label>
                </div>
                {error ? <p className="rev-error" role="alert">{error}</p> : null}
                <div className="rev-actions">
                  <button type="submit" className="rev-send" disabled={busy}>
                    {busy ? t.sending : t.sendReview}
                  </button>
                  <button type="button" className="rev-cancel" onClick={() => setWriting(false)}>
                    {t.cancel}
                  </button>
                </div>
                {mode === "moderated" ? <p className="rev-note">{t.moderatedNote}</p> : null}
              </form>
            )
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
