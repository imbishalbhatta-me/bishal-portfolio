# Backups

Three layers, from quickest to most complete. A copy kept in a web browser is
never a backup.

## 1. Version history (built in)

Every page, project, article, note, profile and setting keeps its last 50
versions in the database. Open the item in `/admin/` → **History** → **Compare**
→ **Restore**. When a project, article or note is deleted, its last version is
also kept in the database (table `content_versions`), so a developer can bring it
back. The **Activity log** (Settings → Backups & activity) shows what changed and
when.

## 2. Download a backup file (monthly, and before big changes)

`/admin/` → **Settings → Backups & activity → Download backup** saves one JSON file
with the profile, pages and sections, projects, articles, notes, categories,
media records, settings, drafts and contact messages. Keep it outside the
computer too (for example Google Drive).

Images and PDFs are stored in Supabase Storage (bucket `media`), not inside the
file; the file lists their addresses. To keep copies of the files themselves,
download them from Supabase → **Storage → media** now and then.

## 3. Supabase's own database backups

- Paid Supabase plans keep daily backups that can be restored from the Supabase
  dashboard (**Database → Backups**).
- On the free plan there are no automatic backups you can restore yourself, so
  the monthly download in step 2 matters more. A free project that is inactive
  for a long time can also be paused by Supabase.

## Restoring from a downloaded file

The file is plain JSON, one list per table. Restoring a whole file is a manual
job in the Supabase SQL editor (insert the rows of each table back). For single
items, version history (step 1) is simpler. Ask a developer if a full restore is
ever needed.
