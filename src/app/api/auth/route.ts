import { NextResponse } from "next/server";
import {
  COOKIE,
  checkAccount,
  checkPassword,
  clearFails,
  cleanUsername,
  cookieOptions,
  createUser,
  currentUser,
  hasUsers,
  loginWait,
  makeToken,
  registerFail,
  setUserPassword,
  verifyLogin,
} from "@/lib/auth";
import { MIN_PASSWORD } from "@/lib/format";
import { readStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

function withSession(response: NextResponse, id: string) {
  const user = readStore().users.find((u) => u.id === id);
  if (user) response.cookies.set(COOKIE, makeToken(user), cookieOptions);
  return response;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const password = typeof body.password === "string" ? body.password : "";
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

  switch (body.action) {
    case "logout": {
      const response = NextResponse.json({ ok: true });
      response.cookies.delete(COOKIE);
      return response;
    }

    // Primera vez: se crea la cuenta del dueño
    case "setup": {
      if (hasUsers()) return fail("Ya existe una cuenta de dueño. Entra con tu usuario.", 409);
      const username = cleanUsername(body.username);
      const name = typeof body.name === "string" ? body.name : "";
      const problem = checkAccount(username, name, password);
      if (problem) return fail(problem);
      const created = await createUser({ username, name, password, role: "owner" });
      if (!created.ok) return fail(created.error, 409);
      return withSession(NextResponse.json({ ok: true }), created.user.id);
    }

    case "login": {
      const username = cleanUsername(body.username);
      const key = `${ip}|${username}`;
      // El freno por usuario no mira la conexión: fingir otra dirección no sirve para seguir probando
      const wait = loginWait([key, `ip:${ip}`, `user:${username}`]);
      if (wait > 0) return fail(`Demasiados intentos. Vuelve a probar en ${wait} segundos.`, 429);
      const user = verifyLogin(username, password);
      if (!user) {
        registerFail(key, 5);
        registerFail(`ip:${ip}`, 20);
        registerFail(`user:${username}`, 20);
        return fail("Usuario o contraseña incorrectos. Revísalos e inténtalo otra vez.", 401);
      }
      clearFails(key);
      clearFails(`user:${username}`);
      return withSession(NextResponse.json({ ok: true }), user.id);
    }

    // Cada persona cambia su propia contraseña
    case "change": {
      const me = await currentUser();
      if (!me) return fail("Entra de nuevo para continuar.", 401);
      const next = typeof body.newPassword === "string" ? body.newPassword : "";
      if (!checkPassword(me.id, password)) return fail("La contraseña actual no coincide.", 401);
      if (next.length < MIN_PASSWORD) return fail(`Usa una contraseña nueva de al menos ${MIN_PASSWORD} caracteres.`);
      await setUserPassword(me.id, next);
      return withSession(NextResponse.json({ ok: true }), me.id);
    }

    default:
      return fail("Acción no reconocida.");
  }
}
