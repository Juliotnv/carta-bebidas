import type { SectionKind } from "@/lib/types";
import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { mutate } from "@/lib/store";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Ctx) {
  const me = await guard(true);
  if (me instanceof NextResponse) return me;
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { name?: unknown; kind?: unknown };
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 40) : "";
  if (!name) return NextResponse.json({ error: "Escribe el nombre de la sección." }, { status: 422 });
  const kind: SectionKind = (["cocktail", "dish", "offer", "build", "pizza", "burger"] as const).find((k) => k === body.kind) ?? "bottle";

  const result = await mutate((store) => {
    const section = store.sections.find((s) => s.id === id);
    if (!section) return "missing" as const;
    if (store.sections.some((s) => s.id !== id && s.name.toLowerCase() === name.toLowerCase())) {
      return "duplicate" as const;
    }
    const used = store.bottles.some((b) => b.category === section.name);
    if (used && kind !== section.kind) return "kind" as const;
    // Al renombrar, sus elementos pasan a la sección con el nombre nuevo
    for (const b of store.bottles) if (b.category === section.name) b.category = name;
    section.name = name;
    section.kind = kind;
    return "ok" as const;
  });
  if (result === "missing") return NextResponse.json({ error: "Esa sección ya no existe. Actualiza la página." }, { status: 404 });
  if (result === "duplicate") return NextResponse.json({ error: "Ya existe una sección con ese nombre." }, { status: 409 });
  if (result === "kind") {
    return NextResponse.json(
      { error: "Esta sección ya tiene elementos, así que no se puede cambiar su tipo. Crea una sección nueva." },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const me = await guard(true);
  if (me instanceof NextResponse) return me;
  const { id } = await params;
  const result = await mutate((store) => {
    const section = store.sections.find((s) => s.id === id);
    if (!section) return "missing" as const;
    if (store.bottles.some((b) => b.category === section.name)) return "used" as const;
    store.sections = store.sections.filter((s) => s.id !== id);
    return "ok" as const;
  });
  if (result === "missing") return NextResponse.json({ error: "Esa sección ya no existe." }, { status: 404 });
  if (result === "used") {
    return NextResponse.json(
      { error: "Esta sección todavía tiene botellas o cocteles. Elimínalos o muévelos primero." },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true });
}
