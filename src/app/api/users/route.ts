import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { and, eq, isNull } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { users, userRoles, units, unitOwnerships, unitResidencies } from "@/lib/db/schema";
import { hashPassword } from "@/lib/auth/password";
import { writeAuditLog } from "@/lib/audit";

const managerRoles = ["board_member", "finance_manager", "executive_manager", "caretaker"] as const;
const isChair = (roles: string[]) => roles.includes("chair") || roles.includes("board_chair");
const phonePattern = /^09\d{9}$/;

async function authorize() {
  const session = await getSession();
  if (!session) return { error: NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 }) };
  if (!isChair(session.roles)) return { error: NextResponse.json({ error: "فقط رئیس هیئت‌مدیره به مدیریت کاربران دسترسی دارد" }, { status: 403 }) };
  return { session };
}

export async function GET() {
  const auth = await authorize();
  if ("error" in auth) return auth.error;
  const db = getDb();
  const [allUsers, roles, ownerships, residencies] = await Promise.all([
    db.select().from(users).all(),
    db.select().from(userRoles).all(),
    db.select().from(unitOwnerships).all(),
    db.select().from(unitResidencies).all(),
  ]);
  return NextResponse.json({
    users: allUsers.map((user) => ({
      id: user.id, isSelf: user.id === auth.session.userId, fullName: user.fullName, firstName: user.firstName, lastName: user.lastName,
      username: user.username, phone: user.phone, gender: user.gender, isActive: user.isActive,
      isTest: user.isTest, internalNote: user.internalNote,
      roles: roles.filter((r) => r.userId === user.id && !r.endDate).map((r) => r.role),
      ownerships: ownerships.filter((r) => r.userId === user.id && !r.endDate).map((r) => r.unitId),
      residencies: residencies.filter((r) => r.userId === user.id && !r.endDate).map((r) => r.unitId),
    })),
  });
}

export async function POST(request: NextRequest) {
  const auth = await authorize();
  if ("error" in auth) return auth.error;
  try {
    const body = await request.json() as {
      firstName?: string; lastName?: string; phone?: string; username?: string;
      gender?: string; birthDate?: string; internalNote?: string; role?: string;
      unitNumber?: string; relation?: string; initialPassword?: string; sharePercent?: string;
    };
    const firstName = body.firstName?.trim();
    const lastName = body.lastName?.trim();
    const phone = body.phone?.trim();
    const username = (body.username?.trim() || body.unitNumber?.trim() || "").trim();
    const role = body.role?.trim() || "";
    if (!firstName || !lastName || !phone || !body.gender || !username) {
      return NextResponse.json({ error: "نام، نام خانوادگی، موبایل، جنسیت و نام کاربری الزامی است" }, { status: 400 });
    }
    if (!phonePattern.test(phone)) return NextResponse.json({ error: "شماره موبایل معتبر نیست" }, { status: 400 });
    if (!["female", "male"].includes(body.gender)) return NextResponse.json({ error: "جنسیت نامعتبر است" }, { status: 400 });
    if (role && !managerRoles.includes(role as typeof managerRoles[number])) {
      return NextResponse.json({ error: "نقش انتخاب‌شده معتبر نیست" }, { status: 400 });
    }
    if (role === "caretaker" && body.unitNumber) return NextResponse.json({ error: "سرایدار نباید به واحدی وابسته باشد" }, { status: 400 });
    if (body.unitNumber && !["owner", "resident", "both"].includes(body.relation || "")) {
      return NextResponse.json({ error: "نوع ارتباط با واحد مشخص نشده است" }, { status: 400 });
    }
    if (!body.unitNumber && !role) return NextResponse.json({ error: "کاربر باید به یک واحد یا نقش مدیریتی مرتبط باشد" }, { status: 400 });
    const db = getDb();
    if (role === "caretaker") {
      const existingCaretaker = await db.select().from(userRoles).where(and(eq(userRoles.role, "caretaker"), isNull(userRoles.endDate))).get();
      if (existingCaretaker) return NextResponse.json({ error: "برای ساختمان یک سرایدار فعال ثبت شده است" }, { status: 409 });
    }
    const [samePhone, sameUsername] = await Promise.all([
      db.select({ id: users.id }).from(users).where(eq(users.phone, phone)).get(),
      db.select({ id: users.id }).from(users).where(eq(users.username, username)).get(),
    ]);
    if (samePhone) return NextResponse.json({ error: "این شماره موبایل قبلاً ثبت شده است" }, { status: 409 });
    if (sameUsername) return NextResponse.json({ error: "این نام کاربری قبلاً استفاده شده است" }, { status: 409 });
    const unit = body.unitNumber
      ? await db.select().from(units).where(eq(units.unitNumber, body.unitNumber.trim())).get()
      : null;
    if (body.unitNumber && !unit) return NextResponse.json({ error: "واحد موردنظر پیدا نشد" }, { status: 404 });
    if (unit && (body.relation === "resident" || body.relation === "both")) {
      const currentResident = await db.select().from(unitResidencies)
        .where(and(eq(unitResidencies.unitId, unit.id), isNull(unitResidencies.endDate))).get();
      if (currentResident) return NextResponse.json({ error: "برای این واحد ساکن فعال ثبت شده است" }, { status: 409 });
    }
    const sharePercent = Number(body.sharePercent || "100");
    if (unit && (body.relation === "owner" || body.relation === "both")) {
      if (!Number.isFinite(sharePercent) || sharePercent <= 0 || sharePercent > 100) return NextResponse.json({ error: "سهم مالکیت باید بین ۱ تا ۱۰۰ درصد باشد" }, { status: 400 });
      const activeShares = await db.select().from(unitOwnerships).where(and(eq(unitOwnerships.unitId, unit.id), isNull(unitOwnerships.endDate))).all();
      const currentShare = activeShares.reduce((sum, item) => sum + item.shareRatio, 0);
      if (currentShare + sharePercent / 100 > 1.000001) return NextResponse.json({ error: "مجموع سهم‌های مالکیت این واحد از ۱۰۰ درصد بیشتر می‌شود" }, { status: 409 });
    }
    const id = randomUUID();
    const now = new Date().toISOString().slice(0, 10);
    const password = body.initialPassword?.trim() || phone;
    if (password.length < 6) return NextResponse.json({ error: "رمز اولیه باید حداقل ۶ کاراکتر باشد" }, { status: 400 });
    await db.insert(users).values({
      id, fullName: firstName + " " + lastName, firstName, lastName, username, phone,
      gender: body.gender, birthDate: body.birthDate || null, internalNote: body.internalNote?.trim() || null,
      passwordHash: await hashPassword(password), isActive: true, isTest: false, mustChangePassword: false,
      createdBy: auth.session.userId,
    }).run();
    if (unit && (body.relation === "owner" || body.relation === "both")) {
      await db.insert(unitOwnerships).values({ id: randomUUID(), userId: id, unitId: unit.id, shareRatio: sharePercent / 100, startDate: now, isTest: false }).run();
    }
    if (unit && (body.relation === "resident" || body.relation === "both")) {
      await db.insert(unitResidencies).values({ id: randomUUID(), userId: id, unitId: unit.id, startDate: now, isTest: false }).run();
    }
    if (role) await db.insert(userRoles).values({ id: randomUUID(), userId: id, role, startDate: now, isTest: false }).run();
    await writeAuditLog({
      actorUserId: auth.session.userId, actorRole: "chair", action: "user.created",
      entityType: "user", entityId: id, after: { firstName, lastName, username, phone, role, unitNumber: body.unitNumber || null },
    });
    return NextResponse.json({ success: true, userId: id, initialPassword: password }, { status: 201 });
  } catch (error) {
    console.error("Create user error:", error);
    return NextResponse.json({ error: "ثبت کاربر انجام نشد" }, { status: 500 });
  }
}
