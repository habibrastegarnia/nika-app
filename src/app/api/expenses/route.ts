import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { expenses, users } from "@/lib/db/schema";

const currentExpenseCategories = ["utilities", "salaries", "maintenance", "repairs", "cleaning", "other"] as const;

export async function GET() {
  try {
    const s = await getSession();
    if (!s) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
    const [view, register] = await Promise.all([
      checkPermission(s.userId, "view_reports"),
      checkPermission(s.userId, "register_expense"),
    ]);
    if (!view && !register) return NextResponse.json({ error: "دسترسی ندارید" }, { status: 403 });
    const db = getDb();
    const u = await db.select({ isTest: users.isTest }).from(users).where(eq(users.id, s.userId)).get();
    if (!u) return NextResponse.json({ error: "کاربر معتبر نیست" }, { status: 401 });
    const rows = await db.select().from(expenses).where(eq(expenses.isTest, u.isTest)).orderBy(desc(expenses.createdAt)).all();
    return NextResponse.json({ expenses: rows });
  } catch (e) {
    console.error("Expenses GET:", e);
    return NextResponse.json({ error: "خطا در دریافت هزینه‌ها" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const s = await getSession();
    if (!s) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
    if (!(await checkPermission(s.userId, "register_expense"))) {
      return NextResponse.json({ error: "دسترسی ندارید" }, { status: 403 });
    }

    const b = await request.json() as {
      fund?: unknown;
      category?: unknown;
      description?: unknown;
      amount?: unknown;
      attachmentUrl?: unknown;
    };

    if (b.fund !== "current" && b.fund !== "owner") {
      return NextResponse.json({ error: "صندوق معتبر نیست" }, { status: 400 });
    }

    // صندوق مالکانه دسته‌بندی ندارد؛ مقدار داخلی none فقط برای ستون اجباری دیتابیس است.
    const category = b.fund === "owner"
      ? "none"
      : typeof b.category === "string" && currentExpenseCategories.includes(b.category as typeof currentExpenseCategories[number])
        ? b.category
        : null;

    if (!category) {
      return NextResponse.json({ error: "دسته‌بندی صندوق جاری معتبر نیست" }, { status: 400 });
    }
    const description = typeof b.description === "string" ? b.description.trim().slice(0, 3000) : "";
    if (!description) {
      return NextResponse.json({ error: "شرح هزینه را وارد کنید" }, { status: 400 });
    }

    const amount = Number(b.amount);
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return NextResponse.json({ error: "مبلغ باید عدد صحیح و بیشتر از صفر باشد" }, { status: 400 });
    }

    const attachment = b.attachmentUrl ?? null;
    if (attachment !== null && (typeof attachment !== "string" || !/^data:image\/(jpeg|png|webp);base64,/.test(attachment) || attachment.length > 700000)) {
      return NextResponse.json({ error: "تصویر نامعتبر یا بیش از حد مجاز است" }, { status: 400 });
    }

    const db = getDb();
    const u = await db.select({ isTest: users.isTest }).from(users).where(eq(users.id, s.userId)).get();
    if (!u) return NextResponse.json({ error: "کاربر معتبر نیست" }, { status: 401 });

    const id = crypto.randomUUID();
    await db.insert(expenses).values({
      id,
      createdBy: s.userId,
      fund: b.fund,
      category,
      title: b.fund === "owner" ? "هزینه صندوق مالکانه" : ({ utilities: "قبوض جاری", salaries: "حقوق و دستمزد", maintenance: "سرویس و نگهداری تأسیسات", repairs: "تعمیرات", cleaning: "نظافت ساختمان", other: "سایر" } as Record<string, string>)[category] ?? "هزینه ساختمان",
      description,
      amount,
      createdAt: new Date().toISOString(),
      attachmentUrl: attachment as string | null,
      status: "draft",
      isTest: u.isTest,
    }).run();

    return NextResponse.json({ success: true, id, status: "draft" }, { status: 201 });
  } catch (e) {
    console.error("Expenses POST:", e);
    return NextResponse.json({ error: "خطا در ثبت هزینه" }, { status: 500 });
  }
}
