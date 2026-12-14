-- Group-wide settings an admin can change inside the app (for example the
-- church or group name shown as the app title). A row here overrides the
-- matching value in wrangler.jsonc, so each church can rename its app
-- without editing config files or redeploying.
CREATE TABLE IF NOT EXISTS settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  updated_by  INTEGER REFERENCES members(id),
  updated_at  INTEGER NOT NULL
);
