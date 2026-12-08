"use client";

import QRCode from "qrcode";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

type Estado = { estado: string; url: string };
type TunelApi = { estado: () => Promise<Estado | null>; alCambiar: (fn: (e: Estado) => void) => () => void };

/** Dibuja el QR como SVG (negro sobre blanco para que lo lea cualquier cámara). */
function useQr(text: string) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let alive = true;
    if (!text) {
      Promise.resolve().then(() => alive && setSvg(""));
      return () => {
        alive = false;
      };
    }
    QRCode.toString(text, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#ffffff" } })
      .then((s) => alive && setSvg(s))
      .catch(() => alive && setSvg(""));
    return () => {
      alive = false;
    };
  }, [text]);
  return svg;
}

function download(name: string, href: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function QrBox({ title, hint, url, fileName }: { title: string; hint: string; url: string; fileName: string }) {
  const svg = useQr(url);
  const [copied, setCopied] = useState(false);

  async function png() {
    const data = await QRCode.toDataURL(url, { width: 1000, margin: 3, errorCorrectionLevel: "M" });
    download(`${fileName}.png`, data);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* sin permiso para copiar */
    }
  }

  return (
    <div className="qr-box">
      <h3 className="m-0 text-base text-[var(--gold-hi)]">{title}</h3>
      <p className="adm-hint m-0">{hint}</p>
      {url ? (
        <>
          <div className="qr-img" role="img" aria-label={`Código QR de ${url}`} dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="m-0 text-sm font-semibold [overflow-wrap:anywhere]">{url}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="adm-btn adm-btn-sm adm-btn-gold" onClick={copy}>
              {copied ? "¡Copiado!" : "Copiar enlace"}
            </button>
            <button type="button" className="adm-btn adm-btn-sm" onClick={png}>
              Descargar imagen
            </button>
          </div>
        </>
      ) : (
        <p className="adm-hint m-0 rounded-xl border border-dashed border-[var(--line)] p-4">Todavía no hay una dirección para este código.</p>
      )}
    </div>
  );
}

export function QrCard({ businessName }: { businessName: string }) {
  const tunel = useSyncExternalStore(
    () => () => undefined,
    () => (window as unknown as { cartaTunel?: TunelApi }).cartaTunel ?? null,
    () => null,
  );
  const [tunnelUrl, setTunnelUrl] = useState("");
  const [local, setLocal] = useState<string[]>([]);
  const [pick, setPick] = useState(0);
  const [saved, setSaved] = useState("");
  const [draft, setDraft] = useState("");
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/qr")
      .then((r) => r.json())
      .then((d: { publicUrl?: string; local?: string[] }) => {
        if (!alive) return;
        setSaved(d.publicUrl ?? "");
        setDraft(d.publicUrl ?? "");
        setLocal(d.local ?? []);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!tunel) return;
    const apply = (e: Estado | null) => setTunnelUrl(e && e.estado === "activo" ? e.url : "");
    void tunel.estado().then(apply);
    return tunel.alCambiar(apply);
  }, [tunel]);

  const save = useCallback(async () => {
    const res = await fetch("/api/qr", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicUrl: draft }),
    });
    const d = (await res.json().catch(() => ({}))) as { publicUrl?: string; error?: string };
    if (!res.ok) {
      setMsg({ text: d.error ?? "No se pudo guardar.", error: true });
      return;
    }
    setSaved(d.publicUrl ?? "");
    setDraft(d.publicUrl ?? "");
    setMsg({ text: d.publicUrl ? "Dirección guardada." : "Dirección quitada." });
  }, [draft]);

  const online = saved || tunnelUrl;
  const localUrl = local[Math.min(pick, Math.max(0, local.length - 1))] ?? "";

  async function printCard() {
    const [a, b] = await Promise.all([
      online ? QRCode.toString(online, { type: "svg", margin: 1 }) : Promise.resolve(""),
      localUrl ? QRCode.toString(localUrl, { type: "svg", margin: 1 }) : Promise.resolve(""),
    ]);
    const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
    const block = (svg: string, title: string, sub: string, url: string) =>
      svg
        ? `<div class="b"><h2>${esc(title)}</h2><div class="q">${svg}</div><p>${esc(sub)}</p><small>${esc(url)}</small></div>`
        : "";
    const w = window.open("", "_blank");
    if (!w) {
      setMsg({ text: "El navegador bloqueó la ventana de impresión. Permite las ventanas emergentes e inténtalo otra vez.", error: true });
      return;
    }
    w.document.write(`<!doctype html><html lang="es"><meta charset="utf-8"><title>Carta · QR</title><style>
      body{font-family:Georgia,serif;margin:0;padding:24px;text-align:center;color:#111}
      h1{font-size:30px;letter-spacing:.08em;text-transform:uppercase;margin:0 0 4px}
      .s{margin:0 0 20px;letter-spacing:.2em;font-size:13px;text-transform:uppercase}
      .row{display:flex;gap:28px;justify-content:center;flex-wrap:wrap}
      .b{border:2px solid #111;border-radius:18px;padding:18px 22px;width:300px}
      .b h2{font-size:17px;margin:0 0 8px;letter-spacing:.06em;text-transform:uppercase}
      .q svg{width:240px;height:240px}
      .b p{margin:8px 0 2px;font-size:15px}.b small{font-size:11px;word-break:break-all;color:#444}
    </style><h1>${esc(businessName)}</h1><p class="s">Escanea y mira nuestra carta</p><div class="row">
      ${block(a, "Desde tu celular", "Con datos o WiFi", online)}
      ${block(b, "Con el WiFi del local", "Conéctate a nuestra red", localUrl)}
    </div><script>onload=()=>setTimeout(()=>print(),300)</script></html>`);
    w.document.close();
  }

  return (
    <section className="adm-card space-y-4 p-5" aria-labelledby="st-qr">
      <h2 id="st-qr" className="text-base text-[var(--gold)]">Código QR de la carta</h2>
      <p className="adm-hint">
        Los clientes escanean el código con la cámara y se abre la carta. Un código lleva una sola dirección, por eso hay dos: uno para internet (funciona con
        datos o con cualquier WiFi) y otro para el WiFi del local (funciona aunque no haya internet, pero solo si el celular está en esa red y esta computadora
        tiene la aplicación abierta).
      </p>

      <div className="space-y-2">
        <label className="adm-label" htmlFor="qr-url">Dirección fija en internet (opcional)</label>
        <div className="flex flex-wrap gap-2">
          <input
            id="qr-url"
            className="adm-input min-w-0 flex-1"
            inputMode="url"
            placeholder="https://carta.minegocio.com"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="button" className="adm-btn adm-btn-gold" onClick={save} disabled={draft.trim() === saved}>
            Guardar
          </button>
        </div>
        <p className="adm-hint m-0">
          Si tienes un dominio propio, ponlo aquí y el código no cambiará nunca. Si no, se usa la dirección del túnel de prueba cuando está encendido (cambia cada vez
          que lo enciendes, así que no imprimas ese código).
        </p>
        {msg ? (
          <p className={msg.error ? "adm-error m-0" : "adm-hint m-0"} role={msg.error ? "alert" : "status"}>
            {msg.text}
          </p>
        ) : null}
      </div>

      <div className="qr-grid">
        <QrBox
          title="En internet"
          hint={saved ? "Dirección fija guardada." : tunnelUrl ? "Dirección temporal del túnel de prueba." : "Escribe una dirección fija arriba o enciende el túnel."}
          url={online}
          fileName="carta-qr-internet"
        />
        <div>
          <QrBox
            title="WiFi del local"
            hint="Solo funciona con el celular conectado al mismo WiFi."
            url={localUrl}
            fileName="carta-qr-wifi"
          />
          {local.length > 1 ? (
            <div className="mt-2">
              <label className="adm-label" htmlFor="qr-net">Red</label>
              <select id="qr-net" className="adm-input" value={pick} onChange={(e) => setPick(Number(e.target.value))}>
                {local.map((u, i) => (
                  <option key={u} value={i}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>
      </div>

      <div>
        <button type="button" className="adm-btn adm-btn-gold" onClick={printCard} disabled={!online && !localUrl}>
          Imprimir tarjeta con los dos códigos
        </button>
      </div>
    </section>
  );
}
