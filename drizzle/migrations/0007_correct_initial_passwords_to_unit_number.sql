-- Correct the initial password for existing unit accounts.
-- Usernames remain the registered mobile numbers (migration 0004).
-- Initial passwords must be the associated unit number, not the mobile number.
-- Only update users with exactly one active associated unit; ambiguous accounts
-- are left unchanged for explicit administrative resolution.
WITH associated_units AS (
  SELECT uo.user_id, un.unit_number
  FROM unit_ownerships AS uo
  JOIN units AS un ON un.id = uo.unit_id
  WHERE uo.end_date IS NULL

  UNION

  SELECT ur.user_id, un.unit_number
  FROM unit_residencies AS ur
  JOIN units AS un ON un.id = ur.unit_id
  WHERE ur.end_date IS NULL

  UNION

  SELECT r.user_id, un.unit_number
  FROM user_roles AS r
  JOIN units AS un ON un.id = r.unit_id
  WHERE r.end_date IS NULL
    AND r.unit_id IS NOT NULL
),
single_unit_per_user AS (
  SELECT user_id, MIN(unit_number) AS unit_number
  FROM associated_units
  GROUP BY user_id
  HAVING COUNT(DISTINCT unit_number) = 1
)
UPDATE users
SET password = (
  SELECT single_unit_per_user.unit_number
  FROM single_unit_per_user
  WHERE single_unit_per_user.user_id = users.id
)
WHERE username <> 'admin'
  AND EXISTS (
    SELECT 1
    FROM single_unit_per_user
    WHERE single_unit_per_user.user_id = users.id
  );
