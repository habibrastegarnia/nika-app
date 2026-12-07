import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { findUserById, getUserRoles } from "@/lib/db/queries";
import { getDb } from "@/lib/db";
import { users, units } from "@/lib/db/schema";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  }

  const actor = await findUserById(session.userId);
  if (!actor || !actor.isActive) {
    return NextResponse.json({ error: "حساب کاربری معتبر نیست" }, { status: 403 });
  }

  const roles = await getUserRoles(actor.id);
  if (!roles.some((role) => role.role === "board_chair" && !role.endDate)) {
    return NextResponse.json({ error: "دسترسی فقط برای رئیس هیأت‌مدیره مجاز است" }, { status: 403 });
  }

  const db = getDb();
  const records = await db.select({
    id: users.id,
    fullName: users.fullName,
    phone: users.phone,
    gender: users.gender,
    isActive: users.isActive,
    isTest: users.isTest,
    createdAt: users.createdAt,
  }).from(users).all();

  const allUnits = await db.select({ id: units.id, unitNumber: units.unitNumber }).from(units).all();
  const unitNumbers = new Map(allUnits.map((unit) => [unit.id, unit.unitNumber]));
  const result = await Promise.all(records.map(async (user) => {
    const userRoles = await getUserRoles(user.id);
    return {
      ...user,
      roles: userRoles.filter((role) => !role.endDate).map((role) => ({
        role: role.role,
        unitId: role.unitId,
        unitNumber: role.unitId ? unitNumbers.get(role.unitId) ?? null : null,
      })),
    };
  }));

  return NextResponse.json({ users: result });
}
