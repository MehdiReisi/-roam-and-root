# Supabase setup and recovery

Project ref: `yxkkqmpmbntftvjkinpt` (Roam & Root, eu-west-1).

## Schema recovery

`schema.sql` is a consolidated, idempotent schema snapshot of the current application tables, RLS policies, RPC functions and `tour-images` storage policies. Apply it only to a new/empty Supabase project after reviewing the target. It does not contain user records, credentials, service-role keys or uploaded files.

## Deploy the owner user-management function

Deploy `functions/owner-user-management/index.ts` as the Supabase Edge Function named `owner-user-management`, with JWT verification enabled. Supabase supplies `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions; never expose the service-role key in browser code.

## First owner account

The public admin preview is available without an email and uses only local sample data. To use the live dashboard:

1. Create the owner's email/password account in Supabase Authentication.
2. In the SQL editor, replace the example email and run:

```sql
update public.profiles p
set role = 'owner', status = 'active', updated_at = now()
from auth.users u
where p.id = u.id and u.email = 'OWNER_EMAIL@example.com';
```

3. Sign in at `/admin.html` with that account. Only the owner sees the team access controls.

Do not give the client the owner account or any infrastructure credentials. Use the no-email client preview for design review; it cannot access or change live records.

## Production integrations still required

- Choose and configure the client's real payment provider and webhook.
- Configure private document upload only after consent, retention and access rules are agreed.
- Configure SMTP if password recovery or email notifications are required.
- Add anti-bot/rate-limiting protection to public forms before high-volume traffic.
