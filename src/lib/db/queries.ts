import { eq, and } from "drizzle-orm";
import { getDb } from "./index";
import { users, userRoles, sessions } from "./schema";

export async function findUserByPhone(db: D1Database, phone: string) {
  const d = getDb(db);
  return d.select().from(users).where(eq(users.phone, phone)).get();
}

export async function findUserById(db: D1Database, id: string) {
  const d = getDb(db);
  return d.select().from(users).where(eq(users.id, id)).get();
}

export async function getUserRoles(db: D1Database, userId: string) {
  const d = getDb(db);
  return d.select().from(userRoles).where(eq(userRoles.userId, userId)).all();
}

export async function createUser(db: D1Database, data: {
  id: string;
  fullName: string;
  phone: string;
  passwordHash: string;
  createdBy?: string;
}) {
  const d = getDb(db);
  return d.insert(users).values(data).run();
}

export async function createUserRole(db: D1Database, data: {
  id: string;
  userId: string;
  role: string;
  startDate: string;
}) {
  const d = getDb(db);
  return d.insert(userRoles).values(data).run();
}
