import { cookies } from "next/headers";
import { signToken, verifyToken, UserPayload } from "./jwt";

const COOKIE_NAME = "nika_session";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

export async function createSession(userId: string, sessionId: string, roles: string[]): Promise<string> {
  const token = await signToken({ userId, sessionId, roles });
  cookies().set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
  return token;
}

export async function getSession(): Promise<UserPayload | null> {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export async function destroySession() {
  cookies().delete(COOKIE_NAME);
}
