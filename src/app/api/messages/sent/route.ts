import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { messages, users } from "@/lib/db/schema";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  try {
    const rows = await getDb().select({
      id: messages.id, recipientId: messages.recipientId, recipientName: users.fullName,
      content: messages.content, createdAt: messages.createdAt,
    }).from(messages).innerJoin(users, eq(messages.recipientId, users.id))
      .where(eq(messages.senderId, session.userId)).orderBy(desc(messages.createdAt)).limit(200).all();
    return NextResponse.json({ messages: rows });
  } catch (error) {
    console.error("Messages sent GET", error);
    return NextResponse.json({ error: "دریافت پیام‌های ارسالی ناموفق بود" }, { status: 500 });
  }
}
