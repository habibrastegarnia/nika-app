-- Login identity is the unique mobile number stored in users.phone.
-- Remove the temporary username field introduced during the credential transition.
DROP INDEX IF EXISTS users_username_unique;
ALTER TABLE users DROP COLUMN username;
