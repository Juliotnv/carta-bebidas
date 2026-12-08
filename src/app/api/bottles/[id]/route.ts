import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { deleteImageFile, imageInUse, mutate, readStore } from "@/lib/store";
import { parseBottle } from "@/lib/validate";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const missing = () =>
  NextResponse.json({ error: "Esa botella ya no existe. Actualiza la página." }, { status: 404 });

export async function PUT(request: Request, { params }: Ctx) {
  const user = await guard();
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const section = readStore().sections.find((s) => s.name === String((body as { category?: unknown })?.category));
  if (!section) {
    return NextResponse.json({ errors: { category: "Esa sección ya no existe. Elige otra." } }, { status: 422 });
  }
  const parsed = parseBottle(body, section.kind);
  if (!parsed.ok) return NextResponse.json({ errors: parsed.errors }, { status: 422 });

  const result = await mutate((store) => {
    const index = store.bottles.findIndex((b) => b.id === id);
    if (index < 0) return null;
    const old = store.bottles[index];
    store.bottles[index] = { ...parsed.value, id, demo: false, addedBy: old.addedBy };
    const orphan = old.image && old.image !== parsed.value.image ? old.image : null;
    return {
      bottle: store.bottles[index],
      orphan: orphan && !imageInUse(store, orphan) ? orphan : null,
    };
  });
  if (!result) return missing();
  deleteImageFile(result.orphan);
  return NextResponse.json({ bottle: result.bottle });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const user = await guard(true);
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  const removed = await mutate((store) => {
    const index = store.bottles.findIndex((b) => b.id === id);
    if (index < 0) return null;
    const [gone] = store.bottles.splice(index, 1);
    return { gone, orphan: gone.image && !imageInUse(store, gone.image) ? gone.image : null };
  });
  if (!removed) return missing();
  deleteImageFile(removed.orphan);
  return NextResponse.json({ ok: true });
}
