import { SignJWT, jwtVerify } from "jose";

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters");
  }
  return new TextEncoder().encode(secret);
}

export interface UserPayload {
  userId: string;
  sessionId: string;
  roles: string[];
  activeUnitId: string | null;
  iat?: number;
  exp?: number;
}

export async function signToken(payload: Omit<UserPayload, "iat" | "exp">): Promise<string> {
  return new SignJWT(payload as any)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifyToken(token: string): Promise<UserPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), { algorithms: ["HS256"] });
    if (typeof payload.userId !== "string" || typeof payload.sessionId !== "string") return null;
    return {
      userId: payload.userId,
      sessionId: payload.sessionId,
      roles: Array.isArray(payload.roles) ? payload.roles.filter((r): r is string => typeof r === "string") : [],
      activeUnitId: typeof payload.activeUnitId === "string" ? payload.activeUnitId : null,
      iat: payload.iat,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}
