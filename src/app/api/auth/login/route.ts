import { NextRequest, NextResponse } from "next/server";
import { findUserByPhone, getUserRoles } from "@/lib/db/queries";
import { verifyPassword } from "@/lib/auth/password";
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

    const db = (request as any).cf?.env?.DB || process.env.DB;
    if (!db) {
      return NextResponse.json(
        { error: "دیتابیس در دسترس نیست" },
        { status: 500 }
      );
    }

    const user = await findUserByPhone(db, identifier);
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

    // const valid = await verifyPassword(password, user.passwordHash);
const valid = password === user.passwordHash;
    if (!valid) {
      return NextResponse.json(
        { error: "رمز عبور اشتباه است" },
        { status: 401 }
      );
    }

    const roles = await getUserRoles(db, user.id);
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
      { error: "خطای داخلی سرور" },
      { status: 500 }
    );
  }
}
