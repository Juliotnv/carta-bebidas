import type { Bottle } from "@/lib/types";
import { DEFS_SVG, ingredientKind, pieceSvg, PIECE_SIZE } from "@/lib/ingredientArt";
import { BURGER_DEFS, LAYER_SPEC, layerKind, layerSvg, PIZZA_DEFS, toppingKind, toppingSvg } from "@/lib/builderArt";

export type IngredientSection = "build" | "pizza" | "burger";

export const isIngredientSection = (kind: string | undefined): kind is IngredientSection =>
  kind === "build" || kind === "pizza" || kind === "burger";

const svg = (html: string, className: string, style?: React.CSSProperties) => (
  <span className={className} style={style} dangerouslySetInnerHTML={{ __html: html }} />
);

/** Tres piezas sueltas, como un puñado del ingrediente. */
const CLUSTER = [
  [36, 38],
  [64, 42],
  [48, 66],
];

/**
 * El dibujo de un ingrediente tal como sale al armar el plato:
 * piezas de la picada, piezas sobre la pizza o la capa de la hamburguesa.
 * Se coloca dentro de una caja cuadrada con position: relative.
 */
export function IngredientArtFor({ item, kind }: { item: Pick<Bottle, "name" | "image">; kind: IngredientSection }) {
  if (item.image) {
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img src={`/api/imagenes/${item.image}`} alt="" className="mk-token-photo" draggable={false} />;
  }
  if (kind === "pizza") {
    const t = toppingKind(item.name);
    if (t === "queso") return svg(pieceSvg("queso", 2), "mk-token-one");
    return (
      <>
        {CLUSTER.map(([x, y], i) => (
          <span key={i} className="mk-token-piece" style={{ left: `${x}%`, top: `${y}%` }} dangerouslySetInnerHTML={{ __html: toppingSvg(t, i + 1) }} />
        ))}
      </>
    );
  }
  if (kind === "burger") {
    const l = layerKind(item.name);
    return svg(layerSvg(l, 1), "mk-token-layer", { height: `${Math.max(14, LAYER_SPEC[l].h * 0.62)}%` });
  }
  const k = ingredientKind(item.name);
  // Las piezas grandes (yuca, jamón) van más grandes que las chicas (aceitunas)
  const size = Math.min(62, Math.max(40, PIECE_SIZE[k] * 2.6));
  return (
    <>
      {CLUSTER.map(([x, y], i) => (
        <span
          key={i}
          className="mk-token-piece"
          style={{ left: `${x}%`, top: `${y}%`, width: `${size}%` }}
          dangerouslySetInnerHTML={{ __html: pieceSvg(k, i + 1) }}
        />
      ))}
    </>
  );
}

/** Miniatura del ingrediente (panel, carrito): una caja cuadrada centrada con su dibujo. */
export function IngredientThumb({ item, kind }: { item: Pick<Bottle, "name" | "image">; kind: IngredientSection }) {
  return (
    <span className="ing-thumb">
      <IngredientArtFor item={item} kind={kind} />
    </span>
  );
}

/** Degradados de todos los dibujos de comida. Una vez por página, antes de las miniaturas. */
export function FoodArtDefs() {
  return <span className="pb-defs" dangerouslySetInnerHTML={{ __html: DEFS_SVG + PIZZA_DEFS + BURGER_DEFS }} />;
}
