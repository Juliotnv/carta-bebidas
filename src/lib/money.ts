import type { Bottle, Currency } from "./types";
import { decimalMark, groupThousands } from "./format";
import type { Lang } from "./i18n";

export const CURRENCIES: { key: Currency; label: string; symbol: string }[] = [
  { key: "CUP", label: "CUP (pesos cubanos)", symbol: "CUP" },
  { key: "USD", label: "USD (dólares)", symbol: "USD" },
  { key: "EUR", label: "EUR (euros)", symbol: "EUR" },
];

export function isCurrency(x: unknown): x is Currency {
  return x === "CUP" || x === "USD" || x === "EUR";
}

/** Precio con los separadores del idioma: "2.500 CUP" en español, "2,500 CUP" en inglés. La moneda es siempre la que puso el dueño. */
export function formatMoney(cents: number, currency: Currency, lang: Lang = "es"): string {
  const whole = Math.floor(cents / 100);
  const rest = cents % 100;
  const n = groupThousands(whole, lang) + (rest === 0 ? "" : `${decimalMark(lang)}${String(rest).padStart(2, "0")}`);
  return `${n} ${currency}`;
}

/** Precios de una botella en el orden CUP, USD, EUR (solo los que tiene). */
export function priceList(b: Pick<Bottle, "prices">): { currency: Currency; cents: number }[] {
  return CURRENCIES.flatMap((c) => (typeof b.prices[c.key] === "number" ? [{ currency: c.key, cents: b.prices[c.key] as number }] : []));
}

/** Precios del trago (vacío si la botella no se vende por tragos). */
export function shotList(b: Pick<Bottle, "shots" | "shotPrices">): { currency: Currency; cents: number }[] {
  return b.shots ? priceList({ prices: b.shotPrices ?? {} }) : [];
}

/** Monedas en las que TODOS los productos tienen precio. */
export function commonCurrencies(items: Pick<Bottle, "prices">[]): Currency[] {
  if (items.length === 0) return [];
  return CURRENCIES.map((c) => c.key).filter((k) => items.every((b) => typeof b.prices[k] === "number"));
}

/** Número de WhatsApp: solo dígitos; un móvil cubano de 8 dígitos (5xxxxxxx) recibe el 53. */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 8 && d.startsWith("5")) d = `53${d}`;
  return d.length >= 9 && d.length <= 15 ? d : null;
}

/** Precios anteriores de una oferta (tachados). */
export function oldPriceList(b: Pick<Bottle, "oldPrices">): { currency: Currency; cents: number }[] {
  return priceList({ prices: b.oldPrices ?? {} });
}

/** Porcentaje de descuento de una oferta (mira la primera moneda que tenga precio nuevo y anterior). 0 si no se puede calcular. */
export function discountPercent(b: Pick<Bottle, "prices" | "oldPrices">): number {
  for (const c of CURRENCIES) {
    const now = b.prices[c.key];
    const before = b.oldPrices?.[c.key];
    if (typeof now === "number" && typeof before === "number" && before > now && before > 0) {
      return Math.round((1 - now / before) * 100);
    }
  }
  return 0;
}
