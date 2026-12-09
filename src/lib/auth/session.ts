import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { signToken, verifyToken, UserPayload } from "./jwt";
import { getDb } from "@/lib/db";
import { sessions } from "@/lib/db/schema";
import { findUserById, getUserUnits, validateUserUnitAccess } from "@/lib/db/queries";

const COOKIE_NAME = "nika_session";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

async function writeSessionCookie(payload: Omit<UserPayload, "iat" | "exp">) {
  const token = await signToken(payload);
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

export async function createSession(userId: string, sessionId: string, roles: string[], activeUnitId: string | null = null): Promise<string> {
  if (activeUnitId && !(await validateUserUnitAccess(userId, activeUnitId))) {
    throw new Error("واحد انتخاب‌شده متعلق به این حساب نیست");
  }
  const expiresAt = new Date(Date.now() + COOKIE_MAX_AGE * 1000).toISOString();
  const d = getDb();
  await d.insert(sessions).values({ id: sessionId, userId, expiresAt, activeUnitId }).run();
  return writeSessionCookie({ userId, sessionId, roles, activeUnitId });
}

type SessionWithUser = {
  session: UserPayload;
  user: NonNullable<Awaited<ReturnType<typeof findUserById>>>;
  units: Awaited<ReturnType<typeof getUserUnits>>;
};

async function readSession(includeUnits: boolean): Promise<SessionWithUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload) return null;

  const d = getDb();
  const [row, user] = await Promise.all([
    d.select().from(sessions)
      .where(and(eq(sessions.id, payload.sessionId), eq(sessions.userId, payload.userId)))
      .get(),
    findUserById(payload.userId),
  ]);
  if (!row || new Date(row.expiresAt).getTime() <= Date.now() || !user || !user.isActive) return null;

  const units = (includeUnits || row.activeUnitId) ? await getUserUnits(payload.userId) : [];
  const activeUnitIsValid = !row.activeUnitId || units.some((unit) => unit.id === row.activeUnitId);
  return {
    session: { ...payload, activeUnitId: activeUnitIsValid ? (row.activeUnitId ?? null) : null },
    user,
    units,
  };
}

export async function getSessionWithUser(): Promise<SessionWithUser | null> {
  return readSession(true);
}

export async function getSession(): Promise<UserPayload | null> {
  const result = await readSession(false);
  return result?.session ?? null;
}

export async function updateSessionUnit(sessionId: string, userId: string, unitId: string | null, roles: string[]): Promise<string> {
  if (unitId && !(await validateUserUnitAccess(userId, unitId))) {
    throw new Error("دسترسی به این واحد مجاز نیست");
  }
  const d = getDb();
  const result = await d.update(sessions)
    .set({ activeUnitId: unitId })
    .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)))
    .run();
  if (!result.success || result.meta.changes === 0) throw new Error("نشست معتبر یافت نشد");
  return writeSessionCookie({ userId, sessionId, roles, activeUnitId: unitId });
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    const payload = await verifyToken(token);
    if (payload) {
      const d = getDb();
      await d.delete(sessions).where(eq(sessions.id, payload.sessionId)).run();
    }
  }
  cookieStore.delete(COOKIE_NAME);
}