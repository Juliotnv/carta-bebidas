"use client";

import { useEffect, useState } from "react";
import { BottlePicture } from "@/components/BottlePicture";
import { smokeOf } from "@/components/FoodArt";
import { FoodArtDefs } from "@/components/IngredientThumb";
import { formatMl, isCocktail } from "@/lib/format";
import { formatMoney, priceList, shotList } from "@/lib/money";
import type { Bottle, Section, SectionKind } from "@/lib/types";

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);

/** Valor del menú lateral para ver todas las secciones a la vez */
const ALL = "__todas";
/** La sección elegida se recuerda en este equipo */
const KEY = "adm_seccion";

function unitFor(kind: SectionKind, name: string): [string, string] {
  if (smokeOf({ name: "", description: "", category: name }, kind)) return ["producto", "productos"];
  if (kind === "cocktail") return ["cóctel", "cócteles"];
  if (kind === "dish") return ["plato", "platos"];
  if (kind === "offer") return ["oferta", "ofertas"];
  if (kind === "build" || kind === "pizza" || kind === "burger") return ["ingrediente", "ingredientes"];
  return ["botella", "botellas"];
}

type Props = {
  sections: Section[];
  bottles: Bottle[];
  isOwner: boolean;
  onAdd: (section?: string) => void;
  onEdit: (b: Bottle) => void;
  onToggle: (b: Bottle) => void;
  onMove: (b: Bottle, dir: "left" | "right") => void;
  onDelete: (b: Bottle) => void;
  onDeleteDemo: (count: number) => void;
};

export function CartaTab({ sections, bottles, isOwner, onAdd, onEdit, onToggle, onMove, onDelete, onDeleteDemo }: Props) {
  const [active, setActive] = useState<string>(sections[0]?.id ?? ALL);
  const [navOpen, setNavOpen] = useState(false);
  const [filter, setFilter] = useState("");
  // En «Todas las secciones» cada sección empieza cerrada; se abre y se cierra con su título
  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = localStorage.getItem(KEY);
        if (saved && (saved === ALL || sections.some((s) => s.id === saved))) setActive(saved);
      } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, [sections]);

  const pick = (id: string) => {
    setActive(id);
    setNavOpen(false);
    setFilter("");
    try {
      localStorage.setItem(KEY, id);
    } catch {}
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const q = filter.trim().toLowerCase();
  const current = sections.find((s) => s.id === active);
  const showAll = !q && (active === ALL || !current);
  const shown = q || showAll || !current ? sections : [current];
  const demoCount = bottles.filter((b) => b.demo).length;
  const hiddenCount = bottles.filter((b) => !b.available).length;
  const countIn = (name: string) => bottles.filter((b) => b.category === name).length;
  const label = current && !showAll ? `${current.name} (${countIn(current.name)})` : `Todas las secciones (${bottles.length})`;

  const results = q
    ? shown.reduce((n, sec) => n + bottles.filter((b) => b.category === sec.name && b.name.toLowerCase().includes(q)).length, 0)
    : 0;

  return (
    <div className="space-y-4">
      <FoodArtDefs />
      <div className="cat-tools">
        <button type="button" className="adm-btn adm-btn-gold" onClick={() => onAdd(showAll || q ? undefined : current?.name)}>
          + Agregar a la carta
        </button>
        {bottles.length > 6 ? (
          <div className="cat-search">
            <Icon d="m20 20-4.2-4.2M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Z" />
            <label htmlFor="filter" className="sr-only">
              Buscar en toda la carta
            </label>
            <input
              id="filter"
              type="search"
              className="adm-input"
              placeholder="Buscar en toda la carta"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
        ) : null}
      </div>

      {demoCount > 0 && isOwner ? (
        <div className="adm-card flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="m-0 min-w-0 flex-[1_1_240px] text-sm text-[var(--muted)]">
            Los {demoCount} elementos marcados «Ejemplo» son de prueba y sus precios son inventados. Edítalos con tus
            datos o bórralos todos de una vez.
          </p>
          <button type="button" className="adm-btn adm-btn-sm adm-btn-danger" onClick={() => onDeleteDemo(demoCount)}>
            Borrar los ejemplos
          </button>
        </div>
      ) : null}

      {bottles.length === 0 ? (
        <div className="adm-card p-10 text-center">
          <p className="m-0 text-lg">Todavía no hay nada en la carta.</p>
          <p className="m-0 mt-1 text-sm text-[var(--muted)]">Agrega lo primero con su nombre, tamaño y precio.</p>
          <button type="button" className="adm-btn adm-btn-gold mt-5" onClick={() => onAdd()}>
            + Agregar lo primero
          </button>
        </div>
      ) : (
        <div className="cat-layout">
          <aside className="cat-side">
            <button
              type="button"
              className="set-menu-btn"
              aria-expanded={navOpen}
              aria-controls="cat-nav"
              onClick={() => setNavOpen((o) => !o)}
            >
              <span className="min-w-0 truncate">Sección: {label}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true" className="set-chev">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            <nav id="cat-nav" className={`cat-nav${navOpen ? " is-open" : ""}`} aria-label="Secciones de la carta">
              <button
                type="button"
                className="cat-item"
                aria-current={showAll ? "true" : undefined}
                onClick={() => pick(ALL)}
              >
                <span className="cat-item-name">Todas las secciones</span>
                <span className="cat-count">{bottles.length}</span>
              </button>
              <div className="cat-sep" role="separator" />
              {sections.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  className="cat-item"
                  aria-current={!showAll && !q && sec.id === current?.id ? "true" : undefined}
                  onClick={() => pick(sec.id)}
                >
                  <span className="cat-item-name">{sec.name}</span>
                  <span className="cat-count">{countIn(sec.name)}</span>
                </button>
              ))}
            </nav>
          </aside>

          <div className="min-w-0 space-y-4">
            {q ? (
              <p className="m-0 text-sm text-[var(--muted)]" role="status">
                {results === 0
                  ? `Nada se llama «${filter.trim()}». Prueba con otra palabra.`
                  : `${results} ${results === 1 ? "resultado" : "resultados"} para «${filter.trim()}» en toda la carta`}
              </p>
            ) : null}

            {showAll ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="m-0 text-sm text-[var(--muted)]">
                  {sections.length} secciones · {bottles.length} en total
                  {hiddenCount > 0 ? ` · ${hiddenCount} ${hiddenCount === 1 ? "oculto" : "ocultos"}` : ""}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="adm-btn adm-btn-sm"
                    onClick={() => setOpen(Object.fromEntries(sections.map((s) => [s.id, true])))}
                  >
                    Abrir todas
                  </button>
                  <button type="button" className="adm-btn adm-btn-sm" onClick={() => setOpen({})}>
                    Cerrar todas
                  </button>
                </div>
              </div>
            ) : null}

            {shown.map((sec) => {
              const cat = sec.name;
              const inCat = bottles.filter((b) => b.category === cat);
              const list = inCat.filter((b) => !q || b.name.toLowerCase().includes(q));
              if (q && list.length === 0) return null;
              const unit = unitFor(sec.kind, sec.name);
              const off = inCat.filter((b) => !b.available).length;
              const isOpen = !showAll || !!open[sec.id];
              const listId = `cat-list-${sec.id}`;
              const title = (
                <>
                  <span className="cat-sec-name">{cat}</span>
                  <span className="cat-sec-count">
                    {inCat.length} {inCat.length === 1 ? unit[0] : unit[1]}
                    {off > 0 ? ` · ${off} ${off === 1 ? "oculto" : "ocultos"}` : ""}
                  </span>
                </>
              );
              return (
                <section key={sec.id} className="cat-sec" aria-labelledby={`cat-${sec.id}`}>
                  <div className="cat-sec-head">
                    {showAll ? (
                      <h2 id={`cat-${sec.id}`} className="cat-sec-title">
                        <button
                          type="button"
                          className="cat-sec-toggle"
                          aria-expanded={isOpen}
                          aria-controls={listId}
                          onClick={() => setOpen((o) => ({ ...o, [sec.id]: !o[sec.id] }))}
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true" className="set-chev">
                            <path d="m6 9 6 6 6-6" />
                          </svg>
                          {title}
                        </button>
                      </h2>
                    ) : (
                      <h2 id={`cat-${sec.id}`} className="cat-sec-title">
                        {title}
                      </h2>
                    )}
                    {isOpen ? (
                      <button type="button" className="adm-btn adm-btn-sm" onClick={() => onAdd(cat)}>
                        + Agregar a {cat}
                      </button>
                    ) : null}
                  </div>

                  {isOpen && inCat.length > 0 && (sec.kind === "pizza" || sec.kind === "burger") && !inCat.some((b) => b.available && b.role === "base") ? (
                    <p className="adm-error pb-2">
                      Falta la base: ningún {sec.kind === "pizza" ? "tamaño de pizza" : "tipo de hamburguesa"} marcado como «Base» sale en la carta. Sin uno, el cliente no puede armar nada.
                    </p>
                  ) : null}

                  {isOpen ? (
                    inCat.length === 0 ? (
                      <p className="adm-hint m-0" id={listId}>
                        Vacía: no sale en la carta hasta que le agregues algo.
                      </p>
                    ) : (
                      <ul id={listId} className="m-0 list-none space-y-2 p-0">
                        {list.map((b) => {
                          const i = inCat.indexOf(b);
                          const shots = shotList(b);
                          return (
                            <li key={b.id} className={`adm-card adm-row${b.available ? "" : " is-off"}`}>
                              <div className="adm-thumb">
                                <BottlePicture bottle={b} kind={sec.kind} />
                              </div>
                              <div className="min-w-0">
                                <p className="adm-row-name">
                                  <span className="adm-row-title">{b.name}</span>
                                  {b.role === "base" ? <span className="adm-tag">Base</span> : null}
                                  {b.demo ? <span className="adm-tag is-soft">Ejemplo</span> : null}
                                  {!b.available ? <span className="adm-tag is-off">Oculto en la carta</span> : null}
                                </p>
                                <p className="adm-row-meta">
                                  {isCocktail(b)
                                    ? b.glass || b.format
                                      ? `${b.glass || b.format} · `
                                      : ""
                                    : `${b.format ? `${b.format} · ` : ""}${formatMl(b.volumeMl)} · `}
                                  <span className="adm-row-price">
                                    {priceList(b).map((p) => formatMoney(p.cents, p.currency)).join(" · ") || "Sin precio"}
                                    {shots.length > 0
                                      ? ` · Trago: ${shots.map((p) => formatMoney(p.cents, p.currency)).join(" · ")}`
                                      : ""}
                                  </span>
                                </p>
                                {sec.kind === "offer" && b.until ? (
                                  <p className="adm-row-meta">Válida hasta el {b.until.split("-").reverse().join("/")}</p>
                                ) : null}
                                {b.addedBy ? <p className="adm-row-meta">Agregado por {b.addedBy}</p> : null}
                              </div>

                              <div className="adm-row-ctrl">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={b.available}
                                    aria-label={`${b.name}: sale en la carta`}
                                    className="adm-switch"
                                    onClick={() => onToggle(b)}
                                  />
                                  <span className="adm-row-state">{b.available ? "En la carta" : "Oculto"}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    className="adm-icon"
                                    aria-label={`Mover ${b.name} a la izquierda`}
                                    title="Mover a la izquierda"
                                    disabled={i === 0}
                                    onClick={() => onMove(b, "left")}
                                  >
                                    <Icon d="M15 5 8 12l7 7" />
                                  </button>
                                  <button
                                    type="button"
                                    className="adm-icon"
                                    aria-label={`Mover ${b.name} a la derecha`}
                                    title="Mover a la derecha"
                                    disabled={i === inCat.length - 1}
                                    onClick={() => onMove(b, "right")}
                                  >
                                    <Icon d="m9 5 7 7-7 7" />
                                  </button>
                                  <button type="button" className="adm-btn adm-btn-sm" onClick={() => onEdit(b)}>
                                    Editar
                                  </button>
                                  {isOwner ? (
                                    <button
                                      type="button"
                                      className="adm-icon"
                                      aria-label={`Eliminar ${b.name}`}
                                      title="Eliminar"
                                      onClick={() => onDelete(b)}
                                    >
                                      <Icon d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3" />
                                    </button>
                                  ) : null}
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )
                  ) : null}
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
