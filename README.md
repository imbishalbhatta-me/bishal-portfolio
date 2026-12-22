# Bishal Bhatta: portfolio homepage

Static site, no build step and no dependencies. Open `index.html` or upload the folder to any static host (Netlify, Vercel, GitHub Pages, cPanel).

## Files
- `index.html`: page structure, hero, About and closing copy, SEO and social metadata
- `css/styles.css`: design tokens for both themes at the top, then each section
- `js/content.js`: **edit this** for contact details, links, focus areas, project cards and articles
- `js/main.js`: theme toggle, header, menu, active-section highlight, scroll reveal, card components, contact form
- `assets/img/`: optimised images (WebP with JPEG fallback)

## Before launch
1. **Activate the contact form (one time).** The form sends to imbishalbhatta@gmail.com through FormSubmit (free, no account). After the site is live, send one test message from it. FormSubmit then emails Bishal an "Activate form" link. Click it once and every later message lands in the inbox. Optional: FormSubmit's activation email also gives a random alias; put it in `form.endpoint` in `js/content.js` to keep the address out of the page source.
2. **Logos**: drop official logo files into `assets/img/` and set each project's `logo`. Add `url` to make a card clickable.
3. **Articles**: add `url`, `date` and `readTime` once each piece is published.
4. **Domain**: change `og:image` / `twitter:image` to absolute URLs and add `<meta property="og:url">` and a canonical link.

Note: the form can't send from the Claude preview link (the preview blocks outside requests); it works once the site is on a real host.

## About page and Media room (added 2026-12-20)
- Pages: `about/index.html` and `media/index.html`. Text, milestones, gallery photos, bios, fact sheet,
  downloads and topics all live in `js/content-about.js`; rendering is in `js/pages.js`, styles in `css/pages.css`.
- Page links are rebuilt from `SITE.routes` in `js/content.js` (`about/`, `media/`). On a normal host leave them as is.
- Downloads in `assets/media/`: portraits (JPG), biography and fact sheet (PDF), logo mark and signature (PNG), all portraits (ZIP).
  If the bios or facts change, regenerate the two PDFs so they match the site.
- Professional CV: no file yet, so it shows "Available on request" (mailto). Add a PDF and set `file` to enable it.
- Visual journal: add real photos to `gallery` (src without extension, .webp + .jpg, w, h, category). Empty categories show an honest note.
- Perspectives: each question has a `text` field for Bishal's own answer; leave null until he writes it.

## Work page and case studies (added 2026-12-20)
- Pages: `work/index.html` and one case study per project at `work/<slug>/index.html` (note-swift,
  mitra-learning-solutions, vumo-group, offscript). All share one template; content is in `js/content-work.js`,
  rendering in `js/work.js`, styles in `css/work.css`.
- Project visuals are typographic title cards until real photos or screenshots exist. Add `image: { src, alt, w, h }`
  to a project to replace its card, and add real photos to `gallery` for the case-study "Visual documentation".
- `outcomes` stays empty until results are verified; the page then says so instead of showing numbers.
- To add a project: add it to `projects`, copy one `work/<slug>/` folder, and change `data-project` and the head tags.
- Note Swift and MITRA use screenshots of their own websites (`assets/img/work/*-site*`, taken Dec 2026). Retake them if the sites change.

## Contact page (letter, 2026-12-23)
- `contact/index.html` (markup and wording), `css/contact.css`, `js/letter.js` (the pen, the
  questions, sending), `js/letter-post.js` (folding, envelope, wax seal; WebGL 2, falls back
  to a fade), `js/letter-strokes.js` (pen paths of the handwriting), paper texture in
  `assets/img/letter/`.
- Sending goes through `deliver()` in `js/main.js`, shared with the homepage form: private
  inbox first, then FormSubmit. The letter folds only after one of them has accepted it; if
  neither does, everything the visitor wrote stays on the page.
- Topics, the reply card, location and headings are editable in the admin (Pages, Contact).
  An unsent letter survives a reload in the same tab (`sessionStorage`).

## Writing & Notes (added 2026-12-20)
- Pages: `writing/` (featured article, notes preview, searchable archive), `notes/`
  (feed with search, topics, load more), `writing/article/?a=<slug>`, `notes/note/?n=<slug>`.
- Code: `js/writing.js` (pages, safe Markdown renderer), `js/writing-supabase.js`
  (database, Google sign-in, likes, comments),
  `css/writing.css`. Supabase client library is vendored in `js/vendor/` (MIT).
- Database: `supabase/schema.sql` (tables, row-level security, rate limits, storage).
  Setup steps: **`supabase/SETUP.md`**. Until `SITE.supabase` is filled in, the pages
  show published content from `js/content-writing.js` (empty by default) and hide likes
  and comments. No sample articles, users or counts ship with the site.
- `/admin/` is not linked anywhere and is `noindex`; access is enforced by the database,
  not by hiding the page.
- Limits of a static host: individual articles and notes share the generic page
  title/image in link previews, and `sitemap.xml` lists the main pages only. Both can be
  improved later with a host that supports rewrites or a small build step.

## Hosting on Railway (added 2026-12-20)
See `RAILWAY.md`. `Caddyfile` (web server), `railway.json` (build/health check) and
`404.html` are only for hosting; the web server hides these notes and config files.

## Website admin / CMS (added 2026-12-20)
Owner-only admin at `/admin/` for the whole site: profile, page sections (with a live
desktop/tablet/mobile preview), projects, articles, notes, media library, contact inbox,
comment moderation, appearance, SEO and settings, history/restore and backups.
- Setup: **`CMS-SETUP.md`** (run `supabase/cms-migration.sql` and then
  `supabase/writing-featured-migration.sql` once, upload files).
  Backups: **`BACKUP.md`**.
- Database: `supabase/cms-migration.sql` (additive; safe to run again). Drafts live in an
  owner-only `drafts` table; visitors only ever read published content through the
  `site_bundle()` function.
- Public runtime: `js/cms.js` applies published content onto each page (elements marked
  `data-cms*`). If the database can't be reached the built-in content in `js/content*.js`
  is shown, so the site never breaks. `js/cms-schema.js` lists what each page section can edit.
- Admin code: `admin/index.html`, `css/admin.css`, `js/admin/*.js`.
- New projects get the address `/work/<slug>/` through the shared page `work/project/`
  (rewrite in `Caddyfile`).
