import { BOARD_SVG, pieceSvg } from "@/lib/ingredientArt";
import { BURGER_DEFS, cheeseSvg, layerSvg, LAYER_SPEC, PIZZA_BASE_SVG, PIZZA_DEFS, toppingSvg, type Layer } from "@/lib/builderArt";
import { IngredientDefs } from "./IngredientArt";

const MINI_BURGER: Layer[] = ["panAbajo", "carne", "queso", "lechuga", "tomate", "panArriba"];

/** Miniatura de una pizza o hamburguesa armada en el pedido. */
export function MakerMini({ kind }: { kind: "pizza" | "burger" }) {
  if (kind === "pizza") {
    return (
      <span className="pb-mini" aria-hidden="true">
        <span className="pb-defs" dangerouslySetInnerHTML={{ __html: PIZZA_DEFS }} />
        <span className="pb-board-art" dangerouslySetInnerHTML={{ __html: PIZZA_BASE_SVG + cheeseSvg(0) }} />
        {[[38, 36], [62, 40], [46, 62], [66, 64], [30, 58]].map(([x, y], i) => (
          <span
            key={i}
            className="pb-mini-piece"
            style={{ left: `${x}%`, top: `${y}%`, width: "16%" }}
            dangerouslySetInnerHTML={{ __html: toppingSvg("pepperoni", i + 1) }}
          />
        ))}
      </span>
    );
  }
  let y = 0;
  const total = MINI_BURGER.reduce((s, l) => s + LAYER_SPEC[l].h - LAYER_SPEC[l].overlap, 0);
  return (
    <span className="pb-mini mk-mini-burger" aria-hidden="true">
      <span className="pb-defs" dangerouslySetInnerHTML={{ __html: BURGER_DEFS }} />
      {MINI_BURGER.map((l, i) => {
        const bottom = (y / total) * 100;
        y += LAYER_SPEC[l].h - LAYER_SPEC[l].overlap;
        return (
          <span
            key={i}
            className="mk-mini-layer"
            style={{ bottom: `${bottom}%`, height: `${(LAYER_SPEC[l].h / total) * 100}%`, zIndex: i }}
            dangerouslySetInnerHTML={{ __html: layerSvg(l, 1) }}
          />
        );
      })}
    </span>
  );
}

const MINI: { kind: Parameters<typeof pieceSvg>[0]; x: number; y: number; w: number; rot: number }[] = [
  { kind: "toston", x: 38, y: 40, w: 30, rot: 20 },
  { kind: "chorizo", x: 64, y: 38, w: 22, rot: 0 },
  { kind: "queso", x: 60, y: 63, w: 24, rot: -10 },
  { kind: "croqueta", x: 36, y: 64, w: 32, rot: -25 },
];

/** Miniatura de una picada armada en el pedido: una tablita con algunas piezas. */
export function PlateMini() {
  return (
    <span className="pb-mini" aria-hidden="true">
      <IngredientDefs />
      <span className="pb-board-art" dangerouslySetInnerHTML={{ __html: BOARD_SVG }} />
      {MINI.map((p) => (
        <span
          key={p.kind}
          className="pb-mini-piece"
          style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.w}%`, ["--rot" as string]: `${p.rot}deg` }}
          dangerouslySetInnerHTML={{ __html: pieceSvg(p.kind, 2) }}
        />
      ))}
    </span>
  );
}
