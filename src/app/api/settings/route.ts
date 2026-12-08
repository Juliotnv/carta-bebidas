import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { deleteImageFile, imageInUse, mutate } from "@/lib/store";
import { parseSettings } from "@/lib/validate";

export const dynamic = "force-dynamic";

export async function PUT(request: Request) {
  const user = await guard(true);
  if (user instanceof NextResponse) return user;
  const parsed = parseSettings(await request.json().catch(() => null));
  if (!parsed.ok) return NextResponse.json({ errors: parsed.errors }, { status: 422 });
  const orphan = await mutate((store) => {
    const olds = [store.settings.logo, store.settings.cover];
    store.settings = parsed.value;
    return olds.filter((o): o is string => !!o && !imageInUse(store, o));
  });
  orphan.forEach(deleteImageFile);
  return NextResponse.json({ settings: parsed.value });
}
