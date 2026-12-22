import type { Lang } from "./i18n";

/** Largo mínimo de una contraseña nueva. Las de antes siguen valiendo. */
export const MIN_PASSWORD = 8;

/** Separadores de miles y de decimales de cada idioma. */
const SEPARATORS: Record<Lang, [thousands: string, decimals: string]> = {
  es: [".", ","],
  de: [".", ","],
  it: [".", ","],
  en: [",", "."],
  fr: ["\u00a0", ","],
  ru: ["\u00a0", ","],
};

/** 1000 -> "1.000" (punto como separador de miles, como en la carta); en inglés "1,000", en francés y ruso "1 000". */
export function groupThousands(n: number, lang: Lang = "es"): string {
  const s = String(Math.round(n));
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, SEPARATORS[lang][0]);
}

/** La coma de los decimales, en el idioma elegido. */
export const decimalMark = (lang: Lang = "es") => SEPARATORS[lang][1];

/** Un número ya escrito en español ("2.000", "16,5") con los separadores de otro idioma. */
export function localNumber(text: string, lang: Lang): string {
  const [thousands, decimals] = SEPARATORS[lang];
  return text.replace(/[.,]/g, (c, i: number) => (c === "," ? decimals : /^\d{3}(?!\d)/.test(text.slice(i + 1)) ? thousands : c));
}

export function formatMl(ml: number, lang: Lang = "es"): string {
  return `${groupThousands(ml, lang)} ${lang === "ru" ? "мл" : "ml"}`;
}

/** Devuelve el precio partido: número y moneda, por ejemplo ["1.200", "CUP"]. */
export function priceParts(cents: number, currency: string): [string, string] {
  const whole = Math.floor(cents / 100);
  const rest = cents % 100;
  const number =
    rest === 0
      ? groupThousands(whole)
      : `${groupThousands(whole)},${String(rest).padStart(2, "0")}`;
  return [number, currency.trim()];
}

export function formatPrice(cents: number, currency: string): string {
  const [n, c] = priceParts(cents, currency);
  return c ? `${n} ${c}` : n;
}

/** Los cócteles se guardan con 0 ml: no tienen tamaño de botella. */
export const isCocktail = (b: { volumeMl: number }) => b.volumeMl === 0;

/** Escala de la botella según su contenido: 350 ml bien más baja, 1 L la más alta. */
export function bottleScale(ml: number): number {
  if (ml <= 0) return 0.84;
  // 700 ml ≈ 0,76 · 750 ml ≈ 0,83 · litro ≈ 1,02; las de menos de 750 ml un poco más chicas
  const k = 1.02 * Math.pow(Math.max(ml, 100) / 1000, 0.7) * (ml < 750 ? 0.96 : 1);
  return Math.min(1.12, Math.max(0.5, k));
}

/** Color de botella genérica cuando no hay foto, según el nombre. */
export function toneFor(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h % 5;
}

/** "Selección de Rones" → "rones" (para enlaces dentro de la página). */
export function slug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Fecha de hoy (AAAA-MM-DD) en la zona horaria del local. */
export function todayIn(timeZone: string): string {
  try {
    return new Date().toLocaleDateString("en-CA", { timeZone });
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/** Días que faltan para el último día de una oferta (0 = termina hoy). Negativo = ya venció. */
export function daysLeft(until: string, today: string): number {
  return Math.round((Date.parse(`${until}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

/** 2026-11-30 → 30/11 */
export function shortDate(iso: string, lang: Lang = "es"): string {
  const [, m, d] = iso.split("-");
  // En inglés, con el mes en letras: 05/04 se puede leer al revés
  if (lang === "en") return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(m) - 1]} ${Number(d)}`;
  if (lang === "de") return `${d}.${m}.`;
  return lang === "ru" ? `${d}.${m}` : `${d}/${m}`;
}
