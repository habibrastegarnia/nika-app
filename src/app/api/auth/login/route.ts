import { NextRequest, NextResponse } from "next/server";
import { findUserByUsername, getUserRoles } from "@/lib/db/queries";
import { verifyPassword } from "@/lib/auth/password";
import { createSession } from "@/lib/auth/session";
import { randomUUID } from "crypto";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { identifier?: string; password?: string };
    const identifier = body.identifier?.trim();
    const password = body.password;
    if (!identifier || !password) {
      return NextResponse.json({ error: "نام کاربری و رمز عبور الزامی است" }, { status: 400 });
    }
    const user = await findUserByUsername(identifier);
    if (!user || !user.isActive) {
      return NextResponse.json({ error: "نام کاربری یا رمز عبور اشتباه است" }, { status: 401 });
    }
    if (!(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ error: "نام کاربری یا رمز عبور اشتباه است" }, { status: 401 });
    }
    const roles = await getUserRoles(user.id);
    const roleNames = roles.map((r) => r.role);
    if (user.isSystemAdmin) roleNames.push("system_admin");
    await createSession(user.id, randomUUID(), roleNames);
    return NextResponse.json({
      success: true,
      user: { id: user.id, fullName: user.fullName, phone: user.phone, roles: roleNames,
        mustChangePassword: user.mustChangePassword },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "خطای داخلی سرور" }, { status: 500 });
  }
}
