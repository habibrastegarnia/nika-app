import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { checkPermission } from "@/lib/auth/permissions";
import { getUserRoles } from "@/lib/db/queries";
import { getDb } from "@/lib/db";
import { messages, users } from "@/lib/db/schema";

const MANAGEMENT_ROLES = ["chairman", "executive_manager", "financial_manager"];

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  try {
    const body = await request.json() as { recipientId?: unknown; content?: unknown };
    const recipientId = typeof body.recipientId === "string" ? body.recipientId.trim() : "";
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (!recipientId || !content || content.length > 4000) return NextResponse.json({ error: "گیرنده و متن پیام الزامی است" }, { status: 400 });
    if (recipientId === session.userId) return NextResponse.json({ error: "ارسال پیام به خودتان امکان‌پذیر نیست" }, { status: 400 });

    const db = getDb();
    const recipient = await db.select({ id: users.id, isActive: users.isActive })
      .from(users).where(eq(users.id, recipientId)).get();
    if (!recipient || !recipient.isActive) return NextResponse.json({ error: "گیرنده معتبر نیست" }, { status: 404 });

    const [senderRoles, recipientRoles, canManageUsers, canManageUnits] = await Promise.all([
      getUserRoles(session.userId),
      getUserRoles(recipientId),
      checkPermission(session.userId, "manage_users"),
      checkPermission(session.userId, "manage_units"),
    ]);
    const senderRoleNames = senderRoles.map((item) => item.role);
    const recipientRoleNames = recipientRoles.map((item) => item.role);
    const isManager = canManageUsers || canManageUnits ||
      senderRoleNames.some((role) => MANAGEMENT_ROLES.includes(role));

    if (!isManager) {
      if (recipientRoleNames.includes("financial_manager")) {
        return NextResponse.json(
          { error: "شما نمی‌توانید به مدیر مالی پیام شخصی ارسال کنید. از پیام عمومی استفاده کنید." },
          { status: 403 },
        );
      }
      if (!recipientRoleNames.some((role) => role === "chairman" || role === "executive_manager")) {
        return NextResponse.json(
          { error: "فقط می‌توانید به رئیس هیئت‌مدیره یا مدیر اجرایی پیام شخصی ارسال کنید." },
          { status: 403 },
        );
      }
    }

    const id = crypto.randomUUID();
    await db.insert(messages).values({ id, senderId: session.userId, recipientId, content }).run();
    return NextResponse.json({ success: true, id }, { status: 201 });
  } catch (error) {
    console.error("Messages POST", error);
    return NextResponse.json({ error: "ارسال پیام ناموفق بود" }, { status: 500 });
  }
}
