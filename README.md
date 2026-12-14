# Roam & Root — Travel Website & Business Operations

Roam & Root is an independent travel-business website and management workspace. It is separate from KATANA Studio.

## Public website
- Home, Tours, Destinations, Experiences, Travel Guide and About/Contact pages.
- Supabase-backed tour catalogue, availability and reservation intake.
- Enquiries stored in the CRM inbox.
- Responsive layout and SEO metadata.

## Admin and business operations
- Secure Supabase Auth sign-in with owner/admin roles and RLS-protected data.
- Tour catalogue CRUD, dates, duration, capacity, prices, currencies, categories, visibility and image upload.
- Reservation management with server-side seat validation and atomic capacity updates.
- Customer enquiry inbox.
- CRM contacts: customers, leads, suppliers and partners.
- Projects and budgets; tasks, priorities, deadlines and staff assignment.
- Invoice registers and receivables; expense and operating-cost registers.
- Supplier and partner directory.
- Digital asset register with file metadata and links.
- 13-language selector across the site (fa, en, ja, ko, ar, hi, es, fr, ru, sv, zh, de, he), seeded navigation translations and a database-backed translation-key manager. Full translation of every static page and all admin screens is still a separate localization pass.\n- Editable business identity, logo/favicon URLs, primary/accent colours, default language, SEO title/description, contact channels and map settings.\n- CMS page records and SEO metadata; public-page rendering from those records still needs completion.
- Owner-only team access controls: list accounts, revoke sessions, suspend/reactivate accounts.
- Local sample-data preview; preview changes do not touch production records.
- Business operations schema migration: `supabase/migrations/20261214000000_business_operations_suite.sql`.

## Target URLs (GitHub Pages activation required)
- Website: https://mehdireisi.github.io/-roam-and-root/
- Admin: https://mehdireisi.github.io/-roam-and-root/admin.html
- Tours: https://mehdireisi.github.io/-roam-and-root/tours.html

## Production readiness and outstanding integrations
- GitHub Pages must be enabled in repository Settings → Pages → Build and deployment → GitHub Actions. Until deployment succeeds, the target URLs are not confirmed live.
- The first owner account still needs to be created and assigned the `owner` role in Supabase before live admin access and team controls can be used.
- Payment processing is not live. Reservations are recorded as unpaid; a provider, server-side verification/webhook and refund flow must be configured before collecting money.
- Customer document uploads are disabled until private storage, access policy, retention and consent requirements are configured.
- The asset register currently stores metadata and URLs; a private asset-upload bucket and access controls remain to be connected.
- Email notifications and newsletter delivery are not configured.
- The CMS and translation manager store editable records; public-page rendering from all CMS records and full static-content translation are not yet complete.
- Invoice records are available; invoice line-item editing, PDF generation, tax rules, payment reconciliation and accounting exports remain to be completed.
- Add rate limiting and anti-bot protection to public forms before high-volume launch.
- Use sample data until the owner account and production integrations are configured.

## Local development
This is a static HTML/CSS/JavaScript project. The browser Supabase publishable key is public by design; authorization is enforced with RLS and server-side functions. Never commit a service-role key or private credentials.

## Recovery
GitHub Actions validates JavaScript and local asset paths, deploys GitHub Pages, and stores a dated source archive artifact for 90 days. Preserve the three snapshot branches as rollback points.
