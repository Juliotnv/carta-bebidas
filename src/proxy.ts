import { NextResponse, type NextRequest } from "next/server";

/**
 * Cuando alguien entra por el túnel de Cloudflare (internet), solo se permite
 * lo público: la carta, las fotos y dejar reseñas. El panel del personal y su
 * API quedan solo para la red local / la app de escritorio.
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const { pathname } = request.nextUrl;
  const method = request.method;
  // Otra página web no puede mandar cambios al panel en nombre de quien tiene la sesión abierta.
  if (method !== "GET" && method !== "HEAD" && pathname.startsWith("/api/") && !sameSite(request, host)) {
    return new NextResponse("No permitido", { status: 403 });
  }
  const viaTunnel = host.endsWith(".trycloudflare.com") || request.headers.has("cf-connecting-ip");
  if (!viaTunnel) return NextResponse.next();

  const allowed =
    pathname === "/" ||
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    (pathname.startsWith("/api/imagenes/") && method === "GET") ||
    (pathname === "/api/resenas" && method === "POST");
  if (allowed) return NextResponse.next();
  return new NextResponse("No disponible", { status: 404 });
}

/** Sin cabecera Origin (programas, navegadores viejos) se deja pasar: la cookie de sesión ya es SameSite. */
function sameSite(request: NextRequest, host: string): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    const from = new URL(origin).host;
    return from === host || from === request.headers.get("x-forwarded-host");
  } catch {
    return false;
  }
}

export const config = { matcher: "/((?!_next/static|_next/image).*)" };
