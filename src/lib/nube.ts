import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { REVIEWS_PER_DAY, getPublicData, imagesDir, mutate, readStore, reviewsToday } from "./store";
import { startOfToday } from "./hours";
import { WORKER, assetHash, mimeOf, parseCloudReview } from "./nubeWorker";
import type { Cloud } from "./types";

/**
 * CARTA EN LA NUBE
 * ================
 * La PC guarda una copia fija de la carta en Cloudflare (gratis, siempre encendida) y la
 * vuelve a subir sola cuando cambia algo. Las reseñas que dejan allí esperan en Cloudflare
 * hasta que la PC tiene internet y las recoge. El panel del personal sigue solo en la PC.
 */

const API = process.env.CARTA_CF_API || "https://api.cloudflare.com/client/v4";
// Nombres propios en la cuenta de Cloudflare: «carta» es el Worker de sportbarmoron.com y «lapatrona» el de La Patrona
const SCRIPT = "hotelciegobar";
const KV_TITLE = "hotelciegobar-resenas";
/** Cabeceras de seguridad de la copia, las mismas que next.config.ts y además solo https. */
const HEADERS = [
  "/*",
  "  X-Frame-Options: DENY",
  "  X-Content-Type-Options: nosniff",
  "  Referrer-Policy: strict-origin-when-cross-origin",
  "  Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  "  Strict-Transport-Security: max-age=15552000",
].join("\n");
const self = () => `http://127.0.0.1:${process.env.PORT || "3000"}`;
const staticDir = () => path.join(process.cwd(), ".next", "static");

type Envelope<T> = { success?: boolean; errors?: { code: number; message: string }[]; result: T };

async function cf<T>(auth: string, method: string, route: string, body?: unknown): Promise<T> {
  const form = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(API + route, {
      method,
      headers: { Authorization: `Bearer ${auth}`, ...(body === undefined || form ? {} : { "Content-Type": "application/json" }) },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });
  } catch {
    throw new Error("No hay internet o Cloudflare no responde. Se vuelve a intentar solo en un minuto.");
  }
  const data = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!res.ok || !data?.success) {
    const why = data?.errors?.map((e) => `${e.message} (${e.code})`).join("; ") || `código ${res.status}`;
    throw new Error(`Cloudflare respondió: ${why}`);
  }
  return data.result;
}

/** Busca el dominio en la cuenta: de ahí salen la cuenta y la zona, así el dueño solo pega la clave. */
export async function findZone(token: string, domain: string): Promise<{ accountId: string; zoneId: string }> {
  const zones = await cf<{ id: string; account: { id: string } }[]>(token, "GET", `/zones?name=${encodeURIComponent(domain)}`);
  if (!zones[0]) throw new Error(`No encontré ${domain} en tu cuenta de Cloudflare. Revisa el dominio y que la clave tenga el permiso «Zona · Zona · Leer».`);
  return { accountId: zones[0].account.id, zoneId: zones[0].id };
}

/** Que esta carta no tape la de otro local que ya esté en ese dominio (Sport Bar, La Patrona). */
export async function checkDomainFree(cloud: Pick<Cloud, "token" | "accountId" | "domain">) {
  const used = await cf<{ hostname: string; service: string }[]>(cloud.token, "GET", `/accounts/${cloud.accountId}/workers/domains`);
  const other = used.find((d) => d.hostname === cloud.domain && d.service !== SCRIPT);
  if (other) throw new Error(`${cloud.domain} ya muestra otra carta («${other.service}»). Usa el dominio de este local.`);
}

type Asset = { path: string; body: Buffer };

function walk(dir: string, prefix: string, out: Asset[]) {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, `${prefix}/${e.name}`, out);
    else out.push({ path: `${prefix}/${e.name}`, body: fs.readFileSync(full) });
  }
}

/** Todo lo que cambia la carta pública: si esto no cambió, no hace falta volver a subirla. */
function dataKey(cloud: Cloud): string {
  let build = "";
  try {
    build = fs.readFileSync(path.join(process.cwd(), ".next", "BUILD_ID"), "utf8");
  } catch {
    /* sin versión final: publish() avisa */
  }
  return createHash("sha256")
    .update(JSON.stringify([getPublicData(), cloud.domain, build]))
    .digest("hex");
}

/** La copia fija: la página ya armada, el código y estilos de la carta, y las fotos que usa. */
async function snapshot(cloud: Cloud): Promise<Asset[]> {
  // En modo desarrollo la página usa otros archivos (.next/dev): la copia saldría rota
  if (process.env.NODE_ENV !== "production" || !fs.existsSync(staticDir())) {
    throw new Error("La copia se publica desde la app de escritorio (aquí no está la versión final de la carta).");
  }
  const res = await fetch(`${self()}/`, { headers: { "x-carta-nube": "1" }, cache: "no-store" }).catch(() => null);
  if (!res?.ok) throw new Error("No pude armar la carta para subirla. Vuelve a intentarlo.");
  const html = (await res.text()).split(self()).join(`https://${cloud.domain}`);
  const files: Asset[] = [{ path: "/index.html", body: Buffer.from(html) }];
  // La página propia de «no existe»: Cloudflare la da para cualquier dirección que no está en la copia
  const miss = await fetch(`${self()}/pagina-que-no-existe`, { headers: { "x-carta-nube": "1" }, cache: "no-store" }).catch(() => null);
  if (miss?.status === 404) files.push({ path: "/404.html", body: Buffer.from((await miss.text()).split(self()).join(`https://${cloud.domain}`)) });
  walk(staticDir(), "/_next/static", files);
  walk(path.join(process.cwd(), "public"), "", files);
  for (const name of fs.readdirSync(imagesDir())) {
    if (html.includes(name)) files.push({ path: `/api/imagenes/${name}`, body: fs.readFileSync(path.join(imagesDir(), name)) });
  }
  // Íconos de la pestaña y demás archivos sueltos que pide la página (/icon.png, /favicon.ico…)
  const have = new Set(files.map((f) => f.path));
  for (const m of html.matchAll(/(?:href|src)="(\/(?!_next\/|api\/)[^"?#]+)/g)) {
    if (have.has(m[1])) continue;
    have.add(m[1]);
    const r = await fetch(self() + m[1]).catch(() => null);
    if (r?.ok) files.push({ path: m[1], body: Buffer.from(await r.arrayBuffer()) });
  }
  return files;
}

async function ensureKv(cloud: Cloud): Promise<string> {
  if (cloud.kvId) return cloud.kvId;
  const base = `/accounts/${cloud.accountId}/storage/kv/namespaces`;
  const list = await cf<{ id: string; title: string }[]>(cloud.token, "GET", `${base}?per_page=100`);
  const id = list.find((n) => n.title === KV_TITLE)?.id ?? (await cf<{ id: string }>(cloud.token, "POST", base, { title: KV_TITLE })).id;
  await saveCloud({ kvId: id });
  return id;
}

/** Sube la copia: Cloudflare dice qué archivos le faltan, se mandan esos y se publica. */
async function upload(cloud: Cloud, files: Asset[], kvId: string) {
  const acc = `/accounts/${cloud.accountId}/workers`;
  const manifest: Record<string, { hash: string; size: number }> = {};
  const byHash = new Map<string, Asset>();
  for (const f of files) {
    const hash = assetHash(f.path, f.body);
    manifest[f.path] = { hash, size: f.body.length };
    byHash.set(hash, f);
  }
  const session = await cf<{ jwt: string; buckets?: string[][] }>(cloud.token, "POST", `${acc}/scripts/${SCRIPT}/assets-upload-session`, { manifest });
  let done = session.jwt;
  for (const bucket of session.buckets ?? []) {
    const form = new FormData();
    for (const hash of bucket) {
      const f = byHash.get(hash);
      if (f) form.append(hash, new Blob([f.body.toString("base64")], { type: mimeOf(f.path) }), hash);
    }
    const r = await cf<{ jwt?: string } | null>(session.jwt, "POST", `${acc}/assets/upload?base64=true`, form);
    if (r?.jwt) done = r.jwt;
  }
  const metadata = {
    main_module: "worker.js",
    compatibility_date: "2025-06-01",
    assets: { jwt: done, config: { not_found_handling: "404-page", _headers: HEADERS } },
    bindings: [
      { type: "assets", name: "ASSETS" },
      { type: "kv_namespace", name: "RESENAS", namespace_id: kvId },
      { type: "plain_text", name: "MODO", text: readStore().settings.reviews.mode },
    ],
  };
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("worker.js", new Blob([WORKER], { type: "application/javascript+module" }), "worker.js");
  await cf(cloud.token, "PUT", `${acc}/scripts/${SCRIPT}`, form);
}

/** Pone la copia en el dominio propio (una sola vez por dominio). */
async function ensureDomain(cloud: Cloud) {
  if (cloud.domainFor === cloud.domain) return;
  await cf(cloud.token, "PUT", `/accounts/${cloud.accountId}/workers/domains`, {
    hostname: cloud.domain,
    service: SCRIPT,
    zone_id: cloud.zoneId,
    zone_name: cloud.domain,
    enabled: true,
    previews_enabled: false,
  });
  await saveCloud({ domainFor: cloud.domain });
}

/** Trae las reseñas que dejaron en la copia de la nube y las borra de allí. */
async function pullReviews(cloud: Cloud): Promise<number> {
  if (!cloud.kvId) return 0;
  const kv = `/accounts/${cloud.accountId}/storage/kv/namespaces/${cloud.kvId}`;
  const keys = await cf<{ name: string }[]>(cloud.token, "GET", `${kv}/keys?prefix=r:`);
  let added = 0;
  for (const { name } of keys) {
    const value = `${kv}/values/${encodeURIComponent(name)}`;
    const res = await fetch(API + value, { headers: { Authorization: `Bearer ${cloud.token}` }, signal: AbortSignal.timeout(30_000) }).catch(() => null);
    if (!res || (!res.ok && res.status !== 404)) continue; // se reintenta en la próxima vuelta
    const review = res.ok ? parseCloudReview(await res.text()) : null;
    if (review) {
      added += await mutate((store) => {
        const mode = store.settings.reviews.mode;
        if (mode === "off" || store.reviews.some((r) => r.id === review.id)) return 0;
        store.reviews.push({ ...review, status: mode === "open" ? "approved" : "pending" });
        return 1;
      });
    }
    await cf(cloud.token, "DELETE", value);
  }
  await markFull(cloud, kv);
  return added;
}

let fullSince = 0;

/** Al llegar al tope del día, la copia de la nube deja de aceptar reseñas hasta medianoche (1 escritura al día). */
async function markFull(cloud: Cloud, kv: string) {
  const store = readStore();
  const start = startOfToday(store.settings.hours.timezone);
  if (fullSince === start || reviewsToday(store) < REVIEWS_PER_DAY) return;
  const form = new FormData();
  form.append("value", "1");
  const ttl = Math.max(60, Math.round((start + 86_400_000 - Date.now()) / 1000));
  await cf(cloud.token, "PUT", `${kv}/values/lleno?expiration_ttl=${ttl}`, form);
  fullSince = start;
}

async function saveCloud(patch: Partial<Cloud>) {
  await mutate((store) => {
    if (store.cloud) store.cloud = { ...store.cloud, ...patch };
  });
}

let running: Promise<void> | null = null;

/** Publica si algo cambió (o siempre, con force). Una sola publicación a la vez. */
export function publish(force = false): Promise<void> {
  if (running) return running;
  running = (async () => {
    const cloud = readStore().cloud;
    if (!cloud?.token) return;
    const key = dataKey(cloud);
    if (!force && key === cloud.lastHash && !cloud.error) return;
    try {
      const kvId = await ensureKv(cloud);
      await upload(cloud, await snapshot(cloud), kvId);
      await ensureDomain(cloud);
      await saveCloud({ lastHash: key, publishedAt: Date.now(), error: undefined });
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      if (error !== readStore().cloud?.error) await saveCloud({ error });
      throw e;
    }
  })().finally(() => {
    running = null;
  });
  return running;
}

/**
 * Cada minuto: si cambió la carta, se vuelve a subir; cada 5 minutos se recogen reseñas.
 * shortcut: listar reseñas cuesta 1 de las 1.000 consultas diarias gratis de Cloudflare (compartidas
 * con Sport Bar y La Patrona); cada 5 minutos son 288 al día. Bajar el intervalo solo con un plan de pago.
 */
export function startCloud() {
  const g = globalThis as { cartaNube?: boolean };
  if (g.cartaNube) return;
  g.cartaNube = true;
  let tick = 0;
  setInterval(async () => {
    const cloud = readStore().cloud;
    if (!cloud?.token) return;
    try {
      if (tick++ % 5 === 0) await pullReviews(cloud);
      await publish();
    } catch {
      /* el error queda guardado y se ve en Ajustes; se reintenta en la próxima vuelta */
    }
  }, 60_000).unref();
}
