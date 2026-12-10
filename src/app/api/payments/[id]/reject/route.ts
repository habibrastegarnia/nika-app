import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { payments, users } from "@/lib/db/schema";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
    }

    if (!(await checkPermission(session.userId, "approve_payments"))) {
      return NextResponse.json({ error: "دسترسی ندارید" }, { status: 403 });
    }

    const body = await request.json() as { rejectionReason?: unknown };
    const reason =
      typeof body.rejectionReason === "string" ? body.rejectionReason.trim() : "";

    if (!reason || reason.length > 1000) {
      return NextResponse.json(
        { error: "لطفاً دلیل رد را وارد کنید (حداکثر ۱۰۰۰ نویسه)." },
        { status: 400 }
      );
    }

    const { id } = await params;
    const db = getDb();
    const reviewer = await db
      .select({ isTest: users.isTest })
      .from(users)
      .where(eq(users.id, session.userId))
      .get();

    if (!reviewer) {
      return NextResponse.json({ error: "کاربر معتبر نیست" }, { status: 401 });
    }

    const updated = await db
      .update(payments)
      .set({
        status: "rejected",
        rejectionReason: reason,
        reviewedBy: session.userId,
        reviewedAt: new Date().toISOString(),
      })
      .where(
        and(
          eq(payments.id, id),
          eq(payments.status, "pending"),
          eq(payments.isTest, reviewer.isTest)
        )
      )
      .returning({ id: payments.id })
      .get();

    if (!updated) {
      return NextResponse.json(
        { error: "واریزی پیدا نشد یا قبلاً بررسی شده است" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, id: updated.id, status: "rejected" });
  } catch (error) {
    console.error("Payment rejection error:", error);
    return NextResponse.json(
      { error: "خطا در رد واریزی" },
      { status: 500 }
    );
  }
}
