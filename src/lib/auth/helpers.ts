import { NextResponse } from "next/server";
import { getSession } from "./session";
import { validateUserUnitAccess } from "@/lib/db/queries";

export async function requireActiveUnit() {
  const session = await getSession();
  if (!session) {
    return { response: NextResponse.json({ error: "نشست معتبر نیست؛ دوباره وارد شوید" }, { status: 401 }) } as const;
  }
  if (!session.activeUnitId) {
    return { response: NextResponse.json({ error: "برای این عملیات باید یک واحد فعال انتخاب شود" }, { status: 400 }) } as const;
  }
  if (!(await validateUserUnitAccess(session.userId, session.activeUnitId))) {
    return { response: NextResponse.json({ error: "دسترسی به واحد فعال وجود ندارد" }, { status: 403 }) } as const;
  }
  return { session, unitId: session.activeUnitId } as const;
}
