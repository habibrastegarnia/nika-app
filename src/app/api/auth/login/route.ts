import { NextRequest, NextResponse } from "next/server";
import { findUserByPhone, findUserById, getUserRoles, getUserUnits } from "@/lib/db/queries";
import { createSession } from "@/lib/auth/session";
import { randomUUID } from "crypto";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { phone?: string; password?: string };
    const phone = body.phone?.trim();
    const password = body.password;

    if (!phone || !password) {
      return NextResponse.json({ error: "شماره موبایل و شماره واحد الزامی است" }, { status: 400 });
    }

    const isBootstrapAdmin = phone === "admin";
    const user = isBootstrapAdmin ? await findUserById("admin") : await findUserByPhone(phone);
    if (!user) return NextResponse.json({ error: "کاربری با این شماره موبایل یافت نشد" }, { status: 404 });
    if (!user.isActive) return NextResponse.json({ error: "حساب کاربری غیرفعال است" }, { status: 403 });

    const units = await getUserUnits(user.id);
    // The bootstrap admin keeps its admin/admin credential until changed; if it is later linked to units, those units are also available for context switching.
    const passwordIsValid = isBootstrapAdmin && password === user.password
      ? true
      : units.length > 0
        ? units.some((unit) => unit.unitNumber === password)
        : password === user.password;

    if (!passwordIsValid) {
      return NextResponse.json({ error: "رمز عبور (شماره واحد) اشتباه است" }, { status: 401 });
    }

    const activeUnitId = units.find((unit) => unit.unitNumber === password)?.id ?? units[0]?.id ?? null;
    const roles = await getUserRoles(user.id, activeUnitId);
    const roleNames = roles.map((role) => role.role);
    const sessionId = randomUUID();
    const sessionToken = await createSession(user.id, sessionId, roleNames, activeUnitId);

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        roles: roleNames,
        units,
        activeUnitId,
      },
    });
    // Set the cookie on the actual API response to make persistence explicit across browsers.
    response.cookies.set("nika_session", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "خطای داخلی سرور" }, { status: 500 });
  }
}
