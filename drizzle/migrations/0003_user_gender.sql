-- Store the user's gender for appropriate automatic salutations in messages.
-- Existing accounts remain valid and default to an unspecified value.
ALTER TABLE users
ADD COLUMN gender TEXT NOT NULL DEFAULT 'unspecified'
CHECK (gender IN ('male', 'female', 'unspecified'));
