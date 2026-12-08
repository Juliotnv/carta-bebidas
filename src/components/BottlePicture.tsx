import type { Bottle } from "@/lib/types";
import { isCocktail, toneFor } from "@/lib/format";
import { BottleArt } from "./BottleArt";

/** Foto de la botella o, si no tiene, una botella dibujada. */
export function BottlePicture({ bottle }: { bottle: Bottle }) {
  if (bottle.image) {
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img src={`/api/imagenes/${bottle.image}`} alt="" className="bar-art" draggable={false} />;
  }
  return <BottleArt tone={toneFor(bottle.name)} cocktail={isCocktail(bottle)} className="bar-art" />;
}
