import type { Bottle } from "@/lib/types";
import { bowlSpots, DEFS_SVG, ingredientKind, pieceSvg } from "@/lib/ingredientArt";

export { ingredientKind };

/** Degradados de los dibujos. Va una vez por página, antes de las piezas. */
export function IngredientDefs() {
  return <span className="pb-defs" dangerouslySetInnerHTML={{ __html: DEFS_SVG }} />;
}

/** Una pieza suelta del ingrediente. Si el ingrediente tiene foto, se usa la foto. */
export function IngredientPiece({
  item,
  seed,
  className,
  style,
}: {
  item: Pick<Bottle, "name" | "image">;
  seed: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  if (item.image) {
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img src={`/api/imagenes/${item.image}`} alt="" className={className} style={style} draggable={false} />;
  }
  return <span className={className} style={style} dangerouslySetInnerHTML={{ __html: pieceSvg(ingredientKind(item.name), seed) }} />;
}

/** El ingrediente servido en su cuenco de barro, como en la mise en place del cocinero. */
export function IngredientBowl({ item }: { item: Pick<Bottle, "name" | "image"> }) {
  if (item.image) {
    return (
      <span className="pb-ram-food">
        <IngredientPiece item={item} seed={1} className="pb-ram-photo" />
      </span>
    );
  }
  return (
    <span className="pb-ram-food">
      {bowlSpots(ingredientKind(item.name)).map((s) => (
        <IngredientPiece
          key={s.seed}
          item={item}
          seed={s.seed}
          className="pb-ram-piece"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.size}%`, ["--rot" as string]: `${s.rot}deg` }}
        />
      ))}
    </span>
  );
}
