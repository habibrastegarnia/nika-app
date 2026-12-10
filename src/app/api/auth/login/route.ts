import { NextRequest, NextResponse } from "next/server";
import { findUserByPhone, findUserById, getUserRoles, getUserUnits } from "@/lib/db/queries";
import { createSession } from "@/lib/auth/session";
import { randomUUID } from "crypto";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "http://localhost:3000",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Credentials": "true",
  Vary: "Origin",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { phone?: string; password?: string };
    const phone = body.phone?.trim();
    const password = body.password;

    if (!phone || !password) {
      return NextResponse.json(
        { error: "شماره موبایل و شماره واحد الزامی است" },
        { status: 400, headers: CORS_HEADERS },
      );
    }

    const isBootstrapAdmin = phone === "admin";
    const user = isBootstrapAdmin ? await findUserById("admin") : await findUserByPhone(phone);
    if (!user) {
      return NextResponse.json(
        { error: "کاربری با این شماره موبایل یافت نشد" },
        { status: 404, headers: CORS_HEADERS },
      );
    }
    if (!user.isActive) {
      return NextResponse.json(
        { error: "حساب کاربری غیرفعال است" },
        { status: 403, headers: CORS_HEADERS },
      );
    }

    const units = await getUserUnits(user.id);
    // The bootstrap admin keeps its admin/admin credential until changed; if it is later linked to units, those units are also available for context switching.
    const passwordIsValid = isBootstrapAdmin && password === user.password
      ? true
      : units.length > 0
        ? units.some((unit) => unit.unitNumber === password)
        : password === user.password;

    if (!passwordIsValid) {
      return NextResponse.json(
        { error: "رمز عبور (شماره واحد) اشتباه است" },
        { status: 401, headers: CORS_HEADERS },
      );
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
    }, { headers: CORS_HEADERS });

    // Cross-site cookies are enabled only for the explicitly allowed local test origin.
    const isLocalTestOrigin = request.headers.get("origin") === "http://localhost:3000";
    response.cookies.set("nika_session", sessionToken, {
      httpOnly: true,
      secure: isLocalTestOrigin || process.env.NODE_ENV === "production",
      sameSite: isLocalTestOrigin ? "none" : "strict",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "خطای داخلی سرور" },
      { status: 500, headers: CORS_HEADERS },
    );
  }
}
