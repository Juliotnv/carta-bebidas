"use client";

import { useState } from "react";
import type { Bottle, Section, SectionKind } from "@/lib/types";

type Confirm = { title: string; body: string; action: string; run: () => Promise<void> };
type Call = (url: string, init: RequestInit, okText?: string) => Promise<boolean>;

const KINDS: { key: SectionKind; label: string; hint: string }[] = [
  { key: "bottle", label: "Botellas por tamaño", hint: "Whiskies, rones, vodkas… Se muestra el tamaño (700 ml, 1 L, balancín…)." },
  { key: "cocktail", label: "Cócteles", hint: "Sin tamaño: se muestran los ingredientes y el tipo de vaso." },
  { key: "build", label: "Arma tu picada (ingredientes)", hint: "El cliente arma su plato tocando los ingredientes. Cada ingrediente lleva su precio." },
  { key: "pizza", label: "Arma tu pizza", hint: "Pizza vista desde arriba. Marca como «base» cada tamaño (Pequeña, Mediana, Grande) y agrega los ingredientes con su precio." },
  { key: "burger", label: "Arma tu hamburguesa", hint: "Hamburguesa por capas. Marca como «base» cada tipo (Clásica, Doble…) y agrega los ingredientes con su precio." },
  { key: "dish", label: "Platos con foto (picadera)", hint: "Cada plato con su foto grande, su descripción y su precio." },
  { key: "offer", label: "Ofertas destacadas", hint: "Se muestran resaltadas arriba de la carta, con precio anterior y fecha límite." },
];

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);

function Row({
  section,
  index,
  total,
  count,
  call,
  confirm,
}: {
  section: Section;
  index: number;
  total: number;
  count: number;
  call: Call;
  confirm: (c: Confirm) => void;
}) {
  const [name, setName] = useState(section.name);
  const [busy, setBusy] = useState(false);
  const dirty = name.trim() !== section.name;
  const kind = KINDS.find((k) => k.key === section.kind)!;

  return (
    <li className="adm-card flex flex-wrap items-center gap-x-4 gap-y-3 p-3">
      <form
        className="flex min-w-[220px] flex-1 items-center gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!dirty) return;
          setBusy(true);
          await call(
            `/api/secciones/${section.id}`,
            { method: "PUT", body: JSON.stringify({ name, kind: section.kind }) },
            "Sección renombrada.",
          );
          setBusy(false);
        }}
      >
        <label htmlFor={`sec-${section.id}`} className="sr-only">
          Nombre de la sección
        </label>
        <input
          id={`sec-${section.id}`}
          className="adm-input min-w-0 flex-1"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
        />
        {dirty ? (
          <button type="submit" className="adm-btn adm-btn-sm adm-btn-gold" disabled={busy}>
            Guardar
          </button>
        ) : null}
      </form>
      <p className="m-0 text-xs text-[var(--muted)]">
        {kind.label} · {count} {count === 1 ? "elemento" : "elementos"}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className="adm-icon"
          aria-label={`Subir ${section.name}`}
          title="Subir"
          disabled={index === 0}
          onClick={() => void call(`/api/secciones/${section.id}/move`, { method: "POST", body: JSON.stringify({ dir: "up" }) })}
        >
          <Arrow d="m5 15 7-7 7 7" />
        </button>
        <button
          type="button"
          className="adm-icon"
          aria-label={`Bajar ${section.name}`}
          title="Bajar"
          disabled={index === total - 1}
          onClick={() => void call(`/api/secciones/${section.id}/move`, { method: "POST", body: JSON.stringify({ dir: "down" }) })}
        >
          <Arrow d="m5 9 7 7 7-7" />
        </button>
        <button
          type="button"
          className="adm-icon"
          aria-label={`Eliminar la sección ${section.name}`}
          title={count ? "Vacíala primero para poder eliminarla" : "Eliminar"}
          onClick={() =>
            count
              ? confirm({
                  title: `No se puede eliminar «${section.name}»`,
                  body: "Todavía tiene elementos. Elimínalos o edítalos para pasarlos a otra sección y vuelve a intentarlo.",
                  action: "Entendido",
                  run: async () => undefined,
                })
              : confirm({
                  title: `Eliminar la sección «${section.name}»`,
                  body: "La sección está vacía. Se quita de la carta.",
                  action: "Eliminar sección",
                  run: async () => {
                    await call(`/api/secciones/${section.id}`, { method: "DELETE" }, "Sección eliminada.");
                  },
                })
          }
        >
          <Arrow d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3" />
        </button>
      </div>
    </li>
  );
}

export function SectionsTab({
  sections,
  bottles,
  call,
  confirm,
}: {
  sections: Section[];
  bottles: Bottle[];
  call: Call;
  confirm: (c: Confirm) => void;
}) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<SectionKind>("bottle");
  const [busy, setBusy] = useState(false);

  return (
    <section aria-label="Secciones" className="space-y-5">
      <form
        className="adm-card space-y-4 p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim()) return;
          setBusy(true);
          const ok = await call("/api/secciones", { method: "POST", body: JSON.stringify({ name, kind }) }, "Sección creada.");
          setBusy(false);
          if (ok) setName("");
        }}
      >
        <h2 className="text-base text-[var(--gold)]">Nueva sección</h2>
        <div>
          <label htmlFor="sec-new" className="adm-label">
            Nombre
          </label>
          <input
            id="sec-new"
            className="adm-input"
            value={name}
            maxLength={40}
            placeholder="Ej.: Tequilas, Cervezas, Cócteles de la casa"
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <fieldset className="min-w-0 border-0 p-0">
          <legend className="adm-label">¿Qué lleva?</legend>
          <div className="space-y-2">
            {KINDS.map((k) => (
              <label key={k.key} className="flex cursor-pointer items-start gap-3 text-sm">
                <input type="radio" name="sec-kind" className="mt-1" checked={kind === k.key} onChange={() => setKind(k.key)} />
                <span>
                  <span className="font-medium">{k.label}</span>
                  <span className="block text-xs text-[var(--muted)]">{k.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="adm-btn adm-btn-gold" disabled={busy || !name.trim()}>
          {busy ? "Creando…" : "Crear sección"}
        </button>
      </form>

      <div>
        <h2 className="mb-2 text-base text-[var(--gold)]">Orden en la carta</h2>
        <p className="adm-hint mb-3">Las secciones vacías no se ven en la página hasta que tengan algo.</p>
        <ul className="m-0 list-none space-y-2 p-0">
          {sections.map((s, i) => (
            <Row
              key={`${s.id}-${s.name}`}
              section={s}
              index={i}
              total={sections.length}
              count={bottles.filter((b) => b.category === s.name).length}
              call={call}
              confirm={confirm}
            />
          ))}
        </ul>
      </div>
    </section>
  );
}
