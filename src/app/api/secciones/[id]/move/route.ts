import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { mutate } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Sube o baja una sección en el orden de la carta: dir = "up" | "down". */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await guard(true);
  if (me instanceof NextResponse) return me;
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { dir?: string };
  const step = body.dir === "up" ? -1 : body.dir === "down" ? 1 : 0;
  if (!step) return NextResponse.json({ error: "Dirección no válida." }, { status: 400 });
  await mutate((store) => {
    const i = store.sections.findIndex((s) => s.id === id);
    const j = i + step;
    if (i < 0 || j < 0 || j >= store.sections.length) return;
    [store.sections[i], store.sections[j]] = [store.sections[j], store.sections[i]];
  });
  return NextResponse.json({ ok: true });
}
