-- Append-only audit trail. Actor identity is intentionally not a foreign key,
-- so deleting an account cannot erase its historical actions.
CREATE TABLE audit_events (
  id TEXT PRIMARY KEY NOT NULL,
  actor_id TEXT,
  actor_is_test INTEGER NOT NULL DEFAULT 0,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata TEXT,
  is_test INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX audit_events_actor_created_idx ON audit_events(actor_id, created_at);
CREATE INDEX audit_events_entity_idx ON audit_events(entity_type, entity_id);
CREATE INDEX audit_events_test_created_idx ON audit_events(is_test, created_at);

-- Prevent accidental mutation of the audit history.
CREATE TRIGGER audit_events_no_update
BEFORE UPDATE ON audit_events
BEGIN
  SELECT RAISE(ABORT, 'audit_events is append-only');
END;
CREATE TRIGGER audit_events_no_delete
BEFORE DELETE ON audit_events
WHEN OLD.is_test = 0
BEGIN
  SELECT RAISE(ABORT, 'audit_events is append-only');
END;
