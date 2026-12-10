import { getDb } from "@/lib/db";
import { permissions } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

export async function checkPermission(userId: string, permissionKey: string): Promise<boolean> {
  const d = getDb();
  const result = await d
    .select()
    .from(permissions)
    .where(
      and(
        eq(permissions.userId, userId),
        eq(permissions.permissionKey, permissionKey)
      )
    )
    .get();
  return !!result;
}

export async function getUserPermissions(userId: string): Promise<string[]> {
  const d = getDb();
  const rows = await d
    .select({ key: permissions.permissionKey })
    .from(permissions)
    .where(eq(permissions.userId, userId))
    .all();
  return rows.map((r) => r.key);
}
