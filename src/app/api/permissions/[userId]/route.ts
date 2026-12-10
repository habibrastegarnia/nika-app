import { randomUUID } from "crypto";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { checkPermission, getUserPermissions } from "@/lib/auth/permissions";
import { getDb } from "@/lib/db";
import { permissions, users } from "@/lib/db/schema";

type RouteContext = {
  params: Promise<{ userId: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
    }

    const canManage = await checkPermission(session.userId, "manage_users");
    if (!canManage) {
      return NextResponse.json({ error: "دسترسی ندارید" }, { status: 403 });
    }

    const { userId } = await params;
    const d = getDb();
    const target = await d
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .get();

    if (!target) {
      return NextResponse.json({ error: "کاربر پیدا نشد" }, { status: 404 });
    }

    const perms = await getUserPermissions(userId);
    return NextResponse.json({ permissions: perms });
  } catch (error) {
    console.error("Permissions user GET error:", error);
    return NextResponse.json(
      { error: "خطا در دریافت اختیارات" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
    }

    const canManage = await checkPermission(session.userId, "manage_users");
    if (!canManage) {
      return NextResponse.json({ error: "دسترسی ندارید" }, { status: 403 });
    }

    const { userId } = await params;
    const body = (await request.json()) as { permissions?: unknown };

    if (
      !Array.isArray(body.permissions) ||
      body.permissions.some(
        (key) => typeof key !== "string" || key.trim().length === 0 || key.length > 100
      ) ||
      body.permissions.length > 100
    ) {
      return NextResponse.json(
        { error: "فهرست اختیارات معتبر نیست" },
        { status: 400 }
      );
    }

    const newPerms = Array.from(new Set(body.permissions.map((key) => (key as string).trim())));
    const d = getDb();
    const target = await d
      .select({ id: users.id })
      .from(users)
      .where(eq(users.id, userId))
      .get();

    if (!target) {
      return NextResponse.json({ error: "کاربر پیدا نشد" }, { status: 404 });
    }

    await d.delete(permissions).where(eq(permissions.userId, userId)).run();

    for (const key of newPerms) {
      await d
        .insert(permissions)
        .values({
          id: randomUUID(),
          userId,
          permissionKey: key,
          grantedBy: session.userId,
        })
        .run();
    }

    return NextResponse.json({ success: true, permissions: newPerms });
  } catch (error) {
    console.error("Permission update error:", error);
    return NextResponse.json(
      { error: "خطا در به‌روزرسانی اختیارات" },
      { status: 500 }
    );
  }
}
