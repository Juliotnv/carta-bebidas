import os from "node:os";
import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { mutate, readStore } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Direcciones por las que se puede abrir la carta desde otros aparatos del mismo WiFi. */
function localAddresses(port: string): string[] {
  const out: string[] = [];
  for (const nets of Object.values(os.networkInterfaces())) {
    for (const n of nets ?? []) {
      if (n.family === "IPv4" && !n.internal) out.push(`http://${n.address}${port ? `:${port}` : ""}`);
    }
  }
  return out;
}

function portOf(request: Request): string {
  const host = request.headers.get("host") ?? "";
  const m = /:(\d+)$/.exec(host);
  return m ? m[1] : "";
}

export async function GET(request: Request) {
  const user = await guard(true);
  if (user instanceof NextResponse) return user;
  return NextResponse.json({ publicUrl: readStore().qrUrl ?? "", local: localAddresses(portOf(request)) });
}

export async function PUT(request: Request) {
  const user = await guard(true);
  if (user instanceof NextResponse) return user;
  const body = (await request.json().catch(() => null)) as { publicUrl?: unknown } | null;
  let value = typeof body?.publicUrl === "string" ? body.publicUrl.trim().slice(0, 200) : "";
  if (value) {
    if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
    try {
      const u = new URL(value);
      value = u.origin + (u.pathname === "/" ? "" : u.pathname);
    } catch {
      return NextResponse.json({ error: "Esa dirección no es válida. Ejemplo: https://carta.minegocio.com" }, { status: 422 });
    }
  }
  await mutate((store) => {
    store.qrUrl = value || undefined;
  });
  return NextResponse.json({ publicUrl: value });
}
