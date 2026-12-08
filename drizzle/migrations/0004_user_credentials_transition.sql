-- Add username and plaintext password fields without interrupting the existing admin account.
-- password_hash is retained temporarily only for one-time compatibility with existing accounts.
-- It must be removed after every existing account has a plaintext password set.
ALTER TABLE users ADD COLUMN username TEXT;
ALTER TABLE users ADD COLUMN password TEXT;

UPDATE users
SET username = phone
WHERE username IS NULL OR TRIM(username) = '';

CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique
ON users(username);
