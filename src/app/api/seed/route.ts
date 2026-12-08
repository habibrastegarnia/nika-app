import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { users, userRoles, units } from "@/lib/db/schema";
import { randomUUID } from "crypto";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Bootstrap-Key",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(request: Request) {
  const expectedKey = process.env.BOOTSTRAP_KEY;
  const suppliedKey = request.headers.get("x-bootstrap-key");
  if (!expectedKey || !suppliedKey || suppliedKey !== expectedKey) {
    return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401, headers: CORS_HEADERS });
  }

  try {
    const d = getDb();
    const existing = await d.select().from(users).all();
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "کاربران قبلاً ساخته شده‌اند" },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    for (let floor = 1; floor <= 8; floor++) {
      for (let num = 1; num <= 4; num++) {
        await d.insert(units).values({
          id: randomUUID(),
          unitNumber: `${floor}0${num}`,
          floor,
        }).run();
      }
    }

    // The bootstrap system administrator is the only automatically created account.
    const adminId = "admin";
    const initialPassword = "admin";
    await d.insert(users).values({
      id: adminId,
      fullName: "مدیر سامانه",
      phone: "00000000000",
      password: initialPassword,
      isActive: true,
    }).run();

    await d.insert(userRoles).values({
      id: randomUUID(),
      userId: adminId,
      role: "system_admin",
      startDate: new Date().toISOString().slice(0, 10),
    }).run();

    return NextResponse.json({
      success: true,
      message: "ساختار اولیه ایجاد شد",
      admin: { username: "admin", password: initialPassword },
    }, { headers: CORS_HEADERS });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { error: "خطا در ساخت داده‌های اولیه: " + String(error) },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
