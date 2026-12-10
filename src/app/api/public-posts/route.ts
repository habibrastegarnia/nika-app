import { randomUUID } from "crypto";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getUserUnits } from "@/lib/db/queries";
import { getDb } from "@/lib/db";
import { publicPosts, users } from "@/lib/db/schema";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  try {
    const db = getDb();
    const rows = await db.select({
      id: publicPosts.id, authorId: publicPosts.authorId, authorName: users.fullName,
      content: publicPosts.content, createdAt: publicPosts.createdAt,
    }).from(publicPosts).innerJoin(users, eq(publicPosts.authorId, users.id))
      .where(eq(publicPosts.isDeleted, false)).orderBy(desc(publicPosts.createdAt)).limit(50).all();
    const publicPostsWithUnits = await Promise.all(rows.map(async (row) => {
      const units = await getUserUnits(row.authorId);
      return { ...row, unitNumber: units[0]?.unitNumber ?? "—" };
    }));
    return NextResponse.json({ publicPosts: publicPostsWithUnits });
  } catch (error) {
    console.error("Public posts GET", error);
    return NextResponse.json({ error: "دریافت پیام‌های عمومی ناموفق بود" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  try {
    const body = await request.json() as { content?: unknown };
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (!content || content.length > 2000) return NextResponse.json({ error: "متن پیام الزامی و حداکثر ۲۰۰۰ نویسه است" }, { status: 400 });
    const db = getDb();
    const id = randomUUID();
    await db.insert(publicPosts).values({ id, authorId: session.userId, content }).run();
    const [author, units] = await Promise.all([
      db.select({ authorName: users.fullName }).from(users).where(eq(users.id, session.userId)).get(),
      getUserUnits(session.userId),
    ]);
    return NextResponse.json({ publicPost: { id, authorId: session.userId, authorName: author?.authorName ?? "", unitNumber: units[0]?.unitNumber ?? "—", content, createdAt: new Date().toISOString() } }, { status: 201 });
  } catch (error) {
    console.error("Public posts POST", error);
    return NextResponse.json({ error: "ثبت پیام عمومی ناموفق بود" }, { status: 500 });
  }
}
