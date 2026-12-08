import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { users, userRoles, units } from "@/lib/db/schema";
import { randomUUID } from "crypto";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST() {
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

    // The only account created automatically at first setup is the
    // unrestricted system administrator. Ordinary users are created by management.
    const adminId = "admin";
    const initialPassword = "admin";
    await d.insert(users).values({
      id: adminId,
      fullName: "مدیر سامانه",
      phone: "00000000000",
      username: "admin",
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
