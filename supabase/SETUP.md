# Writing & Notes backend: one-time setup (about 20 minutes)

The Writing and Notes pages work without this: they show nothing until content
exists, and likes and comments stay hidden. Do these steps once to turn on
Google sign-in, likes, comments and the private publishing desk at `/admin/`.

## 1. Create the Supabase project
1. Sign up at https://supabase.com and create a new project (free plan is fine).
   Pick a region close to Nepal (for example Mumbai or Singapore).
2. Open **SQL Editor**, paste the whole of `supabase/schema.sql`, and run it.
   It creates the tables, the security rules, rate limits, the starter
   categories and the `media` image bucket. It is safe to run again later.

## 2. Turn on Google sign-in
1. In Google Cloud Console (https://console.cloud.google.com), create a project,
   set up the **OAuth consent screen** (app name "Bishal Bhatta", support email,
   scopes: email, profile, openid) and publish it.
2. Create **Credentials → OAuth client ID → Web application**.
   - Authorised JavaScript origins: `https://bishalbhatta.name.np`
   - Authorised redirect URI: the callback URL Supabase shows on its Google
     provider page, which looks like `https://<project-ref>.supabase.co/auth/v1/callback`
3. In Supabase: **Authentication → Sign In / Providers → Google**, turn it on and
   paste the Google client ID and client secret. (The secret stays in Supabase,
   never in the website.)
4. In Supabase: **Authentication → URL Configuration**
   - Site URL: `https://bishalbhatta.name.np`
   - Redirect URLs: `https://bishalbhatta.name.np/**`
     (add `http://localhost:8000/**` too if you preview the site locally)

## 3. Connect the website
In Supabase **Project Settings → API Keys**, copy the **Project URL** and the
**publishable key** (starts with `sb_publishable_`; the older "anon" key also
works). Put them in `js/content.js`:

```js
supabase: { url: "https://<project-ref>.supabase.co", anonKey: "sb_publishable_..." },
```

This key is meant to be public: every rule is enforced in the database.
**Never** put the `service_role` / secret key anywhere in the website.

## 4. Make Bishal the owner
1. Upload the site, open `https://bishalbhatta.name.np/admin/` and sign in with
   Bishal's Google account (imbishalbhatta@gmail.com). The page will say the
   account isn't the owner yet. That's expected.
2. In Supabase **SQL Editor**, run:

```sql
insert into public.site_owners (user_id)
select id from auth.users where email = 'imbishalbhatta@gmail.com';
```

3. Reload `/admin/`. The publishing desk opens: Articles, Notes, Comments, Categories.

## Day-to-day
- **Publish:** write in `/admin/`, set Status to Published. A future publication
  date schedules it: it appears automatically when that time arrives.
- **Featured article:** tick "Eligible to be featured". The newest featured,
  published article leads the Writing page; otherwise the newest article does.
- **Moderation:** reported comments appear first under Comments. Hide keeps a
  comment but removes it from public view; Delete removes it.
- **Limits built in:** one like per person per note; 3 comments a minute and
  50 a day per person; identical comments within 10 minutes are rejected;
  comments up to 1,000 characters; images up to 5 MB (JPEG, PNG, WebP, AVIF, GIF).
- Readers' email addresses are never shown or exposed by the site: only their
  Google display name and picture.

## Good to know
- Free Supabase projects pause after a week with no activity; any visit to the
  dashboard wakes them. A paid plan avoids this.
- Back up from **Database → Backups**, or export the tables now and then.
