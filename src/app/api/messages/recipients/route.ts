import { and, eq, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getUserUnits } from "@/lib/db/queries";
import { getDb } from "@/lib/db";
import { unitOwnerships, unitResidencies, users, units } from "@/lib/db/schema";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  const manager = await checkPermission(session.userId, "manage_units") ||
    await checkPermission(session.userId, "manage_users");
  const unitNumber = new URL(request.url).searchParams.get("unitNumber")?.trim();
  try {
    const db = getDb();
    let candidateIds: string[] | null = null;
    if (unitNumber) {
      if (!manager) return NextResponse.json({ error: "جست‌وجو بر اساس واحد فقط برای مدیران مجاز است" }, { status: 403 });
      const [owners, residents] = await Promise.all([
        db.select({ userId: unitOwnerships.userId }).from(unitOwnerships)
          .innerJoin(units, eq(unitOwnerships.unitId, units.id)).where(eq(units.unitNumber, unitNumber)).all(),
        db.select({ userId: unitResidencies.userId }).from(unitResidencies)
          .innerJoin(units, eq(unitResidencies.unitId, units.id)).where(eq(units.unitNumber, unitNumber)).all(),
      ]);
      candidateIds = Array.from(new Set([...owners, ...residents].map(x => x.userId)));
    }
    const base = await db.select({ id: users.id, fullName: users.fullName })
      .from(users).where(eq(users.isActive, true)).all();
    const allowed = base.filter(user => user.id !== session.userId &&
      (!candidateIds || candidateIds.includes(user.id)));
    const results = await Promise.all(allowed.map(async user => {
      const userUnits = await getUserUnits(user.id);
      return { ...user, unitNumber: userUnits[0]?.unitNumber ?? "—" };
    }));
    return NextResponse.json({ users: results, canSearchByUnit: manager });
  } catch (error) {
    console.error("Message recipients GET", error);
    return NextResponse.json({ error: "دریافت فهرست گیرندگان ناموفق بود" }, { status: 500 });
  }
}
