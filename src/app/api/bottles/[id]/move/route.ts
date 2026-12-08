import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { mutate } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Cambia el lugar de una botella dentro de su categoría: dir = "left" | "right". */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await guard();
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { dir?: string };
  const step = body.dir === "left" ? -1 : body.dir === "right" ? 1 : 0;
  if (!step) return NextResponse.json({ error: "Dirección no válida." }, { status: 400 });

  await mutate((store) => {
    const here = store.bottles.findIndex((b) => b.id === id);
    if (here < 0) return;
    const category = store.bottles[here].category;
    // Busca la vecina más cercana de la misma categoría en esa dirección
    let there = here + step;
    while (there >= 0 && there < store.bottles.length && store.bottles[there].category !== category) {
      there += step;
    }
    if (there < 0 || there >= store.bottles.length) return;
    [store.bottles[here], store.bottles[there]] = [store.bottles[there], store.bottles[here]];
  });
  return NextResponse.json({ ok: true });
}
