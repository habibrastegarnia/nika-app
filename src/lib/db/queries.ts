import { eq, or } from "drizzle-orm";
import { getDb } from "./index";
import { users, userRoles } from "./schema";

export async function findUserByPhone(phone: string) {
  const d = getDb();
  return d.select().from(users).where(eq(users.phone, phone)).get();
}

export async function findUserByIdentifier(identifier: string) {
  const d = getDb();
  return d.select().from(users).where(
    or(eq(users.username, identifier), eq(users.phone, identifier))
  ).get();
}

export async function findUserById(id: string) {
  const d = getDb();
  return d.select().from(users).where(eq(users.id, id)).get();
}

export async function getUserRoles(userId: string) {
  const d = getDb();
  return d.select().from(userRoles).where(eq(userRoles.userId, userId)).all();
}

export async function createUser(data: {
  id: string;
  fullName: string;
  phone: string;
  password: string;
  createdBy?: string;
}) {
  const d = getDb();
  return d.insert(users).values({
    ...data,
    username: data.phone,
  }).run();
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
