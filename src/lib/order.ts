import type { Bottle, Currency } from "./types";
import { formatMl, isCocktail } from "./format";
import { formatMoney, priceList, shotList } from "./money";
import { dict, formatLabel, type Lang } from "./i18n";
import { nameList, productName } from "./i18nCatalog";

/** `key` es el id de la botella; si es por tragos termina en "~t". */
export type CartLine = { key: string; bottle: Bottle; qty: number; shot: boolean; prices: Partial<Record<Currency, number>> };

export const MAX_QTY = 99;

export const SHOT_SUFFIX = "~t";

/** Una picada armada por el cliente se guarda como "plato~id.id.id" (un id por ingrediente, repetido si lleva más de uno). */
export const PLATE_PREFIX = "plato~";
export const MAX_PLATE = 14;
export const isPlateKey = (key: string) => key.startsWith(PLATE_PREFIX);
export const plateKey = (ids: string[]) => `${PLATE_PREFIX}${[...ids].sort().join(".")}`;

/** Los nombres de los ingredientes de una picada armada, "2 × Tostones, Queso…". */
function plateBottle(bottles: Bottle[], key: string): Bottle | null {
  const ids = key.slice(PLATE_PREFIX.length).split(".").filter(Boolean).slice(0, MAX_PLATE);
  if (ids.length === 0) return null;
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  const parts: Bottle[] = [];
  for (const id of counts.keys()) {
    const b = bottles.find((x) => x.id === id);
    if (!b || !b.available) return null;
    parts.push(b);
  }
  const prices: Partial<Record<Currency, number>> = {};
  for (const c of ["CUP", "USD", "EUR"] as const) {
    if (parts.every((p) => typeof p.prices[c] === "number")) {
      prices[c] = parts.reduce((sum, p) => sum + (p.prices[c] ?? 0) * (counts.get(p.id) ?? 0), 0);
    }
  }
  const names = parts.map((p) => ((counts.get(p.id) ?? 1) > 1 ? `${counts.get(p.id)} ${p.name}` : p.name)).join(", ");
  return { ...parts[0], id: key, name: "Picada armada", format: "", prices, oldPrices: undefined, until: undefined, shots: false, image: null, description: names, ingredients: "", glass: "", volumeMl: 0 };
}

/**
 * Pizza u hamburguesa armada: "armado~pizza~idBase~id.id.id".
 * En la hamburguesa el orden de los ids es el de las capas (de abajo arriba); en la pizza da igual.
 */
export const MAKER_PREFIX = "armado~";
/** Tope de ingredientes de una pizza/hamburguesa armada (todos una vez + algunos extras). */
export const MAX_MAKER = 30;
export type MakerKind = "pizza" | "burger";
export const isMakerKey = (key: string) => key.startsWith(MAKER_PREFIX);
export const makerKey = (kind: MakerKind, baseId: string, ids: string[]) =>
  `${MAKER_PREFIX}${kind}~${baseId}~${(kind === "pizza" ? [...ids].sort() : ids).join(".")}`;
export const makerKindOf = (key: string): MakerKind => (key.slice(MAKER_PREFIX.length).startsWith("burger") ? "burger" : "pizza");

function makerBottle(bottles: Bottle[], key: string): Bottle | null {
  const [kind, baseId, list = ""] = key.slice(MAKER_PREFIX.length).split("~");
  if (kind !== "pizza" && kind !== "burger") return null;
  const base = bottles.find((b) => b.id === baseId);
  if (!base || !base.available || base.role !== "base") return null;
  const ids = list.split(".").filter(Boolean).slice(0, MAX_MAKER);
  const parts: Bottle[] = [];
  for (const id of ids) {
    const b = bottles.find((x) => x.id === id);
    if (!b || !b.available || b.category !== base.category) return null;
    parts.push(b);
  }
  const all = [base, ...parts];
  const prices: Partial<Record<Currency, number>> = {};
  for (const c of ["CUP", "USD", "EUR"] as const) {
    if (all.every((p) => typeof p.prices[c] === "number")) prices[c] = all.reduce((s, p) => s + (p.prices[c] ?? 0), 0);
  }
  // "2 Pepperoni, Mozzarella" en la pizza; en la hamburguesa, capa por capa
  let names: string;
  if (kind === "pizza") {
    const counts = new Map<string, number>();
    for (const p of parts) counts.set(p.name, (counts.get(p.name) ?? 0) + 1);
    names = [...counts].map(([n, c]) => (c > 1 ? `${c} ${n}` : n)).join(", ");
  } else {
    names = parts.map((p) => p.name).join(", ");
  }
  const title = kind === "pizza" ? `Pizza ${base.format || base.name}` : base.name;
  return {
    // `format` guarda el tamaño o tipo de la base, para poder nombrarla en otros idiomas
    ...base, id: key, name: title, format: base.format, prices, oldPrices: undefined, until: undefined, shots: false, image: null,
    description: names || (kind === "pizza" ? "solo con la base" : "sin ingredientes extra"), ingredients: "", glass: "", volumeMl: 0, role: undefined,
  };
}

export function lineKey(id: string, shot: boolean): string {
  return shot ? `${id}${SHOT_SUFFIX}` : id;
}

/** Arma la línea del carrito si el producto sigue disponible y con precio; si no, null. */
export function makeLine(bottles: Bottle[], key: string, qty: number): CartLine | null {
  if (isPlateKey(key) || isMakerKey(key)) {
    const plate = isPlateKey(key) ? plateBottle(bottles, key) : makerBottle(bottles, key);
    const list = plate ? priceList(plate) : [];
    if (!plate || list.length === 0) return null;
    return { key, bottle: plate, qty, shot: false, prices: plate.prices };
  }
  const shot = key.endsWith(SHOT_SUFFIX);
  const id = shot ? key.slice(0, -SHOT_SUFFIX.length) : key;
  const bottle = bottles.find((b) => b.id === id);
  if (!bottle || !bottle.available) return null;
  const list = shot ? shotList(bottle) : priceList(bottle);
  if (list.length === 0) return null;
  const prices = Object.fromEntries(list.map((p) => [p.currency, p.cents])) as Partial<Record<Currency, number>>;
  return { key, bottle, qty, shot, prices };
}

/** Nombre de la línea del pedido. El texto que va por WhatsApp siempre se arma en español. */
export function lineLabel(b: Bottle, shot = false, lang: Lang = "es"): string {
  if (lang !== "es") {
    const t = dict(lang);
    const desc = b.description === "solo con la base" ? t.plainPizza : b.description === "sin ingredientes extra" ? t.plainExtras : nameList(b.description, lang);
    const name = productName(b.name, lang);
    if (isPlateKey(b.id)) return `${t.customPlate}: ${desc}`;
    if (isMakerKey(b.id)) return `${t.customMaker(t.makerTitle(makerKindOf(b.id), b.format ? formatLabel(b.format, lang) : name))}: ${desc}`;
    if (isCocktail(b)) return name;
    if (shot) return t.shotOf(name);
    return `${name} (${b.format ? `${formatLabel(b.format, lang)} · ` : ""}${formatMl(b.volumeMl, lang)})`;
  }
  if (isPlateKey(b.id)) return `Picada armada: ${b.description}`;
  if (isMakerKey(b.id)) return `${b.name} armada: ${b.description}`;
  if (isCocktail(b)) return b.name;
  if (shot) return `Trago de ${b.name}`;
  return `${b.name} (${b.format ? `${b.format} · ` : ""}${formatMl(b.volumeMl)})`;
}

export function totalIn(lines: CartLine[], currency: Currency): number {
  return lines.reduce((sum, l) => sum + (l.prices[currency] ?? 0) * l.qty, 0);
}

/** Texto del pedido que se envía por WhatsApp. */
export function buildOrderText(opts: {
  business: string;
  lines: CartLine[];
  currency: Currency | null;
  name: string;
  address: string;
  notes: string;
}): string {
  const rows = opts.lines.map((l) => {
    const price = opts.currency
      ? formatMoney((l.prices[opts.currency] ?? 0) * l.qty, opts.currency)
      : priceList(l).map((p) => formatMoney(p.cents, p.currency)).join(" / ") + " c/u";
    return `• ${l.qty} × ${lineLabel(l.bottle, l.shot)} — ${price}`;
  });
  const out = [`Hola${opts.business ? `, ${opts.business}` : ""}. Quiero hacer este pedido:`, "", ...rows, ""];
  if (opts.currency) out.push(`Total: ${formatMoney(totalIn(opts.lines, opts.currency), opts.currency)}`);
  if (opts.name) out.push(`Nombre: ${opts.name}`);
  out.push(`Dirección: ${opts.address}`);
  if (opts.notes) out.push(`Nota: ${opts.notes}`);
  return out.join("\n");
}

export function whatsappLink(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
