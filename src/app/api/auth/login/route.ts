import { NextRequest, NextResponse } from "next/server";
import { findUserByPhone, getUserRoles, writeAuditEvent } from "@/lib/db/queries";
import { createSession } from "@/lib/auth/session";
import { randomUUID } from "crypto";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { identifier?: string; password?: string };
    const { identifier, password } = body;

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "شماره موبایل و رمز عبور الزامی است" },
        { status: 400 }
      );
    }

    const user = await findUserByPhone(identifier);
    if (!user) {
      return NextResponse.json(
        { error: "کاربری با این شماره یافت نشد" },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "حساب کاربری غیرفعال است" },
        { status: 403 }
      );
    }

    const valid = password === user.passwordHash;
    if (!valid) {
      return NextResponse.json(
        { error: "رمز عبور اشتباه است" },
        { status: 401 }
      );
    }

    const roles = await getUserRoles(user.id);
    const roleNames = roles.map((r) => r.role);

    const sessionId = randomUUID();
    await createSession(user.id, sessionId, roleNames);\n    await writeAuditEvent({ actorId: user.id, action: "auth.login", entityType: "user", entityId: user.id });

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        roles: roleNames,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "خطای داخلی سرور: " + String(error) },
      { status: 500 }
    );
  }
}
