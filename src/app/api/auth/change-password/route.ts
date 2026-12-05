import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { hashPassword, verifyPassword, validatePassword } from "@/lib/auth/password";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { writeAuditLog } from "@/lib/audit";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  try {
    const body = await request.json() as { currentPassword?: string; newPassword?: string };
    if (!body.currentPassword || !body.newPassword) return NextResponse.json({ error: "رمز فعلی و رمز جدید الزامی است" }, { status: 400 });
    const passwordError = validatePassword(body.newPassword);
    if (passwordError) return NextResponse.json({ error: passwordError }, { status: 400 });
    const db = getDb();
    const user = await db.select().from(users).where(eq(users.id, session.userId)).get();
    if (!user || !(await verifyPassword(body.currentPassword, user.passwordHash))) {
      return NextResponse.json({ error: "رمز فعلی صحیح نیست" }, { status: 400 });
    }
    await db.update(users).set({ passwordHash: await hashPassword(body.newPassword), mustChangePassword: false }).where(eq(users.id, user.id)).run();
    await writeAuditLog({ actorUserId: user.id, actorRole: session.roles[0] ?? null, action: "password.changed", entityType: "user", entityId: user.id });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "خطای داخلی سرور" }, { status: 500 });
  }
}
