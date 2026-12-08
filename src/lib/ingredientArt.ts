/**
 * Dibujos realistas (vistos desde arriba) de los ingredientes de la picada y de la tabla de madera.
 * Todo son textos SVG puros, sin React: así el mismo dibujo sirve en la carta y en las vistas previas.
 * Cada pieza lleva una "semilla": dos tostones nunca salen idénticos.
 */

export type Kind =
  | "toston"
  | "yuca"
  | "chicharron"
  | "mariquita"
  | "queso"
  | "jamon"
  | "aceituna"
  | "croqueta"
  | "fritura"
  | "chorizo"
  | "pan"
  | "generic";

const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function ingredientKind(name: string): Kind {
  const n = norm(name);
  if (/toston|platano|maduro/.test(n)) return "toston";
  if (/yuca/.test(n)) return "yuca";
  if (/chicharr|cerdo|masa de cerdo/.test(n)) return "chicharron";
  if (/mariquita|chips|papas/.test(n)) return "mariquita";
  if (/queso/.test(n)) return "queso";
  if (/jamon|lomo|embutido|bacon|tocino/.test(n)) return "jamon";
  if (/aceituna|oliva/.test(n)) return "aceituna";
  if (/croqueta/.test(n)) return "croqueta";
  if (/fritur|bunuelo|bolita|empanad/.test(n)) return "fritura";
  if (/chorizo|salchicha|longaniza/.test(n)) return "chorizo";
  if (/\bpan\b|tostada/.test(n)) return "pan";
  return "generic";
}

/** Tamaño de una pieza, en % del ancho de la tabla. */
export const PIECE_SIZE: Record<Kind, number> = {
  toston: 17,
  yuca: 25,
  chicharron: 16,
  mariquita: 19,
  queso: 12,
  jamon: 21,
  aceituna: 9.5,
  croqueta: 19,
  fritura: 13,
  chorizo: 12,
  pan: 19,
  generic: 15,
};

const DEFAULT_PIECES: Record<Kind, number> = {
  toston: 4,
  yuca: 4,
  chicharron: 5,
  mariquita: 6,
  queso: 4,
  jamon: 3,
  aceituna: 6,
  croqueta: 3,
  fritura: 4,
  chorizo: 5,
  pan: 3,
  generic: 3,
};

/** Las piezas que trae una porción: "4 unidades" → 4. "1 porción" o vacío → lo normal para ese ingrediente. */
export function piecesPerPortion(kind: Kind, portion: string): number {
  const m = /(\d+)\s*(u\b|uds?\b|unidad|pieza|lasca|lonja|rodaja|loncha|trozo|bolita|tost)/.exec(norm(portion || ""));
  const n = m ? Number(m[1]) : DEFAULT_PIECES[kind];
  return Math.max(1, Math.min(6, n));
}

/** Piezas alargadas: en la tabla se acomodan casi paralelas, como las pondría un cocinero. */
export const LONG_KINDS: ReadonlySet<Kind> = new Set<Kind>(["yuca", "croqueta", "mariquita"]);

/** Generador pseudoaleatorio con semilla (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const f = (n: number) => Math.round(n * 10) / 10;

/** Contorno orgánico cerrado alrededor de (cx, cy). */
export function blob(cx: number, cy: number, rx: number, ry: number, r: () => number, amp: number, points = 12, tilt = 0): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2 + tilt;
    const k = 1 + (r() * 2 - 1) * amp;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  const mid = (p: [number, number], q: [number, number]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const start = mid(pts[points - 1], pts[0]);
  let d = `M${f(start[0])} ${f(start[1])}`;
  for (let i = 0; i < points; i++) {
    const p = pts[i];
    const m = mid(p, pts[(i + 1) % points]);
    d += `Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`;
  }
  return `${d}Z`;
}

/** Puntitos dentro de una elipse (migas de pan rallado, sal, grasa). */
export function specks(cx: number, cy: number, rx: number, ry: number, r: () => number, n: number, size: [number, number], fill: string, opacity: number): string {
  let out = "";
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const s = size[0] + r() * (size[1] - size[0]);
    out += `<ellipse cx="${f(cx + Math.cos(a) * rx * d)}" cy="${f(cy + Math.sin(a) * ry * d)}" rx="${f(s)}" ry="${f(s * (0.6 + r() * 0.5))}" fill="${fill}" opacity="${opacity}"/>`;
  }
  return out;
}

/** Sombra suave bajo la pieza (sin filtros, para que vaya fluido en teléfonos viejos). */
const shadow = (cx: number, cy: number, rx: number, ry: number) =>
  `<ellipse cx="${cx + 3}" cy="${cy + 5}" rx="${rx}" ry="${ry}" fill="url(#ia-sh)"/>`;

/** Degradados compartidos. Se pintan una sola vez por página con <IngredientDefs/>. */
export const DEFS_SVG = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<radialGradient id="ia-sh"><stop offset="0" stop-color="#1e0f05" stop-opacity=".62"/><stop offset=".55" stop-color="#1e0f05" stop-opacity=".3"/><stop offset="1" stop-color="#1e0f05" stop-opacity="0"/></radialGradient>
<radialGradient id="ia-gloss" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".4" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="ia-tos" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#f8dc8c"/><stop offset=".5" stop-color="#ecbd52"/><stop offset=".82" stop-color="#cf8f2e"/><stop offset="1" stop-color="#94581a"/></radialGradient>
<linearGradient id="ia-yuca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbeab8"/><stop offset=".45" stop-color="#efcd7c"/><stop offset=".85" stop-color="#cf9a45"/><stop offset="1" stop-color="#a26a26"/></linearGradient>
<radialGradient id="ia-chi" cx=".4" cy=".38" r=".66"><stop offset="0" stop-color="#f5cd8a"/><stop offset=".45" stop-color="#e0a050"/><stop offset=".85" stop-color="#b0631f"/><stop offset="1" stop-color="#7c3f12"/></radialGradient>
<radialGradient id="ia-mar" cx=".45" cy=".42" r=".6"><stop offset="0" stop-color="#fbeaa6"/><stop offset=".7" stop-color="#f1d27a"/><stop offset=".92" stop-color="#d9a240"/><stop offset="1" stop-color="#b07a26"/></radialGradient>
<linearGradient id="ia-que" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fdeaa4"/><stop offset=".6" stop-color="#f5d26a"/><stop offset="1" stop-color="#e5b544"/></linearGradient>
<radialGradient id="ia-jam" cx=".45" cy=".4" r=".65"><stop offset="0" stop-color="#f7b9b6"/><stop offset=".55" stop-color="#e98d90"/><stop offset="1" stop-color="#c4606a"/></radialGradient>
<radialGradient id="ia-ace" cx=".36" cy=".32" r=".7"><stop offset="0" stop-color="#b4be5a"/><stop offset=".5" stop-color="#7d8a2a"/><stop offset="1" stop-color="#3d4812"/></radialGradient>
<linearGradient id="ia-cro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eeb469"/><stop offset=".4" stop-color="#d1893a"/><stop offset=".8" stop-color="#a65d1f"/><stop offset="1" stop-color="#7a3f12"/></linearGradient>
<radialGradient id="ia-fri" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#f3c47a"/><stop offset=".5" stop-color="#d28a38"/><stop offset="1" stop-color="#83440f"/></radialGradient>
<radialGradient id="ia-cho" cx=".42" cy=".4" r=".62"><stop offset="0" stop-color="#c84a35"/><stop offset=".7" stop-color="#a22e1f"/><stop offset="1" stop-color="#6e1a10"/></radialGradient>
<radialGradient id="ia-pan" cx=".45" cy=".42" r=".62"><stop offset="0" stop-color="#f8e4b6"/><stop offset=".65" stop-color="#ecc888"/><stop offset="1" stop-color="#cf9852"/></radialGradient>
<radialGradient id="ia-gen" cx=".4" cy=".38" r=".66"><stop offset="0" stop-color="#f1e4c8"/><stop offset=".7" stop-color="#d9c39a"/><stop offset="1" stop-color="#a88b5c"/></radialGradient>
</defs></svg>`;

/** Una pieza, vista desde arriba, en un cuadro de 100 × 100. */
export function pieceSvg(kind: Kind, seed: number): string {
  const r = rng(seed * 7919 + 17);
  let body = "";
  switch (kind) {
    case "toston": {
      const edge = blob(50, 50, 39, 37, r, 0.09, 13);
      body += shadow(50, 50, 40, 38);
      body += `<path d="${edge}" fill="url(#ia-tos)" stroke="#8a5216" stroke-width="1.4" stroke-opacity=".55"/>`;
      // fibras del plátano aplastado
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + r() * 0.3;
        const l = 22 + r() * 10;
        const bend = (r() - 0.5) * 8;
        body += `<path d="M${f(50 + Math.cos(a) * 5)} ${f(50 + Math.sin(a) * 5)}q${f(Math.cos(a + 0.6) * bend)} ${f(Math.sin(a + 0.6) * bend)} ${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}" stroke="#b5762a" stroke-width="1.3" fill="none" opacity=".32" stroke-linecap="round"/>`;
      }
      body += `<path d="${blob(50, 50, 9, 8, r, 0.2, 8)}" fill="#c4842c" opacity=".35"/>`;
      body += specks(50, 50, 30, 28, r, 4, [3, 6], "#a8621c", 0.28);
      body += `<ellipse cx="38" cy="36" rx="15" ry="9" fill="url(#ia-gloss)" transform="rotate(-32 38 36)"/>`;
      body += specks(50, 50, 30, 28, r, 7, [0.8, 1.4], "#fffdf6", 0.9);
      break;
    }
    case "yuca": {
      const d = blob(50, 50, 44, 10.5, r, 0.07, 14);
      body += shadow(50, 50, 45, 12);
      body += `<path d="${d}" fill="url(#ia-yuca)" stroke="#9a6524" stroke-width="1" stroke-opacity=".5"/>`;
      body += `<path d="M14 46.5q18 -3 36 -1t34 0" stroke="#fff6d8" stroke-width="2.2" fill="none" opacity=".55" stroke-linecap="round"/>`;
      body += `<path d="M18 53q20 2 34 0t28 1" stroke="#c78a35" stroke-width="1" fill="none" opacity=".45" stroke-linecap="round"/>`;
      body += specks(50, 50, 38, 7, r, 6, [1.2, 3], "#c07f2e", 0.45);
      body += `<ellipse cx="9" cy="50" rx="4" ry="8" fill="#b37a30" opacity=".5"/><ellipse cx="91" cy="50" rx="4" ry="8" fill="#b37a30" opacity=".5"/>`;
      break;
    }
    case "chicharron": {
      const d = blob(50, 50, 40, 33, r, 0.2, 11, r() * 3);
      body += shadow(50, 50, 40, 34);
      body += `<path d="${d}" fill="url(#ia-chi)" stroke="#6b3510" stroke-width="1.2" stroke-opacity=".5"/>`;
      // ampollas de la piel inflada
      for (let i = 0; i < 16; i++) {
        const a = r() * Math.PI * 2;
        const dd = Math.sqrt(r()) * 0.78;
        const x = 50 + Math.cos(a) * 36 * dd;
        const y = 50 + Math.sin(a) * 28 * dd;
        const s = 2.5 + r() * 4.5;
        body += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s)}" ry="${f(s * 0.8)}" fill="#fbe2ae" opacity=".5" stroke="#9c5418" stroke-width=".8" stroke-opacity=".35"/>`;
      }
      body += `<path d="M${f(26 + r() * 6)} ${f(44 + r() * 6)}q14 ${f(6 + r() * 6)} ${f(26 + r() * 10)} ${f(-2 + r() * 8)}" stroke="#7c3f12" stroke-width="2" fill="none" opacity=".45" stroke-linecap="round"/>`;
      body += `<ellipse cx="40" cy="37" rx="14" ry="8" fill="url(#ia-gloss)" transform="rotate(-25 40 37)"/>`;
      break;
    }
    case "mariquita": {
      const d = blob(50, 50, 44, 18, r, 0.06, 14);
      body += shadow(50, 50, 42, 15);
      body += `<path d="${d}" fill="url(#ia-mar)" stroke="#b07a26" stroke-width="1.3" stroke-opacity=".6"/>`;
      body += specks(50, 50, 34, 11, r, 9, [1, 2.6], "#fff8d8", 0.55);
      body += specks(50, 50, 34, 11, r, 3, [1.2, 2.4], "#b47622", 0.35);
      body += `<path d="M16 44q34 -10 68 0" stroke="#fff" stroke-width="2.4" fill="none" opacity=".3" stroke-linecap="round"/>`;
      break;
    }
    case "queso": {
      // dado de queso visto un poco de lado: cara de arriba clara, dos caras con sombra
      const j = () => (r() - 0.5) * 3;
      const t = [[18 + j(), 34 + j()], [54 + j(), 18 + j()], [86 + j(), 36 + j()], [50 + j(), 52 + j()]];
      const h = 32;
      body += `<path d="M${f(t[0][0] + 6)} ${f(t[0][1] + h + 6)}L${f(t[3][0] + 6)} ${f(t[3][1] + h + 10)}L${f(t[2][0] + 6)} ${f(t[2][1] + h + 6)}L${f(t[2][0] + 6)} ${f(t[2][1] + 4)}Z" fill="url(#ia-sh)"/>`;
      body += `<path d="M${f(t[0][0])} ${f(t[0][1])}L${f(t[3][0])} ${f(t[3][1])}L${f(t[3][0])} ${f(t[3][1] + h)}L${f(t[0][0])} ${f(t[0][1] + h)}Z" fill="#eec558"/>`;
      body += `<path d="M${f(t[3][0])} ${f(t[3][1])}L${f(t[2][0])} ${f(t[2][1])}L${f(t[2][0])} ${f(t[2][1] + h)}L${f(t[3][0])} ${f(t[3][1] + h)}Z" fill="#d6a435"/>`;
      body += `<path d="M${t.map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}Z" fill="url(#ia-que)"/>`;
      body += `<path d="M${f(t[0][0])} ${f(t[0][1])}L${f(t[3][0])} ${f(t[3][1])}L${f(t[2][0])} ${f(t[2][1])}" stroke="#fff3c4" stroke-width="1.4" fill="none" opacity=".8" stroke-linejoin="round"/>`;
      body += `<path d="M${f(t[3][0])} ${f(t[3][1])}V${f(t[3][1] + h)}" stroke="#b9861f" stroke-width="1" opacity=".6"/>`;
      // ojos del queso en las caras
      for (let i = 0; i < 4; i++) {
        const side = i % 2 === 0;
        const x = side ? 24 + r() * 20 : 56 + r() * 24;
        const y = (side ? 46 : 46) + r() * 22;
        const s = 1.6 + r() * 2;
        body += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(s)}" ry="${f(s * 0.85)}" fill="${side ? "#c99528" : "#b5831c"}"/>`;
      }
      body += `<ellipse cx="${f(48 + r() * 10)}" cy="${f(32 + r() * 4)}" rx="2.4" ry="1.4" fill="#e0b040" opacity=".7"/>`;
      break;
    }
    case "jamon": {
      const d = blob(50, 50, 41, 33, r, 0.1, 12, r());
      body += shadow(50, 50, 40, 33);
      body += `<path d="${d}" fill="url(#ia-jam)" stroke="#b34f5a" stroke-width="1" stroke-opacity=".5"/>`;
      // borde de grasa y pliegues de la lasca doblada
      body += `<path d="M14 ${f(52 + r() * 6)}q10 ${f(22 + r() * 6)} 36 ${f(28 + r() * 4)}q24 -2 36 -24" stroke="#fbe6e0" stroke-width="5.5" fill="none" opacity=".85" stroke-linecap="round"/>`;
      body += `<path d="M26 ${f(30 + r() * 8)}q20 ${f(14 + r() * 6)} 44 ${f(2 + r() * 6)}" stroke="#bd5361" stroke-width="2.2" fill="none" opacity=".55" stroke-linecap="round"/>`;
      body += `<path d="M28 ${f(26 + r() * 8)}q20 ${f(14 + r() * 6)} 44 ${f(2 + r() * 6)}" stroke="#ffd8d4" stroke-width="2" fill="none" opacity=".45" stroke-linecap="round"/>`;
      body += `<path d="M30 ${f(56 + r() * 6)}q16 ${f(6 + r() * 4)} 36 -4" stroke="#bd5361" stroke-width="1.6" fill="none" opacity=".4" stroke-linecap="round"/>`;
      body += specks(50, 46, 26, 18, r, 5, [1, 2.2], "#f8d3cf", 0.6);
      body += `<ellipse cx="40" cy="34" rx="15" ry="8" fill="url(#ia-gloss)" transform="rotate(-18 40 34)"/>`;
      break;
    }
    case "aceituna": {
      body += shadow(50, 50, 34, 27);
      body += `<ellipse cx="50" cy="50" rx="36" ry="28" fill="url(#ia-ace)"/>`;
      body += `<ellipse cx="${f(72 + r() * 3)}" cy="50" rx="9" ry="11" fill="#5a1309"/><ellipse cx="${f(73 + r() * 3)}" cy="50" rx="6.5" ry="8.5" fill="#c8301f"/><ellipse cx="72" cy="47" rx="2.5" ry="2" fill="#f27a62" opacity=".7"/>`;
      body += `<ellipse cx="36" cy="36" rx="12" ry="6" fill="#fff" opacity=".55" transform="rotate(-24 36 36)"/>`;
      body += `<ellipse cx="44" cy="66" rx="16" ry="4" fill="#24300a" opacity=".3"/>`;
      break;
    }
    case "croqueta": {
      const d = blob(50, 50, 44, 19, r, 0.05, 14);
      body += shadow(50, 50, 44, 20);
      body += `<path d="${d}" fill="url(#ia-cro)" stroke="#6b3510" stroke-width="1" stroke-opacity=".45"/>`;
      // pan rallado
      body += specks(50, 50, 40, 16, r, 34, [0.6, 1.6], "#f6cf8a", 0.8);
      body += specks(50, 50, 40, 16, r, 22, [0.6, 1.4], "#7c3f12", 0.55);
      body += `<path d="M16 41q34 -9 68 0" stroke="#fff" stroke-width="3" fill="none" opacity=".18" stroke-linecap="round"/>`;
      break;
    }
    case "fritura": {
      const d = blob(50, 50, 37, 36, r, 0.06, 12);
      body += shadow(50, 50, 38, 37);
      body += `<path d="${d}" fill="url(#ia-fri)"/>`;
      body += specks(50, 50, 32, 31, r, 30, [0.7, 1.7], "#f6d08e", 0.75);
      body += specks(50, 50, 32, 31, r, 18, [0.6, 1.4], "#6e3510", 0.5);
      body += `<ellipse cx="38" cy="36" rx="12" ry="8" fill="url(#ia-gloss)" transform="rotate(-30 38 36)"/>`;
      break;
    }
    case "chorizo": {
      body += shadow(50, 50, 38, 37);
      body += `<path d="${blob(50, 50, 38, 37, r, 0.04, 12)}" fill="#5b170d"/>`;
      body += `<path d="${blob(50, 50, 34, 33, r, 0.04, 12)}" fill="url(#ia-cho)"/>`;
      body += specks(50, 50, 28, 27, r, 16, [1.4, 3.6], "#f4d4c2", 0.88);
      body += specks(50, 50, 28, 27, r, 12, [0.6, 1.4], "#4e0d06", 0.55);
      body += `<ellipse cx="38" cy="35" rx="13" ry="7" fill="url(#ia-gloss)" transform="rotate(-28 38 35)"/>`;
      break;
    }
    case "pan": {
      body += shadow(50, 50, 42, 31);
      body += `<path d="${blob(50, 50, 43, 31, r, 0.05, 12)}" fill="#9b5a1c"/>`;
      body += `<path d="${blob(50, 50, 37, 25, r, 0.07, 12)}" fill="url(#ia-pan)"/>`;
      body += specks(50, 50, 30, 19, r, 16, [1, 2.8], "#d9ad6a", 0.6);
      body += `<path d="M28 44l16 14M44 38l18 16M60 36l14 12" stroke="#8a4f16" stroke-width="2.4" opacity=".28" stroke-linecap="round"/>`;
      break;
    }
    default: {
      body += shadow(50, 50, 34, 32);
      body += `<path d="${blob(50, 50, 34, 32, r, 0.1, 11)}" fill="url(#ia-gen)" stroke="#8a6c3c" stroke-width="1" stroke-opacity=".5"/>`;
      body += specks(50, 50, 24, 22, r, 8, [1, 2.4], "#fff7e6", 0.5);
      body += `<ellipse cx="40" cy="38" rx="12" ry="7" fill="url(#ia-gloss)" transform="rotate(-25 40 38)"/>`;
    }
  }
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${body}</svg>`;
}

/**
 * Zonas de la tabla (en %): el centro, un anillo de 6 y otro de 6 intercalado más afuera.
 * Cada ingrediente nuevo ocupa su propia zona, como se arma una tabla de verdad.
 */
export const ZONES: [number, number][] = (() => {
  const z: [number, number][] = [[50, 50]];
  for (let i = 0; i < 6; i++) {
    const a = (-90 + i * 60) * (Math.PI / 180);
    z.push([50 + Math.cos(a) * 25, 50 + Math.sin(a) * 25]);
  }
  for (let i = 0; i < 6; i++) {
    const a = (-60 + i * 60) * (Math.PI / 180);
    z.push([50 + Math.cos(a) * 32, 50 + Math.sin(a) * 32]);
  }
  return z;
})();

export type PieceSpot = { x: number; y: number; rot: number; size: number; seed: number };

/**
 * Dónde cae cada pieza de una porción. `nth` = cuántas porciones de ese ingrediente había antes:
 * la segunda porción se amontona al lado de la primera, no encima.
 */
export function layoutPortion(kind: Kind, pieces: number, zone: number, nth: number, seed: number, photo = false): PieceSpot[] {
  const r = rng(seed * 31 + 5);
  const [zx, zy] = ZONES[zone % ZONES.length];
  const size = photo ? 24 : PIECE_SIZE[kind];
  const spread = size * 0.36;
  const shiftA = r() * Math.PI * 2;
  const cx = zx + (nth ? Math.cos(shiftA) * spread * (0.9 + nth * 0.5) : 0);
  const cy = zy + (nth ? Math.sin(shiftA) * spread * (0.9 + nth * 0.5) : 0);
  const baseRot = r() * 180 - 90;
  const long = LONG_KINDS.has(kind);
  const out: PieceSpot[] = [];
  const n = photo ? 1 : pieces;
  for (let k = 0; k < n; k++) {
    let x: number;
    let y: number;
    if (long) {
      // en fila, casi paralelas
      const off = (k - (n - 1) / 2) * size * 0.34;
      const perp = ((baseRot + 90) * Math.PI) / 180;
      x = cx + Math.cos(perp) * off + (r() - 0.5) * 2;
      y = cy + Math.sin(perp) * off + (r() - 0.5) * 2;
    } else {
      const a = k * 2.4 + shiftA;
      const d = k === 0 ? 0 : spread * (0.55 + Math.sqrt(k) * 0.55);
      x = cx + Math.cos(a) * d;
      y = cy + Math.sin(a) * d;
    }
    // que nada se salga del canal de la tabla
    const dx = x - 50;
    const dy = y - 50;
    const dist = Math.hypot(dx, dy);
    const max = 38 - size * 0.32;
    if (dist > max) {
      x = 50 + (dx / dist) * max;
      y = 50 + (dy / dist) * max;
    }
    const rot = long ? baseRot + (r() - 0.5) * 22 : r() * 360;
    out.push({ x, y, rot, size: size * (0.92 + r() * 0.16), seed: seed * 10 + k });
  }
  return out;
}

/** Cómo se ve el ingrediente amontonado dentro de su cuenco (en % del cuenco). */
export function bowlSpots(kind: Kind): PieceSpot[] {
  const size = Math.min(64, PIECE_SIZE[kind] * 3.1);
  if (LONG_KINDS.has(kind)) {
    return [0, 1, 2].map((i) => ({ x: 50 + (i - 1) * 3, y: 30 + i * 20, rot: -18 + i * 10, size: size * 1.15, seed: i + 3 }));
  }
  const pts: [number, number][] =
    size > 38
      ? [[34, 36], [66, 38], [50, 66]]
      : [[33, 34], [64, 32], [50, 54], [30, 68], [69, 66]];
  return pts.map(([x, y], i) => ({ x, y, rot: i * 97 + 15, size, seed: i + 3 }));
}

/** Tabla redonda de madera con su canal para jugos, vista desde arriba. */
export const BOARD_SVG = `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
<defs>
<radialGradient id="ia-bd-cast" cx=".5" cy=".5" r=".5"><stop offset=".72" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
<radialGradient id="ia-bd-wood" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#d9a36a"/><stop offset=".55" stop-color="#c08449"/><stop offset="1" stop-color="#8e5627"/></radialGradient>
<linearGradient id="ia-bd-bevel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3cf9c"/><stop offset=".5" stop-color="#b5763d"/><stop offset="1" stop-color="#5c3313"/></linearGradient>
<radialGradient id="ia-bd-sheen" cx=".32" cy=".26" r=".55"><stop offset="0" stop-color="#fff4de" stop-opacity=".28"/><stop offset="1" stop-color="#fff4de" stop-opacity="0"/></radialGradient>
<filter id="ia-bd-grain" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.0045 0.11" numOctaves="4" seed="11"/>
<feColorMatrix type="matrix" values="0 0 0 0 .36  0 0 0 0 .19  0 0 0 0 .07  0 0 0 1.7 -.72"/>
</filter>
<filter id="ia-bd-pores" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3"/>
<feColorMatrix type="matrix" values="0 0 0 0 .25  0 0 0 0 .12  0 0 0 0 .04  0 0 0 -3 1.55"/>
</filter>
<clipPath id="ia-bd-clip"><circle cx="100" cy="100" r="93"/></clipPath>
</defs>
<circle cx="104" cy="111" r="99" fill="url(#ia-bd-cast)"/>
<circle cx="100" cy="105" r="94" fill="#4f2b10"/>
<circle cx="100" cy="103" r="94" fill="#71421c"/>
<circle cx="100" cy="100" r="94" fill="url(#ia-bd-bevel)"/>
<g clip-path="url(#ia-bd-clip)">
<circle cx="100" cy="100" r="93" fill="url(#ia-bd-wood)"/>
<g transform="rotate(-14 100 100)">
<rect x="-20" y="-20" width="240" height="240" filter="url(#ia-bd-grain)" opacity=".9"/>
<rect x="-20" y="-20" width="240" height="240" filter="url(#ia-bd-pores)" opacity=".35"/>
</g>
<path d="M30 70l46 -6M120 150l38 -9M64 132l22 18" stroke="#fde9c8" stroke-width=".5" opacity=".35" stroke-linecap="round"/>
<circle cx="100" cy="100" r="93" fill="url(#ia-bd-sheen)"/>
</g>
<circle cx="100" cy="100" r="82" fill="none" stroke="#4b2a0f" stroke-width="2.6" opacity=".42"/>
<circle cx="100.6" cy="100.9" r="82" fill="none" stroke="#f9dcb0" stroke-width=".9" opacity=".35"/>
<circle cx="100" cy="100" r="93" fill="none" stroke="#3d2009" stroke-width=".8" opacity=".5"/>
</svg>`;
