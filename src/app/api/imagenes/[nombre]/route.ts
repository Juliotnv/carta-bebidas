import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { imagesDir } from "@/lib/store";

export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = {
  png: "image/png",
  webp: "image/webp",
  jpg: "image/jpeg",
  gif: "image/gif",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ nombre: string }> },
) {
  const { nombre } = await params;
  if (!/^[a-z0-9-]+\.(png|webp|jpg|gif)$/.test(nombre)) {
    return new NextResponse("No encontrada", { status: 404 });
  }
  try {
    const bytes = fs.readFileSync(path.join(imagesDir(), nombre));
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": TYPES[nombre.split(".").pop() ?? "png"],
        // El nombre cambia cada vez que se sube una foto nueva
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new NextResponse("No encontrada", { status: 404 });
  }
}
