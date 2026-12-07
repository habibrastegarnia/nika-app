-- Test-account provenance. Apply only after reviewing against the target D1 schema.
-- This migration does not create, rename, or attach any user account.
ALTER TABLE users ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE user_roles ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE unit_ownerships ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE unit_residencies ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS sessions (\n  id TEXT PRIMARY KEY,\n  user_id TEXT NOT NULL REFERENCES users(id),\n  expires_at TEXT NOT NULL,\n  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  is_test INTEGER NOT NULL DEFAULT 0\n);
ALTER TABLE charge_settings ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE payments ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE owner_payments ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE expenses ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE posts ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE comments ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE messages ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;
ALTER TABLE notifications ADD COLUMN is_test INTEGER NOT NULL DEFAULT 0;

-- Preserve provenance automatically when a test user creates a related record.
CREATE TRIGGER tag_test_user_role AFTER INSERT ON user_roles
BEGIN
  UPDATE user_roles SET is_test = COALESCE((SELECT is_test FROM users WHERE id = NEW.user_id), 0)
  WHERE id = NEW.id;
END;
CREATE TRIGGER tag_test_ownership AFTER INSERT ON unit_ownerships
BEGIN
  UPDATE unit_ownerships SET is_test = COALESCE((SELECT is_test FROM users WHERE id = NEW.user_id), 0)
  WHERE id = NEW.id;
END;
CREATE TRIGGER tag_test_residency AFTER INSERT ON unit_residencies
BEGIN
  UPDATE unit_residencies SET is_test = COALESCE((SELECT is_test FROM users WHERE id = NEW.user_id), 0)
  WHERE id = NEW.id;
END;
CREATE TRIGGER tag_test_session AFTER INSERT ON sessions
BEGIN
  UPDATE sessions SET is_test = COALESCE((SELECT is_test FROM users WHERE id = NEW.user_id), 0)
  WHERE id = NEW.id;
END;
CREATE TRIGGER tag_test_charge_settings AFTER INSERT ON charge_settings
WHEN NEW.approved_by IS NOT NULL
BEGIN
  UPDATE charge_settings SET is_test = COALESCE((SELECT is_test FROM users WHERE id = NEW.approved_by), 0)
  WHERE id = NEW.id;
END;
CREATE TRIGGER tag_test_payment AFTER INSERT ON payments
BEGIN
  UPDATE payments SET is_test = COALESCE((SELECT is_test FROM users WHERE id = NEW.user_id), 0)
  WHERE id = NEW.id;
END;
CREATE TRIGGER tag_test_owner_payment AFTER INSERT ON owner_payments
BEGIN
  UPDATE owner_payments SET is_test = COALESCE((SELECT is_test FROM users WHERE id = NEW.user_id), 0)
  WHERE id = NEW.id;
END;
CREATE TRIGGER tag_test_expense AFTER INSERT ON expenses
BEGIN
  UPDATE expenses SET is_test = COALESCE((SELECT is_test FROM users WHERE id = NEW.created_by), 0)
  WHERE id = NEW.id;
END;
CREATE TRIGGER tag_test_post AFTER INSERT ON posts
BEGIN
  UPDATE posts SET is_test = COALESCE((SELECT is_test FROM users WHERE id = NEW.author_id), 0)
  WHERE id = NEW.id;
END;
CREATE TRIGGER tag_test_comment AFTER INSERT ON comments
BEGIN
  UPDATE comments SET is_test =
    CASE WHEN COALESCE((SELECT is_test FROM users WHERE id = NEW.author_id), 0) = 1
      OR COALESCE((SELECT is_test FROM posts WHERE id = NEW.post_id), 0) = 1
    THEN 1 ELSE 0 END
  WHERE id = NEW.id;
END;
CREATE TRIGGER tag_test_message AFTER INSERT ON messages
BEGIN
  UPDATE messages SET is_test =
    CASE WHEN COALESCE((SELECT is_test FROM users WHERE id = NEW.sender_id), 0) = 1
      OR COALESCE((SELECT is_test FROM users WHERE id = NEW.recipient_id), 0) = 1
    THEN 1 ELSE 0 END
  WHERE id = NEW.id;
END;
CREATE TRIGGER tag_test_notification AFTER INSERT ON notifications
BEGIN
  UPDATE notifications SET is_test = COALESCE((SELECT is_test FROM users WHERE id = NEW.user_id), 0)
  WHERE id = NEW.id;
END;

-- Existing records are deliberately left as real (is_test=0); no historical data is reclassified.
