-- Nika unified identity, accountability, audit and test-data foundation.
-- Additive migration: preserves existing users, ownership/residency history and finance records.
ALTER TABLE users ADD COLUMN username TEXT;
UPDATE users SET username = phone WHERE username IS NULL;
CREATE UNIQUE INDEX users_username_unique ON users(username);
ALTER TABLE users ADD COLUMN first_name TEXT;
ALTER TABLE users ADD COLUMN last_name TEXT;
ALTER TABLE users ADD COLUMN gender TEXT;
ALTER TABLE users ADD COLUMN birth_date TEXT;
ALTER TABLE users ADD COLUMN profile_image_url TEXT;
ALTER TABLE users ADD COLUMN internal_note TEXT;
ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN is_system_admin INTEGER NOT NULL DEFAULT 0;
ALTER TABLE sessions ADD COLUMN revoked_at TEXT;
ALTER TABLE units ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE unit_ownerships ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE unit_residencies ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE user_roles ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE owner_charge_installments ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payments ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE owner_payments ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE expenses ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE posts ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE comments ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE messages ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE notifications ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE charge_settings ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
CREATE TABLE audit_logs (
 id TEXT PRIMARY KEY NOT NULL, actor_user_id TEXT REFERENCES users(id), actor_role TEXT,
 action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT, before_json TEXT, after_json TEXT,
 reason TEXT, is_test INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX audit_logs_entity_idx ON audit_logs(entity_type, entity_id, created_at);
CREATE INDEX audit_logs_actor_idx ON audit_logs(actor_user_id, created_at);
CREATE TRIGGER audit_logs_no_update BEFORE UPDATE ON audit_logs BEGIN SELECT RAISE(ABORT, 'audit_logs are append-only'); END;
CREATE TRIGGER audit_logs_no_delete BEFORE DELETE ON audit_logs BEGIN SELECT RAISE(ABORT, 'audit_logs are append-only'); END;
CREATE TABLE financial_obligations (
 id TEXT PRIMARY KEY NOT NULL, fund TEXT NOT NULL CHECK (fund IN ('monthly','owner')),
 source_type TEXT NOT NULL, source_id TEXT,
 original_debtor_user_id TEXT NOT NULL REFERENCES users(id),
 origin_unit_id TEXT NOT NULL REFERENCES units(id),
 current_responsible_user_id TEXT NOT NULL REFERENCES users(id),
 amount INTEGER NOT NULL CHECK (amount >= 0),
 status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','settled','waived')),
 responsibility_changed_by TEXT REFERENCES users(id), responsibility_changed_at TEXT,
 responsibility_reason TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 is_test INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX financial_obligations_debtor_idx ON financial_obligations(original_debtor_user_id, status);
CREATE INDEX financial_obligations_responsible_idx ON financial_obligations(current_responsible_user_id, status);
CREATE INDEX financial_obligations_unit_idx ON financial_obligations(origin_unit_id, fund);
CREATE UNIQUE INDEX one_active_board_chair ON user_roles(role)
WHERE role IN ('board_chair','chair') AND end_date IS NULL;
