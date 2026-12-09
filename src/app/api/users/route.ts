import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth/session";
import { getUserRoles } from "@/lib/db/queries";
import { getDb } from "@/lib/db";
import { users, units, userRoles, unitOwnerships, unitResidencies } from "@/lib/db/schema";

// Normalize Persian/Arabic spelling and spacing so role authorization does not
// depend on half-spaces, Arabic Yeh/Kaf, or the spelling of "هیئت/هیات".
const normalizeRole = (value: string) => value
  .replace(/[يى]/g, "ی")
  .replace(/ك/g, "ک")
  .replace(/[أإآ]/g, "ا")
  .replace(/[ۀة]/g, "ه")
  .replace(/[\u064B-\u065F\u0670]/g, "")
  .replace(/[\s\u200c\u200d]+/g, "")
  .trim();

const MANAGER_ROLES = new Set([
  "system_admin", "chairman", "board_chairman", "board_member",
  "financial_manager", "executive_manager",
  "مدیر سامانه", "رئیس هیئت‌مدیره", "رئیس هیات‌مدیره", "رئیس هیأت مدیره",
  "عضو هیئت‌مدیره", "عضو هیات‌مدیره", "مدیر مالی", "مدیر اجرایی",
].map(normalizeRole));
const ASSIGNABLE_ROLES = new Set(["chairman", "board_member", "financial_manager", "executive_manager", "caretaker"]);
const today = () => new Date().toISOString().slice(0, 10);
const active = (start: string, end: string | null) => start <= today() && (!end || end >= today());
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
  return roles.some((item) => MANAGER_ROLES.has(normalizeRole(item.role))) ? session : null;
}

export async function GET() {
  try {
    const session = await authorized();
    if (!session) return NextResponse.json({ error: "دسترسی به مدیریت کاربران مجاز نیست" }, { status: 403 });
    const db = getDb();
    const [allUsers, allUnits, ownerships, residencies, roles] = await Promise.all([
      db.select().from(users).orderBy(users.fullName).all(),
      db.select().from(units).all(),
      db.select().from(unitOwnerships).all(),
      db.select().from(unitResidencies).all(),
      db.select().from(userRoles).all(),
    ]);
    const unitMap = new Map(allUnits.map((unit) => [unit.id, unit]));
    const result = allUsers.map((user) => {
      const relations = new Map<string, { unitId: string; unitNumber: string; labels: string[]; shareRatio?: number }>();
      for (const row of ownerships.filter((item) => item.userId === user.id && active(item.startDate, item.endDate))) {
        const unit = unitMap.get(row.unitId);
        if (!unit) continue;
        const current = relations.get(unit.id) ?? { unitId: unit.id, unitNumber: unit.unitNumber, labels: [] };
        current.labels.push("مالک");
        current.shareRatio = row.shareRatio;
        relations.set(unit.id, current);
      }
      for (const row of residencies.filter((item) => item.userId === user.id && active(item.startDate, item.endDate))) {
        const unit = unitMap.get(row.unitId);
        if (!unit) continue;
        const current = relations.get(unit.id) ?? { unitId: unit.id, unitNumber: unit.unitNumber, labels: [] };
        current.labels.push("ساکن");
        relations.set(unit.id, current);
      }
      const userRoleList = roles.filter((item) => item.userId === user.id && active(item.startDate, item.endDate));
      return {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        gender: user.gender,
        isActive: user.isActive,
        isTest: user.isTest,
        relations: Array.from(relations.values()).sort((a, b) => a.unitNumber.localeCompare(b.unitNumber, "fa", { numeric: true })),
        roles: Array.from(new Set(userRoleList.map((item) => item.role))),
      };
    });
    return NextResponse.json({
      users: result,
      units: allUnits.sort((a, b) => a.unitNumber.localeCompare(b.unitNumber, "fa", { numeric: true })).map(({ id, unitNumber }) => ({ id, unitNumber })),
    });
  } catch (error) {
    console.error("Users GET error:", error);
    return NextResponse.json({ error: "دریافت فهرست کاربران ناموفق بود" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await authorized();
    if (!session) return NextResponse.json({ error: "دسترسی مجاز نیست" }, { status: 403 });
    const body = await request.json() as {
      fullName?: string; phone?: string; gender?: string; unitId?: string;
      relation?: string; roles?: string[]; password?: string; sharePercent?: number;
    };
    const fullName = body.fullName?.trim() ?? "";
    const phone = normalizeDigits(body.phone?.trim() ?? "");
    if (fullName.length < 3 || !/^09\d{9}$/.test(phone)) {
      return NextResponse.json({ error: "نام کامل و شماره موبایل معتبر را وارد کنید" }, { status: 400 });
    }
    const db = getDb();
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.phone, phone)).get();
    if (existing) return NextResponse.json({ error: "این شماره موبایل قبلاً ثبت شده است" }, { status: 409 });
    const unit = body.unitId ? await db.select().from(units).where(eq(units.id, body.unitId)).get() : null;
    if (body.unitId && !unit) return NextResponse.json({ error: "واحد انتخاب‌شده معتبر نیست" }, { status: 400 });
    const roles = Array.from(new Set((body.roles ?? []).filter((role) => ASSIGNABLE_ROLES.has(role))));
    const relation = body.relation ?? "";
    if (unit && !["مالک", "ساکن", "مالک/ساکن"].includes(relation)) {
      return NextResponse.json({ error: "نوع ارتباط با واحد را انتخاب کنید" }, { status: 400 });
    }
    if (!unit && !roles.includes("caretaker")) {
      return NextResponse.json({ error: "ثبت کاربر بدون واحد فقط برای سرایدار مجاز است" }, { status: 400 });
    }
    if (!unit && (!body.password || body.password.trim().length < 3)) {
      return NextResponse.json({ error: "برای حساب بدون واحد، رمز عبور لازم است" }, { status: 400 });
    }
    const id = crypto.randomUUID();
    const startDate = today();
    const gender = body.gender === "male" || body.gender === "female" ? body.gender : "unspecified";
    await db.insert(users).values({
      id, fullName, phone, gender, password: unit ? null : body.password!.trim(),
      isActive: true, createdBy: session.userId, isTest: false,
    }).run();

    if (unit && (relation === "مالک" || relation === "مالک/ساکن")) {
      const share = Math.max(1, Math.min(100, Number(body.sharePercent) || 100)) / 100;
      await db.insert(unitOwnerships).values({
        id: crypto.randomUUID(), userId: id, unitId: unit.id, shareRatio: share,
        startDate, endDate: null, isTest: false,
      }).run();
      await db.insert(userRoles).values({
        id: crypto.randomUUID(), userId: id, role: "owner", unitId: unit.id, startDate, endDate: null, isTest: false,
      }).run();
    }
    if (unit && (relation === "ساکن" || relation === "مالک/ساکن")) {
      await db.insert(unitResidencies).values({
        id: crypto.randomUUID(), userId: id, unitId: unit.id, startDate, endDate: null, isTest: false,
      }).run();
      await db.insert(userRoles).values({
        id: crypto.randomUUID(), userId: id, role: "resident", unitId: unit.id, startDate, endDate: null, isTest: false,
      }).run();
    }
    for (const role of roles) {
      await db.insert(userRoles).values({
        id: crypto.randomUUID(), userId: id, role, unitId: null, startDate, endDate: null, isTest: false,
      }).run();
    }
    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    console.error("Users POST error:", error);
    return NextResponse.json({ error: "ثبت کاربر انجام نشد" }, { status: 500 });
  }
}
