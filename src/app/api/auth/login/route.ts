import { NextRequest, NextResponse } from "next/server";
import { findUserByIdentifier, getUserRoles } from "@/lib/db/queries";
import { createSession } from "@/lib/auth/session";
import { randomUUID } from "crypto";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { identifier?: string; password?: string };
    const identifier = body.identifier?.trim();
    const password = body.password;

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "نام کاربری و رمز عبور الزامی است" },
        { status: 400 }
      );
    }

    const user = await findUserByIdentifier(identifier);
    if (!user) {
      return NextResponse.json(
        { error: "نام کاربری یا رمز عبور اشتباه است" },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "حساب کاربری غیرفعال است" },
        { status: 403 }
      );
    }

    // Temporary fallback keeps existing accounts working until their password is migrated.
    const storedPassword = user.password ?? user.passwordHash;
    if (password !== storedPassword) {
      return NextResponse.json(
        { error: "نام کاربری یا رمز عبور اشتباه است" },
        { status: 401 }
      );
    }

    const roles = await getUserRoles(user.id);
    const roleNames = roles.map((r) => r.role);

    const sessionId = randomUUID();
    await createSession(user.id, sessionId, roleNames);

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
