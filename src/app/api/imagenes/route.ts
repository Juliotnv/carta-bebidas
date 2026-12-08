import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { imagesDir } from "@/lib/store";

export const dynamic = "force-dynamic";

const LIMIT = 6 * 1024 * 1024;

/** Reconoce el tipo real por los primeros bytes, no por lo que diga el nombre. */
function sniff(bytes: Buffer): "png" | "webp" | "jpg" | "gif" | null {
  if (bytes.length > 12 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (bytes.length > 12 && bytes.subarray(0, 4).toString("latin1") === "RIFF" && bytes.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8) return "jpg";
  if (bytes.length > 6 && bytes.subarray(0, 3).toString("latin1") === "GIF") return "gif";
  return null;
}

export async function POST(request: Request) {
  const user = await guard();
  if (user instanceof NextResponse) return user;
  const form = await request.formData().catch(() => null);
  const archivo = form?.get("archivo");
  if (!(archivo instanceof File)) {
    return NextResponse.json({ error: "No llegó ninguna foto. Elige una e inténtalo otra vez." }, { status: 400 });
  }
  if (archivo.size > LIMIT) {
    return NextResponse.json({ error: "La foto pesa más de 6 MB. Elige una más ligera." }, { status: 413 });
  }
  const bytes = Buffer.from(await archivo.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind) {
    return NextResponse.json({ error: "Usa una foto JPG, PNG, WEBP o GIF." }, { status: 415 });
  }
  const nombre = `${Date.now().toString(36)}-${randomBytes(5).toString("hex")}.${kind}`;
  fs.writeFileSync(path.join(imagesDir(), nombre), bytes);
  return NextResponse.json({ nombre }, { status: 201 });
}
