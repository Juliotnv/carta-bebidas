import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { checkDomainFree, findZone, publish } from "@/lib/nube";
import { mutate, readStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const fail = (error: string, status = 422) => NextResponse.json({ error }, { status });
const host = (v: unknown) =>
  typeof v === "string"
    ? v.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "")
    : "";

/** Conectar (o cambiar) la carta en la nube y publicarla. Solo el dueño. */
export async function PUT(request: Request) {
  const user = await guard(true);
  if (user instanceof NextResponse) return user;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const domain = host(body.domain);
  const old = readStore().cloud;
  const token = typeof body.token === "string" && body.token.trim() ? body.token.trim() : (old?.token ?? "");
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) return fail("Escribe el dominio así: hotelciegobar.com");
  if (!/^[A-Za-z0-9_-]{20,}$/.test(token)) return fail("Pega la clave de Cloudflare (API token) completa.");

  let zone;
  try {
    zone = await findZone(token, domain);
    await checkDomainFree({ token, domain, accountId: zone.accountId });
  } catch (e) {
    return fail((e as Error).message, 502);
  }
  const sameAccount = old?.accountId === zone.accountId;
  await mutate((store) => {
    store.cloud = {
      ...(sameAccount ? old : {}),
      token,
      domain,
      ...zone,
      // Forzar que se vuelva a revisar el dominio con los datos nuevos
      domainFor: undefined,
      lastHash: undefined,
      error: undefined,
    };
  });
  try {
    await publish(true);
  } catch (e) {
    return fail((e as Error).message, 502);
  }
  return NextResponse.json({ ok: true });
}

/** «Publicar ahora». */
export async function POST() {
  const user = await guard(true);
  if (user instanceof NextResponse) return user;
  if (!readStore().cloud?.token) return fail("Primero conecta la carta con Cloudflare.");
  try {
    await publish(true);
  } catch (e) {
    return fail((e as Error).message, 502);
  }
  return NextResponse.json({ ok: true });
}

/** Desconectar: la PC deja de subir la carta. Lo que ya está en Cloudflare se queda. */
export async function DELETE() {
  const user = await guard(true);
  if (user instanceof NextResponse) return user;
  await mutate((store) => {
    store.cloud = undefined;
  });
  return NextResponse.json({ ok: true });
}
