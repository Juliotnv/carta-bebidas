import { NextResponse } from "next/server";
import { MIN_PASSWORD } from "@/lib/format";
import { guard, setUserPassword } from "@/lib/auth";
import { mutate } from "@/lib/store";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** El dueño cambia la contraseña de un trabajador (por ejemplo, si la olvidó). */
export async function PUT(request: Request, { params }: Ctx) {
  const me = await guard(true);
  if (me instanceof NextResponse) return me;
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { password?: string };
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < MIN_PASSWORD) {
    return NextResponse.json({ error: `Usa una contraseña de al menos ${MIN_PASSWORD} caracteres.` }, { status: 422 });
  }
  const ok = await setUserPassword(id, password);
  if (!ok) return NextResponse.json({ error: "Esa cuenta ya no existe. Actualiza la página." }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: Ctx) {
  const me = await guard(true);
  if (me instanceof NextResponse) return me;
  const { id } = await params;
  const result = await mutate((store) => {
    const user = store.users.find((u) => u.id === id);
    if (!user) return "missing" as const;
    if (user.role === "owner") return "owner" as const;
    store.users = store.users.filter((u) => u.id !== id);
    return "ok" as const;
  });
  if (result === "missing") return NextResponse.json({ error: "Esa cuenta ya no existe." }, { status: 404 });
  if (result === "owner") return NextResponse.json({ error: "La cuenta del dueño no se puede eliminar." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
