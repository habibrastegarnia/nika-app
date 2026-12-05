import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth/password";
import { getDb } from "@/lib/db";
import { users, userRoles, units } from "@/lib/db/schema";
import { randomUUID } from "crypto";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function POST(request: Request) {
  try {
    const db = (request as any).cf?.env?.DB || process.env.DB;
    if (!db) {
      return NextResponse.json(
        { error: "دیتابیس در دسترس نیست" },
        { status: 500, headers: CORS_HEADERS }
      );
    }

    const d = getDb(db);

    const existing = await d.select().from(users).all();
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "کاربران قبلاً ساخته شده‌اند" },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const unitIds: string[] = [];
    for (let floor = 1; floor <= 8; floor++) {
      for (let num = 1; num <= 4; num++) {
        const unitId = randomUUID();
        const unitNumber = `${floor}0${num}`;
        unitIds.push(unitId);
        await d.insert(units).values({
          id: unitId,
          unitNumber,
          floor,
        }).run();
      }
    }

    const adminId = randomUUID();
    const passwordHash = await hashPassword("Nika@1405");

    await d.insert(users).values({
      id: adminId,
      fullName: "مدیر ساختمان",
      phone: "09123456789",
      passwordHash,
      isActive: true,
    }).run();

    await d.insert(userRoles).values({
      id: randomUUID(),
      userId: adminId,
      role: "board_chair",
      startDate: "2025-01-01",
    }).run();

    return NextResponse.json({
      success: true,
      message: "کاربران و واحدها ساخته شدند",
      admin: {
        phone: "09123456789",
        password: "Nika@1405",
      },
    }, { headers: CORS_HEADERS });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { error: "خطا در ساخت داده‌های اولیه: " + String(error) },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
