# Nika unified user architecture — implementation baseline

This branch is isolated. Production/main and live D1 are not modified.

## Stage 1 — identity and authentication
- One account per person, independent from units.
- Login identifier is username; phone remains mandatory and unique contact data.
- Passwords are verified with PBKDF2 hashes, never compared as plaintext.
- Sessions are persisted and checked against the database; deactivated users and revoked/expired sessions are rejected.
- Profile foundation: first/last name, gender, optional birth date/photo/internal note, and first-login password-change flag.
- Bootstrap account policy remains admin / initial password admin; ordinary users are never auto-created.

## Stage 2 — ownership, residency and roles
- Existing many-to-many ownership and share ratio are retained.
- Existing residency history is retained; one active residency per unit is a business rule for chair-only relationship commands.
- Management roles are building-wide. Legacy unit_id is retained for compatibility, not for new assignments.
- One active board chair is enforced by a partial unique index. Caretaker is a separate exclusive role.
- Display labels derive from active ownership/residency relations, never from a manually maintained account type.

## Stage 3 — financial responsibility
- Monthly charge: active resident; if vacant, owner(s), allocated by ownership share.
- Owner charge: owner(s), allocated by ownership share.
- financial_obligations preserves original debtor, origin unit and fund. A chair-approved transfer changes only current settlement responsibility and records actor, time and reason; it never reclassifies the fund or erases the original debtor.

## Stage 4 — audit and test data
- audit_logs records actor, active role, entity, before/after values and reason; application policy must keep it append-only.
- is_test flags are added to existing business tables so test records can be filtered and purged as a connected set.
- Any purge must be transactional, chair-authorized and preceded by a preview/count.

## Rollout
1. Apply 0001_unified_user_foundation.sql only to isolated staging D1 after review.
2. Deploy matching code to a staging Worker.
3. Verify username backfill and existing password hashes before enabling username login.
4. Implement chair-only relationship and financial-obligation APIs before enabling UI controls.
5. Never apply this migration to production nika-db without explicit approval and backup.
