import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { findUserById, getUserRoles } from "@/lib/db/queries";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "وارد نشده‌اید" }, { status: 401 });
  }

  const user = await findUserById(session.userId);
  if (!user) {
    return NextResponse.json({ error: "کاربر یافت نشد" }, { status: 404 });
  }

  const roles = await getUserRoles(user.id);

  return NextResponse.json({
    user: {
      id: user.id,
      fullName: user.fullName,
      phone: user.phone,
      isSystemAdmin: user.isSystemAdmin,
      mustChangePassword: user.mustChangePassword,
      roles: [...roles.map((r) => r.role), ...(user.isSystemAdmin ? ["system_admin"] : [])],
    },
  });
}
