import {
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { mutate, readStore } from "./store";
import type { PublicUser, Role, User } from "./types";

export const COOKIE = "carta_sesion";
const SESSION_DAYS = 30;

const hashPassword = (password: string, salt: string) =>
  scryptSync(password, salt, 32).toString("hex");

export function hasUsers(): boolean {
  return readStore().users.length > 0;
}

export const toPublic = ({ id, username, name, role }: User): PublicUser => ({
  id,
  username,
  name,
  role,
});

export function cleanUsername(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

/** Revisa los datos de una cuenta. Devuelve el mensaje de error o null. */
export function checkAccount(username: string, name: string, password?: string): string | null {
  if (!/^[a-z0-9._-]{3,24}$/.test(username)) {
    return "El usuario debe tener entre 3 y 24 letras minúsculas, números, punto o guion, sin espacios.";
  }
  if (!name.trim()) return "Escribe el nombre de la persona.";
  if (password !== undefined && password.length < 4) {
    return "Usa una contraseña de al menos 4 caracteres.";
  }
  return null;
}

export async function createUser(input: {
  username: string;
  name: string;
  password: string;
  role: Role;
}): Promise<{ ok: true; user: PublicUser } | { ok: false; error: string }> {
  return mutate((store) => {
    if (store.users.some((u) => u.username === input.username)) {
      return { ok: false as const, error: "Ese usuario ya existe. Elige otro." };
    }
    const salt = randomBytes(16).toString("hex");
    const user: User = {
      id: randomUUID(),
      username: input.username,
      name: input.name.trim().slice(0, 60),
      role: input.role,
      salt,
      hash: hashPassword(input.password, salt),
    };
    store.users.push(user);
    return { ok: true as const, user: toPublic(user) };
  });
}

export async function setUserPassword(id: string, password: string): Promise<boolean> {
  return mutate((store) => {
    const user = store.users.find((u) => u.id === id);
    if (!user) return false;
    user.salt = randomBytes(16).toString("hex");
    user.hash = hashPassword(password, user.salt);
    return true;
  });
}

export function verifyLogin(username: string, password: string): User | null {
  const user = readStore().users.find((u) => u.username === username);
  // Se calcula siempre el hash para no revelar si el usuario existe por el tiempo de respuesta
  const salt = user?.salt ?? "0".repeat(32);
  const given = Buffer.from(hashPassword(password, salt), "hex");
  const real = Buffer.from(user?.hash ?? "0".repeat(64), "hex");
  const same = given.length === real.length && timingSafeEqual(given, real);
  return user && same ? user : null;
}

export function checkPassword(id: string, password: string): boolean {
  const user = readStore().users.find((u) => u.id === id);
  if (!user) return false;
  const given = Buffer.from(hashPassword(password, user.salt), "hex");
  const real = Buffer.from(user.hash, "hex");
  return given.length === real.length && timingSafeEqual(given, real);
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

/** La firma incluye parte de la clave del usuario: al cambiarla se cierran sus sesiones. */
export function makeToken(user: User): string {
  const secret = readStore().secret;
  const expires = Date.now() + SESSION_DAYS * 24 * 3600 * 1000;
  const payload = `${user.id}.${expires}`;
  return `${payload}.${sign(`${payload}.${user.hash.slice(0, 16)}`, secret)}`;
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_DAYS * 24 * 3600,
};

export async function currentUser(): Promise<PublicUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const [id, expiresText, signature] = token.split(".");
  const expires = Number(expiresText);
  if (!id || !signature || !Number.isFinite(expires) || expires < Date.now()) return null;
  const store = readStore();
  const user = store.users.find((u) => u.id === id);
  if (!user) return null;
  const expected = Buffer.from(sign(`${id}.${expires}.${user.hash.slice(0, 16)}`, store.secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  return toPublic(user);
}

/** Para las rutas de la API: devuelve el usuario o la respuesta de rechazo. */
export async function guard(ownerOnly = false): Promise<PublicUser | NextResponse> {
  const user = await currentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Tu sesión terminó. Entra de nuevo con tu usuario y contraseña." },
      { status: 401 },
    );
  }
  if (ownerOnly && user.role !== "owner") {
    return NextResponse.json(
      { error: "Solo el dueño puede hacer esto." },
      { status: 403 },
    );
  }
  return user;
}

/* Freno contra adivinar contraseñas: 5 fallos = 1 minuto de espera. */
const fails = new Map<string, { count: number; until: number }>();

export function loginWait(key: string): number {
  const entry = fails.get(key);
  if (!entry || entry.until < Date.now()) return 0;
  return Math.ceil((entry.until - Date.now()) / 1000);
}

export function registerFail(key: string): void {
  const entry = fails.get(key) ?? { count: 0, until: 0 };
  entry.count += 1;
  if (entry.count >= 5) {
    entry.until = Date.now() + 60_000;
    entry.count = 0;
  }
  fails.set(key, entry);
}

export function clearFails(key: string): void {
  fails.delete(key);
}
