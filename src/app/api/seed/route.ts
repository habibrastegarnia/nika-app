import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth/password";
import { getDb } from "@/lib/db";
import { users, userRoles, units } from "@/lib/db/schema";
import { randomUUID } from "crypto";

export async function POST(request: Request) {
  try {
    const db = (request as any).cf?.env?.DB || process.env.DB;
    if (!db) {
      return NextResponse.json(
        { error: "دیتابیس در دسترس نیست" },
        { status: 500 }
      );
    }

    const d = getDb(db);

    // بررسی اینکه آیا کاربری وجود دارد
    const existing = await d.select().from(users).all();
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "کاربران قبلاً ساخته شده‌اند" },
        { status: 400 }
      );
    }

    // ساخت ۳۲ واحد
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

    // ساخت کاربر رئیس هیئت مدیره
    const adminId = randomUUID();
    const passwordHash = await hashPassword("Nika@1405");

    await d.insert(users).values({
      id: adminId,
      fullName: "مدیر ساختمان",
      phone: "09123456789",
      passwordHash,
      isActive: true,
    }).run();

    // نقش رئیس هیئت مدیره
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
    });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json(
      { error: "خطا در ساخت داده‌های اولیه: " + String(error) },
      { status: 500 }
    );
  }
}
