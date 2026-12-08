"use client";

import { useState } from "react";
import { ImageField, type Photo } from "./ImageField";

/** Agrega una botella (nombre + foto) a la selección. */
export function ModelForm({
  onClose,
  onSaved,
}: {
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [name, setName] = useState("");
  const [ml, setMl] = useState("");
  const [photo, setPhoto] = useState<Photo>({ kind: "keep" });
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const nameError = submitted && !name.trim() ? "Escribe el nombre de la botella." : "";
  const photoError = submitted && photo.kind !== "new" ? "Elige la foto de la botella." : "";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    setError("");
    if (!name.trim() || photo.kind !== "new") return;
    setBusy(true);
    try {
      const data = new FormData();
      data.append("archivo", photo.blob, "botella.webp");
      const up = await fetch("/api/imagenes", { method: "POST", body: data });
      const upBody = await up.json().catch(() => ({}));
      if (!up.ok) {
        setError(upBody.error ?? "No se pudo subir la foto. Inténtalo otra vez.");
        return;
      }
      const res = await fetch("/api/modelos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, volumeMl: ml ? Number(ml) : null, image: upBody.nombre }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "No se pudo guardar. Inténtalo otra vez.");
        return;
      }
      onSaved("Botella agregada a la selección.");
    } catch {
      setError("No hay conexión con el servidor. Revisa que la carta siga encendida.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-5 py-4">
        <h2 className="text-lg text-[var(--gold-hi)]">Agregar a la selección</h2>
        <button type="button" className="adm-icon" onClick={onClose} aria-label="Cerrar sin guardar">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
        <p className="adm-hint !mt-0">
          La selección guarda las fotos de las botellas que tienes. Al agregar una botella a la carta, eliges de aquí
          y se llena sola.
        </p>
        <div>
          <label htmlFor="m-name" className="adm-label">
            Nombre
          </label>
          <input
            id="m-name"
            className="adm-input"
            value={name}
            maxLength={80}
            placeholder="Ej.: Chivas Regal 12"
            onChange={(e) => setName(e.target.value)}
            aria-invalid={nameError ? true : undefined}
            data-autofocus
          />
          {nameError ? <p className="adm-error">{nameError}</p> : null}
        </div>
        <div>
          <label htmlFor="m-ml" className="adm-label">
            Cantidad en ml (opcional)
          </label>
          <input
            id="m-ml"
            className="adm-input"
            inputMode="numeric"
            value={ml}
            placeholder="Ej.: 750"
            onChange={(e) => setMl(e.target.value.replace(/[^\d]/g, ""))}
          />
        </div>
        <ImageField existing={null} onChange={setPhoto} />
        {photoError ? <p className="adm-error">{photoError}</p> : null}
      </div>
      <div className="border-t border-[var(--line)] px-5 py-4">
        {error ? (
          <p role="alert" className="adm-error mb-3">
            {error}
          </p>
        ) : null}
        <div className="flex gap-3">
          <button type="submit" className="adm-btn adm-btn-gold flex-1" disabled={busy}>
            {busy ? "Guardando…" : "Guardar en la selección"}
          </button>
          <button type="button" className="adm-btn" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
        </div>
      </div>
    </form>
  );
}
