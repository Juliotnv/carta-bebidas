import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { REVIEWS_PER_DAY, mutate, readStore, reviewsToday } from "@/lib/store";

export const dynamic = "force-dynamic";

/* Máximo 3 reseñas cada 10 minutos desde la misma conexión. */
const recent = new Map<string, number[]>();
const WINDOW = 10 * 60 * 1000;
const LIMIT = 3;

/** Cualquier visitante puede dejar una reseña (si el local la tiene activada). */
export async function POST(request: Request) {
  const mode = readStore().settings.reviews.mode;
  if (mode === "off") {
    return NextResponse.json({ error: "Las reseñas están desactivadas por ahora." }, { status: 403 });
  }
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

  // Campo trampa: las personas no lo ven; los programas de spam sí lo llenan.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true, status: "pending" }, { status: 201 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const times = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (times.length >= LIMIT) {
    return NextResponse.json({ error: "Ya enviaste varias reseñas. Prueba de nuevo en unos minutos." }, { status: 429 });
  }

  const rating = Math.round(Number(body.rating));
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 500) : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
  const errors: Record<string, string> = {};
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) errors.rating = "Elige de 1 a 5 estrellas.";
  if (text.length < 5) errors.text = "Cuéntanos un poco más (mínimo 5 letras).";
  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 422 });

  times.push(now);
  recent.set(ip, times);

  const review = await mutate((store) => {
    if (reviewsToday(store) >= REVIEWS_PER_DAY) return null;
    const created = {
      id: randomUUID(),
      name: name || "Anónimo",
      rating,
      text,
      createdAt: now,
      status: (store.settings.reviews.mode === "open" ? "approved" : "pending") as "approved" | "pending",
    };
    store.reviews.push(created);
    return created;
  });
  if (!review) return NextResponse.json({ error: "Por hoy ya recibimos muchas reseñas. Vuelve a intentarlo mañana." }, { status: 429 });
  return NextResponse.json({ ok: true, status: review.status, review: review.status === "approved" ? review : undefined }, { status: 201 });
}
