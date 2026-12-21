-- ==========================================================================
-- Bishal Bhatta — Website CMS (admin panel) migration
-- Run in the Supabase SQL editor AFTER supabase/schema.sql has been run.
-- Additive and safe to re-run: it creates what is missing, replaces
-- functions and policies, and never deletes your content.
--
-- What it adds
--   profile · pages · page_sections · drafts · projects · media ·
--   media_collections · contact_messages · site_settings ·
--   activity_log · content_versions  (+ SEO columns on articles)
--   site_bundle()            one public read for the whole site (published only)
--   submit_contact_message() the contact form's private inbox (rate limited)
--   publish_page()           atomic page publishing with a snapshot
--   restore_version()        roll any row back to an earlier version
--   media_usage() · replace_media_url() · dashboard_stats() · export_backup()
--
-- Security model (enforced here, never in the browser)
--   The owner is whoever is listed in public.site_owners. If the owner has
--   enrolled an authenticator app (MFA), owner rights also require a
--   verified second factor in the current session (aal2).
--   Drafts, the inbox, media records, history and activity are owner-only.
--   Visitors can only read published content and call submit_contact_message().
-- ==========================================================================

create extension if not exists citext;

-- --------------------------------------------------------------------------
-- 0. Owner check, now MFA-aware
-- --------------------------------------------------------------------------
create or replace function public.is_listed_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.site_owners where user_id = auth.uid());
$$;

create or replace function public.owner_mfa_enrolled() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified');
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select public.is_listed_owner()
     and (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2' or not public.owner_mfa_enrolled());
$$;
grant execute on function public.is_listed_owner() to anon, authenticated;
grant execute on function public.owner_mfa_enrolled() to authenticated;
grant execute on function public.is_owner() to anon, authenticated;

-- What the admin screen needs to decide which gate to show
create or replace function public.owner_status() returns jsonb
language sql stable security definer set search_path = public, auth as $$
  select jsonb_build_object(
    'signed_in', auth.uid() is not null,
    'listed', public.is_listed_owner(),
    'mfa_enrolled', public.owner_mfa_enrolled(),
    'aal', coalesce(auth.jwt() ->> 'aal', 'aal1'),
    'owner', public.is_owner()
  );
$$;
grant execute on function public.owner_status() to anon, authenticated;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create or replace function public.require_owner() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_owner() then
    raise exception 'Only the site owner can do this.' using errcode = '42501';
  end if;
end $$;

-- --------------------------------------------------------------------------
-- 1. Profile (one row)
-- --------------------------------------------------------------------------
create table if not exists public.profile (
  id int primary key default 1 check (id = 1),
  full_name text check (char_length(full_name) <= 120),
  headline text check (char_length(headline) <= 200),
  short_bio text check (char_length(short_bio) <= 2000),
  long_bio text check (char_length(long_bio) <= 20000),
  profile_image text check (profile_image is null or profile_image ~ '^(https://|assets/)'),
  location text check (char_length(location) <= 120),
  public_email text check (public_email is null or public_email ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'),
  social_links jsonb not null default '[]'::jsonb check (jsonb_typeof(social_links) = 'array'),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);
insert into public.profile (id) values (1) on conflict (id) do nothing;
alter table public.profile enable row level security;
drop policy if exists "profile is public" on public.profile;
create policy "profile is public" on public.profile for select using (true);
drop policy if exists "owner edits profile" on public.profile;
create policy "owner edits profile" on public.profile for update using (public.is_owner()) with check (public.is_owner());
drop trigger if exists profile_touch on public.profile;
create trigger profile_touch before update on public.profile for each row execute function public.touch_updated_at();

-- --------------------------------------------------------------------------
-- 2. Pages and their predefined sections (published state)
-- --------------------------------------------------------------------------
create table if not exists public.pages (
  id bigint generated always as identity primary key,
  page_key text not null unique check (page_key ~ '^[a-z][a-z0-9-]{0,40}$'),
  title text not null check (char_length(title) between 1 and 120),
  status text not null default 'published' check (status in ('published', 'hidden')),
  seo_title text check (char_length(seo_title) <= 200),
  seo_description text check (char_length(seo_description) <= 400),
  seo_image text check (seo_image is null or seo_image ~ '^(https://|assets/)'),
  updated_at timestamptz not null default now()
);
alter table public.pages enable row level security;
drop policy if exists "pages are public" on public.pages;
create policy "pages are public" on public.pages for select using (true);
drop policy if exists "owner manages pages" on public.pages;
create policy "owner manages pages" on public.pages for all using (public.is_owner()) with check (public.is_owner());
drop trigger if exists pages_touch on public.pages;
create trigger pages_touch before update on public.pages for each row execute function public.touch_updated_at();

insert into public.pages (page_key, title) values
  ('home', 'Home'), ('about', 'About'), ('work', 'Work'), ('writing', 'Writing'),
  ('contact', 'Contact'), ('notes', 'Notes'), ('media', 'Media & Press')
on conflict (page_key) do nothing;

create table if not exists public.page_sections (
  id bigint generated always as identity primary key,
  page_id bigint not null references public.pages (id) on delete cascade,
  section_key text not null check (section_key ~ '^[a-z][a-z0-9-]{0,40}$'),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  display_order int not null default 0,
  is_visible boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (page_id, section_key)
);
create index if not exists page_sections_page_idx on public.page_sections (page_id, display_order);
alter table public.page_sections enable row level security;
drop policy if exists "sections are public" on public.page_sections;
create policy "sections are public" on public.page_sections for select using (true);
drop policy if exists "owner manages sections" on public.page_sections;
create policy "owner manages sections" on public.page_sections for all using (public.is_owner()) with check (public.is_owner());
drop trigger if exists page_sections_touch on public.page_sections;
create trigger page_sections_touch before update on public.page_sections for each row execute function public.touch_updated_at();

-- --------------------------------------------------------------------------
-- 3. Drafts: unpublished changes, owner-only, never public
-- --------------------------------------------------------------------------
create table if not exists public.drafts (
  id bigint generated always as identity primary key,
  entity_type text not null check (entity_type in ('page', 'project', 'article', 'note', 'profile', 'settings')),
  entity_key text not null check (char_length(entity_key) between 1 and 120),
  data jsonb not null,
  base_updated_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (entity_type, entity_key),
  check (pg_column_size(data) < 2000000)
);
alter table public.drafts enable row level security;
drop policy if exists "owner manages drafts" on public.drafts;
create policy "owner manages drafts" on public.drafts for all using (public.is_owner()) with check (public.is_owner());
drop trigger if exists drafts_touch on public.drafts;
create trigger drafts_touch before update on public.drafts for each row execute function public.touch_updated_at();

-- --------------------------------------------------------------------------
-- 4. Projects (Work + case studies)
-- --------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  slug citext not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  legal_name text check (char_length(legal_name) <= 200),
  wordmark text check (char_length(wordmark) <= 80),
  wordmark_light text check (char_length(wordmark_light) <= 80),
  logo text check (logo is null or logo ~ '^(https://|assets/)'),
  cover_image text check (cover_image is null or cover_image ~ '^(https://|assets/)'),
  cover_alt text check (char_length(cover_alt) <= 300),
  headline text check (char_length(headline) <= 300),
  description text check (char_length(description) <= 1000),
  full_description text check (char_length(full_description) <= 20000),
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  category text[] not null default '{}',
  role text check (char_length(role) <= 200),
  previous_role text check (char_length(previous_role) <= 200),
  relationship text check (char_length(relationship) <= 300),
  contribution text check (char_length(contribution) <= 5000),
  start_date date,
  end_date date,
  project_status text check (project_status in ('ongoing', 'completed', 'in_development', 'archived')),
  website text check (website is null or website ~ '^https?://'),
  website_label text check (char_length(website_label) <= 120),
  plate text not null default 'a' check (plate in ('a', 'b', 'c', 'd')),
  featured boolean not null default true,
  display_order int not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or start_date is null or end_date >= start_date)
);
create index if not exists projects_public_idx on public.projects (status, display_order);
alter table public.projects enable row level security;
drop policy if exists "published projects are public" on public.projects;
create policy "published projects are public" on public.projects for select
  using ((status = 'published' and coalesce(published_at, now()) <= now()) or public.is_owner());
drop policy if exists "owner manages projects" on public.projects;
create policy "owner manages projects" on public.projects for all using (public.is_owner()) with check (public.is_owner());
drop trigger if exists projects_touch on public.projects;
create trigger projects_touch before update on public.projects for each row execute function public.touch_updated_at();

-- --------------------------------------------------------------------------
-- 5. Articles: SEO fields (the table itself comes from schema.sql)
-- --------------------------------------------------------------------------
alter table public.articles add column if not exists seo_title text check (char_length(seo_title) <= 200);
alter table public.articles add column if not exists seo_description text check (char_length(seo_description) <= 400);

-- --------------------------------------------------------------------------
-- 6. Media library
-- --------------------------------------------------------------------------
create table if not exists public.media_collections (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(name) between 1 and 60),
  position int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.media_collections enable row level security;
drop policy if exists "owner manages collections" on public.media_collections;
create policy "owner manages collections" on public.media_collections for all using (public.is_owner()) with check (public.is_owner());
insert into public.media_collections (name, position) values
  ('Profile & Portraits', 1), ('Work & Projects', 2), ('Events & Activities', 3),
  ('Gallery', 4), ('Article Covers', 5), ('Documents & Publications', 6)
on conflict (name) do nothing;

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  file_name text not null check (char_length(file_name) between 1 and 200),
  file_path text not null unique check (file_path ~ '^[a-z0-9][a-z0-9/_.-]*$'),
  file_url text not null check (file_url ~ '^https://'),
  file_type text not null check (file_type in ('image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml', 'application/pdf')),
  file_size int not null check (file_size between 1 and 10485760),
  width int, height int,
  alt_text text check (char_length(alt_text) <= 300),
  caption text check (char_length(caption) <= 500),
  collection_id bigint references public.media_collections (id) on delete set null,
  sha256 text check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  variants jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists media_created_idx on public.media (created_at desc);
create index if not exists media_hash_idx on public.media (sha256);
alter table public.media enable row level security;
drop policy if exists "owner manages media records" on public.media;
create policy "owner manages media records" on public.media for all using (public.is_owner()) with check (public.is_owner());
drop trigger if exists media_touch on public.media;
create trigger media_touch before update on public.media for each row execute function public.touch_updated_at();

-- Storage: also accept PDFs and (sanitised) SVGs, up to 10 MB. Still owner-only to write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760,
        array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'image/svg+xml', 'application/pdf'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- --------------------------------------------------------------------------
-- 7. Contact messages (private inbox)
-- --------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null check (char_length(sender_name) between 1 and 100),
  sender_email text not null check (sender_email ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' and char_length(sender_email) <= 160),
  subject text check (char_length(subject) <= 200),
  category text check (char_length(category) <= 100),
  message text not null check (char_length(message) between 1 and 5000),
  page text check (char_length(page) <= 100),
  status text not null default 'new' check (status in ('new', 'read', 'replied', 'archived')),
  ip_hash text,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  replied_at timestamptz
);
create index if not exists contact_messages_created_idx on public.contact_messages (created_at desc);
create index if not exists contact_messages_ip_idx on public.contact_messages (ip_hash, created_at);
alter table public.contact_messages enable row level security;
drop policy if exists "owner reads messages" on public.contact_messages;
create policy "owner reads messages" on public.contact_messages for select using (public.is_owner());
drop policy if exists "owner updates messages" on public.contact_messages;
create policy "owner updates messages" on public.contact_messages for update using (public.is_owner()) with check (public.is_owner());
drop policy if exists "owner deletes messages" on public.contact_messages;
create policy "owner deletes messages" on public.contact_messages for delete using (public.is_owner());
-- no insert policy: visitors can only add a message through submit_contact_message()

-- --------------------------------------------------------------------------
-- 8. Site settings (key → JSON). Private keys are never sent to visitors.
-- --------------------------------------------------------------------------
create table if not exists public.site_settings (
  setting_key text primary key check (setting_key ~ '^[a-z][a-z0-9_]{0,40}$'),
  setting_value jsonb not null default '{}'::jsonb,
  is_public boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
drop policy if exists "public settings are public" on public.site_settings;
create policy "public settings are public" on public.site_settings for select using (is_public or public.is_owner());
drop policy if exists "owner manages settings" on public.site_settings;
create policy "owner manages settings" on public.site_settings for all using (public.is_owner()) with check (public.is_owner());
drop trigger if exists site_settings_touch on public.site_settings;
create trigger site_settings_touch before update on public.site_settings for each row execute function public.touch_updated_at();

insert into public.site_settings (setting_key, setting_value, is_public) values
  ('general', '{}'::jsonb, true),
  ('seo', '{}'::jsonb, true),
  ('contact', '{"form_enabled": true}'::jsonb, true),
  ('availability', '{"maintenance": false, "message": ""}'::jsonb, true),
  ('appearance', '{}'::jsonb, true),
  ('private', '{}'::jsonb, false)
on conflict (setting_key) do nothing;

-- --------------------------------------------------------------------------
-- 9. Activity log and version history (written by triggers, read by owner)
-- --------------------------------------------------------------------------
create table if not exists public.activity_log (
  id bigint generated always as identity primary key,
  admin_id uuid default auth.uid(),
  action text not null check (char_length(action) <= 60),
  entity_type text not null check (char_length(entity_type) <= 60),
  entity_id text,
  summary text check (char_length(summary) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists activity_log_created_idx on public.activity_log (created_at desc);
alter table public.activity_log enable row level security;
drop policy if exists "owner reads activity" on public.activity_log;
create policy "owner reads activity" on public.activity_log for select using (public.is_owner());

create table if not exists public.content_versions (
  id bigint generated always as identity primary key,
  entity_type text not null,
  entity_id text not null,
  action text not null check (action in ('update', 'delete', 'snapshot')),
  label text,
  data jsonb not null,
  actor uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists content_versions_entity_idx on public.content_versions (entity_type, entity_id, id desc);
alter table public.content_versions enable row level security;
drop policy if exists "owner reads versions" on public.content_versions;
create policy "owner reads versions" on public.content_versions for select using (public.is_owner());

create or replace function public.cms_label(t text, r jsonb) returns text language sql immutable as $$
  select left(coalesce(r ->> 'title', r ->> 'name', r ->> 'section_key', r ->> 'page_key', r ->> 'setting_key',
                       r ->> 'file_name', r ->> 'full_name', left(r ->> 'content', 60), r ->> 'id', t), 120);
$$;

-- One trigger for history + activity. Readers' own actions (likes, comments,
-- contact form) are not logged; only the owner's are.
create or replace function public.cms_track() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  eid text := coalesce(rec ->> 'id', rec ->> 'setting_key');
  quiet boolean := coalesce(current_setting('cms.quiet', true), '') = 'on';
  versioned boolean := tg_table_name in ('profile', 'pages', 'page_sections', 'projects', 'articles', 'notes', 'site_settings');
begin
  if not public.is_owner() then return null; end if;
  if versioned and tg_op in ('UPDATE', 'DELETE') and (tg_op = 'DELETE' or to_jsonb(old) - 'updated_at' <> to_jsonb(new) - 'updated_at') then
    insert into public.content_versions (entity_type, entity_id, action, label, data)
    values (tg_table_name, eid, lower(tg_op), public.cms_label(tg_table_name, to_jsonb(old)), to_jsonb(old));
    delete from public.content_versions v
     where v.entity_type = tg_table_name and v.entity_id = eid and v.action <> 'snapshot'
       and v.id not in (select id from public.content_versions
                         where entity_type = tg_table_name and entity_id = eid and action <> 'snapshot'
                         order by id desc limit 50);
  end if;
  if not quiet then
    insert into public.activity_log (action, entity_type, entity_id, summary)
    values (case tg_op when 'INSERT' then 'created' when 'UPDATE' then 'updated' else 'deleted' end,
            tg_table_name, eid, public.cms_label(tg_table_name, rec));
  end if;
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profile', 'pages', 'page_sections', 'projects', 'articles', 'notes', 'site_settings',
                           'media', 'media_collections', 'categories', 'contact_messages', 'comments']
  loop
    execute format('drop trigger if exists %I on public.%I', t || '_cms_track', t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.cms_track()', t || '_cms_track', t);
  end loop;
end $$;

-- Actions that are not a row change (sign-in, publish, export)
create or replace function public.log_activity(p_action text, p_entity_type text, p_entity_id text default null, p_summary text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_owner();
  insert into public.activity_log (action, entity_type, entity_id, summary)
  values (left(p_action, 60), left(p_entity_type, 60), left(p_entity_id, 120), left(p_summary, 300));
end $$;
revoke all on function public.log_activity(text, text, text, text) from public, anon;
grant execute on function public.log_activity(text, text, text, text) to authenticated;

-- --------------------------------------------------------------------------
-- 10. Publishing a page (atomic: all sections or nothing)
--   p_data = { title?, status?, seo_title?, seo_description?, seo_image?,
--              sections: [{ key, content, settings, order, visible }] }
-- --------------------------------------------------------------------------
create or replace function public.publish_page(p_key text, p_data jsonb)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare
  pg public.pages;
  s jsonb;
  before jsonb;
begin
  perform public.require_owner();
  if jsonb_typeof(p_data) <> 'object' or jsonb_typeof(coalesce(p_data -> 'sections', '[]'::jsonb)) <> 'array' then
    raise exception 'Invalid page data.' using errcode = '22023';
  end if;
  if pg_column_size(p_data) > 2000000 then raise exception 'This page is too large to publish.' using errcode = '22023'; end if;
  select * into pg from public.pages where page_key = p_key;
  if not found then raise exception 'Unknown page.' using errcode = '22023'; end if;
  if p_key = 'home' and p_data ->> 'status' = 'hidden' then raise exception 'The homepage cannot be hidden.' using errcode = '22023'; end if;

  -- keep a snapshot of the whole page as it was, so it can be restored in one step
  select jsonb_build_object('title', pg.title, 'status', pg.status, 'seo_title', pg.seo_title,
           'seo_description', pg.seo_description, 'seo_image', pg.seo_image,
           'sections', coalesce((select jsonb_agg(jsonb_build_object('key', x.section_key, 'content', x.content,
               'settings', x.settings, 'order', x.display_order, 'visible', x.is_visible) order by x.display_order)
             from public.page_sections x where x.page_id = pg.id), '[]'::jsonb))
    into before;
  insert into public.content_versions (entity_type, entity_id, action, label, data)
  values ('page', p_key, 'snapshot', pg.title || ' before publishing', before);
  delete from public.content_versions v where v.entity_type = 'page' and v.entity_id = p_key
     and v.id not in (select id from public.content_versions where entity_type = 'page' and entity_id = p_key order by id desc limit 50);

  perform set_config('cms.quiet', 'on', true);
  update public.pages set
    title = coalesce(nullif(btrim(p_data ->> 'title'), ''), title),
    status = coalesce(p_data ->> 'status', status),
    seo_title = case when p_data ? 'seo_title' then nullif(btrim(p_data ->> 'seo_title'), '') else seo_title end,
    seo_description = case when p_data ? 'seo_description' then nullif(btrim(p_data ->> 'seo_description'), '') else seo_description end,
    seo_image = case when p_data ? 'seo_image' then nullif(btrim(p_data ->> 'seo_image'), '') else seo_image end
  where id = pg.id;

  for s in select * from jsonb_array_elements(coalesce(p_data -> 'sections', '[]'::jsonb)) loop
    insert into public.page_sections (page_id, section_key, content, settings, display_order, is_visible)
    values (pg.id, s ->> 'key', coalesce(s -> 'content', '{}'::jsonb), coalesce(s -> 'settings', '{}'::jsonb),
            coalesce((s ->> 'order')::int, 0), coalesce((s ->> 'visible')::boolean, true))
    on conflict (page_id, section_key) do update set
      content = excluded.content, settings = excluded.settings,
      display_order = excluded.display_order, is_visible = excluded.is_visible;
  end loop;
  perform set_config('cms.quiet', '', true);

  delete from public.drafts where entity_type = 'page' and entity_key = p_key;
  insert into public.activity_log (action, entity_type, entity_id, summary) values ('published', 'page', p_key, pg.title);
  return now();
end $$;
revoke all on function public.publish_page(text, jsonb) from public, anon;
grant execute on function public.publish_page(text, jsonb) to authenticated;

-- --------------------------------------------------------------------------
-- 11. Version restore (any versioned table, or a whole-page snapshot)
-- --------------------------------------------------------------------------
create or replace function public.restore_version(p_id bigint)
returns void language plpgsql security definer set search_path = public as $$
declare
  v public.content_versions;
  cols text;
  upd text;
  pk text;
begin
  perform public.require_owner();
  select * into v from public.content_versions where id = p_id;
  if not found then raise exception 'That version no longer exists.' using errcode = '22023'; end if;
  if v.entity_type = 'page' then
    perform public.publish_page(v.entity_id, v.data);
    return;
  end if;
  if v.entity_type not in ('profile', 'pages', 'page_sections', 'projects', 'articles', 'notes', 'site_settings') then
    raise exception 'This kind of item cannot be restored.' using errcode = '22023';
  end if;
  pk := case v.entity_type when 'site_settings' then 'setting_key' else 'id' end;
  select string_agg(quote_ident(column_name), ', ' order by ordinal_position),
         string_agg(quote_ident(column_name), ', ' order by ordinal_position) filter (where column_name <> pk)
    into cols, upd
    from information_schema.columns
   where table_schema = 'public' and table_name = v.entity_type and is_generated = 'NEVER';
  execute format(
    'insert into public.%1$I (%2$s) overriding system value select %2$s from jsonb_populate_record(null::public.%1$I, $1) ' ||
    'on conflict (%3$I) do update set (%4$s) = (select %4$s from jsonb_populate_record(null::public.%1$I, $1))',
    v.entity_type, cols, pk, upd) using v.data;
  insert into public.activity_log (action, entity_type, entity_id, summary)
  values ('restored', v.entity_type, v.entity_id, coalesce(v.label, v.entity_type));
end $$;
revoke all on function public.restore_version(bigint) from public, anon;
grant execute on function public.restore_version(bigint) to authenticated;

-- --------------------------------------------------------------------------
-- 12. Media helpers: where is a file used, and swap it everywhere
-- --------------------------------------------------------------------------
create or replace function public.media_usage(p_url text)
returns table (entity_type text, entity_id text, label text)
language plpgsql stable security definer set search_path = public as $$
declare pat text;
begin
  perform public.require_owner();
  if p_url is null or char_length(p_url) < 8 then return; end if;
  pat := '%' || replace(replace(replace(p_url, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  return query
    select 'profile'::text, '1'::text, 'Profile'::text from public.profile p where to_jsonb(p)::text like pat
    union all select 'page_section', s.id::text, pg.title || ' · ' || s.section_key from public.page_sections s join public.pages pg on pg.id = s.page_id where s.content::text like pat or s.settings::text like pat
    union all select 'page', pg.page_key, pg.title || ' · SEO image' from public.pages pg where pg.seo_image like pat
    union all select 'project', pr.id::text, pr.title from public.projects pr where to_jsonb(pr)::text like pat
    union all select 'article', a.id::text, a.title from public.articles a where coalesce(a.cover_image, '') like pat or a.content like pat
    union all select 'note', n.id::text, left(n.content, 60) from public.notes n where coalesce(n.image_url, '') like pat
    union all select 'setting', st.setting_key, 'Settings · ' || st.setting_key from public.site_settings st where st.setting_value::text like pat
    union all select 'draft', d.entity_type || ':' || d.entity_key, 'Unpublished draft · ' || d.entity_type || ' ' || d.entity_key from public.drafts d where d.data::text like pat;
end $$;
revoke all on function public.media_usage(text) from public, anon;
grant execute on function public.media_usage(text) to authenticated;

create or replace function public.replace_media_url(p_old text, p_new text)
returns int language plpgsql security definer set search_path = public as $$
declare n int := 0; c int;
begin
  perform public.require_owner();
  if p_old is null or p_new is null or p_old !~ '^https://[^"\\[:space:]]+$' or p_new !~ '^https://[^"\\[:space:]]+$' then
    raise exception 'Both addresses must be plain https links.' using errcode = '22023';
  end if;
  update public.profile set profile_image = replace(profile_image, p_old, p_new), social_links = replace(social_links::text, p_old, p_new)::jsonb,
    data = replace(data::text, p_old, p_new)::jsonb where to_jsonb(profile)::text like '%' || p_old || '%';
  get diagnostics c = row_count; n := n + c;
  update public.page_sections set content = replace(content::text, p_old, p_new)::jsonb, settings = replace(settings::text, p_old, p_new)::jsonb
   where content::text like '%' || p_old || '%' or settings::text like '%' || p_old || '%';
  get diagnostics c = row_count; n := n + c;
  update public.pages set seo_image = p_new where seo_image = p_old;
  get diagnostics c = row_count; n := n + c;
  update public.projects set logo = replace(logo, p_old, p_new), cover_image = replace(cover_image, p_old, p_new),
    content = replace(content::text, p_old, p_new)::jsonb where to_jsonb(projects)::text like '%' || p_old || '%';
  get diagnostics c = row_count; n := n + c;
  update public.articles set cover_image = replace(cover_image, p_old, p_new), content = replace(content, p_old, p_new)
   where coalesce(cover_image, '') like '%' || p_old || '%' or content like '%' || p_old || '%';
  get diagnostics c = row_count; n := n + c;
  update public.notes set image_url = p_new where image_url = p_old;
  get diagnostics c = row_count; n := n + c;
  update public.site_settings set setting_value = replace(setting_value::text, p_old, p_new)::jsonb where setting_value::text like '%' || p_old || '%';
  get diagnostics c = row_count; n := n + c;
  update public.drafts set data = replace(data::text, p_old, p_new)::jsonb where data::text like '%' || p_old || '%';
  get diagnostics c = row_count; n := n + c;
  return n;
end $$;
revoke all on function public.replace_media_url(text, text) from public, anon;
grant execute on function public.replace_media_url(text, text) to authenticated;

-- --------------------------------------------------------------------------
-- 13. Contact form → private inbox (rate limited, validated, honeypot)
-- --------------------------------------------------------------------------
create or replace function public.submit_contact_message(
  p_name text, p_email text, p_subject text, p_message text,
  p_category text default null, p_page text default null, p_hp text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  hdr json;
  ip text;
  iph text;
  new_id uuid;
  enabled text;
begin
  if coalesce(p_hp, '') <> '' then return null; end if;            -- spam trap: quietly ignore
  select setting_value ->> 'form_enabled' into enabled from public.site_settings where setting_key = 'contact';
  if enabled = 'false' then raise exception 'The contact form is closed at the moment.' using errcode = 'P0001'; end if;

  p_name := btrim(coalesce(p_name, '')); p_email := lower(btrim(coalesce(p_email, '')));
  p_subject := nullif(btrim(coalesce(p_subject, '')), ''); p_message := btrim(coalesce(p_message, ''));
  if char_length(p_name) not between 1 and 100 then raise exception 'Please enter your name.' using errcode = 'P0001'; end if;
  if p_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' or char_length(p_email) > 160 then raise exception 'Please check your email address.' using errcode = 'P0001'; end if;
  if char_length(p_message) not between 10 and 5000 then raise exception 'Please write a message between 10 and 5,000 characters.' using errcode = 'P0001'; end if;

  begin hdr := current_setting('request.headers', true)::json; exception when others then hdr := null; end;
  ip := btrim(split_part(coalesce(hdr ->> 'x-forwarded-for', hdr ->> 'x-real-ip', 'unknown'), ',', 1));
  iph := md5('bb-contact:' || ip);

  if (select count(*) from public.contact_messages where ip_hash = iph and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.contact_messages where sender_email = p_email and created_at > now() - interval '1 day') >= 10
     or (select count(*) from public.contact_messages where created_at > now() - interval '1 day') >= 300 then
    raise exception 'Too many messages in a short time. Please try again later or email directly.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.contact_messages where sender_email = p_email and message = p_message and created_at > now() - interval '1 day') then
    raise exception 'This message was already received. Thank you.' using errcode = 'P0001';
  end if;

  insert into public.contact_messages (sender_name, sender_email, subject, category, message, page, ip_hash)
  values (p_name, p_email, left(p_subject, 200), left(nullif(btrim(coalesce(p_category, '')), ''), 100), p_message, left(p_page, 100), iph)
  returning id into new_id;
  return new_id;
end $$;
revoke all on function public.submit_contact_message(text, text, text, text, text, text, text) from public;
grant execute on function public.submit_contact_message(text, text, text, text, text, text, text) to anon, authenticated;

-- --------------------------------------------------------------------------
-- 14. The public bundle: everything published, in one request
-- --------------------------------------------------------------------------
create or replace function public.site_bundle()
returns jsonb language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'v', 1,
    'version', md5(concat_ws('|',
        (select max(updated_at) from public.profile), (select max(updated_at) from public.pages),
        (select max(updated_at) from public.page_sections), (select max(updated_at) from public.site_settings where is_public),
        (select max(updated_at) from public.projects), (select count(*) from public.projects),
        (select max(updated_at) from public.articles), (select count(*) from public.page_sections))),
    'profile', (select to_jsonb(p) - 'id' from public.profile p where p.id = 1),
    'settings', coalesce((select jsonb_object_agg(setting_key, setting_value) from public.site_settings where is_public), '{}'::jsonb),
    'pages', coalesce((select jsonb_object_agg(pg.page_key, jsonb_build_object(
        'title', pg.title, 'status', pg.status, 'seo_title', pg.seo_title, 'seo_description', pg.seo_description,
        'seo_image', pg.seo_image, 'updated_at', pg.updated_at,
        'sections', coalesce((select jsonb_agg(jsonb_build_object('key', s.section_key, 'content', s.content, 'settings', s.settings,
                        'order', s.display_order, 'visible', s.is_visible) order by s.display_order)
                      from public.page_sections s where s.page_id = pg.id), '[]'::jsonb)))
      from public.pages pg), '{}'::jsonb),
    'projects', coalesce((select jsonb_agg(to_jsonb(x) order by x.display_order, x.created_at) from (
        select id, title, slug, legal_name, wordmark, wordmark_light, logo, cover_image, cover_alt, headline, description,
               full_description, content, category, role, previous_role, relationship, contribution, start_date, end_date,
               project_status, website, website_label, plate, featured, display_order, published_at, created_at, updated_at
          from public.projects where status = 'published' and coalesce(published_at, now()) <= now()) x), '[]'::jsonb),
    'latest_articles', coalesce((select jsonb_agg(to_jsonb(y)) from (
        select a.id, a.slug, a.title, a.subtitle, a.excerpt, a.cover_image, a.cover_alt, a.published_at, a.reading_time,
               a.featured, c.name as category, char_length(a.content) as length
          from public.articles a left join public.categories c on c.id = a.category_id
         where a.status = 'published' and a.published_at <= now()
         order by a.published_at desc limit 6) y), '[]'::jsonb)
  );
$$;
grant execute on function public.site_bundle() to anon, authenticated;

-- --------------------------------------------------------------------------
-- 15. Dashboard numbers (real counts only)
-- --------------------------------------------------------------------------
create or replace function public.dashboard_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_owner();
  return jsonb_build_object(
    'articles_published', (select count(*) from public.articles where status = 'published' and published_at <= now()),
    'articles_scheduled', (select count(*) from public.articles where status = 'published' and published_at > now()),
    'articles_draft', (select count(*) from public.articles where status = 'draft'),
    'notes_published', (select count(*) from public.notes where status = 'published' and published_at <= now()),
    'notes_draft', (select count(*) from public.notes where status = 'draft'),
    'projects_active', (select count(*) from public.projects where status = 'published'),
    'projects_draft', (select count(*) from public.projects where status = 'draft'),
    'messages_total', (select count(*) from public.contact_messages),
    'messages_unread', (select count(*) from public.contact_messages where status = 'new'),
    'comments_reported', (select count(*) from public.comments where status = 'reported'),
    'comments_hidden', (select count(*) from public.comments where status = 'hidden'),
    'drafts_pending', (select count(*) from public.drafts),
    'media_files', (select count(*) from public.media)
  );
end $$;
revoke all on function public.dashboard_stats() from public, anon;
grant execute on function public.dashboard_stats() to authenticated;

-- --------------------------------------------------------------------------
-- 16. Manual backup export (complements Supabase backups; see BACKUP.md)
-- --------------------------------------------------------------------------
create or replace function public.export_backup()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_owner();
  return jsonb_build_object(
    'exported_at', now(), 'format', 'bishal-cms-backup-1',
    'profile', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.profile t),
    'pages', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.pages t),
    'page_sections', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.page_sections t),
    'drafts', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.drafts t),
    'projects', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.projects t),
    'articles', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.articles t),
    'notes', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.notes t),
    'categories', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.categories t),
    'media_collections', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.media_collections t),
    'media', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.media t),
    'site_settings', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.site_settings t),
    'contact_messages', (select coalesce(jsonb_agg(to_jsonb(t) - 'ip_hash'), '[]') from public.contact_messages t)
  );
end $$;
revoke all on function public.export_backup() from public, anon;
grant execute on function public.export_backup() to authenticated;

-- --------------------------------------------------------------------------
-- 17. Table privileges (row-level security above decides the rows)
-- --------------------------------------------------------------------------
grant select on public.profile, public.pages, public.page_sections, public.projects, public.site_settings to anon, authenticated;
grant update on public.profile to authenticated;
grant insert, update, delete on public.pages, public.page_sections, public.projects, public.site_settings to authenticated;
grant select, insert, update, delete on public.drafts, public.media, public.media_collections to authenticated;
grant select, update, delete on public.contact_messages to authenticated;
grant select on public.activity_log, public.content_versions to authenticated;
revoke insert, update, delete on public.activity_log, public.content_versions from anon, authenticated;
revoke all on public.drafts, public.media, public.media_collections, public.contact_messages, public.activity_log, public.content_versions from anon;

-- Done. Reload /admin/ — the new modules appear automatically.
