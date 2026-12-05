import { NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth/password";
import { getDb } from "@/lib/db";
import { users, units, userRoles } from "@/lib/db/schema";
import { randomUUID } from "crypto";

export async function POST(request: Request) {
  const bootstrapKey = process.env.BOOTSTRAP_KEY;
  if (!bootstrapKey || request.headers.get("x-bootstrap-key") !== bootstrapKey) {
    return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 401 });
  }
  try {
    const d = getDb();
    const existing = await d.select().from(users).all();
    if (existing.length > 0) return NextResponse.json({ error: "راه‌اندازی قبلاً انجام شده است" }, { status: 409 });
    for (let floor = 1; floor <= 8; floor++) {
      for (let num = 1; num <= 4; num++) {
        await d.insert(units).values({ id: randomUUID(), unitNumber: String(floor) + "0" + String(num), floor }).run();
      }
    }
    const adminId = randomUUID();
    await d.insert(users).values({
      id: adminId, fullName: "مدیر سامانه", username: "admin", phone: "09123456789",
      passwordHash: await hashPassword("admin"), isActive: true, mustChangePassword: true, isTest: false,
    }).run();
    await d.insert(userRoles).values({ id: randomUUID(), userId: adminId, role: "chair", startDate: new Date().toISOString().slice(0, 10), isTest: false }).run();
    return NextResponse.json({ success: true, message: "راه‌اندازی اولیه انجام شد",
      admin: { username: "admin", password: "admin" },
      warning: "پس از ورود، رمز اولیه را تغییر دهید و شماره موبایل مدیر را اصلاح کنید." });
  } catch (error) {
    console.error("Seed error:", error);
    return NextResponse.json({ error: "خطا در راه‌اندازی اولیه" }, { status: 500 });
  }
}
