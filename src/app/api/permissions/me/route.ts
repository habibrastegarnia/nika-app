import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { getUserPermissions } from "@/lib/auth/permissions";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
    }

    const perms = await getUserPermissions(session.userId);
    return NextResponse.json({ permissions: perms });
  } catch (error) {
    console.error("Permissions ME GET error:", error);
    return NextResponse.json(
      { error: "خطا در دریافت اختیارات" },
      { status: 500 }
    );
  }
}
