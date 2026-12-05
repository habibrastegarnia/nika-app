import { NextRequest, NextResponse } from "next/server";
import { eq, ne } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { writeAuditLog } from "@/lib/audit";

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });

  try {
    const body = await request.json() as {
      firstName?: string; lastName?: string; phone?: string; gender?: string;
      birthDate?: string | null; profileImageUrl?: string | null;
    };
    const firstName = body.firstName?.trim();
    const lastName = body.lastName?.trim();
    const phone = body.phone?.trim();
    if (!firstName || !lastName || !phone || !body.gender) {
      return NextResponse.json({ error: "نام، نام خانوادگی، شماره موبایل و جنسیت الزامی است" }, { status: 400 });
    }
    if (!/^09\\d{9}$/.test(phone)) {
      return NextResponse.json({ error: "شماره موبایل معتبر نیست" }, { status: 400 });
    }
    if (!["female", "male"].includes(body.gender)) {
      return NextResponse.json({ error: "جنسیت نامعتبر است" }, { status: 400 });
    }
    if (body.birthDate && !/^\\d{4}-\\d{2}-\\d{2}$/.test(body.birthDate)) {
      return NextResponse.json({ error: "تاریخ تولد باید به‌صورت YYYY-MM-DD باشد" }, { status: 400 });
    }
    if (body.profileImageUrl && body.profileImageUrl.length > 2048) {
      return NextResponse.json({ error: "نشانی تصویر بیش از حد طولانی است" }, { status: 400 });
    }

    const db = getDb();
    const current = await db.select().from(users).where(eq(users.id, session.userId)).get();
    if (!current) return NextResponse.json({ error: "کاربر یافت نشد" }, { status: 404 });
    const duplicate = await db.select({ id: users.id }).from(users)
      .where(eq(users.phone, phone)).get();
    if (duplicate && duplicate.id !== current.id) {
      return NextResponse.json({ error: "این شماره موبایل قبلاً ثبت شده است" }, { status: 409 });
    }

    const updated = {
      firstName, lastName, fullName: `${firstName} ${lastName}`, phone,
      gender: body.gender, birthDate: body.birthDate || null,
      profileImageUrl: body.profileImageUrl || null,
    };
    await db.update(users).set(updated).where(eq(users.id, current.id)).run();
    await writeAuditLog({
      actorUserId: current.id, action: "profile.updated", entityType: "user",
      entityId: current.id, before: {
        firstName: current.firstName, lastName: current.lastName, phone: current.phone,
        gender: current.gender, birthDate: current.birthDate, profileImageUrl: current.profileImageUrl,
      }, after: updated, isTest: current.isTest,
    });
    return NextResponse.json({ success: true, profile: updated });
  } catch {
    return NextResponse.json({ error: "خطای داخلی سرور" }, { status: 500 });
  }
}
