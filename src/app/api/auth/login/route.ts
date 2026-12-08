import { NextRequest, NextResponse } from "next/server";
import { findUserByPhone, findUserById, getUserRoles, getUserUnitNumbers } from "@/lib/db/queries";
import { createSession } from "@/lib/auth/session";
import { randomUUID } from "crypto";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { phone?: string; password?: string };
    const phone = body.phone?.trim();
    const password = body.password;

    if (!phone || !password) {
      return NextResponse.json(
        { error: "شماره موبایل و شماره واحد الزامی است" },
        { status: 400 }
      );
    }

    // The bootstrap system administrator keeps its separately agreed admin/admin login.
    const isBootstrapAdmin = phone === "admin";
    const user = isBootstrapAdmin
      ? await findUserById("admin")
      : await findUserByPhone(phone);

    if (!user) {
      return NextResponse.json(
        { error: "کاربری با این شماره موبایل یافت نشد" },
        { status: 404 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "حساب کاربری غیرفعال است" },
        { status: 403 }
      );
    }

    const unitNumbers = isBootstrapAdmin ? [] : await getUserUnitNumbers(user.id);
    // For unit-linked accounts, accept the number of ANY currently linked
    // ownership/residency unit. Unitless system/staff accounts keep their
    // explicitly stored password.
    const passwordIsValid = unitNumbers.length > 0
      ? unitNumbers.includes(password)
      : password === user.password;

    if (!passwordIsValid) {
      return NextResponse.json(
        { error: "رمز عبور (شماره واحد) اشتباه است" },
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
        units: unitNumbers,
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
