import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export function getDb() {
  const { env } = getCloudflareContext();
  const dbBinding = (env as unknown as { DB: Parameters<typeof drizzle>[0] }).DB;
  return drizzle(dbBinding, { schema });
}

export type Db = ReturnType<typeof getDb>;
