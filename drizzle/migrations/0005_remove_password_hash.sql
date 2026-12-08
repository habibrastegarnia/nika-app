-- All existing users must have a plaintext password before this migration.
-- Remove the obsolete hashed-password column.
ALTER TABLE users DROP COLUMN password_hash;
