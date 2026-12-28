-- Run after the existing Rolviora account tables if the app cannot migrate automatically.
ALTER TABLE rolviora_accounts ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE rolviora_accounts ADD COLUMN IF NOT EXISTS verified boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS rolviora_accounts_phone_unique ON rolviora_accounts(phone);
CREATE TABLE IF NOT EXISTS rolviora_auth_links (
  issuer text NOT NULL, subject text NOT NULL,
  account_id uuid NOT NULL REFERENCES rolviora_accounts(id) ON DELETE CASCADE,
  PRIMARY KEY (issuer, subject)
);

