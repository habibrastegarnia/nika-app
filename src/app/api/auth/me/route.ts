import { NextResponse } from "next/server";
import { getSessionWithUser, updateSessionUnit } from "@/lib/auth/session";
import { getUserRoles } from "@/lib/db/queries";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "http://localhost:3000",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Credentials": "true",
  Vary: "Origin",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  try {
    const result = await getSessionWithUser();
    if (!result) {
      return NextResponse.json(
        { error: "وارد نشده‌اید" },
        { status: 401, headers: CORS_HEADERS },
      );
    }

    const { session, user, units } = result;
    const activeStillAllowed = session.activeUnitId && units.some((unit) => unit.id === session.activeUnitId);
    const activeUnitId = activeStillAllowed ? session.activeUnitId : (units[0]?.id ?? null);

    if (activeUnitId !== session.activeUnitId) {
      const rolesForNewUnit = await getUserRoles(user.id, activeUnitId);
      await updateSessionUnit(session.sessionId, user.id, activeUnitId, rolesForNewUnit.map((role) => role.role));
    }

    const roles = await getUserRoles(user.id, activeUnitId);
    return NextResponse.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        roles: roles.map((role) => role.role),
        units,
        activeUnitId,
      },
    }, { headers: CORS_HEADERS });
  } catch (error) {
    console.error("Auth me error:", error);
    return NextResponse.json(
      { error: "خطای داخلی سرور" },
      { status: 500, headers: CORS_HEADERS },
    );
  }
}
