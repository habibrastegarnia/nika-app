import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import ApprovePaymentsClient from "./ApprovePaymentsClient";

export const dynamic = "force-dynamic";

export default async function ApprovePaymentsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const allowed = await checkPermission(session.userId, "approve_payments");
  if (!allowed) redirect("/dashboard");

  return <ApprovePaymentsClient />;
}
