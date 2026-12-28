CREATE TABLE IF NOT EXISTS rolviora_accounts (
  id uuid PRIMARY KEY, email text UNIQUE, password_hash text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS rolviora_sessions (
  token_hash text PRIMARY KEY, account_id uuid NOT NULL REFERENCES rolviora_accounts(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS rolviora_analysis_owners (
  analysis_id uuid PRIMARY KEY REFERENCES analyses(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES rolviora_accounts(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS rolviora_owner_account_idx ON rolviora_analysis_owners(account_id);
CREATE TABLE IF NOT EXISTS rolviora_saved_jobs (
  account_id uuid NOT NULL REFERENCES rolviora_accounts(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(account_id, job_id)
);
CREATE TABLE IF NOT EXISTS rolviora_workspaces (
  account_id uuid PRIMARY KEY REFERENCES rolviora_accounts(id) ON DELETE CASCADE,
  payload jsonb NOT NULL, revision integer NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS rolviora_auth_limits (
  key text PRIMARY KEY, count integer NOT NULL, window_start timestamptz NOT NULL
);

