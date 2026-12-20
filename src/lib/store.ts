import fs from "node:fs";
import path from "node:path";
import { randomBytes, randomUUID } from "node:crypto";
import type { Bottle, Currency, Model, PublicData, Section, SectionKind, Settings, Store } from "./types";
import { startOfToday } from "./hours";

/** Tope de reseñas al día, sumando las de la PC y las de la nube: así varias cartas caben en el plan gratis de Cloudflare. */
export const REVIEWS_PER_DAY = 100;
export const reviewsToday = (store: Store) => {
  const start = startOfToday(store.settings.hours.timezone);
  return store.reviews.filter((r) => r.createdAt >= start).length;
};

/**
 * ALMACÉN DE DATOS
 * ================
 * Todo se guarda en un solo archivo (datos-carta/carta.json) y las fotos en
 * datos-carta/imagenes. Para hacer una copia de seguridad basta con copiar
 * esa carpeta a una USB.
 */

export function dataDir(): string {
  const dir = process.env.CARTA_DATA_DIR
    ? path.resolve(process.env.CARTA_DATA_DIR)
    : path.join(process.cwd(), "datos-carta");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

export function imagesDir(): string {
  const dir = path.join(dataDir(), "imagenes");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

const file = () => path.join(dataDir(), "carta.json");

/** Fotos que vienen incluidas: se copian a la carpeta de imágenes. */
const SEED_MODELS: { file: string; name: string; volumeMl: number }[] = [
  { file: "seed-buchanans-deluxe-12.webp", name: "Buchanan's Deluxe 12", volumeMl: 750 },
  { file: "seed-buchanans-master.webp", name: "Buchanan's Master", volumeMl: 1000 },
  { file: "seed-chivas-12-375.webp", name: "Chivas Regal 12 (media)", volumeMl: 375 },
  { file: "seed-chivas-12-750.webp", name: "Chivas Regal 12", volumeMl: 750 },
  { file: "seed-glenlivet-12.webp", name: "The Glenlivet 12 años", volumeMl: 700 },
];

function seedLibrary(): Model[] {
  const from = path.join(process.cwd(), "public", "semillas");
  return SEED_MODELS.map((m) => {
    try {
      const target = path.join(imagesDir(), m.file);
      if (!fs.existsSync(target)) fs.copyFileSync(path.join(from, m.file), target);
    } catch {
      /* si falta la foto, la botella se dibuja genérica */
    }
    return { id: `seed-${m.file.replace(/\.webp$/, "")}`, name: m.name, volumeMl: m.volumeMl, image: m.file };
  });
}

const RUMS: { file: string; name: string; volumeMl: number; usd: number; desc: string }[] = [
  { file: "seed-havana-club-ritual-cubano-v4.webp", name: "Havana Club Ritual Cubano", volumeMl: 700, usd: 600, desc: "Ron cubano premium. Tradición, sabor y autenticidad." },
  { file: "seed-havana-club-anejo-especial-700-v4.webp", name: "Havana Club Añejo Especial", volumeMl: 700, usd: 550, desc: "Ron añejo cubano de sabor suave." },
  { file: "seed-havana-club-especial-1l-v4.webp", name: "Havana Club Especial", volumeMl: 1000, usd: 650, desc: "Ron cubano envejecido en barricas de roble." },
  { file: "seed-havana-club-reserva-700-v4.webp", name: "Havana Club Añejo Reserva", volumeMl: 700, usd: 800, desc: "Tradición, calidad y sabor único." },
  { file: "seed-havana-club-reserva-1l-v4.webp", name: "Havana Club Añejo Reserva", volumeMl: 1000, usd: 1000, desc: "Tradición, calidad y sabor único." },
  { file: "seed-havana-club-7-anos-v4.webp", name: "Havana Club Añejo 7 Años", volumeMl: 700, usd: 1100, desc: "El ron fundacional, añejado 7 años." },
  { file: "seed-santiago-de-cuba-12-v4.webp", name: "Santiago de Cuba Extra Añejo 12 Años", volumeMl: 700, usd: 900, desc: "Ron ligero cubano de 12 años, caña de azúcar y roble." },
  { file: "seed-iconica-gran-anejo-v4.webp", name: "Iconica Havana Club Gran Añejo", volumeMl: 700, usd: 2900, desc: "Ron de gran tradición cubana. Selección de Maestros." },
];

type CatalogItem = {
  file: string;
  name: string;
  section: string;
  volumeMl: number;
  prices: Partial<Record<"CUP" | "USD" | "EUR", number>>;
  desc: string;
};

/** Lote 2: vino, whisky, rones cubanos y tequilas (precios en centavos). */
const BATCH_2: CatalogItem[] = [
  { file: "seed-entre-rios-vino-tinto-v4.webp", name: "Entre Ríos Vino Tinto", section: "Vinos", volumeMl: 750, prices: { CUP: 350000 }, desc: "Vino tinto. Un vino, mil momentos." },
  { file: "seed-johnnie-walker-blue-label-v4.webp", name: "Johnnie Walker Blue Label", section: "Whiskies", volumeMl: 750, prices: { CUP: 25000000 }, desc: "Whisky escocés blended. Una mezcla de nuestras reservas más raras." },
  { file: "seed-guantanamera-silver-dry-v4.webp", name: "La Guantanamera Silver Dry", section: "Rones", volumeMl: 700, prices: { CUP: 300000 }, desc: "Ron del Oriente cubano. 40% alc." },
  { file: "seed-guantanamera-carta-blanca-v4.webp", name: "La Guantanamera Carta Blanca", section: "Rones", volumeMl: 750, prices: { CUP: 320000 }, desc: "Ron del Oriente cubano. 38% alc." },
  { file: "seed-guantanamera-anejo-superior-v4.webp", name: "La Guantanamera Añejo Superior", section: "Rones", volumeMl: 700, prices: { CUP: 400000 }, desc: "Ron de origen cubano. 38% alc." },
  { file: "seed-santa-cruz-del-norte-anejo-v4.webp", name: "Santa Cruz del Norte Ron Añejo", section: "Rones", volumeMl: 700, prices: { CUP: 400000 }, desc: "Ron añejo, denominación de origen protegida. 40% alc." },
  { file: "seed-olmeca-silver-v5.webp", name: "Olmeca Tequila Silver", section: "Tequilas", volumeMl: 700, prices: { USD: 1100 }, desc: "Tequila 100% agave azul. 35% alc." },
  { file: "seed-olmeca-reposado-v4.webp", name: "Olmeca Tequila Reposado", section: "Tequilas", volumeMl: 700, prices: { USD: 1200 }, desc: "Tequila 100% agave azul. 35% alc." },
];

/** Agrega el lote 2 una sola vez: crea las secciones que falten y copia las fotos. */
function addBatch2(store: Store): void {
  const from = path.join(process.cwd(), "public", "semillas");
  for (const r of BATCH_2) {
    let section = store.sections.find((x) => x.name.toLowerCase() === r.section.toLowerCase());
    if (!section) {
      section = { id: randomUUID(), name: r.section, kind: "bottle" };
      store.sections.push(section);
    }
    try {
      const target = path.join(imagesDir(), r.file);
      if (!fs.existsSync(target)) fs.copyFileSync(path.join(from, r.file), target);
    } catch {
      /* sin foto, se dibuja genérica */
    }
    const id = `seed-${r.file.replace(/\.webp$/, "")}`;
    if (!store.library.some((m) => m.id === id)) {
      store.library.push({ id, name: r.name, volumeMl: r.volumeMl, image: r.file });
    }
    store.bottles.push({
      id: randomUUID(),
      name: r.name,
      category: section.name,
      volumeMl: r.volumeMl,
      format: "",
      prices: r.prices,
      image: r.file,
      description: r.desc,
      ingredients: "",
      glass: "",
      available: true,
      demo: false,
    });
  }
  store.batches = [...(store.batches ?? []), "2"];
}

const COVER_FILE = "portada-hcb.webp";

/** Lote 3: portada de fábrica (solo si el local no tiene una propia). */
function addBatch3(store: Store): void {
  if (!store.settings.cover) {
    try {
      const target = path.join(imagesDir(), COVER_FILE);
      if (!fs.existsSync(target)) fs.copyFileSync(path.join(process.cwd(), "public", "semillas", COVER_FILE), target);
      store.settings.cover = COVER_FILE;
    } catch {
      /* sin portada, queda el fondo dorado */
    }
  }
  store.batches = [...(store.batches ?? []), "3"];
}

/** Lote 4: secciones listas para la picadera (platos con foto) y las ofertas. */
function addBatch4(store: Store): void {
  const has = (name: string) => store.sections.some((x) => x.name.toLowerCase() === name.toLowerCase());
  if (!has("Ofertas")) store.sections.unshift({ id: randomUUID(), name: "Ofertas", kind: "offer" });
  if (!has("Picadera")) store.sections.push({ id: randomUUID(), name: "Picadera", kind: "dish" });
  store.batches = [...(store.batches ?? []), "4"];
}

/**
 * Lote 5: cócteles con foto y botellas recortadas de las fotos del dueño (sin precio: se ponen en el panel).
 * Las fotos de los cócteles van por la v4 (lote 20): al leer la carta, las versiones anteriores pasan a esta. */
const BATCH_5_BOTTLES: { file: string; name: string; section: string; volumeMl: number; desc: string }[] = [
  { file: "seed-frangelico-v2.webp", name: "Frangelico", section: "Licores", volumeMl: 700, desc: "Licor de avellana italiano. 20% alc." },
  { file: "seed-disaronno-v2.webp", name: "Disaronno Originale", section: "Licores", volumeMl: 700, desc: "Licor italiano de amaretto. 28% alc." },
  { file: "seed-chambord-v2.webp", name: "Chambord", section: "Licores", volumeMl: 500, desc: "Licor de frambuesa negra. 16,5% alc." },
  { file: "seed-crown-royal-v2.webp", name: "Crown Royal", section: "Whiskies", volumeMl: 750, desc: "Whisky canadiense blended. 40% alc." },
];
const BATCH_5_COCKTAILS: { file: string; name: string; glass: string; ing: string[]; desc: string }[] = [
  { file: "seed-coc-martini-v4.webp", name: "Martini Seco", glass: "Copa martini", ing: ["Ginebra", "Vermut seco", "Aceitunas"], desc: "Clásico, seco y elegante." },
  { file: "seed-coc-clover-club-v4.webp", name: "Clover Club", glass: "Copa coupé", ing: ["Ginebra", "Limón", "Jarabe de frambuesa", "Clara de huevo"], desc: "Suave, frutal y con espuma." },
  { file: "seed-coc-gin-ginger-ale-v2.webp", name: "Gin con Ginger Ale", glass: "Vaso alto", ing: ["Ginebra", "Ginger ale", "Lima", "Hielo"], desc: "Fresco, ligero y cítrico." },
  { file: "seed-coc-gin-tonic-rosado-v4.webp", name: "Gin Tonic Rosado", glass: "Copa balón", ing: ["Ginebra rosada", "Tónica", "Frutos rojos", "Manzana", "Hielo"], desc: "Frutal y burbujeante." },
  { file: "seed-coc-margarita-v4.webp", name: "Margarita", glass: "Copa margarita", ing: ["Tequila", "Triple sec", "Limón", "Sal en el borde", "Hielo"], desc: "El clásico con borde de sal." },
];

function addBatch5(store: Store): void {
  const from = path.join(process.cwd(), "public", "semillas");
  const findSection = (name: string, kind: Section["kind"]): Section => {
    const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    let sec = store.sections.find((x) => norm(x.name) === norm(name));
    if (!sec) {
      sec = { id: randomUUID(), name, kind };
      store.sections.push(sec);
    }
    return sec;
  };
  const copy = (file: string) => {
    try {
      const target = path.join(imagesDir(), file);
      if (!fs.existsSync(target)) fs.copyFileSync(path.join(from, file), target);
    } catch {
      /* sin foto, se dibuja genérica */
    }
  };
  const common = { format: "", prices: {}, available: true, demo: false } as const;
  for (const r of BATCH_5_BOTTLES) {
    const sec = findSection(r.section, "bottle");
    copy(r.file);
    const id = `seed-${r.file.replace(/\.webp$/, "")}`;
    if (!store.library.some((m) => m.id === id)) store.library.push({ id, name: r.name, volumeMl: r.volumeMl, image: r.file });
    store.bottles.push({ ...common, id: randomUUID(), name: r.name, category: sec.name, volumeMl: r.volumeMl, image: r.file, description: r.desc, ingredients: "", glass: "" });
  }
  const cs = findSection("Cocteles", "cocktail");
  for (const r of BATCH_5_COCKTAILS) {
    copy(r.file);
    store.bottles.push({ ...common, id: randomUUID(), name: r.name, category: cs.name, volumeMl: 0, image: r.file, description: r.desc, ingredients: r.ing.join("\n"), glass: r.glass });
  }
  store.batches = [...(store.batches ?? []), "5"];
}

/** Lote 6: sección "Arma tu picada" con ingredientes de ejemplo (precios inventados, se pueden borrar). */
const BATCH_6: { name: string; cup: number; portion: string }[] = [
  { name: "Tostones", cup: 400, portion: "4 unidades" },
  { name: "Yuca frita", cup: 350, portion: "1 porción" },
  { name: "Chicharrones", cup: 600, portion: "1 porción" },
  { name: "Mariquitas", cup: 300, portion: "1 porción" },
  { name: "Queso", cup: 450, portion: "4 lascas" },
  { name: "Jamón", cup: 400, portion: "4 lascas" },
  { name: "Aceitunas", cup: 250, portion: "1 porción" },
  { name: "Croquetas", cup: 500, portion: "4 unidades" },
];

function addBatch6(store: Store): void {
  let sec = store.sections.find((x) => x.name.toLowerCase() === "arma tu picada");
  if (!sec) {
    sec = { id: randomUUID(), name: "Arma tu picada", kind: "build" };
    const i = store.sections.findIndex((x) => x.name.toLowerCase() === "picadera");
    store.sections.splice(i >= 0 ? i + 1 : store.sections.length, 0, sec);
  }
  for (const r of BATCH_6) {
    store.bottles.push({
      id: randomUUID(), name: r.name, category: sec.name, volumeMl: 0, format: r.portion, prices: { CUP: r.cup * 100 },
      image: null, description: "", ingredients: "", glass: "", available: true, demo: true,
    });
  }
  store.batches = [...(store.batches ?? []), "6"];
}

/** Lote 7: "Arma tu pizza" y "Arma tu hamburguesa" con bases e ingredientes de ejemplo (precios inventados). */
const BATCH_7: { section: string; kind: "pizza" | "burger"; items: { name: string; cup: number; base?: string }[] }[] = [
  {
    section: "Arma tu pizza",
    kind: "pizza",
    items: [
      { name: "Pizza pequeña", cup: 1200, base: "Pequeña" },
      { name: "Pizza mediana", cup: 1600, base: "Mediana" },
      { name: "Pizza grande", cup: 2100, base: "Grande" },
      { name: "Mozzarella", cup: 300 },
      { name: "Pepperoni", cup: 450 },
      { name: "Jamón", cup: 350 },
      { name: "Champiñones", cup: 350 },
      { name: "Aceitunas", cup: 250 },
      { name: "Cebolla morada", cup: 150 },
      { name: "Pimiento", cup: 150 },
      { name: "Tomate", cup: 150 },
      { name: "Albahaca", cup: 150 },
      { name: "Bacon", cup: 450 },
      { name: "Piña", cup: 250 },
      { name: "Maíz", cup: 200 },
    ],
  },
  {
    section: "Arma tu hamburguesa",
    kind: "burger",
    items: [
      { name: "Clásica", cup: 1400, base: "Clásica" },
      { name: "De pollo", cup: 1300, base: "De pollo" },
      { name: "Carne extra", cup: 600 },
      { name: "Queso cheddar", cup: 250 },
      { name: "Bacon", cup: 400 },
      { name: "Lechuga", cup: 100 },
      { name: "Tomate", cup: 100 },
      { name: "Cebolla", cup: 100 },
      { name: "Pepinillos", cup: 150 },
      { name: "Huevo frito", cup: 250 },
      { name: "Jamón", cup: 250 },
      { name: "Aguacate", cup: 300 },
      { name: "Salsa de la casa", cup: 100 },
    ],
  },
];

function addBatch7(store: Store): void {
  for (const group of BATCH_7) {
    if (store.sections.some((x) => x.name.toLowerCase() === group.section.toLowerCase())) continue;
    const sec = { id: randomUUID(), name: group.section, kind: group.kind };
    const i = store.sections.findIndex((x) => x.kind === "build");
    store.sections.splice(i >= 0 ? i + 1 : store.sections.length, 0, sec);
    for (const r of group.items) {
      store.bottles.push({
        id: randomUUID(), name: r.name, category: sec.name, volumeMl: 0, format: r.base ?? "", prices: { CUP: r.cup * 100 },
        image: null, description: "", ingredients: "", glass: "", available: true, demo: true,
        ...(r.base ? { role: "base" as const } : {}),
      });
    }
  }
  store.batches = [...(store.batches ?? []), "7"];
}

/**
 * Lote 8: carta completa de bebidas y cócteles, con precios en CUP tomados de una carta de referencia.
 * - Lo que ya existe (mismo nombre o `match`) no se duplica: solo recibe el precio si no tenía precio en CUP
 *   o si era un ejemplo (`demo`), y el precio del trago si se indica.
 * - Todo se puede cambiar o borrar después en el panel.
 */
type B8 = {
  name: string;
  cup?: number; // precio de la botella en CUP (sin centavos)
  shot?: number; // precio del trago en CUP
  ml?: number;
  format?: string;
  desc?: string;
  match?: string[]; // nombres de productos que ya existen y son el mismo
  glass?: string; // solo cócteles
  ing?: string[]; // solo cócteles
};
const BATCH_8: { section: string; kind: SectionKind; items: B8[] }[] = [
  {
    section: "Whiskies",
    kind: "bottle",
    items: [
      { name: "Jameson", cup: 25000, ml: 700, desc: "Whiskey irlandés, triple destilado y suave." },
      { name: "Jameson Black Barrel", cup: 40000, ml: 700, desc: "Whiskey irlandés en barricas doblemente tostadas." },
      { name: "The Glen Silver's", cup: 12000, ml: 1000, desc: "Whisky escocés blended. Botella de litro." },
      { name: "Whisky escocés de la casa", cup: 8000, shot: 600, ml: 1000, desc: "Whisky escocés blended. Botella de litro." },
      { name: "Ballantine's", cup: 20000, shot: 1200, ml: 700, desc: "Whisky escocés blended, suave y equilibrado." },
      { name: "Chivas Regal 12 años", cup: 35000, ml: 750, match: ["Chivas Regal 12"], desc: "Whisky escocés blended de 12 años." },
      { name: "Chivas Regal 12 años (media)", cup: 17000, ml: 375, match: ["Chivas Regal 12 (media)", "Chivas Regal 12"], desc: "Media botella de 375 ml." },
      { name: "Chivas Regal 12 años 4,5 L (balancín)", cup: 250000, ml: 4500, desc: "Botella gigante de 4,5 litros con su balancín." },
      { name: "Chivas Regal 18 años", cup: 80000, ml: 750, desc: "Whisky escocés blended de 18 años." },
      { name: "Chivas Regal 25 años", cup: 250000, ml: 700, desc: "Whisky escocés blended de 25 años." },
      { name: "Jack Daniel's", cup: 40000, ml: 700, desc: "Tennessee whiskey. Old No. 7." },
      { name: "The Glenlivet 12 años", cup: 30000, ml: 700, desc: "Single malt escocés de Speyside." },
      { name: "The Glenlivet 15 años", cup: 60000, ml: 700, desc: "Single malt escocés, terminado en roble francés." },
      { name: "The Glenlivet 18 años", cup: 80000, ml: 700, desc: "Single malt escocés de 18 años." },
      { name: "Johnnie Walker Red Label", cup: 30000, ml: 1000, desc: "Whisky escocés blended. Botella de litro." },
      { name: "Johnnie Walker Black Label", cup: 40000, ml: 750, desc: "Whisky escocés blended de 12 años." },
      { name: "Johnnie Walker Black Label (litro)", cup: 50000, ml: 1000, desc: "Whisky escocés blended de 12 años. Botella de litro." },
      { name: "Grand Old Parr 12 años", cup: 25000, ml: 750, desc: "Whisky escocés blended de 12 años." },
      { name: "Johnnie Walker Gold Label Reserve", cup: 40000, ml: 750, desc: "Whisky escocés blended, cremoso y con miel." },
      { name: "Johnnie Walker Double Black", cup: 60000, ml: 750, desc: "Whisky escocés blended, más ahumado e intenso." },
      { name: "Johnnie Walker 18 años", cup: 80000, ml: 750, desc: "Whisky escocés blended de 18 años." },
      { name: "Johnnie Walker Blue Label", cup: 300000, ml: 750 },
      { name: "Buchanan's 12 años", cup: 70000, ml: 750, match: ["Buchanan's Deluxe 12"], desc: "Whisky escocés de 12 años." },
      { name: "Buchanan's 18 años", cup: 100000, ml: 750, desc: "Whisky escocés de 18 años, Special Reserve." },
      { name: "Buchanan's Master", cup: 80000, ml: 750 },
    ],
  },
  {
    section: "Rones",
    kind: "bottle",
    items: [
      { name: "Havana Club Ritual Cubano", shot: 800 },
      { name: "Havana Club 3 Años", shot: 600, ml: 700, desc: "Ron blanco cubano, ideal para mojitos y daiquiris." },
      { name: "Havana Club Añejo Especial", cup: 8000, shot: 700, ml: 700 },
      { name: "Havana Club Especial", cup: 10000, ml: 1000 },
      { name: "Havana Club Añejo Reserva", cup: 10000, shot: 800, ml: 700 },
      { name: "Havana Club Añejo 7 Años", cup: 20000, ml: 700 },
      { name: "Havana Club Cuban Smoky", cup: 20000, ml: 700, desc: "Ron cubano con notas ahumadas." },
      { name: "Havana Club Cuban Spiced", cup: 10000, ml: 700, desc: "Ron cubano especiado." },
      { name: "Havana Club Selección de Maestros", cup: 40000, ml: 700, desc: "Ron cubano de doble añejamiento." },
      { name: "Havana Club 15 Años", cup: 140000, ml: 700, desc: "Gran reserva cubana de 15 años." },
      { name: "Havana Club Unión", cup: 300000, ml: 700, desc: "Ron cubano de edición especial." },
      { name: "Cubay", cup: 10000, ml: 700, desc: "Ron cubano de Santo Domingo, Villa Clara." },
      { name: "Cubay Extra Viejo", cup: 100000, ml: 700, desc: "Ron cubano extra añejo." },
      { name: "Cubay 1870 Extra Añejo", cup: 120000, ml: 700, desc: "Ron cubano extra añejo de edición especial." },
      { name: "Santiago de Cuba Extra Añejo 12 Años", cup: 15000, ml: 700 },
      { name: "Santiago de Cuba Extra Añejo 20 Años", cup: 100000, ml: 700, desc: "Ron cubano de 20 años." },
      { name: "Santiago de Cuba 500", cup: 3000000, ml: 700, desc: "Edición conmemorativa de los 500 años de Santiago de Cuba." },
      { name: "Santísima Trinidad", cup: 100000, ml: 700, desc: "Ron cubano de 15 años, en caja de madera." },
      { name: "Ron Eminente", cup: 20000, ml: 700, desc: "Ron cubano de la región central de Cuba." },
      { name: "Bacardí", cup: 30000, ml: 1000, desc: "Ron blanco. Botella de litro." },
      { name: "Pacto Navío", cup: 40000, ml: 700, desc: "Ron cubano terminado en barricas de vino Sauternes." },
      { name: "Barceló Imperial", cup: 50000, ml: 700, desc: "Ron dominicano premium." },
    ],
  },
  {
    section: "Vodkas",
    kind: "bottle",
    items: [
      { name: "Vodka Krova", cup: 25000, shot: 1500, ml: 700, desc: "Vodka. Trago de la casa." },
      { name: "Belvedere", cup: 25000, ml: 700, desc: "Vodka polaco de centeno." },
      { name: "Cîroc", cup: 25000, ml: 700, desc: "Vodka francés destilado de uva." },
    ],
  },
  {
    section: "Tequilas",
    kind: "bottle",
    items: [
      { name: "Olmeca Tequila Silver", cup: 20000, shot: 1500 },
      { name: "Olmeca Tequila Reposado", cup: 20000 },
      { name: "Olmeca Altos", cup: 20000, ml: 700, desc: "Tequila 100% agave de los Altos de Jalisco." },
      { name: "José Cuervo", cup: 30000, ml: 750, desc: "Tequila mexicano." },
      { name: "Herradura", cup: 60000, ml: 700, desc: "Tequila 100% agave." },
      { name: "Tres Sombreros", cup: 20000, ml: 700, desc: "Tequila mexicano." },
      { name: "Don Ramón", cup: 80000, ml: 750, desc: "Tequila 100% agave." },
      { name: "Don Ramón Punta de Diamante", cup: 30000, ml: 750, desc: "Tequila en botella tallada como un diamante." },
      { name: "Tequila Rose", cup: 50000, ml: 700, desc: "Crema de fresa con tequila." },
      { name: "Don Julio", cup: 80000, ml: 750, desc: "Tequila 100% agave premium." },
      { name: "Tequila Gila", cup: 30000, ml: 750, desc: "Tequila mexicano." },
      { name: "Patrón Reposado", cup: 100000, ml: 1000, desc: "Tequila 100% agave reposado. Botella de litro." },
      { name: "1800", cup: 40000, ml: 750, desc: "Tequila 100% agave." },
    ],
  },
  {
    section: "Licores",
    kind: "bottle",
    items: [
      { name: "Jägermeister", cup: 20000, shot: 1000, ml: 700, desc: "Licor alemán de 56 hierbas. Trago doble: 2.000 CUP." },
      { name: "Hennessy", cup: 50000, ml: 700, desc: "Coñac francés." },
    ],
  },
  {
    section: "Cremas",
    kind: "bottle",
    items: [{ name: "Ruavieja", cup: 15000, shot: 1000, ml: 700, desc: "Crema de orujo gallega. Trago de 45 ml." }],
  },
  {
    section: "Champagne y espumosos",
    kind: "bottle",
    items: [
      { name: "Moët & Chandon", cup: 60000, ml: 750, desc: "Champagne francés Brut Impérial." },
      { name: "Freixenet", cup: 6000, ml: 750, desc: "Cava español." },
    ],
  },
  {
    section: "Vinos",
    kind: "bottle",
    items: [
      { name: "Vino de la casa", cup: 10000, shot: 2500, ml: 750, desc: "Vino tinto. También por copa: 2.500 CUP." },
      { name: "Vino reserva de la casa", cup: 12000, ml: 750, desc: "Vino tinto de reserva." },
    ],
  },
  {
    section: "Cervezas",
    kind: "bottle",
    items: [
      { name: "Cerveza Cristal", cup: 1500, ml: 355, format: "Lata", desc: "Cerveza cubana clara." },
      { name: "Cerveza importada", cup: 1200, ml: 355, format: "Lata", desc: "Pregunta por las marcas del día." },
    ],
  },
  {
    section: "Refrescos y agua",
    kind: "bottle",
    items: [
      { name: "Refresco de cola", cup: 1000, ml: 355, format: "Lata" },
      { name: "Refresco de limón", cup: 1000, ml: 355, format: "Lata" },
      { name: "Energizante", cup: 1000, ml: 250, format: "Lata" },
      { name: "Agua", cup: 500, ml: 1500, format: "1,5 L" },
      { name: "Agua con gas", cup: 400, ml: 500 },
    ],
  },
  {
    section: "Cocteles",
    kind: "cocktail",
    items: [
      { name: "Mojito", cup: 2000 },
      { name: "Cuba Libre", cup: 1500 },
      { name: "Margarita", cup: 2000, match: ["Margarita clásica"] },
      { name: "Margarita Original", cup: 1800, glass: "Copa margarita", ing: ["Tequila", "Licor de naranja", "Limón", "Sal en el borde"], desc: "La receta original, corta y cítrica." },
      { name: "Daiquirí", cup: 1800, glass: "Copa coupé", ing: ["Ron blanco", "Limón", "Azúcar", "Hielo frappé"], desc: "El clásico cubano de El Floridita." },
      { name: "Mary Pickford", cup: 2000, glass: "Copa coupé", ing: ["Ron blanco", "Jugo de piña", "Granadina", "Marrasquino"], desc: "Clásico cubano de los años 20." },
      { name: "Cubanito", cup: 1600, glass: "Vaso alto", ing: ["Ron blanco", "Jugo de tomate", "Limón", "Salsa inglesa", "Sal", "Hielo"], desc: "El Bloody Mary cubano, con ron." },
      { name: "Cubata", cup: 1500, glass: "Vaso alto", ing: ["Ron", "Cola", "Hielo"], desc: "Ron con cola, directo y sin vueltas." },
      { name: "Ron Collins", cup: 1500, glass: "Vaso alto", ing: ["Ron blanco", "Limón", "Azúcar", "Soda", "Hielo"], desc: "Ligero, cítrico y con burbujas." },
      { name: "Piña Colada", cup: 2500, glass: "Copa hurricane", ing: ["Ron blanco", "Crema de coco", "Jugo de piña", "Hielo"], desc: "Cremosa y tropical." },
      { name: "Gin Tonic", cup: 2000, glass: "Copa balón", ing: ["Ginebra", "Tónica", "Limón", "Hielo"], desc: "Fresco y aromático." },
      { name: "Whisky Sour", cup: 1500, glass: "Vaso corto", ing: ["Whisky", "Limón", "Azúcar", "Clara de huevo", "Hielo"], desc: "Ácido, suave y con espuma." },
      { name: "Amaretto Sour", cup: 1800, format: "45 ml", glass: "Vaso corto", ing: ["Amaretto", "Limón", "Azúcar", "Clara de huevo", "Hielo"], desc: "Dulce de almendra con un toque ácido." },
      { name: "Tequila Sunrise", cup: 2500, glass: "Vaso alto", ing: ["Tequila", "Jugo de naranja", "Granadina", "Hielo"], desc: "Un amanecer en el vaso." },
      { name: "Sex on the Beach", cup: 1600, glass: "Vaso alto", ing: ["Vodka", "Licor de melocotón", "Jugo de naranja", "Jugo de arándano", "Hielo"], desc: "Frutal y dulce." },
      { name: "Screwdriver", cup: 2200, glass: "Vaso alto", ing: ["Vodka", "Jugo de naranja", "Hielo"], desc: "Vodka con naranja: el Destornillador." },
      { name: "Bloody Mary", cup: 2500, glass: "Vaso alto", ing: ["Vodka", "Jugo de tomate", "Limón", "Salsa inglesa", "Salsa picante", "Sal y pimienta"], desc: "Picante y salado." },
      { name: "Caipirinha", cup: 2000, glass: "Vaso corto", ing: ["Cachaça", "Lima", "Azúcar", "Hielo picado"], desc: "El clásico de Brasil." },
      { name: "Caipiroska", cup: 2500, glass: "Vaso corto", ing: ["Vodka", "Lima", "Azúcar", "Hielo picado"], desc: "La caipirinha con vodka." },
      { name: "Long Island Iced Tea", cup: 2500, glass: "Vaso alto", ing: ["Vodka", "Ron blanco", "Ginebra", "Tequila", "Triple sec", "Limón", "Cola", "Hielo"], desc: "Cinco destilados. Fuerte." },
      { name: "Laguna Azul", cup: 2000, glass: "Vaso alto", ing: ["Vodka", "Curaçao azul", "Refresco de limón", "Hielo"], desc: "Azul, cítrico y refrescante." },
      { name: "Orgasmo", cup: 2500, glass: "Vaso corto", ing: ["Amaretto", "Licor de café", "Crema irlandesa", "Hielo"], desc: "Cremoso y dulce." },
      { name: "Pezón Resbaladizo", cup: 2000, glass: "Vaso de chupito", ing: ["Sambuca", "Crema irlandesa"], desc: "Chupito en dos capas." },
      { name: "Michelada Cristal", cup: 2500, glass: "Jarra escarchada", ing: ["Cerveza Cristal", "Limón", "Salsa inglesa", "Salsa picante", "Sal en el borde", "Hielo"], desc: "Cerveza preparada, picante y salada." },
      { name: "Michelada Lander", cup: 2200, glass: "Jarra escarchada", ing: ["Cerveza Lander", "Limón", "Salsa inglesa", "Salsa picante", "Sal en el borde", "Hielo"], desc: "Cerveza preparada, picante y salada." },
      { name: "Chelada Cristal", cup: 2000, glass: "Jarra escarchada", ing: ["Cerveza Cristal", "Limón", "Sal en el borde", "Hielo"], desc: "Cerveza con limón y sal." },
      { name: "Chelada Lander", cup: 1800, glass: "Jarra escarchada", ing: ["Cerveza Lander", "Limón", "Sal en el borde", "Hielo"], desc: "Cerveza con limón y sal." },
      { name: "Tinto de Verano", cup: 2500, glass: "Vaso alto", ing: ["Vino tinto", "Refresco de limón", "Hielo", "Rodaja de limón"], desc: "Vino tinto fresquito." },
      { name: "Sangría", cup: 2500, glass: "Copa de vino", ing: ["Vino tinto", "Frutas", "Licor de naranja", "Azúcar", "Soda", "Hielo"], desc: "Vino con frutas, para compartir." },
      { name: "Limonada natural", cup: 1500, glass: "Vaso alto", ing: ["Limón", "Azúcar", "Agua", "Hierbabuena", "Hielo"], desc: "Sin alcohol." },
      { name: "Jugo de tomate", cup: 1000, glass: "Vaso alto", ing: ["Tomate", "Sal", "Limón"], desc: "Sin alcohol." },
    ],
  },
  {
    section: "Cigarros",
    kind: "dish",
    items: [
      { name: "Vaper grande", cup: 12000, format: "25.000 caladas", desc: "Cigarro electrónico desechable." },
      { name: "Englishman", cup: 1500, desc: "Cigarrillos." },
    ],
  },
];

function addBatch8(store: Store): void {
  const norm = (t: string) =>
    t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  for (const group of BATCH_8) {
    let sec = store.sections.find((x) => norm(x.name) === norm(group.section));
    if (!sec) {
      sec = { id: randomUUID(), name: group.section, kind: group.kind };
      store.sections.push(sec);
    }
    for (const r of group.items) {
      const names = [r.name, ...(r.match ?? [])].map(norm);
      // Si hay varios con el mismo nombre (p. ej. la botella y la media), se elige el del mismo tamaño
      const same = store.bottles.filter((b) => b.category === sec.name && names.includes(norm(b.name)));
      const found = same.find((b) => r.ml !== undefined && b.volumeMl === r.ml) ?? same[0];
      const shotPrices = r.shot ? { CUP: r.shot * 100 } : undefined;
      if (found) {
        // Ya existe: solo se completa el precio, sin pisar lo que el dueño ya puso
        if (r.cup && (found.demo || found.prices.CUP === undefined)) {
          found.prices = found.demo ? { CUP: r.cup * 100 } : { ...found.prices, CUP: r.cup * 100 };
        }
        if (shotPrices && !found.shots) {
          found.shots = true;
          found.shotPrices = { ...(found.shotPrices ?? {}), ...shotPrices };
        }
        found.demo = false;
        continue;
      }
      const cocktail = group.kind === "cocktail";
      store.bottles.push({
        id: randomUUID(),
        name: r.name,
        category: sec.name,
        volumeMl: cocktail || group.kind === "dish" ? 0 : (r.ml ?? 700),
        format: r.format ?? "",
        prices: r.cup ? { CUP: r.cup * 100 } : {},
        ...(shotPrices ? { shots: true, shotPrices } : {}),
        image: null,
        description: r.desc ?? "",
        ingredients: (r.ing ?? []).join("\n"),
        glass: r.glass ?? "",
        available: true,
        demo: false,
      });
    }
  }
  store.batches = [...(store.batches ?? []), "8"];
}

/** Lote 9: fotos reales recortadas para los cócteles (solo a los que no tienen foto). Fuentes en CREDITOS-FOTOS.md. */
const BATCH_9_PHOTOS: { file: string; names: string[] }[] = [
  { file: "seed-coc-mojito-v1.webp", names: ["Mojito"] },
  { file: "seed-coc-cuba-libre-v1.webp", names: ["Cuba Libre", "Cubata"] },
  { file: "seed-coc-gin-tonic-v1.webp", names: ["Gin Tonic"] },
  { file: "seed-coc-pina-colada-v1.webp", names: ["Piña Colada"] },
  { file: "seed-coc-screwdriver-v1.webp", names: ["Screwdriver"] },
  { file: "seed-coc-ron-collins-v1.webp", names: ["Ron Collins"] },
  { file: "seed-coc-long-island-v1.webp", names: ["Long Island Iced Tea"] },
  { file: "seed-coc-margarita-original-v1.webp", names: ["Margarita Original"] },
  { file: "seed-coc-sangria-v1.webp", names: ["Sangría"] },
  { file: "seed-coc-caipirinha-v1.webp", names: ["Caipirinha"] },
  { file: "seed-coc-daiquiri-v1.webp", names: ["Daiquirí"] },
  { file: "seed-coc-limonada-v1.webp", names: ["Limonada natural"] },
  { file: "seed-coc-jugo-tomate-v1.webp", names: ["Jugo de tomate"] },
  { file: "seed-coc-tequila-sunrise-v1.webp", names: ["Tequila Sunrise"] },
  { file: "seed-coc-michelada-cristal-v1.webp", names: ["Michelada Cristal"] },
  { file: "seed-coc-michelada-lander-v1.webp", names: ["Michelada Lander"] },
  { file: "seed-coc-chelada-v1.webp", names: ["Chelada Cristal", "Chelada Lander"] },
  { file: "seed-coc-tinto-verano-v1.webp", names: ["Tinto de Verano"] },
  { file: "seed-coc-caipiroska-v1.webp", names: ["Caipiroska"] },
  { file: "seed-coc-amaretto-sour-v1.webp", names: ["Amaretto Sour"] },
  { file: "seed-coc-whisky-sour-v1.webp", names: ["Whisky Sour"] },
  { file: "seed-coc-orgasmo-v1.webp", names: ["Orgasmo"] },
  { file: "seed-coc-laguna-azul-v1.webp", names: ["Laguna Azul"] },
  { file: "seed-coc-sex-on-the-beach-v1.webp", names: ["Sex on the Beach"] },
  { file: "seed-coc-pezon-resbaladizo-v1.webp", names: ["Pezón Resbaladizo"] },
  { file: "seed-coc-bloody-mary-v1.webp", names: ["Bloody Mary"] },
  { file: "seed-coc-cubanito-v1.webp", names: ["Cubanito"] },
  { file: "seed-coc-mary-pickford-v1.webp", names: ["Mary Pickford"] },
];

function addBatch9(store: Store): void {
  const norm = (t: string) =>
    t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const from = path.join(process.cwd(), "public", "semillas");
  const cocktailSections = new Set(store.sections.filter((x) => x.kind === "cocktail").map((x) => x.name));
  for (const r of BATCH_9_PHOTOS) {
    const names = r.names.map(norm);
    const targets = store.bottles.filter((b) => cocktailSections.has(b.category) && !b.image && names.includes(norm(b.name)));
    if (targets.length === 0) continue;
    try {
      const target = path.join(imagesDir(), r.file);
      if (!fs.existsSync(target)) fs.copyFileSync(path.join(from, r.file), target);
    } catch {
      continue; // sin la foto, el cóctel se sigue dibujando
    }
    for (const b of targets) b.image = r.file;
  }
  store.batches = [...(store.batches ?? []), "9"];
}

/** Lote 10: fotos reales recortadas para las botellas (solo a las que no tienen foto). Fuentes en CREDITOS-FOTOS.md. */
const BATCH_10_PHOTOS: BottlePhoto[] = [
  { file: "seed-jameson-v1.webp", ml: 700, names: ["Jameson"] },
  { file: "seed-jameson-black-barrel-v1.webp", ml: 700, names: ["Jameson Black Barrel"] },
  { file: "seed-ballantines-v1.webp", ml: 700, names: ["Ballantine's"] },
  { file: "seed-chivas-12-45l-v1.webp", ml: 4500, names: ["Chivas Regal 12 años 4,5 L (balancín)"] },
  { file: "seed-jack-daniels-v1.webp", ml: 700, names: ["Jack Daniel's"] },
  { file: "seed-glenlivet-15-v1.webp", ml: 700, names: ["The Glenlivet 15 años"] },
  { file: "seed-jw-red-v1.webp", ml: 700, names: ["Johnnie Walker Red Label"] },
  { file: "seed-jw-black-v1.webp", ml: 750, names: ["Johnnie Walker Black Label", "Johnnie Walker Black Label (litro)"] },
  { file: "seed-jw-gold-v1.webp", ml: 750, names: ["Johnnie Walker Gold Label Reserve"] },
  { file: "seed-jw-double-black-v1.webp", ml: 750, names: ["Johnnie Walker Double Black"] },
  { file: "seed-jw-18-v1.webp", ml: 750, names: ["Johnnie Walker 18 años"] },
  { file: "seed-old-parr-v1.webp", ml: 750, names: ["Grand Old Parr 12 años"] },
  { file: "seed-bacardi-v1.webp", ml: 700, names: ["Bacardí"] },
  { file: "seed-belvedere-v1.webp", ml: 700, names: ["Belvedere"] },
  { file: "seed-olmeca-altos-v1.webp", ml: 700, names: ["Olmeca Altos"] },
  { file: "seed-jose-cuervo-v1.webp", ml: 700, names: ["José Cuervo"] },
  { file: "seed-herradura-v1.webp", ml: 700, names: ["Herradura"] },
  { file: "seed-tequila-rose-v1.webp", ml: 700, names: ["Tequila Rose"] },
  { file: "seed-don-julio-v1.webp", ml: 700, names: ["Don Julio"] },
  { file: "seed-patron-reposado-v1.webp", ml: 700, names: ["Patrón Reposado"] },
  { file: "seed-1800-v1.webp", ml: 700, names: ["1800"] },
  { file: "seed-jagermeister-v1.webp", ml: 700, names: ["Jägermeister"] },
  { file: "seed-hennessy-v1.webp", ml: 700, names: ["Hennessy"] },
  { file: "seed-ruavieja-v1.webp", ml: 700, names: ["Ruavieja"] },
  { file: "seed-moet-v1.webp", ml: 750, names: ["Moët & Chandon"] },
  { file: "seed-freixenet-v1.webp", ml: 750, names: ["Freixenet"] },
];

/** Lote 11: dos fotos más de botellas, de una segunda búsqueda. Fuentes en CREDITOS-FOTOS.md. */
const BATCH_11_PHOTOS: BottlePhoto[] = [
  { file: "seed-glenlivet-18-v1.webp", ml: 700, names: ["The Glenlivet 18 años"] },
  { file: "seed-don-ramon-v1.webp", ml: 750, names: ["Don Ramón"] },
];

/**
 * Lote 12: fotos de whisky con su caja, que mandó el dueño. Van a las botellas sin foto y
 * reemplazan la foto de fábrica anterior (replaces), pero nunca una foto subida por el dueño.
 */
const BATCH_12_PHOTOS: BottlePhoto[] = [
  { file: "seed-glen-silvers-caja-v1.webp", ml: 1000, names: ["The Glen Silver's"] },
  { file: "seed-chivas-18-caja-v1.webp", ml: 750, names: ["Chivas Regal 18 años"] },
  { file: "seed-chivas-25-caja-v1.webp", ml: 700, names: ["Chivas Regal 25 años"] },
  { file: "seed-jw-red-caja-v1.webp", ml: 1000, names: ["Johnnie Walker Red Label"], replaces: ["seed-jw-red-v1.webp"] },
  { file: "seed-old-parr-caja-v1.webp", ml: 750, names: ["Grand Old Parr 12 años"], replaces: ["seed-old-parr-v1.webp"] },
  { file: "seed-jw-18-caja-v1.webp", ml: 750, names: ["Johnnie Walker 18 años"], replaces: ["seed-jw-18-v1.webp"] },
  { file: "seed-jw-double-black-caja-v1.webp", ml: 750, names: ["Johnnie Walker Double Black"], replaces: ["seed-jw-double-black-v1.webp"] },
  { file: "seed-buchanans-18-caja-v1.webp", ml: 750, names: ["Buchanan's 18 años"] },
];

/** Lote 12 completo: las fotos con caja y el «Whisky escocés de la casa» fuera de la carta (se puede volver a activar). */
function addBatch12(store: Store): void {
  addBottlePhotos(store, BATCH_12_PHOTOS, "12");
  for (const b of store.bottles) {
    if (b.name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim() === "whisky escoces de la casa") b.available = false;
  }
}

/** Lote 13: más fotos con caja del dueño (Black Label también para la de litro) y los whiskies ordenados. */
const BATCH_13_PHOTOS: BottlePhoto[] = [
  {
    file: "seed-jw-black-caja-v1.webp",
    ml: 750,
    names: ["Johnnie Walker Black Label", "Johnnie Walker Black Label (litro)"],
    replaces: ["seed-jw-black-v1.webp"],
  },
  {
    file: "seed-chivas-12-45l-caja-v1.webp",
    ml: 4500,
    names: ["Chivas Regal 12 años 4,5 L (balancín)"],
    replaces: ["seed-chivas-12-45l-v1.webp"],
  },
  { file: "seed-crown-royal-caja-v1.webp", ml: 750, names: ["Crown Royal"], replaces: ["seed-crown-royal-v2.webp"] },
  { file: "seed-jameson-caja-v1.webp", ml: 700, names: ["Jameson"], replaces: ["seed-jameson-v1.webp"] },
];

/** Lote 14: el resto de los whiskies con su caja. El Chivas 12 va en la de 375 ml y la de 750 ml, no en la de 4,5 L. */
const BATCH_14_PHOTOS: BottlePhoto[] = [
  { file: "seed-ballantines-caja-v1.webp", ml: 700, names: ["Ballantine's"], replaces: ["seed-ballantines-v1.webp"] },
  { file: "seed-buchanans-master-caja-v1.webp", ml: 1000, names: ["Buchanan's Master"], replaces: ["seed-buchanans-master.webp"] },
  {
    file: "seed-chivas-12-caja-v1.webp",
    ml: 750,
    names: ["Chivas Regal 12", "Chivas Regal 12 años"],
    replaces: ["seed-chivas-12-375.webp", "seed-chivas-12-750.webp"],
  },
  {
    file: "seed-jw-blue-caja-v1.webp",
    ml: 750,
    names: ["Johnnie Walker Blue Label"],
    replaces: ["seed-johnnie-walker-blue-label-v4.webp"],
  },
  { file: "seed-jw-gold-caja-v1.webp", ml: 750, names: ["Johnnie Walker Gold Label Reserve"], replaces: ["seed-jw-gold-v1.webp"] },
  { file: "seed-glenlivet-12-caja-v1.webp", ml: 700, names: ["The Glenlivet 12 años"], replaces: ["seed-glenlivet-12.webp"] },
  { file: "seed-glenlivet-15-caja-v1.webp", ml: 700, names: ["The Glenlivet 15 años"], replaces: ["seed-glenlivet-15-v1.webp"] },
  { file: "seed-glenlivet-18-caja-v1.webp", ml: 700, names: ["The Glenlivet 18 años"], replaces: ["seed-glenlivet-18-v1.webp"] },
  {
    file: "seed-jameson-black-barrel-caja-v1.webp",
    ml: 700,
    names: ["Jameson Black Barrel"],
    replaces: ["seed-jameson-black-barrel-v1.webp"],
  },
  { file: "seed-jack-daniels-caja-v1.webp", ml: 700, names: ["Jack Daniel's"], replaces: ["seed-jack-daniels-v1.webp"] },
];

/** Lote 15: Buchanan's Deluxe 12 con su caja (la esquina que tapaba un botón de la captura se rehízo con el otro lado de la botella). */
const BATCH_15_PHOTOS: BottlePhoto[] = [
  {
    file: "seed-buchanans-deluxe-12-caja-v1.webp",
    ml: 750,
    names: ["Buchanan's Deluxe 12", "Buchanan's Deluxe 12 años", "Buchanan's Deluxe"],
    replaces: ["seed-buchanans-deluxe-12.webp"],
  },
];

/** Lote 16: fotos de los rones que mandó el dueño (los que no tenían foto). Algunos van con su caja o estuche. */
const BATCH_16_PHOTOS: BottlePhoto[] = [
  { file: "seed-havana-club-3-anos-v1.webp", ml: 700, names: ["Havana Club 3 Años", "Havana Club Añejo 3 Años"] },
  { file: "seed-havana-club-cuban-smoky-v1.webp", ml: 700, names: ["Havana Club Cuban Smoky"] },
  { file: "seed-havana-club-cuban-spiced-v1.webp", ml: 700, names: ["Havana Club Cuban Spiced"] },
  { file: "seed-havana-club-seleccion-maestros-v1.webp", ml: 700, names: ["Havana Club Selección de Maestros"] },
  { file: "seed-havana-club-15-anos-v1.webp", ml: 700, names: ["Havana Club 15 Años", "Havana Club Gran Reserva 15 Años"] },
  { file: "seed-havana-club-union-caja-v1.webp", ml: 700, names: ["Havana Club Unión"] },
  { file: "seed-cubay-v1.webp", ml: 700, names: ["Cubay", "Ron Cubay", "Cubay Añejo Suave"] },
  { file: "seed-cubay-extra-viejo-caja-v1.webp", ml: 700, names: ["Cubay Extra Viejo"] },
  { file: "seed-cubay-1870-caja-v1.webp", ml: 700, names: ["Cubay 1870 Extra Añejo", "Cubay 1870"] },
  {
    file: "seed-santiago-de-cuba-20-v1.webp",
    ml: 700,
    names: ["Santiago de Cuba Extra Añejo 20 Años", "Santiago de Cuba 20 Años"],
  },
  { file: "seed-santiago-de-cuba-500-caja-v1.webp", ml: 700, names: ["Santiago de Cuba 500"] },
  { file: "seed-santisima-trinidad-caja-v1.webp", ml: 700, names: ["Santísima Trinidad", "Santísima Trinidad 15 Años"] },
  { file: "seed-eminente-v1.webp", ml: 700, names: ["Ron Eminente", "Eminente"] },
  { file: "seed-pacto-navio-v1.webp", ml: 700, names: ["Pacto Navío"] },
  { file: "seed-barcelo-imperial-v1.webp", ml: 700, names: ["Barceló Imperial"] },
];

/** Lote 17: fotos nuevas (mejores) para los rones de fábrica que ya tenían foto. La Reserva sirve para la de 700 ml y la de litro. */
const BATCH_17_PHOTOS: BottlePhoto[] = [
  {
    file: "seed-havana-club-ritual-cubano-v5.webp",
    ml: 700,
    names: ["Havana Club Ritual Cubano"],
    replaces: ["seed-havana-club-ritual-cubano-v4.webp"],
  },
  {
    file: "seed-havana-club-anejo-especial-v5.webp",
    ml: 700,
    names: ["Havana Club Añejo Especial"],
    replaces: ["seed-havana-club-anejo-especial-700-v4.webp"],
  },
  {
    file: "seed-havana-club-especial-1l-v5.webp",
    ml: 1000,
    names: ["Havana Club Especial"],
    replaces: ["seed-havana-club-especial-1l-v4.webp"],
  },
  {
    file: "seed-havana-club-reserva-v5.webp",
    ml: 700,
    names: ["Havana Club Añejo Reserva", "Havana Club Reserva"],
    replaces: ["seed-havana-club-reserva-700-v4.webp", "seed-havana-club-reserva-1l-v4.webp"],
  },
  {
    file: "seed-havana-club-7-anos-v5.webp",
    ml: 700,
    names: ["Havana Club Añejo 7 Años", "Havana Club 7 Años"],
    replaces: ["seed-havana-club-7-anos-v4.webp"],
  },
  {
    file: "seed-santiago-de-cuba-12-v5.webp",
    ml: 700,
    names: ["Santiago de Cuba Extra Añejo 12 Años", "Santiago de Cuba 12 Años"],
    replaces: ["seed-santiago-de-cuba-12-v4.webp"],
  },
  {
    file: "seed-iconica-gran-anejo-v5.webp",
    ml: 700,
    names: ["Iconica Havana Club Gran Añejo", "Icónica Havana Club Gran Añejo"],
    replaces: ["seed-iconica-gran-anejo-v4.webp"],
  },
];

/**
 * Lote 18: botellas nuevas, cada una con su foto, en whiskies, rones, vodkas, ginebras, brandy y coñac,
 * vinos y refrescos. Entran sin precio (el dueño lo pone en el panel; sin precio se muestran sin botón de pedir).
 * - «Refrescos y agua» pasa a llamarse «Refrescos, aguas y energizantes».
 * - Se crea «Brandy y coñac» (después de Licores) y el Hennessy de Licores se pasa ahí.
 * - Lo que ya existe con el mismo nombre en su sección no se duplica: solo recibe la foto si no tenía.
 * - Los whiskies nuevos entran en su lugar según el tipo y el nombre, sin reordenar los demás.
 */
type B18 = { file: string; name: string; ml?: number; format?: string; desc: string };
const DRINKS_OLD = "Refrescos y agua";
const DRINKS_NEW = "Refrescos, aguas y energizantes";
const BRANDY = "Brandy y coñac";
const BATCH_18: { section: string; aliases?: string[]; after?: string[]; items: B18[] }[] = [
  {
    section: "Whiskies",
    items: [
      { file: "seed-jack-daniels-single-barrel-caja-v1.webp", name: "Jack Daniel's Single Barrel Select", desc: "Tennessee whiskey de un solo barril." },
      { file: "seed-dalmore-18-v1.webp", name: "The Dalmore 18 años", desc: "Single malt escocés de las Highlands, 18 años." },
      { file: "seed-something-special-v1.webp", name: "Something Special", desc: "Whisky escocés blended." },
      { file: "seed-william-lawsons-v1.webp", name: "William Lawson's", desc: "Whisky escocés blended." },
      { file: "seed-royal-salute-21-v1.webp", name: "Royal Salute 21 años", desc: "Whisky escocés blended de 21 años, en botella de porcelana." },
      { file: "seed-jw-xr-21-v1.webp", name: "Johnnie Walker XR 21 años", ml: 750, desc: "Whisky escocés blended de 21 años." },
      { file: "seed-glenfiddich-18-ancient-reserve-v1.webp", name: "Glenfiddich 18 años Ancient Reserve", desc: "Single malt escocés de Speyside, 18 años." },
      { file: "seed-glenfiddich-project-xx-caja-v1.webp", name: "Glenfiddich Project XX", desc: "Single malt escocés elegido por veinte maestros." },
      { file: "seed-jack-daniels-master-distiller-v1.webp", name: "Jack Daniel's Master Distiller", desc: "Tennessee whiskey, edición Master Distiller." },
      { file: "seed-black-and-white-v1.webp", name: "Black & White", desc: "Whisky escocés blended." },
      { file: "seed-grants-caja-v1.webp", name: "Grant's", desc: "Whisky escocés blended." },
      { file: "seed-macallan-rare-cask-v1.webp", name: "The Macallan Rare Cask", desc: "Single malt escocés de Speyside." },
      { file: "seed-jb-rare-caja-v1.webp", name: "J&B Rare", desc: "Whisky escocés blended." },
      { file: "seed-passport-scotch-v1.webp", name: "Passport Scotch", desc: "Whisky escocés blended." },
      { file: "seed-blenders-pride-v1.webp", name: "Blenders Pride", ml: 750, desc: "Whisky blended con maltas escocesas." },
      { file: "seed-mortlach-47-v1.webp", name: "Mortlach 47 años", desc: "Single malt escocés de Speyside, 47 años." },
      { file: "seed-dewars-15-caja-v1.webp", name: "Dewar's 15 años", desc: "Whisky escocés blended de 15 años." },
      { file: "seed-glenrothes-18-v1.webp", name: "The Glenrothes 18 años", desc: "Single malt escocés de Speyside, 18 años." },
      { file: "seed-jw-black-45l-caja-v1.webp", name: "Johnnie Walker Black Label 4,5 L (balancín)", ml: 4500, desc: "Whisky escocés blended de 12 años. Botella gigante de 4,5 litros con su balancín." },
      { file: "seed-label-5-v1.webp", name: "Label 5", desc: "Whisky escocés blended." },
      { file: "seed-ballantines-21-v1.webp", name: "Ballantine's 21 años", desc: "Whisky escocés blended de 21 años, en botella de cerámica." },
      { file: "seed-windsor-17-v1.webp", name: "Windsor 17 años", desc: "Whisky escocés blended de 17 años." },
      { file: "seed-jim-beam-v1.webp", name: "Jim Beam", desc: "Bourbon de Kentucky." },
      { file: "seed-gentleman-jack-v1.webp", name: "Gentleman Jack", desc: "Tennessee whiskey filtrado dos veces en carbón de arce." },
    ],
  },
  {
    section: "Rones",
    items: [
      { file: "seed-neisson-1993-v1.webp", name: "Neisson 1993 Hors d'Âge", desc: "Ron agrícola de Martinica, añada 1993." },
      { file: "seed-bombo-rum-v1.webp", name: "Bombo 40 Rum", desc: "Ron con caramelo y coco." },
      { file: "seed-centenario-7-v1.webp", name: "Centenario 7 Años Añejo Especial", ml: 750, desc: "Ron de Costa Rica de 7 años." },
      { file: "seed-centenario-9-v1.webp", name: "Centenario 9 Años Conmemorativo", ml: 750, desc: "Ron de Costa Rica de 9 años." },
      { file: "seed-barcelo-gran-anejo-v1.webp", name: "Barceló Gran Añejo", desc: "Ron dominicano añejo." },
      { file: "seed-barcelo-gran-platinum-v1.webp", name: "Barceló Gran Platinum", desc: "Ron blanco dominicano premium." },
      { file: "seed-havana-club-anejo-blanco-v1.webp", name: "Havana Club Añejo Blanco", desc: "Ron blanco cubano." },
      { file: "seed-havana-club-tributo-2016-caja-v1.webp", name: "Havana Club Tributo 2016", desc: "Ron cubano de edición limitada, colección Tributo 2016." },
      { file: "seed-havana-club-tributo-2021-caja-v1.webp", name: "Havana Club Tributo 2021", desc: "Ron cubano de edición limitada, colección Tributo 2021, en caja de madera." },
      { file: "seed-varadero-15-v1.webp", name: "Varadero 15 Años Gran Reserva", desc: "Ron cubano de 15 años." },
      { file: "seed-cubay-reserva-especial-v1.webp", name: "Cubay Reserva Especial 10 Años", desc: "Ron cubano de 10 años." },
    ],
  },
  {
    section: "Vodkas",
    items: [
      { file: "seed-absolut-raspberri-v1.webp", name: "Absolut Raspberri", desc: "Vodka sueco con sabor a frambuesa." },
      { file: "seed-absolut-vanilia-v1.webp", name: "Absolut Vanilia", desc: "Vodka sueco con sabor a vainilla." },
    ],
  },
  {
    section: "Ginebras",
    items: [{ file: "seed-beefeater-pink-v1.webp", name: "Beefeater Pink Strawberry", desc: "Ginebra de Londres con sabor a fresa." }],
  },
  {
    section: BRANDY,
    after: ["Licores", "Rones"],
    items: [
      { file: "seed-regency-brandy-v1.webp", name: "Regency Brandy V.S.O.P.", desc: "Brandy V.S.O.P." },
      { file: "seed-hennessy-paradis-v1.webp", name: "Hennessy Paradis", desc: "Coñac francés extra añejo." },
    ],
  },
  {
    section: "Vinos",
    items: [{ file: "seed-vino-nocturna-v1.webp", name: "Vino Nocturna", ml: 750, desc: "Vino de Viñedos Miller." }],
  },
  {
    section: DRINKS_NEW,
    aliases: [DRINKS_OLD, "Refrescos"],
    items: [
      { file: "seed-red-bull-v1.webp", name: "Red Bull", ml: 250, format: "Lata", desc: "Bebida energética." },
      { file: "seed-fanta-naranja-v1.webp", name: "Fanta Naranja", ml: 355, format: "Lata", desc: "Refresco de naranja." },
    ],
  },
];

function addBatch18(store: Store): void {
  const norm = (t: string) =>
    t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const findSection = (names: string[]) => store.sections.find((x) => names.some((n) => norm(x.name) === norm(n)));
  // «Refrescos y agua» → «Refrescos, aguas y energizantes» (con sus productos), si no hay ya una con el nombre nuevo
  const oldDrinks = store.sections.find((x) => x.name === DRINKS_OLD);
  if (oldDrinks && !findSection([DRINKS_NEW])) {
    oldDrinks.name = DRINKS_NEW;
    for (const b of store.bottles) if (b.category === DRINKS_OLD) b.category = DRINKS_NEW;
  }
  const from = path.join(process.cwd(), "public", "semillas");
  for (const group of BATCH_18) {
    let sec = findSection([group.section, ...(group.aliases ?? [])]);
    if (!sec) {
      sec = { id: randomUUID(), name: group.section, kind: "bottle" };
      const prev = (group.after ?? []).map((n) => store.sections.findIndex((x) => norm(x.name) === norm(n))).find((i) => i >= 0);
      if (prev === undefined) store.sections.push(sec);
      else store.sections.splice(prev + 1, 0, sec);
    }
    const section = sec.name;
    if (group.section === BRANDY) {
      // El coñac de siempre deja Licores y va con los brandis
      for (const b of store.bottles) if (b.category === "Licores" && norm(b.name) === "hennessy") b.category = section;
    }
    for (const r of group.items) {
      let image: string | null = r.file;
      try {
        const target = path.join(imagesDir(), r.file);
        if (!fs.existsSync(target)) fs.copyFileSync(path.join(from, r.file), target);
      } catch {
        image = null; // sin la foto, la botella se dibuja genérica
      }
      const ml = r.ml ?? 700;
      const id = `seed-${r.file.replace(/\.webp$/, "")}`;
      if (image && !store.library.some((m) => m.id === id)) {
        store.library.push({ id, name: r.name, volumeMl: ml, image });
      }
      const found = store.bottles.find((b) => b.category === section && norm(b.name) === norm(r.name));
      if (found) {
        if (!found.image && image) found.image = image;
        continue;
      }
      const bottle: Bottle = {
        id: randomUUID(),
        name: r.name,
        category: section,
        volumeMl: ml,
        format: r.format ?? "",
        prices: {},
        image,
        description: r.desc,
        ingredients: "",
        glass: "",
        available: true,
        demo: false,
      };
      // Va al final de su sección; los whiskies, en su lugar por tipo y nombre
      const slots: number[] = [];
      store.bottles.forEach((b, i) => {
        if (b.category === section) slots.push(i);
      });
      const before = /whisk/i.test(section) ? slots.find((i) => whiskyCompare(bottle, store.bottles[i]) < 0) : undefined;
      const at = before ?? (slots.length ? slots[slots.length - 1] + 1 : store.bottles.length);
      store.bottles.splice(at, 0, bottle);
    }
  }
  store.batches = [...(store.batches ?? []), "18"];
}

/**
 * Lote 19: fotos de los refrescos y las aguas que se venden (las mandó el dueño), sin fondo.
 * - El «Energizante» pasa a llamarse «Tigon», que es la marca que se vende.
 * - Se agrega «Agua chica» (500 ml) al lado del agua grande, sin precio.
 * - Como en los otros lotes, la foto solo se pone a los que no tienen foto.
 */
const SMALL_WATER = "Agua chica";
const BATCH_19_PHOTOS: BottlePhoto[] = [
  { file: "seed-refresco-limon-v1.webp", ml: 355, names: ["Refresco de limón"] },
  { file: "seed-refresco-cola-v1.webp", ml: 355, names: ["Refresco de cola"] },
  { file: "seed-tigon-v1.webp", ml: 250, names: ["Tigon"] },
  { file: "seed-agua-15l-v1.webp", ml: 1500, names: ["Agua"] },
  { file: "seed-agua-500-v1.webp", ml: 500, names: [SMALL_WATER] },
  { file: "seed-agua-con-gas-v1.webp", ml: 500, names: ["Agua con gas"] },
];

function addBatch19(store: Store): void {
  const norm = (t: string) =>
    t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const drinks =
    store.sections.find((x) => norm(x.name) === norm(DRINKS_NEW)) ??
    store.sections.find((x) => norm(x.name) === norm(DRINKS_OLD));
  if (drinks) {
    const section = drinks.name;
    for (const b of store.bottles) {
      if (b.category === section && norm(b.name) === "energizante") {
        b.name = "Tigon";
        if (!b.description) b.description = "Bebida energética.";
      }
    }
    if (!store.bottles.some((b) => b.category === section && norm(b.name) === norm(SMALL_WATER))) {
      const big = store.bottles.findIndex((b) => b.category === section && norm(b.name) === "agua");
      let last = -1;
      store.bottles.forEach((b, i) => {
        if (b.category === section) last = i;
      });
      const at = big >= 0 ? big + 1 : last >= 0 ? last + 1 : store.bottles.length;
      store.bottles.splice(at, 0, {
        id: randomUUID(),
        name: SMALL_WATER,
        category: section,
        volumeMl: 500,
        format: "",
        prices: {},
        image: null,
        description: "Agua natural.",
        ingredients: "",
        glass: "",
        available: true,
        demo: false,
      });
    }
  }
  addBottlePhotos(store, BATCH_19_PHOTOS, "19");
}

/**
 * Lote 20: fotos que mandó el dueño, sin fondo.
 * - Vodkas: Krova, Belvedere (reemplaza la foto de fábrica anterior) y Cîroc con sus seis sabores,
 *   que se agregan detrás del Cîroc con su mismo precio y tamaño.
 * - Cócteles: fotos nuevas. Reemplazan solo las de fábrica («seed-coc-…»), nunca una que subió el dueño.
 *   Todas las micheladas llevan la misma foto, y todas las cheladas otra.
 * - Sale «Gin con Ginger Ale»: en su lugar queda el «Gin Tonic» con la foto nueva.
 * - Salen «Margarita Original» y «Pezón Resbaladizo».
 */
const CIROC_FLAVORS: { file: string; name: string; desc: string }[] = [
  { file: "seed-ciroc-apple-v1.webp", name: "Cîroc Apple", desc: "Vodka francés de uva con sabor a manzana verde." },
  { file: "seed-ciroc-red-berry-v1.webp", name: "Cîroc Red Berry", desc: "Vodka francés de uva con sabor a frutos rojos." },
  { file: "seed-ciroc-mango-v1.webp", name: "Cîroc Mango", desc: "Vodka francés de uva con sabor a mango." },
  { file: "seed-ciroc-pineapple-v1.webp", name: "Cîroc Pineapple", desc: "Vodka francés de uva con sabor a piña." },
  { file: "seed-ciroc-peach-v1.webp", name: "Cîroc Peach", desc: "Vodka francés de uva con sabor a melocotón." },
  { file: "seed-ciroc-coconut-v1.webp", name: "Cîroc Coconut", desc: "Vodka francés de uva con sabor a coco." },
];
const BATCH_20_BOTTLES: BottlePhoto[] = [
  { file: "seed-vodka-krova-v1.webp", ml: 700, names: ["Vodka Krova", "Krova"] },
  { file: "seed-belvedere-v2.webp", ml: 700, names: ["Belvedere"], replaces: ["seed-belvedere-v1.webp"] },
  { file: "seed-ciroc-v1.webp", ml: 700, names: ["Cîroc", "Cîroc Snap Frost"] },
  ...CIROC_FLAVORS.map((f) => ({ file: f.file, ml: 700, names: [f.name] })),
];
const GIN_TONIC_PHOTO = "seed-coc-gin-tonic-v2.webp";
/** names: nombres exactos; prefix: todos los que empiezan así (las micheladas y las cheladas). */
const BATCH_20_COCKTAILS: { file: string; names: string[]; prefix?: string }[] = [
  { file: "seed-coc-martini-v4.webp", names: ["Martini Seco", "Dry Martini"] },
  { file: "seed-coc-clover-club-v4.webp", names: ["Clover Club"] },
  { file: GIN_TONIC_PHOTO, names: ["Gin Tonic"] },
  { file: "seed-coc-gin-tonic-rosado-v4.webp", names: ["Gin Tonic Rosado"] },
  { file: "seed-coc-margarita-v4.webp", names: ["Margarita"] },
  { file: "seed-coc-daiquiri-v2.webp", names: ["Daiquirí"] },
  { file: "seed-coc-mary-pickford-v2.webp", names: ["Mary Pickford"] },
  { file: "seed-coc-cubanito-v2.webp", names: ["Cubanito"] },
  { file: "seed-coc-cubata-v1.webp", names: ["Cubata"] },
  { file: "seed-coc-ron-collins-v2.webp", names: ["Ron Collins"] },
  { file: "seed-coc-pina-colada-v2.webp", names: ["Piña Colada"] },
  { file: "seed-coc-whisky-sour-v2.webp", names: ["Whisky Sour"] },
  { file: "seed-coc-amaretto-sour-v2.webp", names: ["Amaretto Sour"] },
  { file: "seed-coc-tequila-sunrise-v2.webp", names: ["Tequila Sunrise"] },
  { file: "seed-coc-sex-on-the-beach-v2.webp", names: ["Sex on the Beach"] },
  { file: "seed-coc-screwdriver-v2.webp", names: ["Screwdriver", "Destornillador"] },
  { file: "seed-coc-bloody-mary-v2.webp", names: ["Bloody Mary"] },
  { file: "seed-coc-caipirinha-v2.webp", names: ["Caipirinha"] },
  { file: "seed-coc-caipiroska-v2.webp", names: ["Caipiroska"] },
  { file: "seed-coc-long-island-v2.webp", names: ["Long Island Iced Tea", "Long Island"] },
  { file: "seed-coc-laguna-azul-v2.webp", names: ["Laguna Azul"] },
  { file: "seed-coc-orgasmo-v2.webp", names: ["Orgasmo"] },
  { file: "seed-coc-michelada-v2.webp", names: ["Michelada"], prefix: "michelada" },
  { file: "seed-coc-chelada-v2.webp", names: ["Chelada"], prefix: "chelada" },
];
const BATCH_20_REMOVED = ["Margarita Original", "Pezón Resbaladizo"];

function addBatch20(store: Store): void {
  const norm = (t: string) =>
    t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const from = path.join(process.cwd(), "public", "semillas");
  const copy = (file: string): boolean => {
    try {
      const target = path.join(imagesDir(), file);
      if (!fs.existsSync(target)) fs.copyFileSync(path.join(from, file), target);
      return true;
    } catch {
      return false; // sin la foto, se sigue dibujando como antes
    }
  };
  const cocktailSections = new Set(store.sections.filter((x) => x.kind === "cocktail").map((x) => x.name));
  const isCocktail = (b: Bottle) => cocktailSections.has(b.category);
  // Una foto de fábrica (o ninguna) se puede cambiar; las que subió el dueño no empiezan con «seed-»
  const factory = (b: Bottle) => !b.image || b.image.startsWith("seed-coc-");

  // Cîroc: los seis sabores, detrás del Cîroc y con su mismo precio y tamaño
  const ciroc = store.bottles.find((b) => !isCocktail(b) && norm(b.name) === "ciroc");
  const vodkas = ciroc?.category ?? store.sections.find((x) => x.kind === "bottle" && /^vodkas?$/.test(norm(x.name)))?.name;
  if (vodkas) {
    let at = ciroc ? store.bottles.indexOf(ciroc) + 1 : -1;
    if (at < 0) {
      store.bottles.forEach((b, i) => {
        if (b.category === vodkas) at = i + 1;
      });
    }
    if (at < 0) at = store.bottles.length;
    for (const f of CIROC_FLAVORS) {
      const found = store.bottles.find((b) => b.category === vodkas && norm(b.name) === norm(f.name));
      if (found) {
        at = store.bottles.indexOf(found) + 1;
        continue;
      }
      store.bottles.splice(at++, 0, {
        id: randomUUID(),
        name: f.name,
        category: vodkas,
        volumeMl: ciroc?.volumeMl || 700,
        format: ciroc?.format ?? "",
        prices: { ...(ciroc?.prices ?? {}) },
        ...(ciroc?.shots ? { shots: true, shotPrices: { ...(ciroc.shotPrices ?? {}) } } : {}),
        image: null,
        description: f.desc,
        ingredients: "",
        glass: "",
        available: ciroc?.available ?? true,
        demo: false,
      });
    }
  }

  // «Gin con Ginger Ale» sale y en su lugar queda el «Gin Tonic» (si no había, ese pasa a llamarse así)
  const ginger = store.bottles.find((b) => isCocktail(b) && norm(b.name) === "gin con ginger ale");
  const tonic = store.bottles.find((b) => isCocktail(b) && norm(b.name) === "gin tonic");
  if (ginger && tonic) {
    store.bottles.splice(store.bottles.indexOf(tonic), 1);
    tonic.category = ginger.category;
    store.bottles.splice(store.bottles.indexOf(ginger), 1, tonic);
  } else if (ginger) {
    ginger.name = "Gin Tonic";
    ginger.glass = "Copa balón";
    ginger.ingredients = ["Ginebra", "Agua tónica", "Lima", "Hielo"].join("\n");
    ginger.description = "Ginebra con tónica, fresco y cítrico.";
  }

  // Fuera de la carta, como pidió el dueño
  const removed = BATCH_20_REMOVED.map(norm);
  store.bottles = store.bottles.filter((b) => !(isCocktail(b) && removed.includes(norm(b.name))));

  for (const r of BATCH_20_COCKTAILS) {
    const names = r.names.map(norm);
    const targets = store.bottles.filter(
      (b) => isCocktail(b) && factory(b) && (names.includes(norm(b.name)) || (!!r.prefix && norm(b.name).startsWith(r.prefix))),
    );
    if (targets.length === 0 || !copy(r.file)) continue;
    for (const b of targets) b.image = r.file;
  }

  // Las fotos de las botellas (y a la biblioteca); esto marca el lote como hecho
  addBottlePhotos(store, BATCH_20_BOTTLES, "20");
}

function addBatch13(store: Store): void {
  addBottlePhotos(store, BATCH_13_PHOTOS, "13");
  for (const sec of store.sections) {
    if (sec.kind === "bottle" && /whisk/i.test(sec.name)) sortByWhiskyType(store, sec.name);
  }
}

/** Orden de los tipos de whisky en la carta: escocés blended, single malt, irlandés, americano, canadiense, japonés, otros. */
function whiskyType(b: Bottle): number {
  const t = `${b.name} ${b.description ?? ""}`.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (/single malt|glenlivet|glenfiddich|macallan|glenmorangie|balvenie|laphroaig|lagavulin|talisker|ardbeg|singleton|dalmore|glenrothes|mortlach/.test(t)) return 1;
  if (/irland|irish|jameson|bushmills|tullamore/.test(t)) return 2;
  if (/tennessee|bourbon|kentucky|americano|jack daniel|gentleman jack|jim beam|maker'?s mark|wild turkey|woodford/.test(t)) return 3;
  if (/canad|crown royal/.test(t)) return 4;
  if (/japon|japanese|suntory|hibiki|nikka|yamazaki|hakushu|toki/.test(t)) return 5;
  if (/escoc|scotch|blended|chivas|johnnie walker|buchanan|ballantine|old parr|glen silver|dewar|cutty sark|famous grouse|white horse|royal salute|black & white|grant'?s|j ?& ?b|william lawson|passport|label 5|windsor|blenders pride|something special/.test(t)) return 0;
  return 6;
}

/** Orden de dos whiskies: por tipo, luego por nombre (sin el «The» del principio) y a igual nombre la botella más chica primero. */
function whiskyCompare(a: Bottle, b: Bottle): number {
  const key = (x: Bottle) => x.name.replace(/^the\s+/i, "");
  return (
    whiskyType(a) - whiskyType(b) ||
    key(a).localeCompare(key(b), "es", { numeric: true, sensitivity: "base" }) ||
    a.volumeMl - b.volumeMl
  );
}

/**
 * Ordena una sección por tipo de whisky y luego alfabéticamente (sin el «The» del principio),
 * y a igual nombre la botella más chica primero. Solo mueve las botellas de esa sección:
 * ocupan los mismos lugares de la lista que antes.
 */
function sortByWhiskyType(store: Store, section: string): void {
  const slots: number[] = [];
  store.bottles.forEach((b, i) => {
    if (b.category === section) slots.push(i);
  });
  const sorted = slots.map((i) => store.bottles[i]).sort(whiskyCompare);
  slots.forEach((slot, n) => {
    store.bottles[slot] = sorted[n];
  });
}

type BottlePhoto = { file: string; ml: number; names: string[]; replaces?: string[] };

/** Pone fotos de botella de fábrica (lotes 10 a 17 y 19): solo a las botellas sin foto o con la foto de fábrica que se reemplaza. */
function addBottlePhotos(store: Store, photos: BottlePhoto[], batch: string): void {
  const norm = (t: string) =>
    t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const from = path.join(process.cwd(), "public", "semillas");
  const bottleSections = new Set(store.sections.filter((x) => x.kind === "bottle").map((x) => x.name));
  for (const r of photos) {
    try {
      const target = path.join(imagesDir(), r.file);
      if (!fs.existsSync(target)) fs.copyFileSync(path.join(from, r.file), target);
    } catch {
      continue; // sin la foto, la botella se sigue dibujando
    }
    const names = r.names.map(norm);
    for (const b of store.bottles) {
      if (bottleSections.has(b.category) && (!b.image || r.replaces?.includes(b.image)) && names.includes(norm(b.name))) b.image = r.file;
    }
    // También queda en la biblioteca de fotos, para usarla en otras botellas
    const id = `seed-${r.file.replace(/\.webp$/, "")}`;
    if (!store.library.some((m) => m.id === id)) {
      store.library.push({ id, name: r.names[0], volumeMl: r.ml, image: r.file });
    }
  }
  store.batches = [...(store.batches ?? []), batch];
}

/** Agrega los rones de fábrica (biblioteca de fotos + botellas en "Rones") una sola vez. */
function addRums(store: Store): void {
  if (!store.sections.some((x) => x.name === "Rones")) {
    store.sections.push({ id: randomUUID(), name: "Rones", kind: "bottle" });
  }
  const from = path.join(process.cwd(), "public", "semillas");
  for (const r of RUMS) {
    try {
      const target = path.join(imagesDir(), r.file);
      if (!fs.existsSync(target)) fs.copyFileSync(path.join(from, r.file), target);
    } catch {
      /* sin foto, se dibuja genérica */
    }
    const id = `seed-${r.file.replace(/\.webp$/, "")}`;
    if (!store.library.some((m) => m.id === id)) {
      store.library.push({ id, name: r.name, volumeMl: r.volumeMl, image: r.file });
    }
    store.bottles.push({
      id: randomUUID(),
      name: r.name,
      category: "Rones",
      volumeMl: r.volumeMl,
      format: "",
      prices: { USD: r.usd },
      image: r.file,
      description: r.desc,
      ingredients: "",
      glass: "",
      available: true,
      demo: false,
    });
  }
  store.rumsDone = true;
}

const BRAND_LOGO = "seed-logo-hb.webp";
const BRAND_NAME = "Hotel Ciego Bar";

/** Copia el logo de fábrica a la carpeta de imágenes. */
function ensureBrandLogo(): void {
  try {
    const target = path.join(imagesDir(), BRAND_LOGO);
    if (!fs.existsSync(target)) fs.copyFileSync(path.join(process.cwd(), "public", "semillas", BRAND_LOGO), target);
  } catch {
    /* sin logo de fábrica: se muestra el nombre */
  }
}

const DEFAULT_COOKIE_TEXT =
  "Usamos cookies propias, necesarias para recordar tu carrito y tus datos de entrega en este dispositivo. Si más adelante añadimos otras (por ejemplo, de estadísticas), te pediremos permiso antes.";

function defaultHours(): Settings["hours"] {
  return {
    enabled: false,
    timezone: "America/Havana",
    days: Array.from({ length: 7 }, () => ({ closed: false, open: "12:00", close: "23:00" })),
  };
}

export function defaultSettings(): Settings {
  return {
    businessName: BRAND_NAME,
    subtitle: "Destilados • Carta de bebidas",
    orders: { enabled: true, contacts: [] },
    logo: BRAND_LOGO,
    cover: null,
    highlights: ["Pide por WhatsApp", "Precios al día", "Sin registro"],
    social: [],
    address: "",
    hours: defaultHours(),
    cookies: { enabled: true, text: DEFAULT_COOKIE_TEXT },
    reviews: { mode: "moderated" },
  };
}

function seed(): Store {
  ensureBrandLogo();
  const library = seedLibrary();
  const base = { available: true, demo: true };
  const demo = (model: Model, price: number, description: string): Bottle => ({
    ...base,
    id: randomUUID(),
    name: model.name.replace(" (media)", ""),
    category: "Whiskies",
    volumeMl: model.volumeMl ?? 750,
    format: "",
    prices: { CUP: price * 100 },
    image: model.image,
    description,
    ingredients: "",
    glass: "",
  });
  const cocktail = (
    name: string,
    price: number,
    glass: string,
    ingredients: string[],
    description: string,
  ): Bottle => ({
    ...base,
    id: randomUUID(),
    name,
    category: "Cocteles",
    volumeMl: 0,
    format: "",
    prices: { CUP: price * 100 },
    image: null,
    description,
    glass,
    ingredients: ingredients.join("\n"),
  });
  const section = (name: string, kind: Section["kind"] = "bottle"): Section => ({
    id: randomUUID(),
    name,
    kind,
  });
  const fresh: Store = {
    settings: defaultSettings(),
    sections: [
      section("Whiskies"),
      section("Rones"),
      section("Vodkas"),
      section("Ginebras"),
      section("Cocteles", "cocktail"),
    ],
    bottles: [
      demo(library[0], 4500, "Whisky escocés de 12 años."),
      demo(library[1], 5200, "Whisky escocés suave y redondo."),
      demo(library[2], 2400, "Media botella, ideal para compartir."),
      demo(library[3], 4800, "Whisky escocés de 12 años."),
      demo(library[4], 5600, "Single malt escocés."),
      cocktail(
        "Mojito",
        1200,
        "Vaso alto",
        ["Ron blanco", "Hierbabuena", "Lima", "Azúcar", "Soda", "Hielo"],
        "Fresco y clásico.",
      ),
      cocktail(
        "Cuba Libre",
        1000,
        "Vaso alto",
        ["Ron añejo", "Cola", "Lima", "Hielo"],
        "Sencillo y refrescante.",
      ),
    ],
    library,
    users: [],
    reviews: [],
    brandDone: true,
    secret: randomBytes(32).toString("hex"),
  };
  addRums(fresh);
  addBatch2(fresh);
  addBatch3(fresh);
  addBatch4(fresh);
  addBatch5(fresh);
  addBatch6(fresh);
  addBatch7(fresh);
  addBatch8(fresh);
  addBatch9(fresh);
  addBottlePhotos(fresh, BATCH_10_PHOTOS, "10");
  addBottlePhotos(fresh, BATCH_11_PHOTOS, "11");
  addBatch12(fresh);
  addBatch13(fresh);
  addBottlePhotos(fresh, BATCH_14_PHOTOS, "14");
  addBottlePhotos(fresh, BATCH_15_PHOTOS, "15");
  addBottlePhotos(fresh, BATCH_16_PHOTOS, "16");
  addBottlePhotos(fresh, BATCH_17_PHOTOS, "17");
  addBatch18(fresh);
  addBatch19(fresh);
  addBatch20(fresh);
  return fresh;
}

export function readStore(): Store {
  let raw: string;
  try {
    raw = fs.readFileSync(file(), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      const fresh = seed();
      writeStore(fresh);
      return fresh;
    }
    throw error;
  }
  const parsed = JSON.parse(raw) as Partial<Store> & { categories?: string[] };
  const defaults = defaultSettings();
  const oldCurrency = String((parsed.settings as { currency?: string } | undefined)?.currency ?? "CUP").toUpperCase();
  const legacyCur: Currency = oldCurrency === "USD" || oldCurrency === "EUR" ? oldCurrency : "CUP";
  const bottles: Bottle[] = (parsed.bottles ?? []).map((b) => ({
    ...b,
    prices:
      b.prices ?? { [legacyCur]: (b as unknown as { priceCents?: number }).priceCents ?? 0 },
    ingredients: b.ingredients ?? "",
    glass: b.glass ?? "",
  }));
  // Versión anterior: las categorías eran solo nombres
  const sections: Section[] =
    parsed.sections ??
    (parsed.categories ?? []).map((name) => ({ id: randomUUID(), name, kind: "bottle" as const }));
  for (const b of bottles) {
    if (!sections.some((x) => x.name === b.category)) {
      sections.push({ id: randomUUID(), name: b.category, kind: b.volumeMl === 0 ? "cocktail" : "bottle" });
    }
  }
  const store: Store = {
    settings: {
      ...defaults,
      ...(parsed.settings ?? {}),
      cookies: { ...defaults.cookies, ...(parsed.settings?.cookies ?? {}) },
      reviews: { ...defaults.reviews, ...(parsed.settings?.reviews ?? {}) },
      hours: { ...defaults.hours, ...(parsed.settings?.hours ?? {}) },
      orders: { ...defaults.orders, ...(parsed.settings?.orders ?? {}) },
      social: parsed.settings?.social ?? [],
    },
    sections,
    bottles,
    library: parsed.library ?? seedLibrary(),
    users: parsed.users ?? [],
    reviews: parsed.reviews ?? [],
    brandDone: parsed.brandDone,
    rumsDone: parsed.rumsDone,
    batches: parsed.batches,
    cloud: parsed.cloud,
    secret: parsed.secret ?? randomBytes(32).toString("hex"),
  };
  // Fotos de bebidas mejoradas (incluye los cócteles ya recortados): quienes ya tenían versiones anteriores reciben la nueva
  {
    let changed = false;
    for (const r of [...RUMS, ...BATCH_2, ...BATCH_5_COCKTAILS, ...BATCH_5_BOTTLES]) {
      const base = r.file.replace(/-v\d+\.webp$/, "");
      const olds = ["", "-v2", "-v3", "-v4"].map((v) => `${base}${v}.webp`).filter((o) => o !== r.file);
      const newId = `seed-${r.file.replace(/\.webp$/, "")}`;
      for (const old of olds) {
        const oldId = `seed-${old.replace(/\.webp$/, "")}`;
        for (const b of store.bottles) {
          if (b.image === old) {
            b.image = r.file;
            changed = true;
          }
        }
        for (const m of store.library) {
          if (m.id === oldId || m.image === old) {
            m.id = newId;
            m.image = r.file;
            changed = true;
          }
        }
      }
    }
    if (changed) {
      for (const r of [...RUMS, ...BATCH_2, ...BATCH_5_COCKTAILS, ...BATCH_5_BOTTLES]) {
        try {
          const target = path.join(imagesDir(), r.file);
          if (!fs.existsSync(target)) fs.copyFileSync(path.join(process.cwd(), "public", "semillas", r.file), target);
        } catch {
          /* sin foto, se dibuja genérica */
        }
      }
      writeStore(store);
    }
  }
  // Rones de fábrica: se agregan una sola vez a datos ya existentes
  if (!store.rumsDone) {
    addRums(store);
    writeStore(store);
  }
  // Lote 2 de fábrica (vino, whisky, rones, tequilas): una sola vez
  if (!store.batches?.includes("2")) {
    addBatch2(store);
    writeStore(store);
  }
  // Lote 3 de fábrica (portada): una sola vez
  if (!store.batches?.includes("3")) {
    addBatch3(store);
    writeStore(store);
  }
  // Lote 4 de fábrica (secciones Ofertas y Picadera): una sola vez
  if (!store.batches?.includes("4")) {
    addBatch4(store);
    writeStore(store);
  }
  // Lote 5 de fábrica (cócteles con foto y botellas nuevas): una sola vez
  if (!store.batches?.includes("5")) {
    addBatch5(store);
    writeStore(store);
  }
  if (!store.batches?.includes("6")) {
    addBatch6(store);
    writeStore(store);
  }
  // Lote 7: secciones para armar pizza y hamburguesa, una sola vez
  if (!store.batches?.includes("7")) {
    addBatch7(store);
    writeStore(store);
  }
  // Lote 8: carta completa de bebidas y cócteles con precios, una sola vez
  if (!store.batches?.includes("8")) {
    addBatch8(store);
    writeStore(store);
  }
  // Lote 9: fotos reales de los cócteles que no tenían foto, una sola vez
  if (!store.batches?.includes("9")) {
    addBatch9(store);
    writeStore(store);
  }
  // Lote 10: fotos reales de las botellas que no tenían foto, una sola vez
  if (!store.batches?.includes("10")) {
    addBottlePhotos(store, BATCH_10_PHOTOS, "10");
    writeStore(store);
  }
  // Lote 11: dos fotos más de botellas, una sola vez
  if (!store.batches?.includes("11")) {
    addBottlePhotos(store, BATCH_11_PHOTOS, "11");
    writeStore(store);
  }
  // Lote 12: whiskies con su caja y el whisky de la casa oculto, una sola vez
  if (!store.batches?.includes("12")) {
    addBatch12(store);
    writeStore(store);
  }
  // Lote 13: más whiskies con caja y la sección de whiskies ordenada por tipo y nombre, una sola vez
  if (!store.batches?.includes("13")) {
    addBatch13(store);
    writeStore(store);
  }
  // Lote 14: el resto de los whiskies con su caja, una sola vez
  if (!store.batches?.includes("14")) {
    addBottlePhotos(store, BATCH_14_PHOTOS, "14");
    writeStore(store);
  }
  // Lote 15: Buchanan's Deluxe 12 con su caja, una sola vez
  if (!store.batches?.includes("15")) {
    addBottlePhotos(store, BATCH_15_PHOTOS, "15");
    writeStore(store);
  }
  // Lote 16: fotos de los rones, una sola vez
  if (!store.batches?.includes("16")) {
    addBottlePhotos(store, BATCH_16_PHOTOS, "16");
    writeStore(store);
  }
  // Lote 17: fotos mejores para los rones de fábrica, una sola vez
  if (!store.batches?.includes("17")) {
    addBottlePhotos(store, BATCH_17_PHOTOS, "17");
    writeStore(store);
  }
  // Lote 18: botellas nuevas con foto, «Brandy y coñac» y los refrescos con energizantes, una sola vez
  if (!store.batches?.includes("18")) {
    addBatch18(store);
    writeStore(store);
  }
  // Lote 19: fotos de refrescos y aguas, el energizante pasa a «Tigon» y el agua chica, una sola vez
  if (!store.batches?.includes("19")) {
    addBatch19(store);
    writeStore(store);
  }
  // Lote 20: fotos de vodkas y cócteles del dueño, los sabores de Cîroc y fuera tres cócteles, una sola vez
  if (!store.batches?.includes("20")) {
    addBatch20(store);
    writeStore(store);
  }
  // Primera vez con la marca: logo y nombre de fábrica si no había
  if (!parsed.brandDone) {
    ensureBrandLogo();
    if (!store.settings.logo) store.settings.logo = BRAND_LOGO;
    if (!store.settings.businessName) store.settings.businessName = BRAND_NAME;
    store.brandDone = true;
    writeStore(store);
    return store;
  }
  // Datos de una versión anterior: se completan y se guardan una vez
  if (!parsed.secret || !parsed.library || !parsed.users || !parsed.sections || !parsed.reviews) {
    writeStore(store);
  }
  return store;
}

function writeStore(store: Store): void {
  const target = file();
  const tmp = `${target}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), "utf8");
  // Copia de seguridad de la versión anterior
  try {
    if (fs.existsSync(target)) fs.copyFileSync(target, `${target}.bak`);
  } catch {
    /* la copia es opcional */
  }
  fs.renameSync(tmp, target);
}

// Una sola escritura a la vez para que dos cambios simultáneos no se pisen.
let queue: Promise<unknown> = Promise.resolve();

export function mutate<T>(fn: (store: Store) => T): Promise<T> {
  const run = queue.then(() => {
    const store = readStore();
    const result = fn(store);
    writeStore(store);
    return result;
  });
  queue = run.catch(() => undefined);
  return run;
}

export function getPublicData(): PublicData {
  const { settings, sections, bottles, reviews } = readStore();
  return {
    // Los números de WhatsApp solo salen si la persona está marcada como disponible
    settings: {
      ...settings,
      orders: { ...settings.orders, contacts: settings.orders.contacts.filter((c) => c.available) },
    },
    sections,
    // Lo que el dueño marca como no disponible no sale en la carta (vuelve al marcarlo disponible)
    bottles: bottles.filter((b) => b.available),
    reviews: reviews
      .filter((r) => r.status === "approved")
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 60),
  };
}

/** ¿La foto sigue en uso por alguna botella? */
export function imageInUse(store: Store, name: string): boolean {
  return (
    store.bottles.some((b) => b.image === name) ||
    store.library.some((m) => m.image === name) ||
    store.settings.logo === name ||
    store.settings.cover === name
  );
}

export function deleteImageFile(name: string | null | undefined): void {
  if (!name || !/^[a-z0-9-]+\.(png|webp|jpg|gif)$/.test(name)) return;
  try {
    fs.unlinkSync(path.join(imagesDir(), name));
  } catch {
    /* si no se puede borrar, no es grave */
  }
}

/** Datos para el panel del personal (nunca incluye contraseñas). */
export function getAdminData(me: import("./types").PublicUser): import("./types").AdminData {
  const store = readStore();
  return {
    settings: store.settings,
    sections: store.sections,
    bottles: store.bottles,
    reviews: [...store.reviews].sort((a, b) => b.createdAt - a.createdAt),
    library: store.library,
    users: store.users.map(({ id, username, name, role }) => ({ id, username, name, role })),
    me,
    cloud:
      me.role === "owner" && store.cloud
        ? { domain: store.cloud.domain, publishedAt: store.cloud.publishedAt, error: store.cloud.error, hasToken: !!store.cloud.token }
        : null,
  };
}
