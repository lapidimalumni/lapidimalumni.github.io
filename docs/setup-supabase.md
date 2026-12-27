# Supabase Setup Guide

## 1. Create a Supabase Project

1. Go to [https://supabase.com](https://supabase.com) and sign in (or create an account)
2. Click **New Project**
3. Fill in:
   - **Name**: `lapidim-alumni`
   - **Database Password**: Generate a strong password and save it somewhere safe
   - **Region**: Choose the closest to your users (e.g., `West EU (Ireland)` for Israel)
4. Click **Create new project** and wait ~2 minutes for it to provision

## 2. Get Your Project Credentials

1. Go to **Settings** → **API Keys** (in the left sidebar)
2. You'll see two tabs — stay on **"Publishable and secret API keys"** (the default, new tab)
3. Copy these values — you'll need them later:

| Value | Where to find it | Used for |
|---|---|---|
| **Project URL** | Settings → API → Project URL | `VITE_SUPABASE_URL` in `.env` and GitHub secrets |
| **Publishable key** | Under "Publishable key" → `default` | `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env` and GitHub secrets |
| **Secret key** | Under "Secret keys" → `default` (click eye icon to reveal) | Edge Function secret (NEVER expose to frontend) |

The publishable key starts with `sb_publishable_` and is safe to use in browser code.
The secret key starts with `sb_secret_` and **must only be used server-side** (in Edge Functions).

> **IMPORTANT**: The secret key bypasses Row Level Security. Never put it in frontend code or `.env` files. It goes only in Edge Function secrets.

> **Note**: Do NOT use the "Legacy anon, service_role API keys" tab. Those keys are deprecated.

## 3. Run the Database Schema

1. Go to **SQL Editor** in the left sidebar
2. Click **New query**
3. Open the file `supabase/schema.sql` from this project and copy its entire contents
4. Paste it into the SQL Editor
5. Click **Run** (or press Ctrl+Enter)
6. You should see "Success. No rows returned" — this means all tables were created

### Verify the tables were created

1. Go to **Table Editor** in the left sidebar
2. You should see 4 tables: `alumni`, `magic_links`, `sessions`, `contact_submissions`
3. Each table should show a lock icon (RLS enabled)

## 4. Seed Your First Admin User

1. Go back to **SQL Editor** → **New query**
2. Run this SQL (replace with your actual details):

```sql
INSERT INTO alumni (email, full_name_en, full_name_he, cohort_start, cohort_end, role, certificate_id)
VALUES (
  'your.actual.email@gmail.com',
  'Your Name',
  'השם שלך',
  2020,
  2024,
  'admin',
  'LAPD-ALMN-20250101-0001'
);
```

3. Click **Run**
4. Go to **Table Editor** → **alumni** to verify your user appears

## 5. Install the Supabase CLI

You need the CLI to deploy Edge Functions. It is a dev dependency of this project, so there is nothing to install globally:

```bash
npm install
npx supabase --version
```

Run every `supabase` command through `npx`, from the project folder.

## 6. Link Your Project

1. Log in to the CLI:
```bash
npx supabase login
```
This opens a browser window — authorize the CLI.

2. Link to your project:
```bash
cd /path/to/lapidim-alumni-code
npx supabase link --project-ref YOUR_PROJECT_REF
```

Your **project ref** is the subdomain of your Supabase URL. For example, if your URL is `https://dupporsigycwuwdlvqhw.supabase.co`, the project ref is `dupporsigycwuwdlvqhw`.

## 7. Set Edge Function Secrets

These secrets are available to all your Edge Functions at runtime:

```bash
npx supabase secrets set SB_SECRET_KEY=sb_secret_your-secret-key-here
npx supabase secrets set GMAIL_USER=lapidim.alumni@gmail.com
npx supabase secrets set GMAIL_APP_PASSWORD=your-16-char-app-password
npx supabase secrets set TURNSTILE_SECRET_KEY=your-turnstile-secret-key-here
npx supabase secrets set SITE_DOMAIN=lapidim-alumni.org
```

The `SB_SECRET_KEY` is the **Secret key** from step 2 (starts with `sb_secret_`). We use `SB_SECRET_KEY` instead of `SUPABASE_SECRET_KEY` because Supabase reserves the `SUPABASE_` prefix for internal use.

`SITE_DOMAIN` is the domain login links point at — `send-magic-link` builds
`https://$SITE_DOMAIN/login?token=...` when it sends the email. If the site
moves, change it here, or every login email will keep naming the old domain.
It takes effect on the next invocation; no redeploy needed.

Replace the other values with your actual keys (see the Gmail and Cloudflare setup guides for how to get those).

> **Note**: `SUPABASE_URL` is automatically available in Edge Functions — you don't need to set it manually.

## 8. Deploy Edge Functions

From the project root:

```bash
npx supabase functions deploy send-magic-link
npx supabase functions deploy verify-magic-link
npx supabase functions deploy get-session
npx supabase functions deploy logout
npx supabase functions deploy contact-form
npx supabase functions deploy admin
npx supabase functions deploy verify-certificate
npx supabase functions deploy members
```

Or deploy all at once:

```bash
npx supabase functions deploy
```

### Verify deployment

1. Go to your Supabase dashboard → **Edge Functions** in the left sidebar
2. You should see all 8 functions listed with "Active" status

## 9. Update Your .env File

Open `.env` in the project root and fill in your values:

```
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your-publishable-key-here
VITE_SITE_DOMAIN=lapidim-alumni.org
VITE_TURNSTILE_SITE_KEY=your-turnstile-site-key-here
```

## Troubleshooting

### "relation does not exist" errors
You haven't run the schema SQL yet. Go to SQL Editor and run `supabase/schema.sql`.

### Edge Functions return CORS errors
The functions include CORS headers. Make sure you deployed them after the latest code changes. Re-run `npx supabase functions deploy`.

### "Invalid API key" errors
Double-check that `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env` match what's in your Supabase dashboard under Settings → API Keys.

### Edge Functions can't access the database
Make sure you set the `SUPABASE_SECRET_KEY` secret via `npx supabase secrets set`. The secret key (starts with `sb_secret_`) is different from the publishable key.

## Events

Events shown on the members page live in the `events` table and are managed from **Admin → Events** (add, edit, hide, delete). Upcoming vs. past is derived from the event date.

If your database was created before events existed, run the `-- Events shown on the members page` block at the bottom of `supabase/schema.sql` in the SQL Editor (it also seeds the first conference), then redeploy the two functions that changed:

```bash
npx supabase functions deploy admin
npx supabase functions deploy get-session
```

### Event images

Images uploaded in the event form are shrunk in the browser and stored in the public `event-images` Storage bucket. To add it to an existing database, run this in the SQL Editor (it is also in `supabase/schema.sql`):

```sql
INSERT INTO storage.buckets (id, name, public)
VALUES ('event-images', 'event-images', TRUE)
ON CONFLICT (id) DO NOTHING;
```

Then run `npx supabase functions deploy admin`. Do both before pushing the site, or uploads will fail.

## Member directory and board

The members page has a job board (open positions, and members looking for work),
member search (by full name, free text, or profession and area), and an editable
profile. All of it goes through the `members` function. To add it to an existing database, run the `-- Member directory and
board` block at the bottom of `supabase/schema.sql` in the SQL Editor, then:

```bash
npx supabase functions deploy members
npx supabase functions deploy admin
```

Deploy these before pushing the site, or the new sections will show errors.

- **Tags**, and the professions and areas offered in search, are fixed lists in
  `supabase/functions/_shared/tags.ts`. After
  changing it, redeploy `members` and `admin` and push the site.
- **Limits**: 20 contacts shown per member per 24 hours, 3
  active posts per member, posts disappear after 60 days. Admins can delete any
  post from the members page.
- **LinkedIn**: `scripts/roster/profiles.mjs` exports members without a
  profile, checks the filled-in file, and imports it. It never overwrites a
  profile the member has edited, and it refuses "looking for" tags, which only
  members set.

## Test account sessions

`npm run dev:live` runs the local site against the real backend, signed in as
the test account. Each run gets a new session from the `test-session` function
and ends the previous one; `node scripts/test-session.mjs end` ends it without
starting another.

The function only signs in `TEST_ACCOUNT_EMAIL`, refuses admins, and needs
`TEST_SESSION_KEY` (32 characters or more). Keep that key in the git-ignored
`.env.test-session.local`, then:

```bash
npx supabase secrets set --env-file .env.test-session.local
npx supabase secrets set TEST_ACCOUNT_EMAIL=the-test-account@example.com
npx supabase functions deploy test-session
```

To turn it off: `npx supabase secrets unset TEST_SESSION_KEY`.

## Placeholders in the committed code

This repo is public, so `supabase/` is committed with placeholders instead of
real values (the WhatsApp/Facebook group links and one personal email).
On the machine that holds the real values, a local git filter swaps them back
and forth automatically, so the working files stay fully functional. It is
`.git/secret-filter.sh` plus two lines of local git config (not committed):

```bash
git config filter.secrets.clean  "sh .git/secret-filter.sh clean"
git config filter.secrets.smudge "sh .git/secret-filter.sh smudge"
```

On a fresh clone the placeholders stay as they are; fill in the real values
before deploying `get-session` and `verify-magic-link`.
