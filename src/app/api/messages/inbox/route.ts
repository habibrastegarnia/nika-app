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
      id: messages.id, senderId: messages.senderId, senderName: users.fullName,
      content: messages.content, isRead: messages.isRead, createdAt: messages.createdAt,
    }).from(messages).innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.recipientId, session.userId)).orderBy(desc(messages.createdAt)).limit(200).all();
    return NextResponse.json({ messages: rows });
  } catch (error) {
    console.error("Messages inbox GET", error);
    return NextResponse.json({ error: "دریافت پیام‌های دریافتی ناموفق بود" }, { status: 500 });
  }
}
