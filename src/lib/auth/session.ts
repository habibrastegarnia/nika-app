import { cookies } from "next/headers";
import { eq, and, gt, isNull } from "drizzle-orm";
import { signToken, verifyToken, UserPayload } from "./jwt";
import { getDb } from "@/lib/db";
import { sessions, users, userRoles } from "@/lib/db/schema";

const COOKIE_NAME = "nika_session";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

export async function createSession(userId: string, sessionId: string, _roles: string[] = []): Promise<string> {
  const expiresAt = new Date(Date.now() + COOKIE_MAX_AGE * 1000).toISOString();
  await getDb().insert(sessions).values({ id: sessionId, userId, expiresAt }).run();
  const token = await signToken({ userId, sessionId, roles: [] });
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  return token;
}

export async function getSession(): Promise<UserPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload?.sessionId || !payload.userId) return null;

  const d = getDb();
  const [session, user, roles] = await Promise.all([
    d.select().from(sessions).where(and(
      eq(sessions.id, payload.sessionId),
      eq(sessions.userId, payload.userId),
      isNull(sessions.revokedAt),
      gt(sessions.expiresAt, new Date().toISOString())
    )).get(),
    d.select().from(users).where(and(eq(users.id, payload.userId), eq(users.isActive, true))).get(),
    d.select().from(userRoles).where(and(eq(userRoles.userId, payload.userId), isNull(userRoles.endDate))).all(),
  ]);
  if (!session || !user) return null;
  return { ...payload, roles: [...roles.map((role) => role.role), ...(user.isSystemAdmin ? ["system_admin"] : [])] };
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    const payload = await verifyToken(token);
    if (payload?.sessionId) {
      await getDb().update(sessions)
        .set({ revokedAt: new Date().toISOString() })
        .where(eq(sessions.id, payload.sessionId)).run();
    }
  }
  cookieStore.delete(COOKIE_NAME);
}
