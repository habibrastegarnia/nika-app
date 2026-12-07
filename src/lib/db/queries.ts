import { eq } from "drizzle-orm";
import { getDb } from "./index";
import { users, userRoles, auditEvents } from "./schema";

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

export async function createUser(data: {
  id: string;
  fullName: string;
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
  unitId?: string | null;
  isTest?: boolean;
}) {
  const d = getDb();
  return d.insert(userRoles).values(data).run();
}

 
export async function writeAuditEvent(data: {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  targetIsTest?: boolean;
}) {
  const d = getDb();
  const actor = data.actorId
    ? await d.select({ isTest: users.isTest }).from(users).where(eq(users.id, data.actorId)).get()
    : undefined;

  return d.insert(auditEvents).values({
    id: crypto.randomUUID(),
    actorId: data.actorId,
    actorIsTest: Boolean(actor?.isTest),
    action: data.action,
    entityType: data.entityType,
    entityId: data.entityId ?? null,
    metadata: data.metadata ? JSON.stringify(data.metadata) : null,
    isTest: Boolean(actor?.isTest || data.targetIsTest),
  }).run();
}
