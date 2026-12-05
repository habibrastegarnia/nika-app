import { eq, and, isNull } from "drizzle-orm";
import { getDb } from "./index";
import { users, userRoles } from "./schema";

export async function findUserByPhone(phone: string) {
  const d = getDb();
  return d.select().from(users).where(eq(users.phone, phone)).get();
}

export async function findUserByUsername(username: string) {
  const d = getDb();
  return d.select().from(users).where(eq(users.username, username)).get();
}

export async function findUserById(id: string) {
  const d = getDb();
  return d.select().from(users).where(eq(users.id, id)).get();
}

export async function getUserRoles(userId: string) {
  const d = getDb();
  return d.select().from(userRoles)
    .where(and(eq(userRoles.userId, userId), isNull(userRoles.endDate))).all();
}

export async function createUser(data: {
  id: string;
  fullName: string;
  username: string;
  phone: string;
  passwordHash: string;
  createdBy?: string;
  isTest?: boolean;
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
