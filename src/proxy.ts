import { NextResponse, type NextRequest } from "next/server";

/**
 * Cuando alguien entra por el túnel de Cloudflare (internet), solo se permite
 * lo público: la carta, las fotos y dejar reseñas. El panel del personal y su
 * API quedan solo para la red local / la app de escritorio.
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const viaTunnel = host.endsWith(".trycloudflare.com") || request.headers.has("cf-connecting-ip");
  if (!viaTunnel) return NextResponse.next();

  const { pathname } = request.nextUrl;
  const method = request.method;
  const allowed =
    pathname === "/" ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    (pathname.startsWith("/api/imagenes/") && method === "GET") ||
    (pathname === "/api/resenas" && method === "POST");
  if (allowed) return NextResponse.next();
  return new NextResponse("No disponible", { status: 404 });
}

export const config = { matcher: "/((?!_next/static|_next/image).*)" };
