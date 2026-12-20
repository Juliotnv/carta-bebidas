import type { Hours } from "./types";
import { dict, type Lang } from "./i18n";

export const DAY_NAMES = dict("es").days;

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** "18:00" → "6:00 p. m." en español, "6:00 PM" en inglés y "18:00" en los demás idiomas. */
export function fmtTime(t: string, lang: Lang = "es"): string {
  const h = Number(t.slice(0, 2));
  const m = t.slice(3, 5);
  if (!dict(lang).hour12) return `${h}:${m}`;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  if (lang === "en") return `${h12}:${m} ${h >= 12 ? "PM" : "AM"}`;
  return `${h12}:${m} ${h >= 12 ? "p. m." : "a. m."}`;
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

/** Momento (en milisegundos) en que empezó hoy en la zona horaria del local. */
export function startOfToday(timezone: string, now = Date.now()): number {
  return now - nowIn(timezone, new Date(now)).minutes * 60_000 - (now % 60_000);
}

export type Status = { open: boolean; text: string; today: number };

export function statusNow(hours: Hours, date: Date, lang: Lang = "es"): Status {
  const t = dict(lang);
  const { day, minutes } = nowIn(hours.timezone, date);
  const today = hours.days[day];
  const yesterday = hours.days[(day + 6) % 7];

  // ¿Sigue abierto desde ayer? (cierra pasada la medianoche)
  if (!yesterday.closed && toMin(yesterday.close) < toMin(yesterday.open) && minutes < toMin(yesterday.close)) {
    return { open: true, text: t.openUntil(fmtTime(yesterday.close, lang)), today: day };
  }
  if (!today.closed) {
    const o = toMin(today.open);
    const c = toMin(today.close);
    const overnight = c < o;
    if (overnight ? minutes >= o : minutes >= o && minutes < c) {
      return { open: true, text: t.openUntil(fmtTime(today.close, lang)), today: day };
    }
  }
  for (let k = 0; k < 8; k++) {
    const i = (day + k) % 7;
    const d = hours.days[i];
    if (d.closed) continue;
    if (k === 0 && minutes >= toMin(d.open)) continue;
    const when = k === 0 ? t.today : k === 1 ? t.tomorrow : t.onDay(i);
    return { open: false, text: t.closedOpens(when, fmtTime(d.open, lang)), today: day };
  }
  return { open: false, text: t.closed, today: day };
}

export function dayLabel(i: number, lang: Lang = "es") {
  const n = dict(lang).days[i];
  return n[0].toUpperCase() + n.slice(1);
}
