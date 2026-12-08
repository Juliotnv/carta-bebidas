import type { Bottle, SectionKind } from "@/lib/types";

/**
 * Dibujos de línea para lo que no es bebida y todavía no tiene foto:
 * el plato con cubiertos y lo que se fuma (cigarros, tabacos, vaper).
 * Van en el color del texto (currentColor), como un boceto suave.
 */

export function PlateArt() {
  return (
    <svg className="plate-art" viewBox="0 0 120 90" aria-hidden="true">
      <ellipse cx="60" cy="52" rx="50" ry="24" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <ellipse cx="60" cy="52" rx="33" ry="14" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.6" />
      <path d="M24 22v20M30 22v20M36 22v20M30 42v26" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
      <path d="M92 22c-6 4-8 12-6 22h6V22Zm0 22v24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

export type Smoke = "cigarette" | "cigar" | "vape";

const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Secciones de cosas para fumar, por su nombre. */
const SMOKE_SECTION = /cigarr|tabac|habano|\bpuros?\b|fumar|vape|smok/;
/** Productos para fumar, por su nombre o su descripción. */
const SMOKE_ITEM = /cigarr|tabaco|habano|vape|vaper|caladas/;

/**
 * Si el producto es algo para fumar, qué dibujar. En Cuba «cigarro» es el cigarrillo;
 * el «tabaco», «habano» o «puro» es el grande.
 */
export function smokeOf(b: Pick<Bottle, "name" | "category" | "description">, kind?: SectionKind): Smoke | null {
  const own = norm(`${b.name} ${b.description ?? ""}`);
  const inSmokeSection = SMOKE_SECTION.test(norm(b.category ?? ""));
  const looksSmoke = (kind === "dish" || kind === "offer") && SMOKE_ITEM.test(own);
  if (!inSmokeSection && !looksSmoke) return null;
  if (/vape|vaper|vapeador|electronic|caladas|\bpod\b/.test(own)) return "vape";
  if (/habano|tabaco|\bpuros?\b/.test(own) && !/cigarrillo/.test(own)) return "cigar";
  return "cigarette";
}

const line = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

export function SmokeArt({ smoke }: { smoke: Smoke }) {
  if (smoke === "vape") {
    return (
      <svg className="plate-art smoke-art" viewBox="0 0 120 90" role="img" aria-label="Vaper">
        <g transform="rotate(-14 60 46)">
          <path d="M53 14V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6" {...line} strokeWidth="2.5" />
          <rect x="42" y="14" width="36" height="72" rx="11" {...line} strokeWidth="2.5" />
          <rect x="50" y="27" width="20" height="30" rx="5" {...line} strokeWidth="2" opacity="0.6" />
          <path d="M55 72h10" {...line} strokeWidth="2.5" opacity="0.85" />
        </g>
        <path d="M76 12c2-5 9-6 12-2 5-2 10 2 8 7 4 2 3 8-2 9" {...line} strokeWidth="2" opacity="0.55" />
        <path d="M90 34c4-1 7 2 6 5" {...line} strokeWidth="2" opacity="0.4" />
      </svg>
    );
  }
  if (smoke === "cigar") {
    return (
      <svg className="plate-art smoke-art" viewBox="0 0 120 90" role="img" aria-label="Tabaco">
        <g transform="rotate(-16 60 50)">
          <path d="M100 39H22Q6 39 6 50T22 61H100" {...line} strokeWidth="2.5" />
          <path d="M100 39v22" {...line} strokeWidth="2.5" />
          <path d="M100 39h6q4 0 4 4v14q0 4-4 4h-6" {...line} strokeWidth="2" opacity="0.6" />
          <path d="M26 39v22M40 39v22" {...line} strokeWidth="2" opacity="0.85" />
          <path d="M33 44l4 6-4 6-4-6z" {...line} strokeWidth="1.8" opacity="0.85" />
          <path d="M48 46q24-2 46 0" {...line} strokeWidth="1.8" opacity="0.4" />
        </g>
        <path d="M109 30c-5-4 3-8-1-12s3-7 0-12" {...line} strokeWidth="2" opacity="0.55" />
      </svg>
    );
  }
  return (
    <svg className="plate-art smoke-art" viewBox="0 0 120 90" role="img" aria-label="Cigarro">
      <g transform="rotate(-20 60 50)">
        <rect x="8" y="38" width="100" height="14" rx="2.5" {...line} strokeWidth="2.5" />
        <path d="M34 38v14" {...line} strokeWidth="2.5" />
        <path d="M14 43h3M20 47h3M26 43h3" {...line} strokeWidth="1.8" opacity="0.6" />
        <path d="M108 38h4a2.5 2.5 0 0 1 2.5 2.5v9a2.5 2.5 0 0 1-2.5 2.5h-4" {...line} strokeWidth="2" opacity="0.6" />
      </g>
      <g transform="rotate(-20 60 50)" opacity="0.5">
        <rect x="18" y="58" width="84" height="13" rx="2.5" {...line} strokeWidth="2" />
        <path d="M42 58v13" {...line} strokeWidth="2" />
      </g>
      <path d="M112 22c-5-4 3-8-1-11s3-7 0-10" {...line} strokeWidth="2" opacity="0.55" />
    </svg>
  );
}

/** Lo que va en lugar de la foto de un plato: el plato o, si se fuma, el cigarro, tabaco o vaper. */
export function DishArt({ bottle, kind = "dish" }: { bottle: Pick<Bottle, "name" | "category" | "description">; kind?: SectionKind }) {
  const smoke = smokeOf(bottle, kind);
  return smoke ? <SmokeArt smoke={smoke} /> : <PlateArt />;
}
