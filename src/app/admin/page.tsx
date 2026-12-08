import type { Metadata } from "next";
import { currentUser, hasUsers } from "@/lib/auth";
import { getAdminData } from "@/lib/store";
import { AdminClient } from "./AdminClient";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Panel de la carta" };

export default async function AdminPage() {
  if (!hasUsers()) return <LoginForm mode="setup" />;
  const me = await currentUser();
  if (!me) return <LoginForm mode="login" />;
  return <AdminClient data={getAdminData(me)} />;
}
