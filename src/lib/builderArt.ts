/**
 * Dibujos de la pizza (vista desde arriba) y de la hamburguesa (vista de lado, por capas).
 * Textos SVG puros: sirven igual en la carta y en las vistas previas.
 * Si un ingrediente tiene foto propia, la carta usa la foto en vez de estos dibujos.
 */
import { blob, f, pieceSvg, rng, specks } from "./ingredientArt";

const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* =====================================================================
   PIZZA
   ===================================================================== */

export type Topping =
  | "queso"
  | "pepperoni"
  | "champinon"
  | "aceituna"
  | "aceitunaVerde"
  | "cebolla"
  | "pimiento"
  | "tomate"
  | "albahaca"
  | "jamon"
  | "bacon"
  | "pollo"
  | "maiz"
  | "pina"
  | "chorizo"
  | "generic";

export function toppingKind(name: string): Topping {
  const n = norm(name);
  if (/mozzarella|queso|cheese|parmesano/.test(n)) return "queso";
  if (/pepperoni|peperoni/.test(n)) return "pepperoni";
  if (/champi|hongo|seta|mushroom/.test(n)) return "champinon";
  if (/aceituna verde|oliva verde/.test(n)) return "aceitunaVerde";
  if (/aceituna|oliva|olive/.test(n)) return "aceituna";
  if (/cebolla|onion/.test(n)) return "cebolla";
  if (/pimiento|aji|pepper/.test(n)) return "pimiento";
  if (/tomate|tomato/.test(n)) return "tomate";
  if (/albahaca|basil|oregano|rucula/.test(n)) return "albahaca";
  if (/bacon|tocino|tocineta|beicon/.test(n)) return "bacon";
  if (/jamon|ham/.test(n)) return "jamon";
  if (/pollo|chicken/.test(n)) return "pollo";
  if (/maiz|corn|elote/.test(n)) return "maiz";
  if (/pina|anana|pineapple/.test(n)) return "pina";
  if (/chorizo|salami|salchich/.test(n)) return "chorizo";
  return "generic";
}

/** Cuántas piezas lleva una capa del ingrediente y su tamaño (en % de la pizza). */
export const TOPPING_SPEC: Record<Topping, { n: number; size: number }> = {
  queso: { n: 0, size: 0 },
  pepperoni: { n: 13, size: 13 },
  champinon: { n: 11, size: 11 },
  aceituna: { n: 14, size: 6.5 },
  aceitunaVerde: { n: 14, size: 6.5 },
  cebolla: { n: 11, size: 11 },
  pimiento: { n: 11, size: 11 },
  tomate: { n: 7, size: 14 },
  albahaca: { n: 8, size: 10 },
  jamon: { n: 15, size: 8.5 },
  bacon: { n: 10, size: 13 },
  pollo: { n: 13, size: 8.5 },
  maiz: { n: 26, size: 4.2 },
  pina: { n: 13, size: 7.5 },
  chorizo: { n: 13, size: 8.5 },
  generic: { n: 12, size: 9 },
};

export type Spot = { x: number; y: number; rot: number; size: number; seed: number };

/** Reparte las piezas por toda la pizza (espiral de girasol con un poco de desorden), como en el reel. */
export function scatterTopping(kind: Topping, layer: number, seed: number): Spot[] {
  const { n, size } = TOPPING_SPEC[kind];
  const r = rng(seed * 131 + layer * 977 + 3);
  const turn = r() * Math.PI * 2;
  const out: Spot[] = [];
  const maxR = 31 - size * 0.32;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996 + turn;
    const d = Math.sqrt((i + 0.5) / n) * maxR;
    const x = 50 + Math.cos(a) * d + (r() - 0.5) * size * 0.35;
    const y = 50 + Math.sin(a) * d + (r() - 0.5) * size * 0.35;
    out.push({ x, y, rot: r() * 360, size: size * (0.88 + r() * 0.24), seed: seed * 100 + layer * 40 + i });
  }
  return out;
}

export const PIZZA_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<radialGradient id="pz-crust" cx=".5" cy=".5" r=".5"><stop offset=".7" stop-color="#f0c886"/><stop offset=".86" stop-color="#dba159"/><stop offset=".95" stop-color="#b87533"/><stop offset="1" stop-color="#8d5220"/></radialGradient>
<radialGradient id="pz-sauce" cx=".45" cy=".42" r=".6"><stop offset="0" stop-color="#d84a2c"/><stop offset=".7" stop-color="#bf321b"/><stop offset="1" stop-color="#97230f"/></radialGradient>
<radialGradient id="pz-cheese" cx=".4" cy=".36" r=".7"><stop offset="0" stop-color="#fff8dc"/><stop offset=".6" stop-color="#f8e7b0"/><stop offset="1" stop-color="#ecc97c"/></radialGradient>
<radialGradient id="pz-pep" cx=".42" cy=".38" r=".62"><stop offset="0" stop-color="#d4452e"/><stop offset=".72" stop-color="#b52c1a"/><stop offset="1" stop-color="#7a160a"/></radialGradient>
<radialGradient id="pz-mush" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#f1e2c7"/><stop offset=".7" stop-color="#d8c09a"/><stop offset="1" stop-color="#8a6a45"/></radialGradient>
<radialGradient id="pz-gloss" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".45" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="pz-sh"><stop offset="0" stop-color="#1e0f05" stop-opacity=".5"/><stop offset="1" stop-color="#1e0f05" stop-opacity="0"/></radialGradient>
<filter id="pz-sauce-tex" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="9"/><feColorMatrix type="matrix" values="0 0 0 0 .45  0 0 0 0 .06  0 0 0 0 .02  0 0 0 2.2 -1"/></filter>
<filter id="pz-dough-tex" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4"/><feColorMatrix type="matrix" values="0 0 0 0 .5  0 0 0 0 .3  0 0 0 0 .12  0 0 0 1.6 -.75"/></filter>
<clipPath id="pz-sauce-clip"><circle cx="100" cy="100" r="76"/></clipPath>
<clipPath id="pz-dough-clip"><circle cx="100" cy="100" r="93"/></clipPath>
</defs></svg>`;

/** La masa con su borde inflado y quemadito, y la salsa de tomate. */
export const PIZZA_BASE_SVG = (() => {
  const r = rng(2024);
  let s = `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">`;
  s += `<ellipse cx="104" cy="110" rx="96" ry="94" fill="url(#pz-sh)"/>`;
  s += `<path d="${blob(100, 100, 93, 93, r, 0.025, 44)}" fill="url(#pz-crust)"/>`;
  s += `<g clip-path="url(#pz-dough-clip)"><rect width="200" height="200" filter="url(#pz-dough-tex)" opacity=".55"/></g>`;
  // manchas de horno de leña en el borde
  for (let i = 0; i < 34; i++) {
    const a = r() * Math.PI * 2;
    const d = 80 + r() * 11;
    const sz = 1.5 + r() * 4.5;
    s += `<ellipse cx="${f(100 + Math.cos(a) * d)}" cy="${f(100 + Math.sin(a) * d)}" rx="${f(sz)}" ry="${f(sz * (0.5 + r() * 0.5))}" fill="${r() > 0.55 ? "#2b160a" : "#6e3a14"}" opacity="${f(0.45 + r() * 0.45)}" transform="rotate(${f(a * 57.3)} ${f(100 + Math.cos(a) * d)} ${f(100 + Math.sin(a) * d)})"/>`;
  }
  s += specks(100, 100, 90, 90, r, 26, [0.4, 1], "#fffaf0", 0.7);
  s += `<path d="${blob(100, 100, 77, 77, r, 0.035, 30)}" fill="url(#pz-sauce)"/>`;
  s += `<g clip-path="url(#pz-sauce-clip)"><rect width="200" height="200" filter="url(#pz-sauce-tex)" opacity=".55"/></g>`;
  s += specks(100, 100, 66, 66, r, 30, [0.6, 1.6], "#e8704f", 0.45);
  s += `<path d="${blob(100, 100, 77, 77, r, 0.035, 30)}" fill="none" stroke="#7d1c0b" stroke-width="1.4" opacity=".45"/>`;
  s += `<ellipse cx="72" cy="64" rx="34" ry="18" fill="url(#pz-gloss)" opacity=".35" transform="rotate(-30 72 64)"/>`;
  return `${s}</svg>`;
})();

/** Queso derretido: charcos de mozzarella que dejan ver un poco de salsa, con puntos dorados del horno. */
export function cheeseSvg(layer: number): string {
  const r = rng(77 + layer * 13);
  let s = `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false"><g clip-path="url(#pz-sauce-clip)">`;
  const pools = layer === 0 ? 46 : 22;
  for (let i = 0; i < pools; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 70;
    const cx = 100 + Math.cos(a) * d;
    const cy = 100 + Math.sin(a) * d;
    const rad = 9 + r() * 10;
    s += `<path d="${blob(cx, cy, rad, rad * (0.75 + r() * 0.3), r, 0.18, 9, r() * 3)}" fill="url(#pz-cheese)" opacity="${f(0.86 + r() * 0.14)}"/>`;
  }
  for (let i = 0; i < (layer === 0 ? 22 : 12); i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 66;
    s += `<ellipse cx="${f(100 + Math.cos(a) * d)}" cy="${f(100 + Math.sin(a) * d)}" rx="${f(1.5 + r() * 3.5)}" ry="${f(1.2 + r() * 2.5)}" fill="#d89a4a" opacity="${f(0.35 + r() * 0.4)}"/>`;
  }
  s += specks(100, 100, 66, 66, r, 18, [0.6, 1.3], "#fffef6", 0.65);
  return `${s}</g></svg>`;
}

const sh = (cx: number, cy: number, rx: number, ry: number) => `<ellipse cx="${cx + 3}" cy="${cy + 4}" rx="${rx}" ry="${ry}" fill="url(#pz-sh)"/>`;

/** Una pieza de ingrediente sobre la pizza (cuadro de 100 × 100). */
export function toppingSvg(kind: Topping, seed: number): string {
  const r = rng(seed * 6007 + 11);
  let b = "";
  switch (kind) {
    case "pepperoni":
      b += sh(50, 50, 42, 42);
      b += `<path d="${blob(50, 50, 41, 41, r, 0.04, 14)}" fill="#6e140a"/>`;
      b += `<path d="${blob(50, 50, 36, 36, r, 0.05, 14)}" fill="url(#pz-pep)"/>`;
      b += specks(50, 50, 28, 28, r, 14, [1.4, 3.4], "#f0b9a6", 0.75);
      b += specks(50, 50, 28, 28, r, 6, [1, 2], "#5a0f06", 0.5);
      b += `<ellipse cx="38" cy="36" rx="14" ry="8" fill="url(#pz-gloss)" transform="rotate(-28 38 36)"/>`;
      b += `<path d="M18 62q20 22 50 18" stroke="#3d0904" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round"/>`;
      break;
    case "champinon":
      b += sh(50, 52, 38, 34);
      b += `<path d="M14 50c0-22 16-36 36-36s36 14 36 36c0 6-6 9-14 9H60v22c0 6-4 9-10 9s-10-3-10-9V59H28c-8 0-14-3-14-9z" fill="url(#pz-mush)" stroke="#6b4b2a" stroke-width="2"/>`;
      b += `<path d="M22 48c2-16 14-26 28-26s26 10 28 26" stroke="#8c6a44" stroke-width="1.6" fill="none" opacity=".6"/>`;
      for (let i = 0; i < 7; i++) b += `<path d="M${30 + i * 6.5} 52v-${f(10 + r() * 10)}" stroke="#a48660" stroke-width="1" opacity=".5"/>`;
      break;
    case "aceituna":
    case "aceitunaVerde": {
      const dark = kind === "aceituna";
      b += sh(50, 50, 36, 36);
      b += `<circle cx="50" cy="50" r="28" fill="none" stroke="${dark ? "#1b1719" : "#6f7d2a"}" stroke-width="17"/>`;
      b += `<path d="M30 36a26 26 0 0 1 30-12" stroke="#fff" stroke-width="4" fill="none" opacity="${dark ? 0.45 : 0.35}" stroke-linecap="round"/>`;
      b += `<circle cx="50" cy="50" r="19.5" fill="none" stroke="${dark ? "#000" : "#4a5614"}" stroke-width="1.5" opacity=".6"/>`;
      break;
    }
    case "cebolla":
      b += `<path d="M14 66a36 36 0 0 1 72 0" stroke="#7b2a5c" stroke-width="9" fill="none" stroke-linecap="round"/>`;
      b += `<path d="M14 66a36 36 0 0 1 72 0" stroke="#e9c9dc" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`;
      b += `<path d="M28 68a22 22 0 0 1 44 0" stroke="#9a3a72" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/>`;
      b += `<path d="M28 68a22 22 0 0 1 44 0" stroke="#f4dbe8" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>`;
      break;
    case "pimiento":
      b += `<path d="M10 56q40 -${f(26 + r() * 10)} 80 0" stroke="#1f5a15" stroke-width="14" fill="none" stroke-linecap="round"/>`;
      b += `<path d="M10 56q40 -${f(26 + r() * 10)} 80 0" stroke="#3f8f26" stroke-width="9" fill="none" stroke-linecap="round"/>`;
      b += `<path d="M18 50q32 -20 64 0" stroke="#bfe39a" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/>`;
      break;
    case "tomate":
      b += sh(50, 50, 42, 42);
      b += `<circle cx="50" cy="50" r="40" fill="#c92a1a"/><circle cx="50" cy="50" r="35" fill="#e2452c"/>`;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        b += `<ellipse cx="${f(50 + Math.cos(a) * 19)}" cy="${f(50 + Math.sin(a) * 19)}" rx="10" ry="7" fill="#f47c55" transform="rotate(${f(a * 57.3)} ${f(50 + Math.cos(a) * 19)} ${f(50 + Math.sin(a) * 19)})"/>`;
        b += `<circle cx="${f(50 + Math.cos(a) * 20)}" cy="${f(50 + Math.sin(a) * 20)}" r="2" fill="#f6d48a"/>`;
      }
      b += `<circle cx="50" cy="50" r="7" fill="#d23a22"/>`;
      b += `<ellipse cx="36" cy="34" rx="12" ry="6" fill="url(#pz-gloss)" transform="rotate(-30 36 34)"/>`;
      break;
    case "albahaca":
      b += `<path d="M14 54C26 26 66 18 88 44 70 74 30 80 14 54z" fill="#2f7a22"/>`;
      b += `<path d="M14 54C26 26 66 18 88 44" fill="none" stroke="#5aa83a" stroke-width="3" opacity=".7"/>`;
      b += `<path d="M18 54Q52 44 86 45" stroke="#bfe39a" stroke-width="1.6" fill="none" opacity=".7"/>`;
      b += `<path d="M38 50l-6-10M54 48l-4-12M66 47l-2-10M40 52l-4 10M56 50l-2 12" stroke="#1d5214" stroke-width="1.2" opacity=".6"/>`;
      break;
    case "jamon":
      b += sh(50, 50, 38, 38);
      b += `<path d="${blob(50, 50, 38, 34, r, 0.08, 8, 0.4)}" fill="#ea8f93" stroke="#c4606a" stroke-width="2"/>`;
      b += `<path d="M18 40q30 -8 64 2" stroke="#fbe1dd" stroke-width="5" fill="none" opacity=".75" stroke-linecap="round"/>`;
      b += `<ellipse cx="40" cy="36" rx="12" ry="6" fill="url(#pz-gloss)"/>`;
      break;
    case "bacon":
      b += `<path d="M8 50q10 -14 21 0t21 0 21 0 21 0" stroke="#6e1d10" stroke-width="22" fill="none" stroke-linecap="round"/>`;
      b += `<path d="M8 50q10 -14 21 0t21 0 21 0 21 0" stroke="#b33f25" stroke-width="17" fill="none" stroke-linecap="round"/>`;
      b += `<path d="M8 46q10 -14 21 0t21 0 21 0 21 0" stroke="#f3d2bb" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/>`;
      b += `<path d="M8 56q10 -14 21 0t21 0 21 0 21 0" stroke="#f3d2bb" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".6"/>`;
      break;
    case "pollo":
      b += sh(50, 50, 36, 32);
      b += `<path d="${blob(50, 50, 36, 30, r, 0.14, 9)}" fill="#e6c08a" stroke="#a87238" stroke-width="2"/>`;
      b += `<path d="M30 40l36 22M26 52l30 18" stroke="#7a4a1c" stroke-width="4" opacity=".55" stroke-linecap="round"/>`;
      b += `<ellipse cx="40" cy="38" rx="10" ry="5" fill="url(#pz-gloss)"/>`;
      break;
    case "maiz":
      b += sh(50, 50, 32, 30);
      b += `<path d="M24 30q26 -14 52 0q8 26 -4 44q-22 10 -44 0q-12 -18 -4 -44z" fill="#f2c233" stroke="#c99512" stroke-width="3"/>`;
      b += `<ellipse cx="42" cy="38" rx="10" ry="7" fill="#fff6c4" opacity=".6"/>`;
      break;
    case "pina":
      b += sh(50, 50, 36, 32);
      b += `<path d="M18 74L30 22h40l12 52z" fill="#f4d457" stroke="#d1a52a" stroke-width="3" stroke-linejoin="round"/>`;
      b += `<path d="M36 30l-4 38M50 28v42M64 30l4 38" stroke="#e4bb3a" stroke-width="2" opacity=".8"/>`;
      b += `<path d="M30 30h40" stroke="#fff8c8" stroke-width="3" opacity=".7"/>`;
      break;
    case "chorizo":
      return pieceSvg("chorizo", seed);
    default:
      b += sh(50, 50, 34, 32);
      b += `<path d="${blob(50, 50, 34, 31, r, 0.12, 10)}" fill="#e3cfa6" stroke="#9c7c4a" stroke-width="2"/>`;
      b += `<ellipse cx="40" cy="38" rx="11" ry="6" fill="url(#pz-gloss)"/>`;
  }
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${b}</svg>`;
}

/* =====================================================================
   HAMBURGUESA (vista de lado, capa sobre capa)
   ===================================================================== */

export type Layer =
  | "panAbajo"
  | "panArriba"
  | "carne"
  | "queso"
  | "lechuga"
  | "tomate"
  | "cebolla"
  | "bacon"
  | "pepinillo"
  | "huevo"
  | "jamon"
  | "aguacate"
  | "pollo"
  | "salsa"
  | "generic";

export function layerKind(name: string): Layer {
  const n = norm(name);
  if (/carne|res|beef|patty|smash|hamburguesa/.test(n)) return "carne";
  if (/pollo|chicken/.test(n)) return "pollo";
  if (/queso|cheddar|cheese|gouda/.test(n)) return "queso";
  if (/lechuga|lettuce|rucula/.test(n)) return "lechuga";
  if (/tomate|tomato/.test(n)) return "tomate";
  if (/cebolla|onion/.test(n)) return "cebolla";
  if (/bacon|tocino|tocineta|beicon/.test(n)) return "bacon";
  if (/pepinillo|pickle|pepino/.test(n)) return "pepinillo";
  if (/huevo|egg/.test(n)) return "huevo";
  if (/jamon|ham/.test(n)) return "jamon";
  if (/aguacate|avocado|guacamole/.test(n)) return "aguacate";
  if (/salsa|ketchup|mostaza|mayo|bbq/.test(n)) return "salsa";
  return "generic";
}

/**
 * Alto de cada capa (el ancho del pan es 200), cuánto se mete bajo la capa de encima
 * y cuánto se hunde sobre la de abajo (sink: el queso cuelga sobre la carne).
 */
export const LAYER_SPEC: Record<Layer, { h: number; overlap: number; sink?: number }> = {
  panAbajo: { h: 38, overlap: 11 },
  panArriba: { h: 74, overlap: 0 },
  carne: { h: 32, overlap: 6 },
  pollo: { h: 30, overlap: 6 },
  // El queso es una lámina arriba con gotas que cuelgan: la capa de encima apoya sobre la lámina, no la tapa
  queso: { h: 26, overlap: 6, sink: 12 },
  lechuga: { h: 24, overlap: 10 },
  tomate: { h: 16, overlap: 4 },
  cebolla: { h: 13, overlap: 4 },
  bacon: { h: 16, overlap: 6 },
  pepinillo: { h: 12, overlap: 4 },
  huevo: { h: 26, overlap: 10 },
  jamon: { h: 14, overlap: 5 },
  aguacate: { h: 16, overlap: 5 },
  salsa: { h: 14, overlap: 9 },
  generic: { h: 18, overlap: 4 },
};

export const BURGER_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<linearGradient id="bg-bun-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9a55a"/><stop offset=".45" stop-color="#cf7f34"/><stop offset=".9" stop-color="#a45a1f"/><stop offset="1" stop-color="#f3d7a6"/></linearGradient>
<radialGradient id="bg-bun-shine" cx=".35" cy=".25" r=".55"><stop offset="0" stop-color="#fff2d6" stop-opacity=".75"/><stop offset="1" stop-color="#fff2d6" stop-opacity="0"/></radialGradient>
<linearGradient id="bg-bun-bot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e0b4"/><stop offset=".25" stop-color="#e8b26a"/><stop offset=".7" stop-color="#c47c36"/><stop offset="1" stop-color="#96561f"/></linearGradient>
<linearGradient id="bg-meat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b3a1f"/><stop offset=".35" stop-color="#4a2410"/><stop offset=".75" stop-color="#3a1a0a"/><stop offset="1" stop-color="#28110a"/></linearGradient>
<linearGradient id="bg-chick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6a957"/><stop offset=".5" stop-color="#c47a2c"/><stop offset="1" stop-color="#8c4e16"/></linearGradient>
<linearGradient id="bg-cheese" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd35a"/><stop offset="1" stop-color="#f0a922"/></linearGradient>
<linearGradient id="bg-tom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0533a"/><stop offset="1" stop-color="#b3200f"/></linearGradient>
<linearGradient id="bg-let" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a6dc5a"/><stop offset=".6" stop-color="#5fae2e"/><stop offset="1" stop-color="#3b7f1c"/></linearGradient>
<filter id="bg-crumb" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="2" seed="5"/><feColorMatrix type="matrix" values="0 0 0 0 .1  0 0 0 0 .04  0 0 0 0 .01  0 0 0 2.4 -1.1"/></filter>
</defs></svg>`;

/** Una capa de la hamburguesa vista de lado (ancho 200, alto según la capa). */
export function layerSvg(kind: Layer, seed: number): string {
  const { h } = LAYER_SPEC[kind];
  const r = rng(seed * 4093 + 7);
  let b = "";
  switch (kind) {
    case "panArriba": {
      b += `<path d="M8 66C8 22 52 4 100 4s92 18 92 62c0 6-4 8-10 8H18c-6 0-10-2-10-8z" fill="url(#bg-bun-top)"/>`;
      b += `<path d="M8 66C8 22 52 4 100 4s92 18 92 62" fill="url(#bg-bun-shine)"/>`;
      b += `<path d="M12 68h176" stroke="#f5dcae" stroke-width="5" stroke-linecap="round" opacity=".9"/>`;
      // ajonjolí
      for (let i = 0; i < 26; i++) {
        const x = 30 + r() * 140;
        const top = 66 - Math.sqrt(Math.max(0, 1 - ((x - 100) / 92) ** 2)) * 60;
        const y = top + 6 + r() * 22;
        b += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="2.6" ry="1.3" fill="#fff4d8" stroke="#d6a868" stroke-width=".5" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})"/>`;
      }
      break;
    }
    case "panAbajo":
      b += `<path d="M10 6h180c4 0 6 3 5 7l-4 16c-2 6-8 8-16 8H25c-8 0-14-2-16-8L5 13c-1-4 1-7 5-7z" fill="url(#bg-bun-bot)"/>`;
      b += `<path d="M10 7h180" stroke="#fbeed0" stroke-width="5" stroke-linecap="round"/>`;
      break;
    case "carne":
    case "pollo": {
      const meat = kind === "carne";
      b += `<path d="M6 ${f(10 + r() * 3)}Q12 3 30 4L170 3Q190 4 194 12L195 22Q192 31 174 31L28 31Q8 30 5 22Z" fill="url(#${meat ? "bg-meat" : "bg-chick"})"/>`;
      b += `<rect x="4" y="2" width="192" height="30" filter="url(#bg-crumb)" opacity="${meat ? 0.8 : 0.4}"/>`;
      b += specks(100, 17, 88, 10, r, 22, [0.8, 2.2], meat ? "#8a4e2a" : "#f2c27a", 0.6);
      b += `<path d="M14 7Q100 1 186 7" stroke="${meat ? "#9a5a32" : "#f6cf8e"}" stroke-width="2.5" fill="none" opacity=".6" stroke-linecap="round"/>`;
      break;
    }
    case "queso":
      b += `<path d="M2 4h196l-2 7c-6 2-8 4-9 9-1 4-3 6-6 6s-4-3-5-7c-1-3-3-4-6-4H34c-4 0-6 2-7 6-1 5-3 8-6 8s-5-4-5-9c0-4-2-6-6-7L2 11z" fill="url(#bg-cheese)"/>`;
      b += `<path d="M4 5h192" stroke="#ffe99a" stroke-width="2.5" stroke-linecap="round"/>`;
      b += `<ellipse cx="${f(60 + r() * 80)}" cy="9" rx="10" ry="1.6" fill="#fff4bf" opacity=".7"/>`;
      break;
    case "lechuga": {
      let d = "M2 12";
      for (let x = 2; x < 198; x += 12) d += `q6 ${f(-8 - r() * 6)} 12 0`;
      d += `L198 ${f(18 + r() * 3)}`;
      for (let x = 198; x > 2; x -= 12) d += `q-6 ${f(6 + r() * 5)} -12 0`;
      b += `<path d="${d}Z" fill="url(#bg-let)"/>`;
      b += `<path d="M10 13Q100 9 190 13" stroke="#d9f5a8" stroke-width="1.6" fill="none" opacity=".7"/>`;
      break;
    }
    case "tomate":
      b += `<rect x="10" y="2" width="180" height="13" rx="6.5" fill="url(#bg-tom)"/>`;
      b += `<rect x="20" y="4" width="160" height="4" rx="2" fill="#ff9d80" opacity=".55"/>`;
      for (let i = 0; i < 6; i++) b += `<ellipse cx="${30 + i * 28}" cy="9" rx="5" ry="2.4" fill="#f9c18a" opacity=".55"/>`;
      break;
    case "cebolla":
      for (let i = 0; i < 4; i++) {
        const x = 22 + i * 46 + r() * 6;
        b += `<ellipse cx="${f(x)}" cy="6.5" rx="24" ry="5" fill="#f4e6f0" stroke="#9a3a72" stroke-width="2.4"/>`;
      }
      break;
    case "bacon":
      b += `<path d="M6 8q16 -8 32 0t32 0 32 0 32 0 32 0 26 0" stroke="#7a2214" stroke-width="10" fill="none" stroke-linecap="round"/>`;
      b += `<path d="M6 7q16 -8 32 0t32 0 32 0 32 0 32 0 26 0" stroke="#c0472b" stroke-width="6" fill="none" stroke-linecap="round"/>`;
      b += `<path d="M6 6q16 -8 32 0t32 0 32 0 32 0 32 0 26 0" stroke="#f6d4bd" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/>`;
      break;
    case "pepinillo":
      for (let i = 0; i < 5; i++) {
        const x = 24 + i * 38;
        b += `<ellipse cx="${x}" cy="6" rx="18" ry="4.6" fill="#5b7d22" stroke="#33500f" stroke-width="1.6"/><ellipse cx="${x}" cy="5" rx="12" ry="2" fill="#b4c96a" opacity=".7"/>`;
      }
      break;
    case "huevo":
      b += `<path d="M4 18q8 -14 40 -12t70 -2 52 4 30 10q-4 6 -30 6H34q-26 0 -30 -6z" fill="#fffaf0" stroke="#e8dcc4" stroke-width="1.4"/>`;
      b += `<ellipse cx="${f(92 + r() * 16)}" cy="10" rx="30" ry="10" fill="#f6a91c"/><ellipse cx="92" cy="6" rx="12" ry="3.5" fill="#ffe08a" opacity=".8"/>`;
      break;
    case "jamon":
      b += `<path d="M6 4q94 -4 188 0l-3 7q-90 6 -182 0z" fill="#ec959a" stroke="#c4606a" stroke-width="1.6"/>`;
      b += `<path d="M10 5q90 -3 180 0" stroke="#fde3e0" stroke-width="2" fill="none"/>`;
      break;
    case "aguacate":
      for (let i = 0; i < 4; i++) {
        const x = 30 + i * 46;
        b += `<path d="M${x - 24} 8q24 -10 48 0q-24 9 -48 0z" fill="#b7d36a" stroke="#3e5d1a" stroke-width="2.2"/>`;
      }
      break;
    case "salsa":
      b += `<path d="M6 3h188l-6 4c-4 1-5 4-6 7-1 2-3 2-3 0-1-4-3-6-8-6H58c-5 0-6 3-7 6-1 2-3 2-3 0-1-4-3-6-8-6H14z" fill="#d23a1f"/>`;
      b += `<path d="M10 4h180" stroke="#ff8c6b" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>`;
      break;
    default:
      b += `<rect x="10" y="3" width="180" height="13" rx="6" fill="#d9c39a" stroke="#9c7c4a" stroke-width="1.4"/>`;
  }
  return `<svg viewBox="0 0 200 ${h}" preserveAspectRatio="none" aria-hidden="true" focusable="false">${b}</svg>`;
}
