import { NextResponse } from "next/server";
import { getSessionWithUser, updateSessionUnit } from "@/lib/auth/session";
import { findUserById, getUserRoles, getUserUnits } from "@/lib/db/queries";

export async function GET() {
  try {
    const result = await getSessionWithUser();
    if (!result) return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
    const { session, user } = result;
    const units = await getUserUnits(user.id);
    const activeStillAllowed = session.activeUnitId && units.some((unit) => unit.id === session.activeUnitId);
    const activeUnitId = activeStillAllowed ? session.activeUnitId : (units[0]?.id ?? null);
    if (activeUnitId !== session.activeUnitId) {
      const rolesForNewUnit = await getUserRoles(user.id, activeUnitId);
      await updateSessionUnit(session.sessionId, user.id, activeUnitId, rolesForNewUnit.map((role) => role.role));
    }
    const roles = await getUserRoles(user.id, activeUnitId);
    return NextResponse.json({ user: {
      id: user.id, fullName: user.fullName, phone: user.phone,
      roles: roles.map((role) => role.role), units, activeUnitId
    }});
  } catch (error) {
    console.error("Auth me error:", error);
    return NextResponse.json({ error: "خطای داخلی سرور" }, { status: 500 });
  }
}