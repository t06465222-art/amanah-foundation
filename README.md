# Amanah Foundation

A Pakistan-focused charity website and administrator dashboard. The frontend is static; Supabase Auth and Postgres provide administrator authentication, persistent campaign/payment settings, and database-enforced access policies.

## Local preview

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. The public website uses illustrative fallback campaign content until Supabase is configured. Donations stay disabled until a verified payment option is enabled in the admin dashboard. The admin screen is at `/admin.html`.

## Supabase setup (free tier)

1. Create a Supabase project and open its SQL Editor.
2. Run [`supabase/schema.sql`](supabase/schema.sql). It creates the campaign/payment tables, admin-role checks, row-level security policies, and unpublished starter campaigns. It also adds the verified charity transfer details as a **disabled** payment option.
3. In Supabase Authentication settings, disable public sign-ups. Create/invite the charity administrator in the Supabase dashboard, then use the SQL Editor to assign the admin role to that exact account:

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
   where email = lower('ADMIN_EMAIL_HERE');
   ```

   Confirm that exactly one row was updated. Do not grant the role from client-side code or user-editable metadata. Configure MFA for administrators in Supabase Auth and use a unique, strong password.
4. Copy the project's HTTPS URL and **publishable/anon key** from Supabase project settings into `supabase-config.js`. This key is intentionally public; RLS is the security boundary. **Never put a `service_role` or secret key in this file.**
5. Create a Netlify site, then add `NETLIFY_AUTH_TOKEN` and `NETLIFY_SITE_ID` as GitHub Actions repository secrets. The workflow in `.github/workflows/deploy.yml` builds and deploys to production on every push to `main`, using the build and security-header settings in `netlify.toml`. Only the site and secured admin sign-in assets are copied into `dist/`; `admin-preview.html` is excluded. Do not also enable Netlify Git-based deployments, or pushes may deploy twice.
6. Visit `/admin.html`, sign in, review the draft campaigns, and publish only verified campaign information. Review the seeded bank-transfer option, verify the displayed recipient/account ownership, and enable it only if it is correct. Add hosted payment URLs only from charity-owned, provider-approved accounts.

The admin page itself is publicly reachable as a sign-in screen; it does not contain a client-side password gate. Supabase Auth checks identities and Postgres RLS enforces admin-only writes. Public visitors can read only published campaigns and enabled payment options. Admin sessions are kept in page memory, not browser storage. Disabling/deleting an admin account or removing its `app_metadata.role` revokes dashboard access.

## Donation and campaign limitations

The schema seeds the charity donation IBAN supplied and authorized by the project owner as a **disabled** manual-transfer option. It appears on public checkout only after an administrator signs in and enables it. Enabling a bank-transfer option publishes its destination and instructions to every visitor. Manual transfers are not initiated, received, or verified by this site. A hosted checkout URL redirects donors to the provider, but this site does not validate provider callbacks, confirm payment, issue receipts, or reconcile funds. Configure an actual payment provider and server-side verification before advertising automatic payment collection. The dashboard stores hosted URLs, not gateway API secrets, and cannot execute payouts.

The seeded campaigns are unpublished and illustrative. The Ramadan feature appears only when a published campaign has category `Ramadan`. Real beneficiary stories require informed consent and verified context; the current story vignettes are fictional examples, not beneficiary accounts. Check programme budgets, legal/fundraising requirements, and account ownership before publishing.

## Publishing

The GitHub Actions workflow deploys the public site, `admin.html`, and its CSS/JavaScript/configuration to Netlify on pushes to `main`. It excludes the obsolete unauthenticated admin mockup. Security response headers are configured in `netlify.toml`. Deployment requires an owner-created Netlify site and the two repository secrets above; GitHub Actions and Netlify free plans have usage limits, so check their current quotas.
