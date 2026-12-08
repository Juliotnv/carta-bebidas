import type { Hours } from "./types";

export const DAY_NAMES = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** "18:00" → "6:00 p. m." */
export function fmtTime(t: string): string {
  const h = Number(t.slice(0, 2));
  const m = t.slice(3, 5);
  const suffix = h >= 12 ? "p. m." : "a. m.";
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${suffix}`;
}

/** Día (0 = lunes) y minutos del día ahora mismo en la zona horaria del local. */
export function nowIn(timezone: string, date: Date): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const day = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday"));
  return { day: Math.max(0, day), minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

export type Status = { open: boolean; text: string; today: number };

export function statusNow(hours: Hours, date: Date): Status {
  const { day, minutes } = nowIn(hours.timezone, date);
  const today = hours.days[day];
  const yesterday = hours.days[(day + 6) % 7];

  // ¿Sigue abierto desde ayer? (cierra pasada la medianoche)
  if (!yesterday.closed && toMin(yesterday.close) < toMin(yesterday.open) && minutes < toMin(yesterday.close)) {
    return { open: true, text: `Abierto · cierra a las ${fmtTime(yesterday.close)}`, today: day };
  }
  if (!today.closed) {
    const o = toMin(today.open);
    const c = toMin(today.close);
    const overnight = c < o;
    if (overnight ? minutes >= o : minutes >= o && minutes < c) {
      return { open: true, text: `Abierto · cierra a las ${fmtTime(today.close)}`, today: day };
    }
  }
  for (let k = 0; k < 8; k++) {
    const d = hours.days[(day + k) % 7];
    if (d.closed) continue;
    if (k === 0 && minutes >= toMin(d.open)) continue;
    const when = k === 0 ? "hoy" : k === 1 ? "mañana" : `el ${DAY_NAMES[(day + k) % 7]}`;
    return { open: false, text: `Cerrado · abre ${when} a las ${fmtTime(d.open)}`, today: day };
  }
  return { open: false, text: "Cerrado", today: day };
}

export function dayLabel(i: number) {
  const n = DAY_NAMES[i];
  return n[0].toUpperCase() + n.slice(1);
}
