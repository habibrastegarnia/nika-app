import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { messages } from "@/lib/db/schema";

export async function PUT(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  try {
    const { id } = await context.params;
    const result = await getDb().update(messages).set({ isRead: true })
      .where(and(eq(messages.id, id), eq(messages.recipientId, session.userId))).run();
    if (result.meta.changes === 0) return NextResponse.json({ error: "پیام دریافتی پیدا نشد" }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Message read PUT", error);
    return NextResponse.json({ error: "به‌روزرسانی وضعیت پیام ناموفق بود" }, { status: 500 });
  }
}
