"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

type Estado = { estado: "apagado" | "descargando" | "iniciando" | "activo" | "error"; url: string; mensaje: string; aviso?: string };
type Api = {
  estado: () => Promise<Estado | null>;
  iniciar: () => Promise<Estado | null>;
  detener: () => Promise<Estado | null>;
  copiar: (t: string) => Promise<void>;
  alCambiar: (fn: (e: Estado) => void) => () => void;
};

export function TunnelCard() {
  const api = useSyncExternalStore(
    () => () => undefined,
    () => (window as unknown as { cartaTunel?: Api }).cartaTunel ?? null,
    () => null,
  );
  const [st, setSt] = useState<Estado>({ estado: "apagado", url: "", mensaje: "" });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!api) return;
    void api.estado().then((e) => {
      if (e) setSt(e);
    });
    return api.alCambiar(setSt);
  }, [api]);

  const busy = st.estado === "descargando" || st.estado === "iniciando";

  return (
    <section className="adm-card space-y-3 p-5" aria-labelledby="st-tun">
      <h2 id="st-tun" className="text-base text-[var(--gold)]">Publicar en internet (túnel de prueba)</h2>
      <p className="adm-hint">
        Crea una dirección temporal de Cloudflare (https://…trycloudflare.com) para que la carta se vea desde cualquier lugar, sin abrir puertos ni pagar.
        Por el túnel solo se ve la carta y las reseñas: <strong>el panel del personal no se abre desde internet</strong>. La dirección cambia cada vez que lo enciendes.
      </p>
      {!api ? (
        <p className="adm-hint">
          Esta opción está en la app de escritorio. Si usas la carta desde el navegador, ejecuta en una terminal:{" "}
          <code>cloudflared tunnel --url http://localhost:3000</code>
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {st.estado === "activo" || busy ? (
              <button type="button" className="adm-btn adm-btn-sm" onClick={() => void api.detener()}>
                {busy ? "Cancelar" : "Apagar túnel"}
              </button>
            ) : (
              <button type="button" className="adm-btn adm-btn-gold" onClick={() => void api.iniciar()}>
                Encender túnel de prueba
              </button>
            )}
            {busy ? <span className="text-sm" role="status">{st.mensaje}</span> : null}
          </div>
          {st.estado === "activo" ? (
            <div className="rounded-xl border border-[var(--line)] p-3" role="status">
              <p className="m-0 text-sm text-[var(--muted)]">Tu carta está en internet en:</p>
              <p className="m-0 mt-1 text-base font-semibold [overflow-wrap:anywhere]">{st.url}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  className="adm-btn adm-btn-sm adm-btn-gold"
                  onClick={async () => {
                    await api.copiar(st.url);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                >
                  {copied ? "¡Copiada!" : "Copiar dirección"}
                </button>
                <a className="adm-btn adm-btn-sm" href={st.url} target="_blank" rel="noopener noreferrer">
                  Abrir
                </a>
              </div>
            </div>
          ) : null}
          {st.estado === "activo" && st.aviso ? <p className="adm-hint" role="status">{st.aviso}</p> : null}
          {st.estado === "error" ? <p className="adm-error" role="alert">{st.mensaje}</p> : null}
        </>
      )}
    </section>
  );
}
