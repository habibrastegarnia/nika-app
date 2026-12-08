-- Add explicit account credentials.
-- Usernames and passwords are assigned by management; neither is derived
-- automatically from phone numbers or unit data.
ALTER TABLE users ADD COLUMN username TEXT;
ALTER TABLE users ADD COLUMN password TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS users_username_unique
ON users(username);
