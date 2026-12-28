# Email and phone sign-in

The code supports Supabase Auth one-time codes. The app stores its own HttpOnly session cookie and maps verified provider identities to Rolviora accounts. No provider access token is stored in the browser.

## Configure

1. Create or select a Supabase project. In Authentication > Providers enable Email and Phone as needed. Configure a supported SMS provider for phone sign-in. SMS delivery can incur charges and may require local sender registration.
2. In Authentication > Email Templates, put {{ .Token }} in both the Confirm signup and Magic Link templates so new and returning users receive a code. Enable email confirmation. Configure custom SMTP for production email delivery.
3. In Vercel > rolviora-app > Settings > Environment Variables add SUPABASE_AUTH_URL with the project URL (https://YOUR-PROJECT.supabase.co) and SUPABASE_AUTH_ANON_KEY with the project's publishable/anon key. Use Production and any Preview environment you intend to test. Never use a service-role key here. Redeploy after changes.
4. The app creates the new database columns and table on first use if DATABASE_URL's role can migrate. Otherwise run db/rolviora-otp.sql in the same Neon database after db/rolviora-accounts.sql, and grant the app role access to the new table.

## Existing accounts

Sign in with the old email and password, then choose Verify existing email. After successful verification the password is removed and old sessions are revoked. A new login can link another email or phone from Account within ten minutes of signing in. Existing accounts are never merged automatically. If a method belongs to another account, the app rejects linking.

The app limits code requests per identifier and applies a shared IP attempt limit. Configure provider rate limits, abuse protection and CAPTCHA where appropriate before a public launch. Provider outages or missing configuration prevent new OTP sign-ins. App sessions expire after 30 days and are managed separately from Supabase sessions. Review your data retention, backup and incident response policies before collecting real resumes.

Workspace and draft sync remain manual. Guest data is tied to the current browser session until the guest creates a verified account. Signing into an existing account does not merge guest reports. Previously unowned legacy reports remain inaccessible.

