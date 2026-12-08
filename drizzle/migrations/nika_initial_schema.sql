
-- NIKA: clean initial database schema
-- Source of truth: the schema.ts definition supplied in the conversation.
-- Intended for an EMPTY D1/SQLite database only.
-- Do NOT run against the existing production database: this is a bootstrap schema,
-- not an in-place upgrade or a replacement for a reviewed data-preserving migration.

PRAGMA foreign_keys = ON;

-- 1. Users
CREATE TABLE users (
  id TEXT PRIMARY KEY NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  password TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by TEXT,
  is_test INTEGER NOT NULL DEFAULT 0,
  gender TEXT NOT NULL DEFAULT 'unspecified'
);

-- 2. Units
CREATE TABLE units (
  id TEXT PRIMARY KEY NOT NULL,
  unit_number TEXT NOT NULL UNIQUE,
  floor INTEGER NOT NULL,
  parking_number TEXT,
  storage_number TEXT
);

-- 3. Unit ownerships
CREATE TABLE unit_ownerships (
  is_test INTEGER NOT NULL DEFAULT 0,
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id),
  unit_id TEXT NOT NULL REFERENCES units(id),
  share_ratio REAL NOT NULL DEFAULT 1.0,
  start_date TEXT NOT NULL,
  end_date TEXT
);

-- 4. Unit residencies
CREATE TABLE unit_residencies (
  is_test INTEGER NOT NULL DEFAULT 0,
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id),
  unit_id TEXT NOT NULL REFERENCES units(id),
  start_date TEXT NOT NULL,
  end_date TEXT
);

-- 5. User roles
CREATE TABLE user_roles (
  is_test INTEGER NOT NULL DEFAULT 0,
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id),
  role TEXT NOT NULL,
  unit_id TEXT REFERENCES units(id),
  start_date TEXT NOT NULL,
  end_date TEXT
);

-- 6. Sessions
CREATE TABLE sessions (
  is_test INTEGER NOT NULL DEFAULT 0,
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL,
  active_unit_id TEXT REFERENCES units(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 7. Charge settings
CREATE TABLE charge_settings (
  is_test INTEGER NOT NULL DEFAULT 0,
  id TEXT PRIMARY KEY NOT NULL,
  monthly_charge INTEGER NOT NULL,
  owner_charge_yearly INTEGER NOT NULL,
  late_fee_percent REAL NOT NULL DEFAULT 0,
  late_fee_enabled INTEGER NOT NULL DEFAULT 0,
  effective_from TEXT NOT NULL,
  approved_by TEXT REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 8. Owner charge installments
CREATE TABLE owner_charge_installments (
  id TEXT PRIMARY KEY NOT NULL,
  unit_id TEXT NOT NULL REFERENCES units(id),
  year INTEGER NOT NULL,
  installment_number INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
);

-- 9. Monthly payments
CREATE TABLE payments (
  is_test INTEGER NOT NULL DEFAULT 0,
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id),
  unit_id TEXT NOT NULL REFERENCES units(id),
  amount INTEGER NOT NULL,
  payment_date TEXT NOT NULL,
  tracking_code TEXT,
  receipt_image_url TEXT,
  for_month TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  reviewed_by TEXT REFERENCES users(id),
  reviewed_at TEXT,
  rejection_reason TEXT,
  fund TEXT NOT NULL DEFAULT 'current'
);

-- 10. Owner payments
CREATE TABLE owner_payments (
  is_test INTEGER NOT NULL DEFAULT 0,
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id),
  unit_id TEXT NOT NULL REFERENCES units(id),
  installment_id TEXT REFERENCES owner_charge_installments(id),
  amount INTEGER NOT NULL,
  payment_date TEXT NOT NULL,
  tracking_code TEXT,
  receipt_image_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  reviewed_by TEXT REFERENCES users(id),
  reviewed_at TEXT,
  rejection_reason TEXT
);

-- 11. Expenses
CREATE TABLE expenses (
  is_test INTEGER NOT NULL DEFAULT 0,
  id TEXT PRIMARY KEY NOT NULL,
  created_by TEXT NOT NULL REFERENCES users(id),
  fund TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  amount INTEGER NOT NULL,
  attachment_url TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  finance_approved_by TEXT REFERENCES users(id),
  finance_approved_at TEXT,
  chair_approved_by TEXT REFERENCES users(id),
  chair_approved_at TEXT,
  rejection_reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 12. Public posts
CREATE TABLE posts (
  is_test INTEGER NOT NULL DEFAULT 0,
  id TEXT PRIMARY KEY NOT NULL,
  author_id TEXT NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  is_deleted INTEGER NOT NULL DEFAULT 0,
  deleted_by TEXT REFERENCES users(id),
  deletion_reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 13. Comments
CREATE TABLE comments (
  is_test INTEGER NOT NULL DEFAULT 0,
  id TEXT PRIMARY KEY NOT NULL,
  post_id TEXT NOT NULL REFERENCES posts(id),
  author_id TEXT NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 14. Direct messages
CREATE TABLE messages (
  is_test INTEGER NOT NULL DEFAULT 0,
  id TEXT PRIMARY KEY NOT NULL,
  sender_id TEXT NOT NULL REFERENCES users(id),
  recipient_id TEXT NOT NULL REFERENCES users(id),
  content TEXT NOT NULL,
  parent_message_id TEXT REFERENCES messages(id),
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 15. Notifications
CREATE TABLE notifications (
  is_test INTEGER NOT NULL DEFAULT 0,
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  link TEXT,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 16. Append-only audit events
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

-- Supporting indexes for common lookups and foreign-key joins.
CREATE INDEX idx_unit_ownerships_user_id ON unit_ownerships(user_id);
CREATE INDEX idx_unit_ownerships_unit_id ON unit_ownerships(unit_id);
CREATE INDEX idx_unit_residencies_user_id ON unit_residencies(user_id);
CREATE INDEX idx_unit_residencies_unit_id ON unit_residencies(unit_id);
CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX idx_user_roles_unit_id ON user_roles(unit_id);
CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
CREATE INDEX idx_owner_charge_installments_unit_id ON owner_charge_installments(unit_id);
CREATE INDEX idx_payments_user_id ON payments(user_id);
CREATE INDEX idx_payments_unit_id ON payments(unit_id);
CREATE INDEX idx_payments_payment_date ON payments(payment_date);
CREATE INDEX idx_owner_payments_user_id ON owner_payments(user_id);
CREATE INDEX idx_owner_payments_unit_id ON owner_payments(unit_id);
CREATE INDEX idx_expenses_created_by ON expenses(created_by);
CREATE INDEX idx_expenses_fund_status ON expenses(fund, status);
CREATE INDEX idx_posts_author_id ON posts(author_id);
CREATE INDEX idx_comments_post_id ON comments(post_id);
CREATE INDEX idx_messages_sender_id ON messages(sender_id);
CREATE INDEX idx_messages_recipient_id ON messages(recipient_id);
CREATE INDEX idx_messages_parent_message_id ON messages(parent_message_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_audit_events_created_at ON audit_events(created_at);
CREATE INDEX idx_audit_events_actor_id ON audit_events(actor_id);
