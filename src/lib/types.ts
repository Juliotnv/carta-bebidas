export type Currency = "CUP" | "USD" | "EUR";

export type SectionKind = "bottle" | "cocktail" | "dish" | "offer" | "build" | "pizza" | "burger";

/** Secciones donde el cliente arma su producto tocando ingredientes. */
export const BUILDER_KINDS: readonly SectionKind[] = ["build", "pizza", "burger"];

/** Una sección de la carta: Whiskies, Rones, Vodkas, Cocteles… */
export type Section = {
  id: string;
  name: string;
  /** "bottle": con su tamaño en ml. "cocktail": con ingredientes. "dish": platos con foto (picadera). "offer": ofertas destacadas arriba. */
  kind: SectionKind;
};

export type Bottle = {
  id: string;
  name: string;
  /** Nombre de la sección a la que pertenece. */
  category: string;
  /** Contenido en mililitros. 0 = es un cóctel (no tiene tamaño de botella). */
  volumeMl: number;
  /** Nombre especial del formato ("Balancín", "Garrafa"). Vacío = botella normal. */
  format: string;
  /** Precios en centavos por moneda (CUP, USD, EUR). Basta con uno. */
  prices: Partial<Record<Currency, number>>;
  /** Ofertas: precio anterior (tachado), en centavos por moneda. */
  oldPrices?: Partial<Record<Currency, number>>;
  /** Ofertas: último día de validez (AAAA-MM-DD). Vacío = sin fecha límite. */
  until?: string;
  /** Permite vender por tragos (solo botellas, no cócteles). */
  shots?: boolean;
  /** Precio de un trago en centavos por moneda. Solo cuenta si `shots` está activo. */
  shotPrices?: Partial<Record<Currency, number>>;
  /** Nombre del archivo de la foto dentro de la carpeta de imágenes. */
  image: string | null;
  description: string;
  /** Cócteles: un ingrediente por línea. */
  ingredients: string;
  /** Cócteles: tipo de vaso o copa. */
  glass: string;
  available: boolean;
  /** Pizza y hamburguesa: "base" = tamaño de pizza o tipo de hamburguesa (el cliente elige una); si no, es un ingrediente. */
  role?: "base";
  /** Elemento de ejemplo que se puede borrar de una vez. */
  demo?: boolean;
  /** Nombre de quien lo agregó. */
  addedBy?: string;
};

/** Una botella de la "selección": foto lista para usar al agregar botellas. */
export type Model = {
  id: string;
  name: string;
  volumeMl: number | null;
  image: string;
};

export type Role = "owner" | "worker";

export type User = {
  id: string;
  username: string;
  name: string;
  role: Role;
  salt: string;
  hash: string;
};

export type PublicUser = Pick<User, "id" | "username" | "name" | "role">;

export type SocialNetwork =
  | "instagram"
  | "facebook"
  | "whatsapp"
  | "tiktok"
  | "telegram"
  | "youtube"
  | "x"
  | "tripadvisor"
  | "web"
  | "otro";

export type SocialLink = {
  id: string;
  network: SocialNetwork;
  /** Enlace ya listo (https://…). */
  url: string;
};

export type ReviewMode = "off" | "moderated" | "open";

/** Persona que atiende pedidos por WhatsApp. */
export type OrderContact = {
  id: string;
  name: string;
  /** Solo dígitos, con código de país (5351234567). */
  phone: string;
  /** "Disponible hoy": solo estos aparecen para los clientes. */
  available: boolean;
};

export type DayHours = { closed: boolean; open: string; close: string };

/** Horario semanal. days[0] = lunes … days[6] = domingo. */
export type Hours = { enabled: boolean; timezone: string; days: DayHours[] };

export type Settings = {
  businessName: string;
  subtitle: string;
  /** Pedidos por WhatsApp. */
  orders: { enabled: boolean; contacts: OrderContact[] };
  /** Archivo del logo del local (cabecera de la página web). */
  logo: string | null;
  /** Foto de portada de la parte de arriba de la página. */
  cover: string | null;
  /** Frases cortas con ✓ bajo el nombre (máx. 3). */
  highlights: string[];
  /** Dirección del local (texto libre). */
  address: string;
  hours: Hours;
  social: SocialLink[];
  cookies: { enabled: boolean; text: string };
  reviews: { mode: ReviewMode };
};

export type ReviewStatus = "pending" | "approved" | "hidden";

export type Review = {
  id: string;
  name: string;
  rating: number;
  text: string;
  createdAt: number;
  status: ReviewStatus;
};

export type Store = {
  settings: Settings;
  sections: Section[];
  bottles: Bottle[];
  library: Model[];
  users: User[];
  reviews: Review[];
  /** Ya se aplicó la marca (logo y nombre) de fábrica una vez. */
  brandDone?: boolean;
  /** Los rones de fábrica ya se agregaron una vez. */
  rumsDone?: boolean;
  /** Lotes de bebidas de fábrica ya agregados ("2", ...). */
  batches?: string[];
  /** Dirección pública fija de la carta (para el código QR), si el local tiene dominio propio. */
  qrUrl?: string;
  /** Carta en la nube (Cloudflare), si el dueño la conectó. */
  cloud?: Cloud;
  /** Clave para firmar las sesiones. */
  secret: string;
};

/** Copia de la carta en Cloudflare: la PC la sube sola cuando cambia algo y recoge las reseñas que dejan allí. */
export type Cloud = {
  /** Clave de Cloudflare (API token). Secreta: nunca sale al navegador. */
  token: string;
  /** Dominio de la carta, p. ej. hotelciegobar.com */
  domain: string;
  accountId: string;
  zoneId: string;
  /** Donde esperan las reseñas hasta que la PC las recoge. */
  kvId?: string;
  /** Dominio ya conectado a la copia (para no repetirlo en cada publicación). */
  domainFor?: string;
  /** Huella de lo publicado, para no volver a subir lo mismo. */
  lastHash?: string;
  publishedAt?: number;
  error?: string;
};
export type CloudStatus = Pick<Cloud, "domain" | "publishedAt" | "error"> & { hasToken: boolean };

/** Lo que ve cualquier visitante de la página (sin datos de acceso). */
export type PublicData = {
  settings: Settings;
  sections: Section[];
  bottles: Bottle[];
  /** Solo reseñas aprobadas. */
  reviews: Review[];
};

export type BottleInput = {
  name: string;
  category: string;
  volumeMl: number;
  format: string;
  prices: Partial<Record<Currency, number>>;
  oldPrices: Partial<Record<Currency, number>>;
  until: string;
  shots: boolean;
  shotPrices: Partial<Record<Currency, number>>;
  image: string | null;
  description: string;
  ingredients: string;
  glass: string;
  available: boolean;
  role?: "base";
};

/** Lo que ve el personal dentro del panel. */
export type AdminData = Omit<PublicData, "reviews"> & {
  library: Model[];
  users: PublicUser[];
  me: PublicUser;
  /** Todas las reseñas, para moderarlas. */
  reviews: Review[];
  /** Solo para el dueño (sin la clave). */
  cloud: CloudStatus | null;
};
