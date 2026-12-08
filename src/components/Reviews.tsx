"use client";

import { useEffect, useState } from "react";
import type { Review, ReviewMode } from "@/lib/types";

function Stars({ value }: { value: number }) {
  return (
    <span className="rev-stars" role="img" aria-label={`${value} de 5 estrellas`}>
      {"★".repeat(value)}
      <span className="rev-stars-off">{"★".repeat(5 - value)}</span>
    </span>
  );
}

const fmt = (t: number) =>
  new Date(t).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });

export function Reviews({ reviews, mode }: { reviews: Review[]; mode: ReviewMode }) {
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
    if (!rating) return setError("Elige cuántas estrellas das.");
    if (text.trim().length < 5) return setError("Cuéntanos un poquito más (mínimo 5 letras).");
    setBusy(true);
    try {
      const res = await fetch("/api/resenas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, rating, text, website: trap }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? (data.errors ? String(Object.values(data.errors)[0]) : null) ?? "No pudimos enviar tu reseña. Inténtalo otra vez.");
        return;
      }
      if (data.review) setList((l) => [data.review as Review, ...l]);
      setDone(data.review ? "approved" : "pending");
      setRating(0);
      setName("");
      setText("");
    } catch {
      setError("Sin conexión. Inténtalo otra vez.");
    } finally {
      setBusy(false);
    }
  }

  const label =
    list.length > 0
      ? `${avg.toFixed(1).replace(".", ",")} · ${list.length} ${list.length === 1 ? "reseña" : "reseñas"}`
      : "Reseñas";

  return (
    <section className="rev" id="resenas" aria-label="Reseñas">
      <button
        type="button"
        className="rev-toggle"
        aria-expanded={open}
        aria-controls="resenas-panel"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="rev-toggle-star" aria-hidden="true">★</span>
        <span>{label}</span>
        <span className="rev-toggle-action">{open ? "Ocultar" : "Ver reseñas"}</span>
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
                  <time className="rev-date" dateTime={new Date(r.createdAt).toISOString()}>{fmt(r.createdAt)}</time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rev-empty">Todavía no hay reseñas. ¡Sé el primero en dejar una!</p>
          )}

          {mode !== "off" ? (
            done ? (
              <p className="rev-thanks" role="status">
                {done === "pending"
                  ? "¡Gracias! Tu reseña saldrá en cuanto la revisemos."
                  : "¡Gracias por tu reseña!"}
              </p>
            ) : !writing ? (
              <button type="button" className="rev-write" onClick={() => setWriting(true)}>
                Escribir una reseña
              </button>
            ) : (
              <form className="rev-form" onSubmit={send} noValidate>
                <fieldset className="rev-rate">
                  <legend>Tu valoración</legend>
                  <div role="radiogroup" aria-label="Estrellas">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={rating === n}
                        aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}`}
                        className={n <= rating ? "is-on" : ""}
                        onClick={() => setRating(n)}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="rev-field">
                  <span>Tu nombre (opcional)</span>
                  <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
                </label>
                <label className="rev-field">
                  <span>Tu opinión</span>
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
                    {busy ? "Enviando…" : "Enviar reseña"}
                  </button>
                  <button type="button" className="rev-cancel" onClick={() => setWriting(false)}>
                    Cancelar
                  </button>
                </div>
                {mode === "moderated" ? <p className="rev-note">Las reseñas se publican después de revisarlas.</p> : null}
              </form>
            )
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
