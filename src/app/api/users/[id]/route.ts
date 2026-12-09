import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { getUserRoles } from "@/lib/db/queries";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";

const MANAGER_ROLES = new Set([
  "system_admin", "chairman", "board_chairman", "board_member",
  "financial_manager", "executive_manager",
  "مدیر سامانه", "رئیس هیئت‌مدیره", "رئیس هیات‌مدیره",
  "عضو هیئت‌مدیره", "عضو هیات‌مدیره", "مدیر مالی", "مدیر اجرایی",
]);
const normalizeDigits = (value: string) => value.replace(/[۰-۹٠-٩]/g, (digit) => {
  const fa = "۰۱۲۳۴۵۶۷۸۹";
  const ar = "٠١٢٣٤٥٦٧٨٩";
  const index = fa.indexOf(digit);
  return String(index >= 0 ? index : ar.indexOf(digit));
});

async function authorized() {
  const session = await getSession();
  if (!session) return null;
  const roles = await getUserRoles(session.userId, session.activeUnitId);
  return roles.some((item) => MANAGER_ROLES.has(item.role)) ? session : null;
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await authorized();
    if (!session) return NextResponse.json({ error: "دسترسی مجاز نیست" }, { status: 403 });
    const { id } = await context.params;
    const db = getDb();
    const target = await db.select().from(users).where(eq(users.id, id)).get();
    if (!target) return NextResponse.json({ error: "کاربر پیدا نشد" }, { status: 404 });
    const body = await request.json() as { fullName?: string; phone?: string; gender?: string; isActive?: boolean };
    const update: Partial<typeof users.$inferInsert> = {};
    if (typeof body.fullName === "string") {
      const fullName = body.fullName.trim();
      if (fullName.length < 3) return NextResponse.json({ error: "نام کامل معتبر نیست" }, { status: 400 });
      update.fullName = fullName;
    }
    if (typeof body.phone === "string") {
      const phone = normalizeDigits(body.phone.trim());
      if (!/^09\d{9}$/.test(phone)) return NextResponse.json({ error: "شماره موبایل معتبر نیست" }, { status: 400 });
      const duplicate = await db.select({ id: users.id }).from(users).where(eq(users.phone, phone)).get();
      if (duplicate && duplicate.id !== id) return NextResponse.json({ error: "این شماره موبایل برای کاربر دیگری ثبت شده است" }, { status: 409 });
      update.phone = phone;
    }
    if (body.gender === "male" || body.gender === "female" || body.gender === "unspecified") update.gender = body.gender;
    if (typeof body.isActive === "boolean") {
      if (id === session.userId && !body.isActive) return NextResponse.json({ error: "امکان غیرفعال‌کردن حساب خودتان وجود ندارد" }, { status: 400 });
      update.isActive = body.isActive;
    }
    if (Object.keys(update).length === 0) return NextResponse.json({ error: "تغییری برای ذخیره ارسال نشده است" }, { status: 400 });
    await db.update(users).set(update).where(eq(users.id, id)).run();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Users PATCH error:", error);
    return NextResponse.json({ error: "ذخیره تغییرات انجام نشد" }, { status: 500 });
  }
}
