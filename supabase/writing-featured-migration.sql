-- ==========================================================================
-- Writing: featured articles & notes, note attribution  (run once, rerunnable)
--
-- Run AFTER schema.sql and cms-migration.sql, in the Supabase SQL editor.
-- Additive only: it adds columns, a small trigger and an index, and
-- refreshes site_bundle() so the homepage knows the featured order.
-- Nothing is deleted and existing articles/notes keep their content.
-- ==========================================================================

-- Articles: featured already exists; add primary + order
alter table public.articles add column if not exists featured_primary boolean not null default false;
alter table public.articles add column if not exists featured_order int not null default 0;

-- Notes: featuring + author / source attribution
alter table public.notes add column if not exists featured boolean not null default false;
alter table public.notes add column if not exists featured_primary boolean not null default false;
alter table public.notes add column if not exists featured_order int not null default 0;
alter table public.notes add column if not exists author_name text;
alter table public.notes add column if not exists author_image text;
alter table public.notes add column if not exists source text;
alter table public.notes add column if not exists source_url text;

do $$ begin
  alter table public.notes add constraint notes_author_name_len check (char_length(author_name) <= 120);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.notes add constraint notes_source_len check (char_length(source) <= 200);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.notes add constraint notes_author_image_src check (author_image is null or author_image ~ '^(https://|assets/)');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.notes add constraint notes_source_url_https check (source_url is null or source_url ~ '^https://');
exception when duplicate_object then null; end $$;

create index if not exists articles_featured_idx on public.articles (featured, featured_primary desc, featured_order) where featured;
create index if not exists notes_featured_idx on public.notes (featured, featured_primary desc, featured_order) where featured;

-- Un-featuring clears primary; otherwise primary implies featured.
create or replace function public.featured_normalise() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and old.featured and not new.featured then
    new.featured_primary := false;
  elsif new.featured_primary then
    new.featured := true;
  end if;
  return new;
end $$;

-- Only one primary per table: a new primary replaces the previous one.
create or replace function public.featured_keep_one_primary() returns trigger
language plpgsql security invoker set search_path = public as $$
begin
  execute format('update public.%I set featured_primary = false where featured_primary and id <> $1', tg_table_name) using new.id;
  return null;
end $$;

drop trigger if exists articles_featured_normalise on public.articles;
create trigger articles_featured_normalise before insert or update on public.articles
  for each row execute function public.featured_normalise();
drop trigger if exists articles_featured_one_primary on public.articles;
create trigger articles_featured_one_primary after insert or update of featured_primary on public.articles
  for each row when (new.featured_primary) execute function public.featured_keep_one_primary();

drop trigger if exists notes_featured_normalise on public.notes;
create trigger notes_featured_normalise before insert or update on public.notes
  for each row execute function public.featured_normalise();
drop trigger if exists notes_featured_one_primary on public.notes;
create trigger notes_featured_one_primary after insert or update of featured_primary on public.notes
  for each row when (new.featured_primary) execute function public.featured_keep_one_primary();

-- site_bundle(): same as cms-migration.sql, plus featured order/primary on
-- latest_articles so the homepage can lead with the chosen article.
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
               a.featured, a.featured_primary, a.featured_order, c.name as category, char_length(a.content) as length
          from public.articles a left join public.categories c on c.id = a.category_id
         where a.status = 'published' and a.published_at <= now()
         order by a.published_at desc limit 6) y), '[]'::jsonb)
  );
$$;
grant execute on function public.site_bundle() to anon, authenticated;

notify pgrst, 'reload schema';
