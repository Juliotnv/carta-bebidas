"use client";

import { useState } from "react";
import type { CloudStatus } from "@/lib/types";

type Call = (url: string, init: RequestInit, okText?: string) => Promise<boolean>;

/** Carta en la nube: copia fija en Cloudflare con el dominio propio. */
export function CloudCard({ cloud, call, timeZone }: { cloud: CloudStatus | null; call: Call; timeZone: string }) {
  const [domain, setDomain] = useState(cloud?.domain ?? "");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const connected = !!cloud?.hasToken;

  async function run(init: RequestInit, okText: string) {
    setBusy(true);
    const ok = await call("/api/nube", init, okText);
    setBusy(false);
    if (ok) setToken("");
  }

  return (
    <section className="adm-card space-y-4 p-5" aria-labelledby="st-nube" aria-busy={busy}>
      <h2 id="st-nube" className="text-base text-[var(--gold)]">
        Carta en la nube
      </h2>
      <p className="adm-hint">
        La carta se guarda en Cloudflare con tu dominio y se ve siempre, aunque esta computadora esté apagada. Cuando cambias algo, la PC la vuelve a
        subir sola en menos de un minuto (si tiene internet). Las reseñas que dejen allí llegan aquí en cuanto la PC se conecta. El panel se queda en esta PC.
      </p>
      <p className="adm-hint">
        Conecta el dominio en una sola computadora a la vez: la carta que queda en internet es la de la última PC que la subió.
      </p>

      {connected && cloud ? (
        <div className="rounded-xl border border-[var(--line)] p-3" role="status">
          <p className="m-0 text-sm text-[var(--muted)]">La carta está en:</p>
          <p className="m-0 mt-1 text-base font-semibold">
            <a href={`https://${cloud.domain}`} target="_blank" rel="noopener noreferrer">
              https://{cloud.domain}
            </a>
          </p>
          <p className="m-0 mt-2 text-sm text-[var(--muted)]">
            {cloud.publishedAt
              ? `Última vez subida: ${new Date(cloud.publishedAt).toLocaleString("es", { timeZone, dateStyle: "medium", timeStyle: "short" })}`
              : "Todavía no se ha subido."}
          </p>
          {cloud.error ? (
            <p className="adm-error mt-2" role="alert">
              {cloud.error}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="adm-btn adm-btn-sm adm-btn-gold" disabled={busy} onClick={() => void run({ method: "POST" }, "Carta subida a la nube.")}>
              {busy ? "Subiendo…" : "Publicar ahora"}
            </button>
            <button
              type="button"
              className="adm-btn adm-btn-sm"
              disabled={busy}
              onClick={() => void run({ method: "DELETE" }, "Desconectada. Esta PC ya no sube la carta.")}
            >
              Desconectar
            </button>
          </div>
        </div>
      ) : null}

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void run({ method: "PUT", body: JSON.stringify({ domain, token }) }, "Listo: la carta está en la nube.");
        }}
      >
        <label className="block">
          <span className="adm-label">Tu dominio</span>
          <input className="adm-input" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="hotelciegobar.com" autoComplete="off" required />
        </label>
        <label className="block">
          <span className="adm-label">Clave de Cloudflare (API token)</span>
          <input
            className="adm-input"
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder={connected ? "Guardada. Déjala vacía para no cambiarla" : "Pégala aquí"}
            autoComplete="off"
            required={!connected}
          />
          <span className="adm-hint mt-1 block">Se guarda solo en esta PC. No la compartas con nadie.</span>
        </label>
        <button type="submit" className="adm-btn adm-btn-gold" disabled={busy}>
          {busy ? "Conectando… (puede tardar un minuto)" : connected ? "Guardar y publicar" : "Conectar y publicar"}
        </button>
      </form>

      <details className="rounded-xl border border-[var(--line)] p-3">
        <summary className="cursor-pointer font-semibold">Cómo sacar la clave de Cloudflare (una sola vez)</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
          <li>
            Entra en{" "}
            <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener noreferrer">
              dash.cloudflare.com/profile/api-tokens
            </a>{" "}
            y toca <strong>Crear token</strong>, luego <strong>Crear token personalizado</strong>.
          </li>
          <li>Nombre: hotelciegobar.</li>
          <li>
            En <strong>Permisos</strong> agrega estas cuatro líneas (con «+ Añadir más»):
            <ul className="mt-1 list-disc pl-5">
              <li>Cuenta · Workers Scripts · Editar</li>
              <li>Cuenta · Workers KV Storage · Editar</li>
              <li>Zona · Zona · Leer</li>
              <li>Zona · Workers Routes · Editar</li>
            </ul>
          </li>
          <li>
            En <strong>Recursos de la cuenta</strong> elige tu cuenta, y en <strong>Recursos de zona</strong> elige <strong>Zona específica</strong> y tu dominio.
          </li>
          <li>
            Toca <strong>Continuar al resumen</strong> y <strong>Crear token</strong>. Copia la clave y pégala arriba: Cloudflare la muestra una sola vez.
          </li>
        </ol>
        <p className="adm-hint mt-2">
          Todo esto entra en el plan gratis: si en algún paso Cloudflare pide una tarjeta, detente y revisa antes de ponerla.
        </p>
      </details>
    </section>
  );
}
