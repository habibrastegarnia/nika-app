import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getUserRoles, getUserUnits } from "@/lib/db/queries";
import { getDb } from "@/lib/db";
import { unitOwnerships, unitResidencies, users, units } from "@/lib/db/schema";

const ROLE_LABELS: Record<string, string> = {
  chairman: "رئیس هیئت‌مدیره",
  executive_manager: "مدیر اجرایی",
  financial_manager: "مدیر مالی",
};

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });

  const [canManageUsers, canManageUnits, senderRoles] = await Promise.all([
    checkPermission(session.userId, "manage_users"),
    checkPermission(session.userId, "manage_units"),
    getUserRoles(session.userId),
  ]);
  const managerRoles = ["chairman", "executive_manager", "financial_manager"];
  const canSearchByUnit = canManageUsers || canManageUnits ||
    senderRoles.some((item) => managerRoles.includes(item.role));

  const params = new URL(request.url).searchParams;
  const unitNumber = params.get("unitNumber")?.trim() ?? "";
  const recipientType = params.get("type")?.trim() ?? "";
  if (unitNumber && !canSearchByUnit) {
    return NextResponse.json({ error: "جست‌وجو بر اساس واحد فقط برای مدیران مجاز است" }, { status: 403 });
  }
  if (recipientType && !["owner", "resident"].includes(recipientType)) {
    return NextResponse.json({ error: "نوع گیرنده معتبر نیست" }, { status: 400 });
  }

  try {
    const db = getDb();
    let candidateIds: string[] | null = null;
    if (unitNumber) {
      const [owners, residents] = await Promise.all([
        recipientType !== "resident"
          ? db.select({ userId: unitOwnerships.userId }).from(unitOwnerships)
              .innerJoin(units, eq(unitOwnerships.unitId, units.id))
              .where(eq(units.unitNumber, unitNumber)).all()
          : Promise.resolve([]),
        recipientType !== "owner"
          ? db.select({ userId: unitResidencies.userId }).from(unitResidencies)
              .innerJoin(units, eq(unitResidencies.unitId, units.id))
              .where(eq(units.unitNumber, unitNumber)).all()
          : Promise.resolve([]),
      ]);
      candidateIds = Array.from(new Set([...owners, ...residents].map((item) => item.userId)));
    }

    const activeUsers = await db.select({ id: users.id, fullName: users.fullName })
      .from(users).where(eq(users.isActive, true)).all();

    const eligible = await Promise.all(activeUsers
      .filter((user) => user.id !== session.userId && (!candidateIds || candidateIds.includes(user.id)))
      .map(async (user) => {
        const [roles, userUnits] = await Promise.all([getUserRoles(user.id), getUserUnits(user.id)]);
        const roleNames = roles.map((item) => item.role);
        const role = roleNames.find((name) => ROLE_LABELS[name]) ?? "";
        const isOwner = unitNumber
          ? (recipientType !== "resident" && (await db.select({ userId: unitOwnerships.userId })
              .from(unitOwnerships).innerJoin(units, eq(unitOwnerships.unitId, units.id))
              .where(and(eq(unitOwnerships.userId, user.id), eq(units.unitNumber, unitNumber))).get()) !== undefined)
          : false;
        const isResident = unitNumber
          ? (recipientType !== "owner" && (await db.select({ userId: unitResidencies.userId })
              .from(unitResidencies).innerJoin(units, eq(unitResidencies.unitId, units.id))
              .where(and(eq(unitResidencies.userId, user.id), eq(units.unitNumber, unitNumber))).get()) !== undefined)
          : false;
        const typeLabel = isOwner && isResident ? "مالک و ساکن" : isOwner ? "مالک" : isResident ? "ساکن" : role ? ROLE_LABELS[role] : "کاربر";
        return { ...user, unitNumber: userUnits[0]?.unitNumber ?? "—", role, recipientType: typeLabel, roleNames };
      }));

    const results = canSearchByUnit
      ? eligible
      : eligible.filter((user) => user.roleNames.includes("chairman") || user.roleNames.includes("executive_manager"))
        .map(({ roleNames: _roleNames, ...user }) => user);

    return NextResponse.json({
      users: results.map(({ roleNames: _roleNames, ...user }) => user),
      canSearchByUnit,
    });
  } catch (error) {
    console.error("Message recipients GET", error);
    return NextResponse.json({ error: "دریافت فهرست گیرندگان ناموفق بود" }, { status: 500 });
  }
}
