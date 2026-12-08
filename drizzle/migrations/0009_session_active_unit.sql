-- Persist the selected unit on each authenticated session.
-- Existing sessions remain unitless and are invalidated by the new session validator.
ALTER TABLE sessions ADD COLUMN active_unit_id TEXT REFERENCES units(id);
