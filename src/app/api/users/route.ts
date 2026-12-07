import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { findUserById, getUserRoles } from "@/lib/db/queries";
import { getDb } from "@/lib/db";
import { users, units, unitOwnerships, unitResidencies } from "@/lib/db/schema";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });

  const actor = await findUserById(session.userId);
  if (!actor || !actor.isActive) return NextResponse.json({ error: "حساب کاربری معتبر نیست" }, { status: 403 });

  const roles = await getUserRoles(actor.id);
  if (!roles.some((role) => role.role === "board_chair" && !role.endDate)) {
    return NextResponse.json({ error: "دسترسی فقط برای رئیس هیأت‌مدیره مجاز است" }, { status: 403 });
  }

  const db = getDb();
  const records = await db.select({
    id: users.id, fullName: users.fullName, phone: users.phone, gender: users.gender,
    isActive: users.isActive, isTest: users.isTest, createdAt: users.createdAt,
  }).from(users).all();

  const allUnits = await db.select({ id: units.id, unitNumber: units.unitNumber }).from(units).all();
  const unitNumbers = new Map(allUnits.map((unit) => [unit.id, unit.unitNumber]));
  const ownershipRows = await db.select({
    userId: unitOwnerships.userId, unitId: unitOwnerships.unitId, endDate: unitOwnerships.endDate,
  }).from(unitOwnerships).all();
  const residencyRows = await db.select({
    userId: unitResidencies.userId, unitId: unitResidencies.unitId, endDate: unitResidencies.endDate,
  }).from(unitResidencies).all();

  const result = await Promise.all(records.map(async (user) => {
    const userRoles = await getUserRoles(user.id);
    const links = new Map<string, { unitNumber: string; isOwner: boolean; isResident: boolean }>();

    for (const row of ownershipRows) {
      if (row.userId !== user.id || row.endDate || !unitNumbers.has(row.unitId)) continue;
      const unitNumber = unitNumbers.get(row.unitId)!;
      const current = links.get(row.unitId) || { unitNumber, isOwner: false, isResident: false };
      current.isOwner = true;
      links.set(row.unitId, current);
    }
    for (const row of residencyRows) {
      if (row.userId !== user.id || row.endDate || !unitNumbers.has(row.unitId)) continue;
      const unitNumber = unitNumbers.get(row.unitId)!;
      const current = links.get(row.unitId) || { unitNumber, isOwner: false, isResident: false };
      current.isResident = true;
      links.set(row.unitId, current);
    }
    for (const role of userRoles) {
      if (role.endDate || !role.unitId || !unitNumbers.has(role.unitId)) continue;
      if (role.role !== "owner" && role.role !== "resident") continue;
      const unitNumber = unitNumbers.get(role.unitId)!;
      const current = links.get(role.unitId) || { unitNumber, isOwner: false, isResident: false };
      if (role.role === "owner") current.isOwner = true;
      if (role.role === "resident") current.isResident = true;
      links.set(role.unitId, current);
    }

    return {
      ...user,
      roles: userRoles.filter((role) => !role.endDate).map((role) => ({
        role: role.role, unitId: role.unitId,
        unitNumber: role.unitId ? unitNumbers.get(role.unitId) ?? null : null,
      })),
      unitLinks: [...links.values()].sort((a, b) => a.unitNumber.localeCompare(b.unitNumber, "fa")),
    };
  }));

  return NextResponse.json({ users: result });
}
