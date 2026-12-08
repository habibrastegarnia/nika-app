import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getUserUnits } from "@/lib/db/queries";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  const units = session.userId === "admin" ? [] : await getUserUnits(session.userId);
  return NextResponse.json({ units, activeUnitId: session.activeUnitId });
}
