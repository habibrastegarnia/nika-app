import { randomUUID } from "crypto";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { posts, users } from "@/lib/db/schema";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  try {
    const db = getDb();
    const rows = await db.select({
      id: posts.id, authorId: posts.authorId, authorName: users.fullName,
      content: posts.content, createdAt: posts.createdAt,
    }).from(posts).innerJoin(users, eq(posts.authorId, users.id))
      .where(eq(posts.isDeleted, false)).orderBy(desc(posts.createdAt)).limit(30).all();
    return NextResponse.json({ posts: rows });
  } catch (error) {
    console.error("Posts GET", error);
    return NextResponse.json({ error: "دریافت اطلاعیه‌ها ناموفق بود" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  const allowed = await checkPermission(session.userId, "manage_units") ||
    await checkPermission(session.userId, "register_expense");
  if (!allowed) return NextResponse.json({ error: "فقط مدیران می‌توانند اطلاعیه ثبت کنند" }, { status: 403 });
  try {
    const body = await request.json() as { content?: unknown };
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (!content || content.length > 3000) return NextResponse.json({ error: "متن اطلاعیه الزامی و حداکثر ۳۰۰۰ نویسه است" }, { status: 400 });
    const db = getDb();
    const id = randomUUID();
    await db.insert(posts).values({ id, authorId: session.userId, content }).run();
    const author = await db.select({ authorName: users.fullName }).from(users).where(eq(users.id, session.userId)).get();
    return NextResponse.json({ post: { id, authorId: session.userId, authorName: author?.authorName ?? "", content, createdAt: new Date().toISOString() } }, { status: 201 });
  } catch (error) {
    console.error("Posts POST", error);
    return NextResponse.json({ error: "ثبت اطلاعیه ناموفق بود" }, { status: 500 });
  }
}
