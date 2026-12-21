-- ==========================================================================
-- People Behind the Journey  (run once, safe to re-run)
--
-- Run in the Supabase SQL editor AFTER schema.sql and cms-migration.sql.
-- Additive only: it creates one table (public.people) with its access
-- rules, and teaches the existing helpers about it (activity log, media
-- "where is this used", replace-a-file, backups). Nothing is deleted and
-- no existing content changes. Portraits use the existing "media" bucket.
--
-- Access
--   Visitors (anon) can read published people only. Drafts and hidden
--   people are visible to the site owner only. Only the owner (is_owner(),
--   the same check the rest of the admin uses) can add, edit, publish,
--   hide, reorder or delete.
-- ==========================================================================

create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  relationship text check (char_length(relationship) <= 120),
  description text check (char_length(description) <= 1500),
  portrait_url text check (portrait_url is null or portrait_url ~ '^(https://|assets/)'),
  portrait_card_url text check (portrait_card_url is null or portrait_card_url ~ '^(https://|assets/)'),
  portrait_alt text check (char_length(portrait_alt) <= 300),
  portrait_position text check (portrait_position is null or portrait_position ~ '^[0-9]{1,3}% [0-9]{1,3}%$'),
  linkedin_url text check (linkedin_url is null or (char_length(linkedin_url) <= 300 and linkedin_url ~* '^https://([a-z0-9-]+\.)*linkedin\.com(/[^\s"<>]*)?$')),
  instagram_url text check (instagram_url is null or (char_length(instagram_url) <= 300 and instagram_url ~* '^https://(www\.)?instagram\.com(/[^\s"<>]*)?$')),
  website_url text check (website_url is null or (char_length(website_url) <= 300 and website_url ~* '^https://[a-z0-9-]+(\.[a-z0-9-]+)+(:[0-9]+)?(/[^\s"<>]*)?$')),
  display_order int not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- a published profile always has what the homepage card needs
  constraint people_published_complete check (
    status <> 'published' or (portrait_url is not null and coalesce(btrim(relationship), '') <> '' and coalesce(btrim(description), '') <> '')
  )
);
create index if not exists people_public_idx on public.people (status, display_order, created_at);

alter table public.people enable row level security;
drop policy if exists "published people are public" on public.people;
create policy "published people are public" on public.people for select
  using (status = 'published' or public.is_owner());
drop policy if exists "owner manages people" on public.people;
create policy "owner manages people" on public.people for all
  using (public.is_owner()) with check (public.is_owner());

drop trigger if exists people_touch on public.people;
create trigger people_touch before update on public.people for each row execute function public.touch_updated_at();
-- the owner's changes appear in Settings › Backups & activity, like every other table
drop trigger if exists people_cms_track on public.people;
create trigger people_cms_track after insert or update or delete on public.people for each row execute function public.cms_track();

grant select on public.people to anon, authenticated;
grant insert, update, delete on public.people to authenticated;
revoke insert, update, delete on public.people from anon;

-- --------------------------------------------------------------------------
-- Media Library: "where is this file used" and "replace everywhere" now
-- include portraits. Same as cms-migration.sql plus the people lines.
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
    union all select 'person', pe.id::text, 'People Behind the Journey · ' || pe.full_name from public.people pe where coalesce(pe.portrait_url, '') like pat or coalesce(pe.portrait_card_url, '') like pat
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
  -- a replaced portrait: use the new file for both sizes (the admin makes a fresh card size on the next save)
  update public.people set portrait_url = p_new, portrait_card_url = null where portrait_url = p_old or portrait_card_url = p_old;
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
-- Manual backup export: same as cms-migration.sql plus "people"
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
    'people', (select coalesce(jsonb_agg(to_jsonb(t) order by t.display_order, t.created_at), '[]') from public.people t),
    'site_settings', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.site_settings t),
    'contact_messages', (select coalesce(jsonb_agg(to_jsonb(t) - 'ip_hash'), '[]') from public.contact_messages t)
  );
end $$;
revoke all on function public.export_backup() from public, anon;
grant execute on function public.export_backup() to authenticated;

notify pgrst, 'reload schema';

-- Done. Reload /admin/: "People Behind the Journey" appears in the menu.
