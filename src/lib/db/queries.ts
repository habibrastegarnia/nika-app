import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "./index";
import { users, userRoles, units, unitOwnerships, unitResidencies } from "./schema";

export async function findUserByPhone(phone: string) {
  const d = getDb();
  return d.select().from(users).where(eq(users.phone, phone)).get();
}

export async function findUserById(id: string) {
  const d = getDb();
  return d.select().from(users).where(eq(users.id, id)).get();
}

export async function getUserRoles(userId: string) {
  const d = getDb();
  return d.select().from(userRoles).where(eq(userRoles.userId, userId)).all();
}

// Active ownership and residency links determine which unit numbers may be used
// as this user's login password. A multi-unit user may use any linked unit.
export async function getUserUnitNumbers(userId: string): Promise<string[]> {
  const d = getDb();
  const owned = await d
    .select({ unitNumber: units.unitNumber })
    .from(unitOwnerships)
    .innerJoin(units, eq(unitOwnerships.unitId, units.id))
    .where(and(eq(unitOwnerships.userId, userId), isNull(unitOwnerships.endDate)))
    .all();

  const resident = await d
    .select({ unitNumber: units.unitNumber })
    .from(unitResidencies)
    .innerJoin(units, eq(unitResidencies.unitId, units.id))
    .where(and(eq(unitResidencies.userId, userId), isNull(unitResidencies.endDate)))
    .all();

  return [...new Set([...owned, ...resident].map((row) => row.unitNumber))];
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
