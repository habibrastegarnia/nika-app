import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import PermissionsManager from "./PermissionsManager";

export const dynamic = "force-dynamic";

export default async function PermissionsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!(await checkPermission(session.userId, "manage_users"))) redirect("/dashboard");
  return <PermissionsManager />;
}