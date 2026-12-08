"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BottlePicture } from "@/components/BottlePicture";
import { Modal } from "@/components/Modal";
import { formatMl, isCocktail } from "@/lib/format";
import { formatMoney, priceList, shotList } from "@/lib/money";
import type { AdminData, Bottle, Model } from "@/lib/types";
import { BottleForm } from "./BottleForm";
import { LibraryTab } from "./LibraryTab";
import { ModelForm } from "./ModelForm";
import { TunnelCard } from "./TunnelCard";
import { QrCard } from "./QrCard";
import { SectionsTab } from "./SectionsTab";
import { SettingsForm, type Panel } from "./SettingsTab";
import { TeamTab } from "./TeamTab";

type Confirm = {
  title: string;
  body: string;
  action: string;
  run: () => Promise<void>;
};

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);

const SETTINGS_MENU: { group: string; items: { key: Panel; label: string }[] }[] = [
  {
    group: "El local",
    items: [
      { key: "datos", label: "Datos del local" },
      { key: "horario", label: "Dirección y horario" },
    ],
  },
  {
    group: "La página",
    items: [
      { key: "pedidos", label: "Pedidos por WhatsApp" },
      { key: "redes", label: "Redes sociales" },
      { key: "cookies", label: "Cookies" },
      { key: "resenas", label: "Reseñas" },
    ],
  },
  {
    group: "Cuenta",
    items: [
      { key: "tunel", label: "Publicar en internet" },
      { key: "qr", label: "Código QR" },
      { key: "equipo", label: "Equipo" },
      { key: "clave", label: "Mi contraseña" },
    ],
  },
];

export function AdminClient({ data }: { data: AdminData }) {
  const router = useRouter();
  const { settings, sections, bottles, library, users, me, reviews } = data;
  const isOwner = me.role === "owner";
  const pendingReviews = reviews.filter((r) => r.status === "pending").length;
  const [tab, setTab] = useState<"bottles" | "library" | "sections" | "settings">("bottles");
  const [panel, setPanel] = useState<Panel>("datos");
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (window.location.hash !== "#tunel") return;
    const t = setTimeout(() => {
      setTab("settings");
      setPanel("tunel");
    }, 0);
    return () => clearTimeout(t);
  }, []);
  const [editing, setEditing] = useState<Bottle | "new" | null>(null);
  const [fromModel, setFromModel] = useState<Model | null>(null);
  const [defaultCat, setDefaultCat] = useState("");
  const [addingModel, setAddingModel] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null);
  const [filter, setFilter] = useState("");

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3800);
    return () => clearTimeout(t);
  }, [toast]);

  const say = (text: string, error = false) => setToast({ text, error });

  async function call(url: string, init: RequestInit, okText?: string) {
    try {
      const res = await fetch(url, {
        ...init,
        headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        say(body.error ?? "No se pudo completar. Inténtalo otra vez.", true);
        return false;
      }
      if (okText) say(okText);
      router.refresh();
      return true;
    } catch {
      say("No hay conexión con el servidor. Revisa que la carta siga encendida.", true);
      return false;
    }
  }

  const payload = (b: Bottle, patch: Partial<Bottle> = {}) => {
    const m = { ...b, ...patch };
    return JSON.stringify({
      ...m,
      prices: Object.fromEntries(priceList(m).map((p) => [p.currency, p.cents / 100])),
      shotPrices: Object.fromEntries(shotList({ shots: true, shotPrices: m.shotPrices }).map((p) => [p.currency, p.cents / 100])),
      oldPrices: Object.fromEntries(Object.entries(m.oldPrices ?? {}).map(([c, v]) => [c, (v as number) / 100])),
    });
  };

  const openForm = (target: Bottle | "new", model: Model | null = null, section = "") => {
    setFromModel(model);
    setDefaultCat(section);
    setEditing(target);
  };

  const toggleAvailable = (b: Bottle) =>
    call(`/api/bottles/${b.id}`, { method: "PUT", body: payload(b, { available: !b.available }) });

  const move = (b: Bottle, dir: "left" | "right") =>
    call(`/api/bottles/${b.id}/move`, { method: "POST", body: JSON.stringify({ dir }) });

  const demoCount = bottles.filter((b) => b.demo).length;
  const q = filter.trim().toLowerCase();

  return (
    <div className="adm">
      <header className="border-b border-[var(--line)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img data-brand src={settings.logo ? `/api/imagenes/${settings.logo}` : "/marca/hb.png"} alt="" className="h-11 w-auto max-w-[64px] object-contain" />
            <div>
            <h1 className="text-xl text-[var(--gold-hi)]">Panel de la carta</h1>
            <p className="m-0 mt-1 text-sm text-[var(--muted)]">
              Hola, {me.name} ·{" "}
              <span className="rounded-full border border-[var(--line)] px-2 py-0.5 text-xs">
                {isOwner ? "Dueño" : "Trabajador"}
              </span>
            </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href="/" className="adm-btn adm-btn-sm" target="_blank" rel="noopener">
              Ver la carta
            </Link>
            <button
              type="button"
              className="adm-btn adm-btn-sm"
              onClick={async () => {
                await fetch("/api/auth", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ action: "logout" }),
                });
                router.refresh();
              }}
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <nav className="mx-auto max-w-6xl px-4 pt-2" aria-label="Secciones">
        <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-[var(--line)]">
          {(
            [
              ["bottles", `Carta (${bottles.length})`],
              ["library", `Selección de botellas (${library.length})`],
              ...(isOwner ? [["sections", `Secciones (${sections.length})`]] : []),
              ["settings", "Ajustes"],
            ] as [typeof tab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              className="adm-tab whitespace-nowrap"
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>

      <div className={`mx-auto px-4 py-6 ${tab === "settings" ? "max-w-5xl" : "max-w-4xl"}`}>
        <main className="min-w-0 space-y-5">
          {tab === "library" ? (
            <LibraryTab
              library={library}
              isOwner={isOwner}
              onAdd={() => setAddingModel(true)}
              onUse={(model) => {
                setTab("bottles");
                openForm("new", model);
              }}
              onDelete={(model) =>
                setConfirm({
                  title: `Quitar «${model.name}» de la selección`,
                  body: "Solo se quita de la selección. Las botellas que ya estén en la carta no cambian.",
                  action: "Quitar de la selección",
                  run: async () => {
                    await call(`/api/modelos/${model.id}`, { method: "DELETE" }, "Quitada de la selección.");
                  },
                })
              }
            />
          ) : null}

          {tab === "sections" && isOwner ? (
            <SectionsTab sections={sections} bottles={bottles} call={call} confirm={(c) => setConfirm(c)} />
          ) : null}

          {tab === "settings" ? (
            <div className="set-layout">
              {isOwner ? (
                <aside className="set-side">
                  <button
                    type="button"
                    className="set-menu-btn"
                    aria-expanded={menuOpen}
                    aria-controls="set-nav"
                    onClick={() => setMenuOpen((o) => !o)}
                  >
                    <span>Ajustes · {SETTINGS_MENU.flatMap((g) => g.items).find((i) => i.key === panel)?.label}</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true" className="set-chev">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                  <nav id="set-nav" className={`set-nav${menuOpen ? " is-open" : ""}`} aria-label="Opciones de ajustes">
                    {SETTINGS_MENU.map((g) => (
                      <div key={g.group} className="set-group">
                        <p className="set-group-name">{g.group}</p>
                        {g.items.map((i) => (
                          <button
                            key={i.key}
                            type="button"
                            className="set-item"
                            aria-current={panel === i.key ? "page" : undefined}
                            onClick={() => {
                              setPanel(i.key);
                              setMenuOpen(false);
                            }}
                          >
                            <span>{i.key === "equipo" ? `${i.label} (${users.length})` : i.label}</span>
                            {i.key === "resenas" && pendingReviews ? <em className="set-badge">{pendingReviews}</em> : null}
                          </button>
                        ))}
                      </div>
                    ))}
                  </nav>
                </aside>
              ) : null}

              <div className="set-body min-w-0 space-y-5">
                {isOwner ? (
                  <SettingsForm
                    settings={settings}
                    reviews={reviews}
                    call={call}
                    confirm={(c) => setConfirm(c)}
                    say={say}
                    active={panel}
                    setActive={setPanel}
                  />
                ) : null}
                {isOwner && panel === "tunel" ? <TunnelCard /> : null}
                {isOwner && panel === "qr" ? <QrCard businessName={settings.businessName} /> : null}
                {isOwner && panel === "equipo" ? (
                  <div>
                    <h2 className="mb-3 text-lg text-[var(--gold-hi)]">Equipo ({users.length})</h2>
                    <TeamTab users={users} me={me} call={call} confirm={(c) => setConfirm(c)} />
                  </div>
                ) : null}
                {!isOwner || panel === "clave" ? (
                  <PasswordCard
                    onChange={(current, next) =>
                      call(
                        "/api/auth",
                        { method: "POST", body: JSON.stringify({ action: "change", password: current, newPassword: next }) },
                        "Contraseña cambiada.",
                      )
                    }
                  />
                ) : null}
              </div>
            </div>
          ) : null}

          {tab === "bottles" ? (
          <>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className="adm-btn adm-btn-gold" onClick={() => openForm("new")}>
              + Agregar a la carta
            </button>
            {bottles.length > 6 ? (
              <>
                <label htmlFor="filter" className="sr-only">
                  Buscar botella
                </label>
                <input
                  id="filter"
                  className="adm-input max-w-[240px]"
                  placeholder="Buscar por nombre"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
              </>
            ) : null}
          </div>

          {demoCount > 0 && isOwner ? (
            <div className="adm-card flex flex-wrap items-center justify-between gap-3 p-4">
              <p className="min-w-0 flex-1 text-sm text-[var(--muted)]">
                Los {demoCount} elementos marcados «Ejemplo» son de prueba y sus precios son inventados.
                Edítalos con tus datos o bórralos todos de una vez.
              </p>
              <button
                type="button"
                className="adm-btn adm-btn-sm adm-btn-danger"
                onClick={() =>
                  setConfirm({
                    title: `Borrar ${demoCount} elementos de ejemplo`,
                    body: "Se quitan de la carta todo lo marcado «Ejemplo». Lo que agregaste tú no se toca.",
                    action: "Borrar los ejemplos",
                    run: async () => {
                      await call("/api/bottles?demo=1", { method: "DELETE" }, "Ejemplos borrados.");
                    },
                  })
                }
              >
                Borrar los ejemplos
              </button>
            </div>
          ) : null}

          {bottles.length === 0 ? (
            <div className="adm-card p-10 text-center">
              <p className="text-lg">Todavía no hay nada en la carta.</p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Agrega la primera con su nombre, tamaño y precio.
              </p>
              <button type="button" className="adm-btn adm-btn-gold mt-5" onClick={() => openForm("new")}>
                + Agregar lo primero
              </button>
            </div>
          ) : null}

          {sections.map((sec) => {
            const cat = sec.name;
            const inCat = bottles.filter((b) => b.category === cat);
            const list = inCat.filter((b) => !q || b.name.toLowerCase().includes(q));
            if (q && list.length === 0) return null;
            const unit =
              sec.kind === "cocktail" ? ["cóctel", "cócteles"] : sec.kind === "dish" ? ["plato", "platos"] : sec.kind === "offer" ? ["oferta", "ofertas"] : sec.kind === "build" || sec.kind === "pizza" || sec.kind === "burger" ? ["ingrediente", "ingredientes"] : ["botella", "botellas"];
            return (
              <section key={sec.id} aria-labelledby={`cat-${sec.id}`}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 id={`cat-${sec.id}`} className="flex items-baseline gap-2 text-base text-[var(--gold)]">
                  {cat}
                  <span className="text-xs font-normal tracking-normal text-[var(--muted)]">
                    {inCat.length} {inCat.length === 1 ? unit[0] : unit[1]}
                  </span>
                </h2>
                <button type="button" className="adm-btn adm-btn-sm" onClick={() => openForm("new", null, cat)}>
                  + Agregar a {cat}
                </button>
                </div>
                {inCat.length === 0 ? <p className="adm-hint">Vacía: todavía no se ve en la página.</p> : null}
                <ul className="m-0 list-none space-y-2 p-0">
                  {list.map((b) => {
                    const i = inCat.indexOf(b);
                    return (
                      <li key={b.id} className="adm-card flex flex-wrap items-center gap-x-4 gap-y-3 p-3">
                        <div className="adm-thumb">
                          <BottlePicture bottle={b} />
                        </div>
                        <div className="min-w-[140px] flex-1">
                          <p className="m-0 font-semibold">
                            {b.name}
                            {b.role === "base" ? (
                              <span className="ml-2 rounded-full border border-[var(--gold)] px-2 py-0.5 text-[11px] font-normal text-[var(--gold)]">
                                Base
                              </span>
                            ) : null}
                            {b.demo ? (
                              <span className="ml-2 rounded-full border border-[var(--line)] px-2 py-0.5 text-[11px] font-normal text-[var(--muted)]">
                                Ejemplo
                              </span>
                            ) : null}
                          </p>
                          <p className="m-0 text-sm text-[var(--muted)]">
                            {isCocktail(b)
                              ? b.glass || b.format
                                ? `${b.glass || b.format} · `
                                : ""
                              : `${b.format ? `${b.format} · ` : ""}${formatMl(b.volumeMl)} · `}
                            <span className="text-[var(--gold-hi)]">
                              {priceList(b).map((p) => formatMoney(p.cents, p.currency)).join(" · ")}
                              {shotList(b).length > 0 ? ` · Trago: ${shotList(b).map((p) => formatMoney(p.cents, p.currency)).join(" · ")}` : ""}
                            </span>
                          </p>
                          {sec.kind === "offer" && b.until ? (
                            <p className="m-0 text-xs text-[var(--muted)]">Válida hasta el {b.until.split("-").reverse().join("/")}</p>
                          ) : null}
                          {b.addedBy ? (
                            <p className="m-0 text-xs text-[var(--muted)]">Agregado por {b.addedBy}</p>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={b.available}
                            aria-label={`${b.name}: disponible`}
                            className="adm-switch"
                            onClick={() => void toggleAvailable(b)}
                          />
                          <span className="w-[74px] text-xs text-[var(--muted)]">
                            {b.available ? "Disponible" : "Agotado"}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            className="adm-icon"
                            aria-label={`Mover ${b.name} a la izquierda`}
                            title="Mover a la izquierda"
                            disabled={i === 0}
                            onClick={() => void move(b, "left")}
                          >
                            <Arrow d="M15 5 8 12l7 7" />
                          </button>
                          <button
                            type="button"
                            className="adm-icon"
                            aria-label={`Mover ${b.name} a la derecha`}
                            title="Mover a la derecha"
                            disabled={i === inCat.length - 1}
                            onClick={() => void move(b, "right")}
                          >
                            <Arrow d="m9 5 7 7-7 7" />
                          </button>
                          <button type="button" className="adm-btn adm-btn-sm" onClick={() => openForm(b)}>
                            Editar
                          </button>
                          {isOwner ? (
                          <button
                            type="button"
                            className="adm-icon"
                            aria-label={`Eliminar ${b.name}`}
                            title="Eliminar"
                            onClick={() =>
                              setConfirm({
                                title: isCocktail(b) ? `Eliminar «${b.name}»` : `Eliminar «${b.name}» · ${formatMl(b.volumeMl)}`,
                                body: "Se quita de la carta junto con su foto. No se puede deshacer.",
                                action: "Eliminar",
                                run: async () => {
                                  await call(`/api/bottles/${b.id}`, { method: "DELETE" }, "Eliminado de la carta.");
                                },
                              })
                            }
                          >
                            <Arrow d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3" />
                          </button>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          </>
          ) : null}
        </main>

      </div>

      {addingModel ? (
        <Modal variant="drawer" label="Agregar a la selección" onClose={() => setAddingModel(false)}>
          <ModelForm
            onClose={() => setAddingModel(false)}
            onSaved={(message) => {
              setAddingModel(false);
              say(message);
              router.refresh();
            }}
          />
        </Modal>
      ) : null}

      {editing ? (
        <Modal variant="drawer" label={editing === "new" ? "Agregar a la carta" : "Editar elemento"} onClose={() => setEditing(null)}>
          <BottleForm
            bottle={editing === "new" ? null : editing}
            library={library}
            initialModel={fromModel}
            sections={sections}
            defaultCategory={editing === "new" ? (defaultCat || (sections[0]?.name ?? "")) : editing.category}
            onClose={() => setEditing(null)}
            onSaved={(message) => {
              setEditing(null);
              say(message);
              router.refresh();
            }}
          />
        </Modal>
      ) : null}

      {confirm ? (
        <Modal label={confirm.title} onClose={() => setConfirm(null)}>
          <h2 className="text-lg text-[var(--gold-hi)]">{confirm.title}</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">{confirm.body}</p>
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              className="adm-btn adm-btn-danger flex-1"
              onClick={async () => {
                const run = confirm.run;
                setConfirm(null);
                await run();
              }}
            >
              {confirm.action}
            </button>
            <button type="button" className="adm-btn" data-autofocus onClick={() => setConfirm(null)}>
              Conservar
            </button>
          </div>
        </Modal>
      ) : null}

      {toast ? (
        <div role="status" className={`adm-toast${toast.error ? " is-error" : ""}`}>
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}

function PasswordCard({ onChange }: { onChange: (current: string, next: string) => Promise<boolean> }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <details className="adm-card p-5">
      <summary className="cursor-pointer text-base font-medium text-[var(--gold)]">Cambiar contraseña</summary>
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const ok = await onChange(current, next);
          setBusy(false);
          if (ok) {
            setCurrent("");
            setNext("");
          }
        }}
      >
        <div>
          <label htmlFor="p-cur" className="adm-label">
            Contraseña actual
          </label>
          <input
            id="p-cur"
            type="password"
            autoComplete="current-password"
            className="adm-input"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="p-new" className="adm-label">
            Contraseña nueva (mínimo 4 caracteres)
          </label>
          <input
            id="p-new"
            type="password"
            autoComplete="new-password"
            className="adm-input"
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
        </div>
        <button type="submit" className="adm-btn w-full" disabled={busy || !current || next.length < 4}>
          {busy ? "Cambiando…" : "Cambiar contraseña"}
        </button>
      </form>
    </details>
  );
}
