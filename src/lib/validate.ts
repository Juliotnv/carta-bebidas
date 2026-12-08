import { NETWORKS, normalizeSocial } from "./social";
import { CURRENCIES, normalizePhone } from "./money";
import type { SectionKind, BottleInput, Currency, OrderContact, ReviewMode, Settings, SocialNetwork } from "./types";
import { randomUUID } from "node:crypto";

type Result<T> =
  | { ok: true; value: T }
  | { ok: false; errors: Record<string, string> };

const IMAGE_NAME = /^[a-z0-9-]+\.(png|webp|jpg|gif)$/;

function text(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** `kind`: tipo de la sección. Todo lo que no es botella (cócteles, platos, ofertas) no lleva ml. */
export function parseBottle(body: unknown, kind: SectionKind): Result<BottleInput> {
  const cocktail = kind !== "bottle";
  const builder = kind === "pizza" || kind === "burger";
  const noun = kind === "dish" ? "plato" : kind === "build" || builder ? "ingrediente" : kind === "offer" ? "oferta" : "cóctel";
  const b = (body ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const name = text(b.name, 80);
  if (!name) errors.name = cocktail ? `Escribe el nombre del ${noun}.` : "Escribe el nombre de la botella.";

  const category = text(b.category, 40);
  if (!category) errors.category = "Elige la sección donde va.";

  let volumeMl = 0;
  if (!cocktail) {
    volumeMl = Math.round(Number(b.volumeMl));
    if (!Number.isFinite(volumeMl) || volumeMl < 10 || volumeMl > 20000) {
      errors.volumeMl = "Indica los ml de la botella, entre 10 y 20.000.";
    }
  }

  // Precios por moneda (en unidades, p. ej. 4500 o 12.5). Basta con una moneda.
  const prices: Partial<Record<Currency, number>> = {};
  const rawPrices = (b.prices ?? {}) as Record<string, unknown>;
  for (const c of CURRENCIES) {
    const v = rawPrices[c.key];
    if (v === "" || v == null) continue;
    const n = Number(typeof v === "string" ? v.replace(",", ".") : v);
    if (!Number.isFinite(n) || n < 0 || n > 100_000_000) {
      errors[`price-${c.key}`] = `El precio en ${c.key} no es válido.`;
    } else {
      prices[c.key] = Math.round(n * 100);
    }
  }
  if (!errors.price && Object.keys(prices).length === 0 && !Object.keys(errors).some((k) => k.startsWith("price-"))) {
    errors.price = "Pon el precio en al menos una moneda.";
  }

  // Ofertas: precio anterior (tachado) y fecha límite
  const oldPrices: Partial<Record<Currency, number>> = {};
  let until = "";
  if (kind === "offer") {
    const rawOld = (b.oldPrices ?? {}) as Record<string, unknown>;
    for (const c of CURRENCIES) {
      const v = rawOld[c.key];
      if (v === "" || v == null) continue;
      const n = Number(typeof v === "string" ? v.replace(",", ".") : v);
      if (!Number.isFinite(n) || n < 0 || n > 100_000_000) errors[`old-${c.key}`] = `El precio anterior en ${c.key} no es válido.`;
      else oldPrices[c.key] = Math.round(n * 100);
    }
    const u = text(b.until, 10);
    if (u) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(u) && !Number.isNaN(Date.parse(u))) until = u;
      else errors.until = "La fecha no es válida.";
    }
  }

  // Venta por tragos (solo botellas): si está activa, hace falta el precio del trago
  const shots = !cocktail && b.shots === true;
  const shotPrices: Partial<Record<Currency, number>> = {};
  if (shots) {
    const rawShots = (b.shotPrices ?? {}) as Record<string, unknown>;
    for (const c of CURRENCIES) {
      const v = rawShots[c.key];
      if (v === "" || v == null) continue;
      const n = Number(typeof v === "string" ? v.replace(",", ".") : v);
      if (!Number.isFinite(n) || n < 0 || n > 100_000_000) {
        errors[`shot-${c.key}`] = `El precio del trago en ${c.key} no es válido.`;
      } else {
        shotPrices[c.key] = Math.round(n * 100);
      }
    }
    if (Object.keys(shotPrices).length === 0 && !Object.keys(errors).some((k) => k.startsWith("shot-"))) {
      errors.shot = "Pon el precio del trago en al menos una moneda.";
    }
  }

  let image: string | null = null;
  if (typeof b.image === "string" && b.image) {
    if (IMAGE_NAME.test(b.image)) image = b.image;
    else errors.image = "La foto no es válida. Súbela de nuevo.";
  }

  if (Object.keys(errors).length) return { ok: false, errors };

  const ingredients = kind === "cocktail" || kind === "dish"
    ? (typeof b.ingredients === "string" ? b.ingredients : "")
        .split(/\r?\n/)
        .map((line) => line.trim().slice(0, 60))
        .filter(Boolean)
        .slice(0, 20)
        .join("\n")
    : "";

  return {
    ok: true,
    value: {
      name,
      category,
      volumeMl,
      format: kind === "cocktail" || kind === "offer" ? "" : text(b.format, 30),
      prices,
      oldPrices,
      until,
      shots,
      shotPrices: shots ? shotPrices : {},
      image,
      description: text(b.description, 200),
      ingredients,
      glass: kind === "cocktail" ? text(b.glass, 40) : "",
      available: b.available !== false,
      ...(builder && b.role === "base" ? { role: "base" as const } : {}),
    },
  };
}

export function parseSettings(body: unknown): Result<Settings> {
  const b = (body ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const ordersIn = (b.orders ?? {}) as Record<string, unknown>;
  const contacts: OrderContact[] = [];
  (Array.isArray(ordersIn.contacts) ? ordersIn.contacts.slice(0, 12) : []).forEach((item, index) => {
    const row = (item ?? {}) as Record<string, unknown>;
    const name = text(row.name, 40);
    const rawPhone = text(row.phone, 30);
    if (!name && !rawPhone) return; // fila vacía
    const phone = normalizePhone(rawPhone);
    if (!name) errors[`contact-${index}`] = "Escribe el nombre de la persona.";
    else if (!phone) errors[`contact-${index}`] = "El número no es válido. Ponlo con el código del país, por ejemplo 53 5 123 4567.";
    else {
      contacts.push({
        id: typeof row.id === "string" && row.id ? row.id.slice(0, 40) : randomUUID(),
        name,
        phone,
        available: row.available === true,
      });
    }
  });

  let logo: string | null = null;
  if (typeof b.logo === "string" && b.logo) {
    if (IMAGE_NAME.test(b.logo)) logo = b.logo;
    else errors.logo = "El logo no es válido. Súbelo de nuevo.";
  }

  let cover: string | null = null;
  if (typeof b.cover === "string" && b.cover) {
    if (IMAGE_NAME.test(b.cover)) cover = b.cover;
    else errors.cover = "La portada no es válida. Súbela de nuevo.";
  }
  const highlights = (Array.isArray(b.highlights) ? b.highlights : [])
    .map((h) => text(h, 40))
    .filter(Boolean)
    .slice(0, 3);

  const social: Settings["social"] = [];
  const rawSocial = Array.isArray(b.social) ? b.social.slice(0, 12) : [];
  rawSocial.forEach((item, index) => {
    const row = (item ?? {}) as Record<string, unknown>;
    const network = NETWORKS.some((n) => n.key === row.network) ? (row.network as SocialNetwork) : "otro";
    const value = text(row.value ?? row.url, 300);
    if (!value) return; // fila vacía: se ignora
    const url = normalizeSocial(network, value);
    if (!url) {
      errors[`social-${index}`] = "No se entiende este enlace. Revisa que esté completo.";
      return;
    }
    social.push({ id: typeof row.id === "string" && row.id ? row.id.slice(0, 40) : randomUUID(), network, url });
  });

  const hoursIn = (b.hours ?? {}) as Record<string, unknown>;
  const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
  let timezone = text(hoursIn.timezone, 60) || "America/Havana";
  try {
    new Intl.DateTimeFormat("es", { timeZone: timezone });
  } catch {
    timezone = "America/Havana";
  }
  const rawDays = Array.isArray(hoursIn.days) ? hoursIn.days : [];
  const days: Settings["hours"]["days"] = [];
  for (let i = 0; i < 7; i++) {
    const d = (rawDays[i] ?? {}) as Record<string, unknown>;
    const closed = d.closed === true;
    const open = typeof d.open === "string" ? d.open : "";
    const close = typeof d.close === "string" ? d.close : "";
    if (!closed) {
      if (!TIME.test(open) || !TIME.test(close)) errors[`hours-${i}`] = "Pon la hora de apertura y la de cierre.";
      else if (open === close) errors[`hours-${i}`] = "La apertura y el cierre no pueden ser la misma hora.";
    }
    days.push({ closed, open: TIME.test(open) ? open : "12:00", close: TIME.test(close) ? close : "23:00" });
  }

  const cookies = (b.cookies ?? {}) as Record<string, unknown>;
  const mode = (b.reviews as Record<string, unknown> | undefined)?.mode;
  const reviewMode: ReviewMode = mode === "off" || mode === "open" ? mode : "moderated";

  if (Object.keys(errors).length) return { ok: false, errors };

  return {
    ok: true,
    value: {
      businessName: text(b.businessName, 60),
      subtitle: text(b.subtitle, 70),
      orders: { enabled: ordersIn.enabled !== false, contacts },
      logo,
      cover,
      highlights,
      address: text(b.address, 120),
      hours: { enabled: hoursIn.enabled === true, timezone, days },
      social,
      cookies: { enabled: cookies.enabled !== false, text: text(cookies.text, 400) },
      reviews: { mode: reviewMode },
    },
  };
}
