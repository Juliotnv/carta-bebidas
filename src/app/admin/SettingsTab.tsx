"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { NETWORKS } from "@/lib/social";
import { dayLabel } from "@/lib/hours";
import type { DayHours, OrderContact, Review, ReviewMode, Settings, SocialLink, SocialNetwork } from "@/lib/types";
import { ImageField, type Photo } from "./ImageField";

type Call = (url: string, init: RequestInit, okText?: string) => Promise<boolean>;

type Row = { id: string; network: SocialNetwork; value: string };

const MODES: { key: ReviewMode; label: string; hint: string }[] = [
  { key: "moderated", label: "Con revisión", hint: "Las reseñas nuevas esperan a que tú las apruebes." },
  { key: "open", label: "Se publican al momento", hint: "Salen en la página en cuanto alguien las envía." },
  { key: "off", label: "Desactivadas", hint: "Nadie puede dejar reseñas nuevas." },
];

const fmt = (t: number) => new Date(t).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });

export type Panel = "datos" | "horario" | "pedidos" | "redes" | "cookies" | "resenas" | "nube" | "tunel" | "qr" | "equipo" | "clave";
export const FORM_PANELS: Panel[] = ["datos", "horario", "pedidos", "redes", "cookies", "resenas"];

function panelForError(key: string): Panel {
  if (key.startsWith("hours") || key.startsWith("address")) return "horario";
  if (key.startsWith("contact") || key.startsWith("orders")) return "pedidos";
  if (key.startsWith("social")) return "redes";
  if (key.startsWith("cookies")) return "cookies";
  if (key.startsWith("reviews") || key === "mode") return "resenas";
  return "datos";
}

export function toRows(social: SocialLink[]): Row[] {
  return social.map((s) => ({ id: s.id, network: s.network, value: s.url }));
}

export function SettingsForm({
  settings,
  reviews,
  call,
  confirm,
  say,
  active,
  setActive,
}: {
  active: Panel;
  setActive: (p: Panel) => void;
  settings: Settings;
  reviews: Review[];
  call: Call;
  confirm: (c: { title: string; body: string; action: string; run: () => Promise<void> }) => void;
  say: (text: string, error?: boolean) => void;
}) {
  const router = useRouter();
  const [values, setValues] = useState({
    businessName: settings.businessName,
    subtitle: settings.subtitle,
    ordersEnabled: settings.orders.enabled,
    cookiesEnabled: settings.cookies.enabled,
    cookiesText: settings.cookies.text,
    mode: settings.reviews.mode,
    address: settings.address,
    hoursEnabled: settings.hours.enabled,
    timezone: settings.hours.timezone,
    highlights: [...settings.highlights, "", "", ""].slice(0, 3),
  });
  const [days, setDays] = useState<DayHours[]>(settings.hours.days);
  const [contacts, setContacts] = useState<OrderContact[]>(settings.orders.contacts);
  const [rows, setRows] = useState<Row[]>(toRows(settings.social));
  const [photo, setPhoto] = useState<Photo>({ kind: "keep" });
  const [coverPhoto, setCoverPhoto] = useState<Photo>({ kind: "keep" });
  const [logoKey, setLogoKey] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set = <K extends keyof typeof values>(k: K, v: (typeof values)[K]) => setValues((o) => ({ ...o, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const upload = async (current: string | null, ph: Photo, label: string): Promise<string | null | undefined> => {
        if (ph.kind === "none") return null;
        if (ph.kind !== "new") return current;
        const data = new FormData();
        data.append("archivo", ph.blob, `${label}.webp`);
        const up = await fetch("/api/imagenes", { method: "POST", body: data });
        const body = await up.json().catch(() => ({}));
        if (!up.ok) {
          say(body.error ?? "No se pudo subir la foto.", true);
          return undefined;
        }
        return body.nombre as string;
      };
      const logo = await upload(settings.logo, photo, "logo");
      if (logo === undefined) return;
      const cover = await upload(settings.cover, coverPhoto, "portada");
      if (cover === undefined) return;
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessName: values.businessName,
          subtitle: values.subtitle,
          orders: { enabled: values.ordersEnabled, contacts },
          logo,
          cover,
          highlights: values.highlights,
          address: values.address,
          hours: { enabled: values.hoursEnabled, timezone: values.timezone, days },
          social: rows,
          cookies: { enabled: values.cookiesEnabled, text: values.cookiesText },
          reviews: { mode: values.mode },
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 422) {
        const errs = (body.errors ?? {}) as Record<string, string>;
        setErrors(errs);
        const first = Object.keys(errs)[0];
        if (first) setActive(panelForError(first));
        say("Revisa los campos marcados.", true);
        return;
      }
      if (!res.ok) {
        say(body.error ?? "No se pudo guardar.", true);
        return;
      }
      setPhoto({ kind: "keep" });
      setCoverPhoto({ kind: "keep" });
      setLogoKey((n) => n + 1);
      say("Ajustes guardados.");
      router.refresh();
    } catch {
      say("No hay conexión con el servidor.", true);
    } finally {
      setBusy(false);
    }
  }

  const pending = reviews.filter((r) => r.status === "pending").length;

  return (
    <div className="space-y-5" hidden={!FORM_PANELS.includes(active)}>
      <form onSubmit={save} className="space-y-5" noValidate>
        <section className="adm-card space-y-4 p-5" aria-labelledby="st-datos" hidden={active !== "datos"}>
          <h2 id="st-datos" className="text-base text-[var(--gold)]">Datos del local</h2>
          <ImageField
            key={logoKey}
            existing={settings.logo}
            onChange={setPhoto}
            label="Logo del local (sale en la cabecera de la página)"
            removeBgDefault={false}
            emptyText="Sin logo: se muestra el nombre"
            wide
          />
          <ImageField
            key={`c${logoKey}`}
            existing={settings.cover}
            onChange={setCoverPhoto}
            label="Portada (franja ancha de arriba)"
            removeBgDefault={false}
            emptyText="Sin portada: fondo dorado"
            hint="Una foto ancha (horizontal) del local o de la barra. Se recorta para llenar la franja."
            wide
          />
          <div>
            <label htmlFor="s-biz" className="adm-label">Nombre del local</label>
            <input id="s-biz" className="adm-input" value={values.businessName} maxLength={60} onChange={(e) => set("businessName", e.target.value)} />
          </div>
          <div>
            <label htmlFor="s-sub" className="adm-label">Texto bajo el título de la carta</label>
            <input id="s-sub" className="adm-input" value={values.subtitle} maxLength={70} onChange={(e) => set("subtitle", e.target.value)} />
          </div>
          <fieldset className="min-w-0 border-0 p-0">
            <legend className="adm-label">Frases con ✓ bajo el nombre (hasta 3)</legend>
            <div className="space-y-2">
              {values.highlights.map((h, i) => (
                <div key={i}>
                  <label htmlFor={`hl-${i}`} className="sr-only">Frase {i + 1}</label>
                  <input
                    id={`hl-${i}`}
                    className="adm-input"
                    value={h}
                    maxLength={40}
                    placeholder={["Ej.: Pide por WhatsApp", "Ej.: Precios al día", "Ej.: Sin registro"][i]}
                    onChange={(e) => setValues((o) => ({ ...o, highlights: o.highlights.map((x, j) => (j === i ? e.target.value : x)) }))}
                  />
                </div>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="adm-card space-y-4 p-5" aria-labelledby="st-hor" hidden={active !== "horario"}>
          <h2 id="st-hor" className="text-base text-[var(--gold)]">Dirección y horario</h2>
          <div>
            <label htmlFor="s-addr" className="adm-label">Dirección (opcional)</label>
            <input id="s-addr" className="adm-input" value={values.address} maxLength={120} placeholder="Calle, número, ciudad" onChange={(e) => set("address", e.target.value)} />
          </div>
          <div className="flex items-center gap-3">
            <button type="button" role="switch" aria-checked={values.hoursEnabled} aria-labelledby="st-hor-sw" className="adm-switch" onClick={() => set("hoursEnabled", !values.hoursEnabled)} />
            <span id="st-hor-sw">Mostrar el horario en la página (y «Abierto / Cerrado» en vivo)</span>
          </div>
          {values.hoursEnabled ? (
            <>
              <div>
                <label htmlFor="s-tz" className="adm-label">Zona horaria del local</label>
                <select id="s-tz" className="adm-input" value={values.timezone} onChange={(e) => set("timezone", e.target.value)}>
                  {[
                    ["America/Havana", "Cuba (La Habana)"],
                    ["America/Mexico_City", "México (Ciudad de México)"],
                    ["America/Bogota", "Colombia"],
                    ["America/Lima", "Perú"],
                    ["America/Caracas", "Venezuela"],
                    ["America/Santiago", "Chile"],
                    ["America/Argentina/Buenos_Aires", "Argentina"],
                    ["America/New_York", "Este de EE. UU. (Miami, Nueva York)"],
                    ["America/Panama", "Panamá"],
                    ["America/Santo_Domingo", "República Dominicana"],
                    ["Europe/Madrid", "España (península)"],
                  ].map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
              <ul className="m-0 list-none space-y-2 p-0">
                {days.map((d, i) => (
                  <li key={i}>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <span className="w-24 text-sm font-medium">{dayLabel(i)}</span>
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={d.closed} onChange={(e) => setDays((l) => l.map((x, j) => (j === i ? { ...x, closed: e.target.checked } : x)))} />
                        Cerrado
                      </label>
                      {!d.closed ? (
                        <>
                          <label className="flex items-center gap-2 text-sm">
                            Abre
                            <input type="time" className="adm-input w-auto" value={d.open} onChange={(e) => setDays((l) => l.map((x, j) => (j === i ? { ...x, open: e.target.value } : x)))} />
                          </label>
                          <label className="flex items-center gap-2 text-sm">
                            Cierra
                            <input type="time" className="adm-input w-auto" value={d.close} onChange={(e) => setDays((l) => l.map((x, j) => (j === i ? { ...x, close: e.target.value } : x)))} />
                          </label>
                        </>
                      ) : null}
                    </div>
                    {errors[`hours-${i}`] ? <p className="adm-error">{errors[`hours-${i}`]}</p> : null}
                  </li>
                ))}
              </ul>
              <p className="adm-hint">Si cierras después de medianoche (por ejemplo abre 6:00 p. m. y cierra 2:00 a. m.), pon esas horas tal cual.</p>
              <button type="button" className="adm-btn adm-btn-sm" onClick={() => setDays((l) => l.map(() => ({ ...l[0] })))}>
                Copiar el lunes a todos los días
              </button>
            </>
          ) : null}
        </section>

        <section className="adm-card space-y-4 p-5" aria-labelledby="st-ped" hidden={active !== "pedidos"}>
          <h2 id="st-ped" className="text-base text-[var(--gold)]">Pedidos por WhatsApp</h2>
          <div className="flex items-center gap-3">
            <button type="button" role="switch" aria-checked={values.ordersEnabled} aria-labelledby="st-ped-sw" className="adm-switch" onClick={() => set("ordersEnabled", !values.ordersEnabled)} />
            <span id="st-ped-sw">Permitir carrito y pedidos en la página</span>
          </div>
          {values.ordersEnabled ? (
            <>
              <p className="adm-hint">
                Agrega a quienes atienden los pedidos. El cliente arma su carrito, pone su dirección y elige a quién escribirle:
                <strong> solo salen los que tengan activado «Disponible»</strong>. Pon el número con el código del país (Cuba: 53 y el número).
              </p>
              {contacts.length === 0 ? <p className="adm-hint">Todavía no hay nadie. Agrega a la primera persona.</p> : null}
              {contacts.length > 0 && !contacts.some((c) => c.available) ? (
                <p className="adm-error">Nadie está disponible: el cliente llena el carrito, pero no tiene a quién enviarle el pedido.</p>
              ) : null}
              <ul className="mb-4 mt-3 list-none space-y-3 p-0">
                {contacts.map((c, i) => (
                  <li key={c.id} className="rounded-xl border border-[var(--line)] p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor={`ct-n-${c.id}`} className="sr-only">Nombre</label>
                      <input id={`ct-n-${c.id}`} className="adm-input min-w-[140px] flex-1" value={c.name} maxLength={40} placeholder="Nombre (ej.: Ana)" onChange={(e) => setContacts((l) => l.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                      <label htmlFor={`ct-p-${c.id}`} className="sr-only">Número de WhatsApp</label>
                      <input id={`ct-p-${c.id}`} className="adm-input min-w-[170px] flex-1" inputMode="tel" value={c.phone} maxLength={30} placeholder="53 5 123 4567" onChange={(e) => setContacts((l) => l.map((x, j) => (j === i ? { ...x, phone: e.target.value } : x)))} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={c.available}
                          aria-labelledby={`ct-a-${c.id}`}
                          className="adm-switch"
                          onClick={async () => {
                            const next = !c.available;
                            setContacts((l) => l.map((x, j) => (j === i ? { ...x, available: next } : x)));
                            // Si ya estaba guardada, se aplica al momento (sin tocar «Guardar»)
                            if (settings.orders.contacts.some((x) => x.id === c.id)) {
                              const ok = await call(`/api/pedidos/${c.id}`, { method: "PUT", body: JSON.stringify({ available: next }) }, next ? `${c.name || "La persona"} está disponible.` : `${c.name || "La persona"} ya no aparece.`);
                              if (!ok) setContacts((l) => l.map((x, j) => (j === i ? { ...x, available: !next } : x)));
                            }
                          }}
                        />
                        <span id={`ct-a-${c.id}`} className="text-sm">{c.available ? "Disponible" : "No disponible"}</span>
                      </div>
                      <button type="button" className="adm-btn adm-btn-sm" onClick={() => setContacts((l) => l.filter((_, j) => j !== i))}>
                        Quitar
                      </button>
                    </div>
                    {errors[`contact-${i}`] ? <p className="adm-error">{errors[`contact-${i}`]}</p> : null}
                  </li>
                ))}
              </ul>
              {contacts.length < 12 ? (
                <button type="button" className="adm-btn adm-btn-sm" onClick={() => setContacts((l) => [...l, { id: crypto.randomUUID(), name: "", phone: "", available: true }])}>
                  + Agregar persona
                </button>
              ) : null}
              <p className="adm-hint">Los cambios de nombre o número se guardan con «Guardar ajustes». El interruptor «Disponible» se aplica al momento.</p>
            </>
          ) : null}
        </section>

        <section className="adm-card space-y-4 p-5" aria-labelledby="st-redes" hidden={active !== "redes"}>
          <h2 id="st-redes" className="text-base text-[var(--gold)]">Redes sociales (pie de la página)</h2>
          {rows.length === 0 ? <p className="adm-hint">Todavía no hay redes. Agrega la primera.</p> : null}
          <ul className="mb-4 mt-3 list-none space-y-3 p-0">
            {rows.map((r, i) => {
              const info = NETWORKS.find((n) => n.key === r.network)!;
              return (
                <li key={r.id}>
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor={`net-${r.id}`} className="sr-only">Red social</label>
                    <select
                      id={`net-${r.id}`}
                      className="adm-input w-auto"
                      value={r.network}
                      onChange={(e) => setRows((l) => l.map((x, j) => (j === i ? { ...x, network: e.target.value as SocialNetwork } : x)))}
                    >
                      {NETWORKS.map((n) => (
                        <option key={n.key} value={n.key}>{n.label}</option>
                      ))}
                    </select>
                    <label htmlFor={`val-${r.id}`} className="sr-only">Enlace o usuario de {info.label}</label>
                    <input
                      id={`val-${r.id}`}
                      className="adm-input min-w-[180px] flex-1"
                      value={r.value}
                      maxLength={300}
                      placeholder={info.placeholder}
                      onChange={(e) => setRows((l) => l.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
                      aria-invalid={errors[`social-${i}`] ? true : undefined}
                    />
                    <button
                      type="button"
                      className="adm-btn adm-btn-sm"
                      aria-label={`Quitar ${info.label}`}
                      onClick={() => setRows((l) => l.filter((_, j) => j !== i))}
                    >
                      Quitar
                    </button>
                  </div>
                  {errors[`social-${i}`] ? <p className="adm-error">{errors[`social-${i}`]}</p> : <p className="adm-hint">{info.hint}</p>}
                </li>
              );
            })}
          </ul>
          {rows.length < 12 ? (
            <button
              type="button"
              className="adm-btn adm-btn-sm"
              onClick={() => setRows((l) => [...l, { id: crypto.randomUUID(), network: "instagram", value: "" }])}
            >
              + Agregar red
            </button>
          ) : null}
        </section>

        <section className="adm-card space-y-4 p-5" aria-labelledby="st-cook" hidden={active !== "cookies"}>
          <h2 id="st-cook" className="text-base text-[var(--gold)]">Cookies</h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={values.cookiesEnabled}
              aria-labelledby="st-cook-sw"
              className="adm-switch"
              onClick={() => set("cookiesEnabled", !values.cookiesEnabled)}
            />
            <span id="st-cook-sw">Mostrar el aviso de cookies</span>
          </div>
          {values.cookiesEnabled ? (
            <div>
              <label htmlFor="st-cook-text" className="adm-label">Texto del aviso</label>
              <textarea id="st-cook-text" className="adm-input" rows={3} maxLength={400} value={values.cookiesText} onChange={(e) => set("cookiesText", e.target.value)} />
              <p className="adm-hint">Ahora mismo la página solo usa lo imprescindible. Cuando conectemos estadísticas o la carta online, este aviso ya estará listo.</p>
            </div>
          ) : null}
        </section>

        <section className="adm-card space-y-4 p-5" aria-labelledby="st-res" hidden={active !== "resenas"}>
          <h2 id="st-res" className="text-base text-[var(--gold)]">Reseñas de los visitantes</h2>
          <fieldset className="min-w-0 border-0 p-0">
            <legend className="sr-only">Cómo funcionan las reseñas</legend>
            <div className="space-y-2">
              {MODES.map((m) => (
                <label key={m.key} className="flex cursor-pointer items-start gap-3 text-sm">
                  <input type="radio" name="rev-mode" className="mt-1" checked={values.mode === m.key} onChange={() => set("mode", m.key)} />
                  <span>
                    <span className="font-medium">{m.label}</span>
                    <span className="block text-xs text-[var(--muted)]">{m.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <div className="set-savebar">
          <button type="submit" className="adm-btn adm-btn-gold w-full sm:w-auto" disabled={busy}>
            {busy ? "Guardando…" : "Guardar ajustes"}
          </button>
          <span className="adm-hint m-0">Guarda los cambios de todas las secciones de Ajustes.</span>
        </div>
      </form>

      <section className="adm-card space-y-3 p-5" aria-labelledby="st-mod" hidden={active !== "resenas"}>
        <h2 id="st-mod" className="text-base text-[var(--gold)]">
          Reseñas recibidas {pending ? <span className="ml-2 rounded-full bg-[var(--gold)] px-2 py-0.5 text-xs text-black">{pending} por revisar</span> : null}
        </h2>
        {reviews.length === 0 ? <p className="adm-hint">Aún no hay reseñas.</p> : null}
        <ul className="m-0 list-none space-y-2 p-0">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-xl border border-[var(--line)] p-3">
              <p className="m-0 text-sm">
                <strong>{r.name}</strong> · {"★".repeat(r.rating)}
                <span className="text-[var(--muted)]">{"★".repeat(5 - r.rating)}</span> · {fmt(r.createdAt)} ·{" "}
                <span className="text-xs text-[var(--muted)]">
                  {r.status === "approved" ? "Publicada" : r.status === "pending" ? "Pendiente" : "Oculta"}
                </span>
              </p>
              <p className="m-0 mt-1 text-sm [overflow-wrap:anywhere]">{r.text}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {r.status !== "approved" ? (
                  <button type="button" className="adm-btn adm-btn-sm adm-btn-gold" onClick={() => void call(`/api/resenas/${r.id}`, { method: "PUT", body: JSON.stringify({ status: "approved" }) }, "Reseña publicada.")}>
                    Publicar
                  </button>
                ) : (
                  <button type="button" className="adm-btn adm-btn-sm" onClick={() => void call(`/api/resenas/${r.id}`, { method: "PUT", body: JSON.stringify({ status: "hidden" }) }, "Reseña oculta.")}>
                    Ocultar
                  </button>
                )}
                <button
                  type="button"
                  className="adm-btn adm-btn-sm adm-btn-danger"
                  onClick={() =>
                    confirm({
                      title: `Eliminar la reseña de ${r.name}`,
                      body: "Se borra para siempre. Si solo quieres que no se vea, usa «Ocultar».",
                      action: "Eliminar reseña",
                      run: async () => {
                        await call(`/api/resenas/${r.id}`, { method: "DELETE" }, "Reseña eliminada.");
                      },
                    })
                  }
                >
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
