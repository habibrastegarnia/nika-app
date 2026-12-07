import { NextResponse } from "next/server";
import { destroySession, getSession } from "@/lib/auth/session";
import { writeAuditEvent } from "@/lib/db/queries";

export async function POST() {
  const session = await getSession();
  if (session?.userId) {
    await writeAuditEvent({
      actorId: session.userId,
      action: "auth.logout",
      entityType: "user",
      entityId: session.userId,
    });
  }
  await destroySession();
  return NextResponse.json({ success: true });
}
