import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { mutate } from "@/lib/store";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** El dueño marca a una persona como disponible (o no) para recibir pedidos hoy. */
export async function PUT(request: Request, { params }: Ctx) {
  const me = await guard(true);
  if (me instanceof NextResponse) return me;
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { available?: unknown };
  if (typeof body.available !== "boolean") {
    return NextResponse.json({ error: "Falta indicar si está disponible." }, { status: 400 });
  }
  const available = body.available;
  const ok = await mutate((store) => {
    const contact = store.settings.orders.contacts.find((c) => c.id === id);
    if (!contact) return false;
    contact.available = available;
    return true;
  });
  if (!ok) return NextResponse.json({ error: "Esa persona ya no está en la lista." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
