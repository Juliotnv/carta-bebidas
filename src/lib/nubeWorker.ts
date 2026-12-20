import { createHash } from "node:crypto";

/**
 * Lo que corre en Cloudflare junto a la copia de la carta (ver nube.ts): sirve la carta y guarda
 * las reseñas de los clientes hasta que la PC las recoge. Las mismas reglas que /api/resenas.
 */
export const WORKER = `
const recent = new Map();
const json = (data, status) =>
  new Response(JSON.stringify(data), { status: status || 200, headers: { "content-type": "application/json; charset=utf-8" } });

async function review(request, env) {
  if (request.method !== "POST") return json({ error: "No disponible." }, 405);
  if (env.MODO === "off") return json({ error: "Las reseñas están desactivadas por ahora." }, 403);
  let body = null;
  try { body = await request.json(); } catch (e) {}
  if (!body || typeof body !== "object") body = {};
  // Campo trampa: las personas no lo ven; los programas de spam sí lo llenan
  if (typeof body.website === "string" && body.website.trim() !== "") return json({ ok: true, status: "pending" }, 201);
  const ip = request.headers.get("cf-connecting-ip") || "?";
  const now = Date.now();
  const times = (recent.get(ip) || []).filter((t) => now - t < 600000);
  if (times.length >= 3) return json({ error: "Ya enviaste varias reseñas. Prueba de nuevo en unos minutos." }, 429);
  const rating = Math.round(Number(body.rating));
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 500) : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
  const errors = {};
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) errors.rating = "Elige de 1 a 5 estrellas.";
  if (text.length < 5) errors.text = "Cuéntanos un poco más (mínimo 5 letras).";
  if (Object.keys(errors).length) return json({ errors }, 422);
  // La PC pone «lleno» al llegar al tope de reseñas del día; se borra solo a medianoche
  if (await env.RESENAS.get("lleno")) return json({ error: "Por hoy ya recibimos muchas reseñas. Vuelve a intentarlo mañana." }, 429);
  times.push(now);
  recent.set(ip, times);
  const id = crypto.randomUUID();
  // Si la PC no las recoge en 60 días, se borran solas
  await env.RESENAS.put("r:" + now + ":" + id, JSON.stringify({ id, name, rating, text, createdAt: now }), { expirationTtl: 5184000 });
  return json({ ok: true, status: "pending" }, 201);
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname === "/api/resenas") return review(request, env);
    return env.ASSETS.fetch(request);
  },
};
`;

/** Reseña que llega de la nube: se vuelve a revisar aquí, porque viene de internet. */
export function parseCloudReview(raw: string): { id: string; name: string; rating: number; text: string; createdAt: number } | null {
  let r: Record<string, unknown>;
  try {
    r = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
  const rating = Number(r.rating);
  const text = typeof r.text === "string" ? r.text.trim().slice(0, 500) : "";
  const name = typeof r.name === "string" ? r.name.trim().slice(0, 40) : "";
  const createdAt = Number(r.createdAt);
  if (typeof r.id !== "string" || !/^[0-9a-f-]{36}$/.test(r.id)) return null;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || text.length < 5 || !Number.isFinite(createdAt)) return null;
  return { id: r.id, name: name || "Anónimo", rating, text, createdAt: Math.min(createdAt, Date.now()) };
}

/** Huella de cada archivo para Cloudflare: 32 letras del sha256 del contenido en base64 más su extensión. */
export const assetHash = (file: string, content: Buffer) =>
  createHash("sha256")
    .update(content.toString("base64") + (file.split(".").pop() ?? ""))
    .digest("hex")
    .slice(0, 32);

const MIME: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  json: "application/json",
  map: "application/json",
  txt: "text/plain; charset=utf-8",
  webmanifest: "application/manifest+json",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  ico: "image/x-icon",
  woff: "font/woff",
  woff2: "font/woff2",
  ttf: "font/ttf",
};

export const mimeOf = (file: string) => MIME[(file.split(".").pop() ?? "").toLowerCase()] ?? "application/octet-stream";
