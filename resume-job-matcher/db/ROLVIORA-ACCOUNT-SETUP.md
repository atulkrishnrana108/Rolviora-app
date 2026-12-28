# Rolviora account setup

The account routes create the new Rolviora tables on first use when the database role has permission to create tables. Existing analyses and jobs are retained.

If the database role cannot create tables, run db/rolviora-accounts.sql once in the Neon SQL Editor for the same database used by the production DATABASE_URL. Grant the application role the required SELECT, INSERT, UPDATE and DELETE permissions on the new tables if a different role ran the script. Keep DATABASE_URL and all credentials private.

## Using accounts

Open Account from the navigation menu. Create an account with a password of at least 12 characters. Creating an account from an existing guest session keeps that session's new reports and saved jobs. Signing into an existing account does not transfer the guest's server-side reports.

Workspace and resume draft data are stored in the browser. On the Account page, use Import original guest data if needed, then Upload this browser to copy the current workspace and saved draft to the account. On another device, sign in and choose Load account copy. Both actions ask before replacing a copy. Changes made after upload must be uploaded again. Conflicting uploads are rejected so the latest copy can be reviewed.

New report history and saved jobs are scoped to the current account or guest session. Old unowned reports and old global saved jobs remain in the database but are not automatically exposed or assigned to a user. A guest who loses their session cannot recover those reports. Account email verification and password recovery are not implemented.

Coding challenges provide editable exercises and sample solutions for self-review. Email drafts are generated locally and must be sent using your own email app. Quiz scores, offers and challenge progress are part of the workspace copy.

