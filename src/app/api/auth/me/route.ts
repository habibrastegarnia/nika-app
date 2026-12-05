import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { findUserById, getUserRoles } from "@/lib/db/queries";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  }

  const db = (request as any).cf?.env?.DB || process.env.DB;
  const user = await findUserById(db, session.userId);
  if (!user) {
    return NextResponse.json({ error: "کاربر یافت نشد" }, { status: 404 });
  }

  const roles = await getUserRoles(db, user.id);

  return NextResponse.json({
    user: {
      id: user.id,
      fullName: user.fullName,
      phone: user.phone,
      roles: roles.map((r) => r.role),
    },
  });
}
