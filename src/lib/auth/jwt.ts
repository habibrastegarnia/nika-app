import { SignJWT, jwtVerify } from "jose";

const JWT_SECRET = process.env.JWT_SECRET || "nika-default-secret-change-in-production-32chars";
const secretKey = new TextEncoder().encode(JWT_SECRET);

export interface UserPayload {
  userId: string;
  sessionId: string;
  roles: string[];
  iat?: number;
  exp?: number;
}

export async function signToken(payload: Omit<UserPayload, "iat" | "exp">): Promise<string> {
  return new SignJWT(payload as any)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secretKey);
}

export async function verifyToken(token: string): Promise<UserPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ["HS256"],
    });
    return payload as unknown as UserPayload;
  } catch {
    return null;
  }
}
