import { and, eq, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { unitOwnerships, unitResidencies, users } from "@/lib/db/schema";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  const manager = await checkPermission(session.userId, "manage_units") ||
    await checkPermission(session.userId, "manage_users");
  if (!manager) return NextResponse.json({ error: "فقط مدیران می‌توانند گیرنده را جست‌وجو کنند" }, { status: 403 });
  const unitNumber = new URL(request.url).searchParams.get("unitNumber")?.trim();
  if (!unitNumber) return NextResponse.json({ users: [] });
  try {
    const db = getDb();
    const relations = await db.select({ userId: unitOwnerships.userId })
      .from(unitOwnerships).innerJoin((await import("@/lib/db/schema")).units, eq(unitOwnerships.unitId, (await import("@/lib/db/schema")).units.id))
      .where(eq((await import("@/lib/db/schema")).units.unitNumber, unitNumber)).all();
    const residents = await db.select({ userId: unitResidencies.userId })
      .from(unitResidencies).innerJoin((await import("@/lib/db/schema")).units, eq(unitResidencies.unitId, (await import("@/lib/db/schema")).units.id))
      .where(eq((await import("@/lib/db/schema")).units.unitNumber, unitNumber)).all();
    const ids = Array.from(new Set([...relations, ...residents].map(x => x.userId))).filter(id => id !== session.userId);
    if (!ids.length) return NextResponse.json({ users: [] });
    const found = await db.select({ id: users.id, fullName: users.fullName, phone: users.phone })
      .from(users).where(and(or(...ids.map(id => eq(users.id, id))), eq(users.isActive, true))).all();
    return NextResponse.json({ users: found });
  } catch (error) {
    console.error("Message recipients GET", error);
    return NextResponse.json({ error: "جست‌وجوی گیرنده ناموفق بود" }, { status: 500 });
  }
}
