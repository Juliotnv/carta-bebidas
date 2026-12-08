import { NextResponse } from "next/server";
import { checkAccount, cleanUsername, createUser, guard } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** El dueño crea la cuenta de un trabajador. */
export async function POST(request: Request) {
  const me = await guard(true);
  if (me instanceof NextResponse) return me;
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const username = cleanUsername(body.username);
  const name = typeof body.name === "string" ? body.name : "";
  const password = typeof body.password === "string" ? body.password : "";
  const problem = checkAccount(username, name, password);
  if (problem) return NextResponse.json({ error: problem }, { status: 422 });
  const created = await createUser({ username, name, password, role: "worker" });
  if (!created.ok) return NextResponse.json({ error: created.error }, { status: 409 });
  return NextResponse.json({ user: created.user }, { status: 201 });
}
