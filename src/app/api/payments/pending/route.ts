import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { payments, units, users } from "@/lib/db/schema";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
    }

    if (!(await checkPermission(session.userId, "approve_payments"))) {
      return NextResponse.json({ error: "دسترسی ندارید" }, { status: 403 });
    }

    const db = getDb();
    const rows = await db
      .select({
        id: payments.id,
        userId: payments.userId,
        fullName: users.fullName,
        unitNumber: units.unitNumber,
        amount: payments.amount,
        paymentDate: payments.paymentDate,
        createdAt: payments.createdAt,
        reviewedAt: payments.reviewedAt,
        forMonth: payments.forMonth,
        trackingCode: payments.trackingCode,
        receiptImageUrl: payments.receiptImageUrl,
        status: payments.status,
      })
      .from(payments)
      .innerJoin(users, eq(payments.userId, users.id))
      .innerJoin(units, eq(payments.unitId, units.id))
      .where(eq(payments.status, "pending"))
      .orderBy(desc(payments.paymentDate))
      .all();

    return NextResponse.json({ payments: rows });
  } catch (error) {
    console.error("Pending payments GET error:", error);
    return NextResponse.json(
      { error: "خطا در دریافت واریزی‌های در انتظار تأیید" },
      { status: 500 }
    );
  }
}
