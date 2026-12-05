import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { users, sessions, userRoles, unitOwnerships, unitResidencies } from "@/lib/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { writeAuditLog } from "@/lib/audit";

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  if (!session.roles.includes("chair") && !session.roles.includes("board_chair")) {
    return NextResponse.json({ error: "فقط رئیس هیئت‌مدیره مجاز است" }, { status: 403 });
  }
  const { id } = await context.params;
  try {
    const body = await request.json() as {
      action?: string; username?: string; password?: string; firstName?: string;
      lastName?: string; phone?: string; gender?: string; internalNote?: string | null; roles?: string[];
    };
    const db = getDb();
    const current = await db.select().from(users).where(eq(users.id, id)).get();
    if (!current) return NextResponse.json({ error: "کاربر پیدا نشد" }, { status: 404 });
    if (body.action === "deactivate" && id === session.userId) return NextResponse.json({ error: "امکان غیرفعال‌کردن حساب خودتان وجود ندارد" }, { status: 400 });
    if (body.action === "reset_password" && id === session.userId) return NextResponse.json({ error: "برای تغییر رمز خودتان از بخش تغییر رمز عبور استفاده کنید" }, { status: 400 });
    if (body.action === "activate") {
      await db.update(users).set({ isActive: true }).where(eq(users.id, id)).run();
      await writeAuditLog({ actorUserId: session.userId, actorRole: "chair", action: "user.activated", entityType: "user", entityId: id, before: { isActive: current.isActive }, after: { isActive: true } });
      return NextResponse.json({ success: true });
    }
    if (body.action === "deactivate") {
      await db.update(users).set({ isActive: false }).where(eq(users.id, id)).run();
      await db.update(sessions).set({ revokedAt: new Date().toISOString() }).where(and(eq(sessions.userId, id), isNull(sessions.revokedAt))).run();
      await writeAuditLog({ actorUserId: session.userId, actorRole: "chair", action: "user.deactivated", entityType: "user", entityId: id, before: { isActive: current.isActive }, after: { isActive: false } });
      return NextResponse.json({ success: true });
    }
    if (body.action === "reset_password") {
      const password = body.password?.trim();
      if (!password || password.length < 6) return NextResponse.json({ error: "رمز جدید باید حداقل ۶ کاراکتر باشد" }, { status: 400 });
      await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, id)).run();
      await db.update(sessions).set({ revokedAt: new Date().toISOString() }).where(and(eq(sessions.userId, id), isNull(sessions.revokedAt))).run();
      await writeAuditLog({ actorUserId: session.userId, actorRole: "chair", action: "user.password_reset", entityType: "user", entityId: id });
      return NextResponse.json({ success: true });
    }
    const username = body.username?.trim();
    const firstName = body.firstName?.trim();
    const lastName = body.lastName?.trim();
    const phone = body.phone?.trim();
    if (!username || !firstName || !lastName || !phone || !body.gender) {
      return NextResponse.json({ error: "نام کاربری، نام، نام خانوادگی، موبایل و جنسیت الزامی است" }, { status: 400 });
    }
    if (!/^09\d{9}$/.test(phone) || !["female", "male"].includes(body.gender)) {
      return NextResponse.json({ error: "اطلاعات واردشده معتبر نیست" }, { status: 400 });
    }
    const duplicate = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).get();
    if (duplicate && duplicate.id !== id) return NextResponse.json({ error: "نام کاربری تکراری است" }, { status: 409 });
    const duplicatePhone = await db.select({ id: users.id }).from(users).where(eq(users.phone, phone)).get();
    if (duplicatePhone && duplicatePhone.id !== id) return NextResponse.json({ error: "شماره موبایل تکراری است" }, { status: 409 });
    if (body.roles) {
      const allowed = ["board_member", "finance_manager", "executive_manager", "caretaker"];
      const desired = [...new Set(body.roles)];
      if (desired.some((role) => !allowed.includes(role))) return NextResponse.json({ error: "نقش مدیریتی نامعتبر است" }, { status: 400 });
      if (desired.includes("caretaker") && desired.length > 1) return NextResponse.json({ error: "سرایدار نمی‌تواند نقش مدیریتی دیگری داشته باشد" }, { status: 400 });
      if (desired.includes("caretaker")) {
        const [ownership, residency] = await Promise.all([
          db.select().from(unitOwnerships).where(and(eq(unitOwnerships.userId, id), isNull(unitOwnerships.endDate))).get(),
          db.select().from(unitResidencies).where(and(eq(unitResidencies.userId, id), isNull(unitResidencies.endDate))).get(),
        ]);
        if (ownership || residency) return NextResponse.json({ error: "کاربر دارای ارتباط واحد نمی‌تواند سرایدار شود" }, { status: 400 });
        const otherCaretaker = await db.select().from(userRoles).where(and(eq(userRoles.role, "caretaker"), isNull(userRoles.endDate))).get();
        if (otherCaretaker && otherCaretaker.userId !== id) return NextResponse.json({ error: "سرایدار فعال دیگری در ساختمان ثبت شده است" }, { status: 409 });
      }
      const activeManagerRoles = await db.select().from(userRoles).where(and(eq(userRoles.userId, id), isNull(userRoles.endDate))).all();
      const now = new Date().toISOString().slice(0, 10);
      for (const activeRole of activeManagerRoles) {
        if (["board_member", "finance_manager", "executive_manager", "caretaker"].includes(activeRole.role) && !desired.includes(activeRole.role)) {
          await db.update(userRoles).set({ endDate: now }).where(eq(userRoles.id, activeRole.id)).run();
        }
      }
      for (const role of desired) {
        if (!activeManagerRoles.some((activeRole) => activeRole.role === role)) {
          await db.insert(userRoles).values({ id: randomUUID(), userId: id, role, startDate: now, isTest: current.isTest }).run();
        }
      }
    }
    const after = { username, firstName, lastName, fullName: firstName + " " + lastName, phone, gender: body.gender, internalNote: body.internalNote?.trim() || null };
    await db.update(users).set(after).where(eq(users.id, id)).run();
    await writeAuditLog({ actorUserId: session.userId, actorRole: "chair", action: "user.updated", entityType: "user", entityId: id, before: { username: current.username, firstName: current.firstName, lastName: current.lastName, phone: current.phone, gender: current.gender, internalNote: current.internalNote }, after });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Update user error:", error);
    return NextResponse.json({ error: "عملیات انجام نشد" }, { status: 500 });
  }
}
