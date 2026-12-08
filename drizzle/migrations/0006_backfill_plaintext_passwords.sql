-- Preserve login access for existing accounts after password_hash is removed.
-- The agreed initial password for an existing account is its registered mobile number.
UPDATE users
SET password = phone
WHERE password IS NULL OR TRIM(password) = '';
