import { NextRequest, NextResponse } from "next/server";
import { getSession, updateSessionUnit } from "@/lib/auth/session";
import { getUserRoles, validateUserUnitAccess } from "@/lib/db/queries";

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });

    const body = await request.json() as { unitId?: string };
    const unitId = body.unitId?.trim();
    if (!unitId) return NextResponse.json({ error: "شناسه واحد الزامی است" }, { status: 400 });

    if (!(await validateUserUnitAccess(session.userId, unitId))) {
      return NextResponse.json({ error: "شما به این واحد دسترسی ندارید" }, { status: 403 });
    }

    const roles = await getUserRoles(session.userId, unitId);
    await updateSessionUnit(session.sessionId, session.userId, unitId, roles.map((role) => role.role));

    return NextResponse.json({
      success: true,
      activeUnitId: unitId,
      roles: roles.map((role) => role.role),
    });
  } catch (error) {
    console.error("Unit selection error:", error);
    return NextResponse.json({ error: "خطا در تغییر واحد فعال" }, { status: 500 });
  }
}
