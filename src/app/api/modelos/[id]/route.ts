import { NextResponse } from "next/server";
import { guard } from "@/lib/auth";
import { deleteImageFile, imageInUse, mutate } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const me = await guard(true);
  if (me instanceof NextResponse) return me;
  const { id } = await params;
  const result = await mutate((store) => {
    const index = store.library.findIndex((m) => m.id === id);
    if (index < 0) return null;
    const [gone] = store.library.splice(index, 1);
    return imageInUse(store, gone.image) ? null : gone.image;
  });
  if (result) deleteImageFile(result);
  return NextResponse.json({ ok: true });
}
