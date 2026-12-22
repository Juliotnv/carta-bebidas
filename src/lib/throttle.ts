/**
 * Freno contra adivinar contraseñas. Tras `limit` fallos seguidos (en 15 minutos) hay que esperar;
 * cada bloqueo nuevo dura el doble que el anterior: 1, 2, 4… minutos, hasta 1 hora.
 * shortcut: vive en la memoria del programa (se borra al reiniciar la carta), basta con una sola PC.
 */
type Entry = { count: number; until: number; strikes: number; last: number };

const fails = new Map<string, Entry>();
const WINDOW = 15 * 60_000;
const DAY = 86_400_000;

/** Segundos que faltan para poder probar otra vez (0 = ya se puede). Mira todas las claves. */
export function loginWait(keys: string[], now = Date.now()): number {
  let wait = 0;
  for (const k of keys) {
    const e = fails.get(k);
    if (e && e.until > now) wait = Math.max(wait, Math.ceil((e.until - now) / 1000));
  }
  return wait;
}

export function registerFail(key: string, limit: number, now = Date.now()): void {
  // Que nadie llene la memoria probando miles de usuarios: se olvida lo que lleva un día quieto.
  if (fails.size > 5000) for (const [k, e] of fails) if (now - e.last > DAY) fails.delete(k);
  const old = fails.get(key);
  const e = old && now - old.last < DAY ? old : { count: 0, until: 0, strikes: 0, last: now };
  if (now - e.last > WINDOW) e.count = 0;
  e.count += 1;
  e.last = now;
  if (e.count >= limit) {
    e.strikes += 1;
    e.count = 0;
    e.until = now + Math.min(60_000 * 2 ** (e.strikes - 1), 3_600_000);
  }
  fails.set(key, e);
}

export function clearFails(key: string): void {
  fails.delete(key);
}
