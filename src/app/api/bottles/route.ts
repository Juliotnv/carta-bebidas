import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { deleteImageFile, mutate, readStore } from "@/lib/store";
import { parseBottle } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await guard();
  if (user instanceof NextResponse) return user;
  const body = await request.json().catch(() => null);
  const section = readStore().sections.find((s) => s.name === String((body as { category?: unknown })?.category));
  if (!section) {
    return NextResponse.json({ errors: { category: "Esa sección ya no existe. Elige otra." } }, { status: 422 });
  }
  const parsed = parseBottle(body, section.kind);
  if (!parsed.ok) return NextResponse.json({ errors: parsed.errors }, { status: 422 });

  const bottle = await mutate((store) => {
    const created = { id: randomUUID(), ...parsed.value, addedBy: user.name };
    store.bottles.push(created);
    return created;
  });
  return NextResponse.json({ bottle }, { status: 201 });
}

/** DELETE /api/bottles?demo=1 → borra todas las botellas de ejemplo. */
export async function DELETE(request: Request) {
  const user = await guard(true);
  if (user instanceof NextResponse) return user;
  const url = new URL(request.url);
  if (url.searchParams.get("demo") !== "1") {
    return NextResponse.json({ error: "Indica qué quieres borrar." }, { status: 400 });
  }
  const removed = await mutate((store) => {
    const gone = store.bottles.filter((b) => b.demo);
    store.bottles = store.bottles.filter((b) => !b.demo);
    return gone;
  });
  for (const b of removed) deleteImageFile(b.image);
  return NextResponse.json({ removed: removed.length });
}

