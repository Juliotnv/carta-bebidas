"use client";

import { formatMl } from "@/lib/format";
import type { Model } from "@/lib/types";

export function LibraryTab({
  library,
  isOwner,
  onAdd,
  onUse,
  onDelete,
}: {
  library: Model[];
  isOwner: boolean;
  onAdd: () => void;
  onUse: (model: Model) => void;
  onDelete: (model: Model) => void;
}) {
  return (
    <section aria-label="Selección de botellas" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 max-w-xl text-sm text-[var(--muted)]">
          Aquí están las fotos de las botellas que tienes. Al agregar una botella a la carta eliges una de esta
          selección y se llena el nombre, el tamaño y la foto.
        </p>
        <button type="button" className="adm-btn adm-btn-gold" onClick={onAdd}>
          + Agregar a la selección
        </button>
      </div>

      {library.length === 0 ? (
        <div className="adm-card p-10 text-center">
          <p className="text-lg">La selección está vacía.</p>
          <p className="mt-1 text-sm text-[var(--muted)]">Agrega la foto de una botella para poder reutilizarla.</p>
        </div>
      ) : (
        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 xl:grid-cols-4">
          {library.map((m) => (
            <li key={m.id} className="adm-card flex flex-col p-3">
              <div className="adm-checker relative h-40 overflow-hidden rounded-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/api/imagenes/${m.image}`}
                  alt=""
                  className="absolute inset-0 h-full w-full object-contain object-bottom p-1"
                />
              </div>
              <p className="m-0 mt-3 font-semibold leading-tight">{m.name}</p>
              <p className="m-0 text-sm text-[var(--muted)]">{m.volumeMl ? formatMl(m.volumeMl) : "Sin tamaño fijo"}</p>
              <div className="mt-auto flex gap-2 pt-3">
                <button type="button" className="adm-btn adm-btn-sm flex-1" onClick={() => onUse(m)}>
                  Usar en la carta
                </button>
                {isOwner ? (
                  <button
                    type="button"
                    className="adm-icon"
                    aria-label={`Quitar ${m.name} de la selección`}
                    title="Quitar de la selección"
                    onClick={() => onDelete(m)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3" />
                    </svg>
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
