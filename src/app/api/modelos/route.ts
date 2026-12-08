import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { mutate } from "@/lib/store";

export const dynamic = "force-dynamic";

const IMAGE_NAME = /^[a-z0-9-]+\.(png|webp|jpg|gif)$/;

/** Agrega una foto a la selección para poder reutilizarla al crear botellas. */
export async function POST(request: Request) {
  const me = await guard();
  if (me instanceof NextResponse) return me;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const image = typeof body.image === "string" ? body.image : "";
  const ml = Math.round(Number(body.volumeMl));
  const errors: Record<string, string> = {};
  if (!name) errors.name = "Escribe el nombre de la botella.";
  if (!IMAGE_NAME.test(image)) errors.image = "Elige una foto para la botella.";
  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 422 });

  const model = await mutate((store) => {
    const created = {
      id: randomUUID(),
      name,
      image,
      volumeMl: Number.isFinite(ml) && ml >= 10 && ml <= 20000 ? ml : null,
    };
    store.library.push(created);
    return created;
  });
  return NextResponse.json({ model }, { status: 201 });
}
