import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { payments, users } from "@/lib/db/schema";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: Request, { params }: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
    }

    if (!(await checkPermission(session.userId, "approve_payments"))) {
      return NextResponse.json({ error: "دسترسی ندارید" }, { status: 403 });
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
        status: "approved",
        reviewedBy: session.userId,
        reviewedAt: new Date().toISOString(),
        rejectionReason: null,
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

    return NextResponse.json({ success: true, id: updated.id, status: "approved" });
  } catch (error) {
    console.error("Payment approval error:", error);
    return NextResponse.json(
      { error: "خطا در تأیید واریزی" },
      { status: 500 }
    );
  }
}
