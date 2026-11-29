# Supabase setup for PalamNest (M2)

This guide sets up the first real backend for the existing map-first frontend. Keep the approved interface unchanged.

## What this backend migration creates

- `profiles`: private user profile and renter/owner account type
- `properties`: owner-managed rental listing records, approximate public coordinates, photos and moderation status
- `public_properties`: public-safe view used by the current discovery repository
- `contact_requests`: renter-to-owner introductions, visible only to the renter and the listing owner
- `property-images`: public image delivery bucket with owner-folder-only uploads, updates and deletes
- Row Level Security policies and database grants for each exposed table

New owner listings start with `status = 'pending'`. A trusted admin must review and set them to `published` before they appear in public discovery. The SQL does not let a normal owner set their own moderation status.

## 1. Create the Supabase project

1. Open https://supabase.com/dashboard
2. Create a new organization/project for PalamNest.
3. Choose a strong database password and store it in your password manager. Do not paste it into Google AI Studio or commit it to GitHub.
4. Choose a region close to Delhi/India if one is available in your plan.
5. Wait for the project database to finish provisioning.

## 2. Apply the database migration

1. Open the project dashboard.
2. Go to **SQL Editor**.
3. Open the repository migration at `supabase/migrations/202611290001_initial_schema.sql`.
4. Copy the entire SQL file into a new SQL Editor query.
5. Run it once.
6. Confirm that Tables shows `profiles`, `properties`, and `contact_requests`, and that Storage shows the `property-images` bucket.

If SQL Editor reports an error, stop and share the exact error text. Do not partially re-run individual statements at random.

## 3. Get the frontend connection values

In the Supabase dashboard, open the project's **Connect** dialog or **Settings → API Keys**.

Copy:
- Project URL
- Publishable key (the value with the `sb_publishable_` prefix)

For the Vite app, set these local environment variables:

```dotenv
VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_YOUR_KEY
```

The repository currently contains an earlier `VITE_SUPABASE_ANON_KEY` variable name in its demo configuration. The application integration task must standardize this to `VITE_SUPABASE_PUBLISHABLE_KEY` (with optional legacy fallback only if required).

The Project URL and publishable key are intended for browser clients. Never use or expose a `service_role`, `sb_secret_`, database password, or connection string in browser code, AI Studio prompts, GitHub, or screenshots. RLS is the security boundary.

For AI Studio preview, add the two frontend variables in that app's environment/secrets configuration. For local development, put them in `.env.local` (which must remain git-ignored). After changing Vite environment variables, restart the dev server/preview.

## 4. Bootstrap the first admin

Do not implement public admin self-registration.

1. Register a normal PalamNest account using the app's sign-up flow.
2. In Supabase SQL Editor, find that account's UUID in Authentication → Users.
3. Run the following SQL with that exact UUID:

```sql
update public.profiles
set account_type = 'admin'
where id = 'PASTE-AUTH-USER-UUID-HERE';
```

Only do this for the trusted project administrator. Admin functionality is not yet exposed as a public app dashboard.

## 5. Publish a test listing

Owner-created listings default to `pending`, so they are not publicly discoverable until approved.

After a real owner submits a listing and the admin has reviewed it, publish it by changing its status to `published` in the Supabase Table Editor. Never publish demonstration records as real homes. Never publish a listing without owner consent.

## 6. Expected frontend behaviour

- Without both Supabase environment variables: keep local DEMO DATA mode.
- With valid variables: use Supabase Auth and the database.
- Public visitors can browse published properties without signing in.
- A signed-in owner can create and manage only their own properties.
- A signed-in renter must authenticate before creating a persistent contact request.
- Contact requests are visible only to the renter and the owner of the selected property.
- The public property view contains approximate coordinates and no owner phone number, profile, or exact address.
- Property photos are public listing media. Upload/delete permissions are restricted to the authenticated owner's folder.

## 7. Important release limitations

This is the initial backend schema, not a production launch checklist. Before onboarding real customers, add and test:
- Owner verification and admin moderation UI
- Rate limits / abuse protection for contact requests
- Email or in-app notifications to owners
- RLS automated tests
- Privacy policy, terms, data deletion and retention process
- Image moderation/reporting workflow
- Backup and recovery checks
