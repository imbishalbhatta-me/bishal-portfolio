# Website admin (CMS): setup

The admin at `https://bishalbhatta.name.np/admin/` manages the whole website:
profile, page sections, projects, articles, notes, media, contact messages,
comments, appearance, SEO and settings. Only the owner account listed in the
database can use it, and the database enforces that on every change.

It builds on the Supabase setup in `supabase/SETUP.md` (Google sign-in and the
owner row are already done). Three steps remain.

## 1. Run the CMS migration (once)

1. Open Supabase → your project → **SQL Editor** → **New query**.
2. Paste the whole of `supabase/cms-migration.sql` and press **Run**.
3. It should finish with "Success. No rows returned".

The migration only adds tables and functions; it never deletes content, and it
is safe to run again later (for example after an update).

Then do the same with **`supabase/writing-featured-migration.sql`** (December 2026
update). It adds featured order and a "primary" choice for articles, featuring for
notes, and author / source fields for notes, then refreshes `site_bundle()`. Until
it has run, the admin shows a reminder on Writing › Featured and in the article and
note editors, and the public site simply shows the newest article first.

What you can manage after it:
- **Writing › Featured**: add published articles and notes to the top of the
  Writing page, make one of each primary (the lead), reorder with the arrows, or
  remove them (they stay in the normal list).
- **Note editor › Author & source**: author name and photo (leave empty for your
  own notes, which use your portrait), source and source link. Only add another
  person's photo when it is appropriate and you may use it.
- **Profile › Social links**: add, remove, reorder, hide/show and change the
  platform icon of the links shown in every footer.

## 2. Upload the new files to GitHub

Upload the contents of the `bishal-portfolio` folder to the site folder in the
GitHub repository (the folder Railway serves), replacing the existing files.
Railway redeploys automatically.

- New: `CMS-SETUP.md`, `BACKUP.md`, `css/admin.css`, `js/cms.js`,
  `js/cms-schema.js`, the folder `js/admin/`, the folder `work/project/`,
  `supabase/cms-migration.sql`.
- Changed: `Caddyfile`, `README.md`, every page's `index.html` (one new script
  line and small `data-cms` markers), `404.html`, `admin/index.html`,
  `js/content.js`, `js/main.js`, `js/pages.js`, `js/work.js`, `js/writing.js`,
  `js/writing-supabase.js`, `css/writing.css`, `privacy/index.html`.
- Delete: `js/admin.js` (the old publishing desk; nothing uses it now).

Upload the migration (step 1) before or together with the files. If the files go
live first, the public site keeps working with its built-in content and the
admin shows a note asking for the migration.

## 3. First sign-in

1. Open `/admin/` and continue with Google as the owner.
2. **Work & Projects** → **Import 4 projects**. This copies the current projects
   into the database so they can be edited. They stay published as they are.
3. Optional but recommended: **Settings → Security → Set up two-step
   verification** (an authenticator app code after Google sign-in).

## How publishing works

- Editing anything that is live saves a **draft** first (private to the owner).
  The public site changes only when you press **Publish**.
- Articles, notes and projects can be **scheduled** for a future date, unpublished,
  archived, duplicated or deleted.
- Every page, project, article, note, profile and setting keeps its last 50
  versions: **History → Compare → Restore**.
- **Settings → Availability** puts the site in maintenance mode. The admin keeps
  working, and you still see the site (with a banner) while signed in.
- Contact messages are stored in **Messages** first, then emailed by FormSubmit.
  Replying opens your own email app; nothing is sent from the admin by itself.
- Visitors' browsers keep a copy of the published content for up to a minute, so
  a change can take that long to show for someone who already has the site open.

## Check after setup

- The homepage, About, Work, Writing and Contact pages look exactly as before.
- `/admin/` → Overview shows real counts (zeros are normal at first).
- Send yourself a test message from the Contact page: it appears in Messages.

## Letters (answers shown on the website)

Run `supabase/letters-migration.sql` once in the Supabase SQL editor (after the other files).
In the admin, open a message and use "Write back". The sender finds the letter as an envelope the next
time they open the website, on the same browser they wrote from. No email is sent. Messages that came in
before this step cannot be answered this way.
