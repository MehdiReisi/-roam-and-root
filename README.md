# Roam & Root — Travel Website

An independent responsive travel website project. This repository and its deployment are separate from KATANA Studio.

## Included
- Five public pages: Home, Destinations, Experiences, Travel Guide and About/Contact.
- Live tour catalogue backed by Supabase.
- Owner/admin dashboard for tour creation, editing, deletion, dates, duration, capacity, price, currency, category, visibility and image uploads.
- Database-backed reservations with server-side seat checks and atomic capacity updates.
- Customer enquiries saved to the database and managed in the dashboard.
- Website contact details, written address and map settings.
- Secure sign-in for live admin, role-based database access and owner-only team access controls (list accounts, revoke sessions, suspend/reactivate accounts).
- No-email client preview with sample data. Preview edits stay local and do not touch live records.

## Target URLs (GitHub Pages activation required)
- Website: https://mehdireisi.github.io/-roam-and-root/
- Admin: https://mehdireisi.github.io/-roam-and-root/admin.html
- Tours: https://mehdireisi.github.io/-roam-and-root/tours.html

## Important setup and limitations
- GitHub Pages is not enabled on the repository yet. The workflow and site source are ready, but the owner must enable Pages once in repository Settings → Pages → Build and deployment → GitHub Actions; then rerun the workflow. Until then, the target URLs above are not live.
- The first owner account still needs to be created and assigned the `owner` role in Supabase Auth/Database before live admin sign-in and user management can be used. The client preview works without email.
- Payments are **not live**. Reservations are recorded as unpaid; connect the client's selected payment provider and webhook before accepting money.
- Customer document uploads are disabled until private storage, access policy, retention and consent requirements are confirmed.
- Email notifications/newsletter delivery are not configured.
- Recovery sources are stored in `supabase/schema.sql` and `supabase/functions/owner-user-management/index.ts`; owner setup instructions are in `supabase/README.md`.
- The database includes RLS policies. The public booking RPC is intentionally callable without sign-in so visitors can reserve; it validates input and locks the tour row before changing capacity. Review rate limiting/anti-bot protection before high-traffic launch.
- Use only sample data until the owner account and production integrations are configured.

## Local development
This is a static HTML/CSS/JavaScript project. The browser Supabase publishable key is public by design; authorization is enforced with RLS and server-side functions. Never commit a service-role key or private credentials.

## Recovery
GitHub Actions validates JavaScript and local asset paths, deploys GitHub Pages, and stores a dated source archive artifact for 90 days. Keep the three snapshot branches in place as rollback points.
