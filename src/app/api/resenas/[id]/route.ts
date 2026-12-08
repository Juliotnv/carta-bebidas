import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { mutate } from "@/lib/store";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** El dueño aprueba, oculta o borra reseñas. */
export async function PUT(request: Request, { params }: Ctx) {
  const me = await guard(true);
  if (me instanceof NextResponse) return me;
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { status?: string };
  if (body.status !== "approved" && body.status !== "hidden" && body.status !== "pending") {
    return NextResponse.json({ error: "Estado no válido." }, { status: 400 });
  }
  const status = body.status;
  const ok = await mutate((store) => {
    const review = store.reviews.find((r) => r.id === id);
    if (!review) return false;
    review.status = status;
    return true;
  });
  if (!ok) return NextResponse.json({ error: "Esa reseña ya no existe." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const me = await guard(true);
  if (me instanceof NextResponse) return me;
  const { id } = await params;
  await mutate((store) => {
    store.reviews = store.reviews.filter((r) => r.id !== id);
  });
  return NextResponse.json({ ok: true });
}
