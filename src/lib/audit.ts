import { randomUUID } from "crypto";
import { getDb } from "@/lib/db";
import { auditLogs } from "@/lib/db/schema";

export async function writeAuditLog(input: {
  actorUserId?: string | null; actorRole?: string | null; action: string;
  entityType: string; entityId?: string | null; before?: unknown; after?: unknown;
  reason?: string | null; isTest?: boolean;
}) {
  await getDb().insert(auditLogs).values({
    id: randomUUID(), actorUserId: input.actorUserId ?? null, actorRole: input.actorRole ?? null,
    action: input.action, entityType: input.entityType, entityId: input.entityId ?? null,
    beforeJson: input.before === undefined ? null : JSON.stringify(input.before),
    afterJson: input.after === undefined ? null : JSON.stringify(input.after),
    reason: input.reason ?? null, isTest: input.isTest ?? false,
  }).run();
}
