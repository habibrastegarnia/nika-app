import { and, eq, isNull, lte, gte, or } from "drizzle-orm";
import { getDb } from "./index";
import { users, userRoles, units, unitOwnerships, unitResidencies } from "./schema";

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function activeDateRange(startDate: string, endDate: string | null, today: string) {
  return startDate <= today && (endDate === null || endDate >= today);
}

export async function findUserByPhone(phone: string) {
  const d = getDb();
  return d.select().from(users).where(eq(users.phone, phone)).get();
}

export async function findUserById(id: string) {
  const d = getDb();
  return d.select().from(users).where(eq(users.id, id)).get();
}

/** Returns the distinct units the user currently owns or resides in. */
export async function getUserUnits(userId: string) {
  const d = getDb();
  const today = todayIsoDate();
  const owned = await d
    .select({ id: units.id, unitNumber: units.unitNumber, startDate: unitOwnerships.startDate, endDate: unitOwnerships.endDate })
    .from(unitOwnerships)
    .innerJoin(units, eq(unitOwnerships.unitId, units.id))
    .where(and(eq(unitOwnerships.userId, userId), lte(unitOwnerships.startDate, today), or(isNull(unitOwnerships.endDate), gte(unitOwnerships.endDate, today))))
    .all();

  const resident = await d
    .select({ id: units.id, unitNumber: units.unitNumber, startDate: unitResidencies.startDate, endDate: unitResidencies.endDate })
    .from(unitResidencies)
    .innerJoin(units, eq(unitResidencies.unitId, units.id))
    .where(and(eq(unitResidencies.userId, userId), lte(unitResidencies.startDate, today), or(isNull(unitResidencies.endDate), gte(unitResidencies.endDate, today))))
    .all();

  const unique = new Map<string, { id: string; unitNumber: string }>();
  for (const row of [...owned, ...resident]) {
    if (activeDateRange(row.startDate, row.endDate, today)) {
      unique.set(row.id, { id: row.id, unitNumber: row.unitNumber });
    }
  }
  return Array.from(unique.values()).sort((a, b) => a.unitNumber.localeCompare(b.unitNumber, undefined, { numeric: true }));
}

export async function getUserUnitNumbers(userId: string): Promise<string[]> {
  return (await getUserUnits(userId)).map((unit) => unit.unitNumber);
}

export async function validateUserUnitAccess(userId: string, unitId: string): Promise<boolean> {
  return (await getUserUnits(userId)).some((unit) => unit.id === unitId);
}

/** Returns roles effective today; unit-scoped roles are included only for the selected unit. */
export async function getUserRoles(userId: string, activeUnitId?: string | null) {
  const d = getDb();
  const today = todayIsoDate();
  const unitScope = activeUnitId
    ? or(isNull(userRoles.unitId), eq(userRoles.unitId, activeUnitId))
    : isNull(userRoles.unitId);
  const rows = await d
    .select()
    .from(userRoles)
    .where(and(
      eq(userRoles.userId, userId),
      lte(userRoles.startDate, today),
      or(isNull(userRoles.endDate), gte(userRoles.endDate, today)),
      unitScope
    ))
    .all();
  return rows.filter((role) => activeDateRange(role.startDate, role.endDate, today));
}

export async function createUser(data: {
  id: string;
  fullName: string;
  phone: string;
  password: string;
  createdBy?: string;
}) {
  const d = getDb();
  return d.insert(users).values(data).run();
}

export async function createUserRole(data: {
  id: string;
  userId: string;
  role: string;
  startDate: string;
}) {
  const d = getDb();
  return d.insert(userRoles).values(data).run();
}
