import type { Bottle, SectionKind } from "@/lib/types";
import { isCocktail, toneFor } from "@/lib/format";
import { BottleArt } from "./BottleArt";
import { PlateArt, SmokeArt, smokeOf } from "./FoodArt";
import { IngredientThumb, isIngredientSection } from "./IngredientThumb";

/**
 * Foto del producto o, si no tiene, su dibujo según la sección:
 * botella, copa de cóctel, ingrediente, plato o cigarro.
 * Sin `kind` se adivina por el tamaño (0 ml = cóctel), como antes.
 * Los ingredientes necesitan <FoodArtDefs/> una vez en la página.
 */
export function BottlePicture({ bottle, kind }: { bottle: Bottle; kind?: SectionKind }) {
  if (bottle.image) {
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img src={`/api/imagenes/${bottle.image}`} alt="" className="bar-art" draggable={false} />;
  }
  if (isIngredientSection(kind)) return <IngredientThumb item={bottle} kind={kind} />;
  const smoke = smokeOf(bottle, kind);
  if (smoke) return <SmokeArt smoke={smoke} />;
  if (kind === "dish") return <PlateArt />;
  const cocktail = kind === "bottle" ? false : kind === "cocktail" ? true : isCocktail(bottle);
  return <BottleArt tone={toneFor(bottle.name)} cocktail={cocktail} className="bar-art" />;
}
