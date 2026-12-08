"use client";

import { useEffect, useRef, useState } from "react";
import { canvasToBlob, decodeImage, removeBackground } from "@/lib/removeBackground";

export type Photo =
  | { kind: "keep" }
  | { kind: "none" }
  | { kind: "new"; blob: Blob };

const NOTES: Record<string, string> = {
  nothing: "No se pudo separar la botella del fondo. Sube la intensidad o prueba con una foto de fondo más liso.",
  empty: "Se borró toda la foto. Baja la intensidad o prueba con otra foto.",
  already: "Esta foto ya viene sin fondo. Se usará tal cual.",
};

export function ImageField({
  existing,
  onChange,
  label = "Foto de la botella",
  removeBgDefault = true,
  emptyText = "Sin foto: se dibuja una botella genérica",
  wide = false,
  hint,
}: {
  existing: string | null;
  onChange: (photo: Photo) => void;
  label?: string;
  removeBgDefault?: boolean;
  emptyText?: string;
  /** Vista previa horizontal (logo) en vez de vertical (botella). */
  wide?: boolean;
  hint?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [base, setBase] = useState<HTMLCanvasElement | null>(null);
  const [removed, setRemoved] = useState(false);
  const [removeBg, setRemoveBg] = useState(removeBgDefault);
  const [tolerance, setTolerance] = useState(34);
  const [preview, setPreview] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Recalcula la vista previa cuando cambia la foto o los ajustes
  useEffect(() => {
    if (!base) return;
    let alive = true;
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const result = removeBg
          ? removeBackground(base, tolerance)
          : { canvas: base, status: "kept" as const };
        const blob = await canvasToBlob(result.canvas);
        if (!alive) return;
        setPreview((old) => {
          if (old) URL.revokeObjectURL(old);
          return URL.createObjectURL(blob);
        });
        setNote(NOTES[result.status] ?? "");
        onChange({ kind: "new", blob });
      } catch {
        if (alive) setError("No se pudo preparar la foto. Prueba con otra.");
      } finally {
        if (alive) setBusy(false);
      }
    }, 140);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // onChange cambia en cada render del formulario; solo reaccionamos a la foto y los ajustes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, removeBg, tolerance]);

  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  async function chosen(file: File | undefined) {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Elige un archivo de imagen (JPG, PNG o WEBP).");
      return;
    }
    setBusy(true);
    try {
      setBase(await decodeImage(file));
      setRemoved(false);
    } catch {
      setError("No se pudo abrir esa foto. Prueba con otra.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  function clear() {
    setBase(null);
    setPreview(null);
    setNote("");
    setRemoved(true);
    onChange({ kind: "none" });
  }

  const shown = base ? preview : removed ? null : existing ? `/api/imagenes/${existing}` : null;

  return (
    <div>
      <span className="adm-label">{label}</span>
      <div className="flex gap-4">
        <div
          className={`adm-checker relative flex-none overflow-hidden rounded-xl border border-[var(--line)] ${wide ? "h-24 w-40" : "h-40 w-28"}`}
        >
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shown} alt="Vista previa" className="absolute inset-0 h-full w-full object-contain object-bottom p-1" />
          ) : (
            <span className="absolute inset-0 grid place-items-center px-2 text-center text-xs text-[var(--muted)]">
              {emptyText}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <button type="button" className="adm-btn adm-btn-sm" onClick={() => input.current?.click()}>
              {shown ? "Cambiar foto" : "Elegir foto"}
            </button>
            {shown ? (
              <button type="button" className="adm-btn adm-btn-sm adm-btn-danger" onClick={clear}>
                Quitar foto
              </button>
            ) : null}
          </div>

          {base ? (
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={removeBg}
                  aria-labelledby="bg-switch-label"
                  className="adm-switch"
                  onClick={() => setRemoveBg((v) => !v)}
                />
                <span id="bg-switch-label" className="text-sm">
                  Quitar el fondo de la foto
                </span>
              </div>
              {removeBg ? (
                <div>
                  <label htmlFor="tol" className="text-xs text-[var(--muted)]">
                    Intensidad: {tolerance}
                  </label>
                  <input
                    id="tol"
                    type="range"
                    min={8}
                    max={90}
                    value={tolerance}
                    onChange={(e) => setTolerance(Number(e.target.value))}
                    className="block w-full accent-[var(--gold)]"
                  />
                </div>
              ) : null}
            </div>
          ) : (
            <p className="adm-hint">
              {hint ??
              (wide
                ? "Mejor un logo con fondo transparente (PNG). Si tiene fondo liso, puedes activar «Quitar el fondo»."
                : "Mejor si la botella está sobre un fondo liso (blanco o gris). Se quita solo y la botella queda sobre el fondo oscuro de la carta.")}
            </p>
          )}
          {busy ? <p className="adm-hint">Preparando foto…</p> : null}
          {note ? <p className="adm-hint">{note}</p> : null}
          {error ? (
            <p role="alert" className="adm-error">
              {error}
            </p>
          ) : null}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void chosen(e.target.files?.[0])}
      />
    </div>
  );
}
