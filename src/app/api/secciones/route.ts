import type { SectionKind } from "@/lib/types";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { mutate } from "@/lib/store";

export const dynamic = "force-dynamic";

/** El dueño crea una sección nueva (Rones, Vodkas, Cocteles…). */
export async function POST(request: Request) {
  const me = await guard(true);
  if (me instanceof NextResponse) return me;
  const body = (await request.json().catch(() => ({}))) as { name?: unknown; kind?: unknown };
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
  const kind: SectionKind = (["cocktail", "dish", "offer", "build", "pizza", "burger"] as const).find((k) => k === body.kind) ?? "bottle";
  if (!name) {
    return NextResponse.json({ error: "Escribe el nombre de la sección, por ejemplo Rones." }, { status: 422 });
  }
  const result = await mutate((store) => {
    if (store.sections.some((s) => s.name.toLowerCase() === name.toLowerCase())) return null;
    const section = { id: randomUUID(), name, kind };
    store.sections.push(section);
    return section;
  });
  if (!result) return NextResponse.json({ error: "Ya existe una sección con ese nombre." }, { status: 409 });
  return NextResponse.json({ section: result }, { status: 201 });
}
