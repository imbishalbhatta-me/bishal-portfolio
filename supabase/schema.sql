-- ==========================================================================
-- Bishal Bhatta — Writing & Notes database (Supabase / Postgres)
-- Run once in the Supabase SQL editor (Project → SQL → New query → Run).
-- Safe to re-run: objects are created if missing and policies are replaced.
--
-- Who can do what (enforced here, on the server, not in the browser):
--   Everyone          read published articles, notes, categories, visible comments, counts
--   Signed-in people  like / unlike notes, comment, reply, edit or delete their own
--                     comments, report a comment
--   Site owner        everything above, plus write articles, notes, categories,
--                     upload images, hide or delete any comment
-- The owner is whoever is listed in public.site_owners (see the last step).
-- ==========================================================================

create extension if not exists citext;

-- ---------- Owner ----------
create table if not exists public.site_owners (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.site_owners enable row level security;
-- no policies: only the SQL editor (service role) can read or change owners

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.site_owners where user_id = auth.uid());
$$;
grant execute on function public.is_owner() to anon, authenticated;

-- ---------- Profiles (public identity only; never the email) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Reader' check (char_length(display_name) between 1 and 60),
  profile_image text check (profile_image is null or profile_image ~ '^https://'),
  authentication_provider text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, profile_image, authentication_provider)
  values (
    new.id,
    left(coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), nullif(new.raw_user_meta_data ->> 'name', ''), 'Reader'), 60),
    case when (new.raw_user_meta_data ->> 'avatar_url') ~ '^https://' then new.raw_user_meta_data ->> 'avatar_url' end,
    new.raw_app_meta_data ->> 'provider'
  )
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

drop policy if exists "profiles are public" on public.profiles;
create policy "profiles are public" on public.profiles for select using (true);
drop policy if exists "people edit their own name" on public.profiles;
create policy "people edit their own name" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- ---------- Categories (editable, one list per kind) ----------
create table if not exists public.categories (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('article', 'note')),
  name text not null check (char_length(name) between 1 and 40),
  position int not null default 0,
  unique (kind, name)
);
alter table public.categories enable row level security;
drop policy if exists "categories are public" on public.categories;
create policy "categories are public" on public.categories for select using (true);
drop policy if exists "owner manages categories" on public.categories;
create policy "owner manages categories" on public.categories for all using (public.is_owner()) with check (public.is_owner());

insert into public.categories (kind, name, position) values
  ('article', 'Education', 1), ('article', 'Entrepreneurship', 2), ('article', 'Innovation', 3),
  ('article', 'Technology', 4), ('article', 'Personal Reflections', 5), ('article', 'Experiences', 6), ('article', 'Other', 7),
  ('note', 'Education', 1), ('note', 'Entrepreneurship', 2), ('note', 'Innovation', 3),
  ('note', 'Technology', 4), ('note', 'Personal Reflections', 5), ('note', 'Other', 6)
on conflict (kind, name) do nothing;

-- ---------- Articles ----------
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  slug citext not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  subtitle text check (char_length(subtitle) <= 300),
  excerpt text check (char_length(excerpt) <= 500),
  content text not null default '' check (char_length(content) <= 200000),
  cover_image text check (cover_image is null or cover_image ~ '^https://'),
  cover_alt text check (char_length(cover_alt) <= 300),
  category_id bigint references public.categories (id) on delete set null,
  tags text[] not null default '{}',
  published_at timestamptz,
  reading_time int check (reading_time is null or reading_time between 1 and 240),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or published_at is not null)
);
create index if not exists articles_published_idx on public.articles (status, published_at desc);
alter table public.articles enable row level security;
drop policy if exists "published articles are public" on public.articles;
create policy "published articles are public" on public.articles for select
  using ((status = 'published' and published_at <= now()) or public.is_owner());
drop policy if exists "owner writes articles" on public.articles;
create policy "owner writes articles" on public.articles for all using (public.is_owner()) with check (public.is_owner());

-- ---------- Notes ----------
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  slug citext not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  content text not null check (char_length(content) between 1 and 5000),
  image_url text check (image_url is null or image_url ~ '^https://'),
  image_alt text check (char_length(image_alt) <= 300),
  category_id bigint references public.categories (id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or published_at is not null)
);
create index if not exists notes_published_idx on public.notes (status, published_at desc);
alter table public.notes enable row level security;
drop policy if exists "published notes are public" on public.notes;
create policy "published notes are public" on public.notes for select
  using ((status = 'published' and published_at <= now()) or public.is_owner());
drop policy if exists "owner writes notes" on public.notes;
create policy "owner writes notes" on public.notes for all using (public.is_owner()) with check (public.is_owner());

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists articles_touch on public.articles;
create trigger articles_touch before update on public.articles for each row execute function public.touch_updated_at();
drop trigger if exists notes_touch on public.notes;
create trigger notes_touch before update on public.notes for each row execute function public.touch_updated_at();

create or replace function public.note_is_public(n uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.notes where id = n and status = 'published' and published_at <= now());
$$;
grant execute on function public.note_is_public(uuid) to anon, authenticated;

-- ---------- Likes (one per person per note) ----------
create table if not exists public.likes (
  id bigint generated always as identity primary key,
  note_id uuid not null references public.notes (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (note_id, user_id)
);
create index if not exists likes_note_idx on public.likes (note_id);
alter table public.likes enable row level security;
drop policy if exists "likes are public" on public.likes;
create policy "likes are public" on public.likes for select using (true);
drop policy if exists "people like as themselves" on public.likes;
create policy "people like as themselves" on public.likes for insert to authenticated
  with check (user_id = auth.uid() and public.note_is_public(note_id));
drop policy if exists "people remove their own like" on public.likes;
create policy "people remove their own like" on public.likes for delete to authenticated using (user_id = auth.uid());

create or replace function public.limit_likes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.likes where user_id = new.user_id and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'Too many likes in a short time. Please wait a moment.' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists likes_rate_limit on public.likes;
create trigger likes_rate_limit before insert on public.likes for each row execute function public.limit_likes();

-- ---------- Comments ----------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  parent_comment_id uuid references public.comments (id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 1000),
  status text not null default 'visible' check (status in ('visible', 'hidden', 'reported')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists comments_note_idx on public.comments (note_id, created_at);
alter table public.comments enable row level security;

drop policy if exists "visible comments are public" on public.comments;
create policy "visible comments are public" on public.comments for select
  using (status in ('visible', 'reported') or user_id = auth.uid() or public.is_owner());
drop policy if exists "people comment as themselves" on public.comments;
create policy "people comment as themselves" on public.comments for insert to authenticated
  with check (user_id = auth.uid() and status = 'visible' and public.note_is_public(note_id));
drop policy if exists "people edit their own comments" on public.comments;
create policy "people edit their own comments" on public.comments for update to authenticated
  using (user_id = auth.uid() or public.is_owner()) with check (user_id = auth.uid() or public.is_owner());
drop policy if exists "people delete their own comments" on public.comments;
create policy "people delete their own comments" on public.comments for delete to authenticated
  using (user_id = auth.uid() or public.is_owner());

-- Rate limits, duplicates, reply rules, and who may change which columns
create or replace function public.guard_comment() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner boolean := public.is_owner();
begin
  new.content := btrim(new.content);
  if tg_op = 'INSERT' then
    if (select count(*) from public.comments where user_id = new.user_id and created_at > now() - interval '1 minute') >= 3
       or (select count(*) from public.comments where user_id = new.user_id and created_at > now() - interval '1 day') >= 50 then
      raise exception 'You are commenting very quickly. Please wait a little and try again.' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.comments where user_id = new.user_id and note_id = new.note_id
               and content = new.content and created_at > now() - interval '10 minutes') then
      raise exception 'That comment was already posted.' using errcode = 'P0001';
    end if;
    if new.parent_comment_id is not null and not exists (
      select 1 from public.comments where id = new.parent_comment_id and note_id = new.note_id and parent_comment_id is null) then
      raise exception 'Replies can only be added to a top-level comment on the same note.' using errcode = 'P0001';
    end if;
  else
    if new.note_id <> old.note_id or new.user_id <> old.user_id
       or new.parent_comment_id is distinct from old.parent_comment_id or new.created_at <> old.created_at then
      raise exception 'This change is not allowed.' using errcode = '42501';
    end if;
    if not owner then
      -- authors may edit text only; status changes go through report_comment() or the owner
      if new.status <> old.status and not (coalesce(current_setting('app.reporting', true), '') = 'on'
                                         and old.status = 'visible' and new.status = 'reported' and new.content = old.content) then raise exception 'This change is not allowed.' using errcode = '42501'; end if;
    elsif old.user_id <> auth.uid() and new.content <> old.content then
      raise exception 'The owner can hide or delete comments, not rewrite them.' using errcode = '42501';
    end if;
    if new.content <> old.content then new.updated_at := now(); end if;
  end if;
  return new;
end $$;
drop trigger if exists comments_guard on public.comments;
create trigger comments_guard before insert or update on public.comments for each row execute function public.guard_comment();

-- ---------- Reports ----------
create table if not exists public.comment_reports (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);
alter table public.comment_reports enable row level security;
drop policy if exists "owner reads reports" on public.comment_reports;
create policy "owner reads reports" on public.comment_reports for select using (public.is_owner());

create or replace function public.report_comment(target uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in to report a comment.' using errcode = '42501'; end if;
  if (select count(*) from public.comment_reports where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Too many reports in a short time.' using errcode = 'P0001';
  end if;
  insert into public.comment_reports (comment_id, user_id) values (target, auth.uid()) on conflict do nothing;
  perform set_config('app.reporting', 'on', true);
  update public.comments set status = 'reported' where id = target and status = 'visible';
  perform set_config('app.reporting', '', true);
end $$;
revoke all on function public.report_comment(uuid) from public, anon;
grant execute on function public.report_comment(uuid) to authenticated;

-- ---------- Engagement counts (real queries, no stored counters) ----------
create or replace view public.note_stats with (security_invoker = true) as
  select n.id as note_id,
         (select count(*) from public.likes l where l.note_id = n.id)::int as likes,
         (select count(*) from public.comments c where c.note_id = n.id and c.status in ('visible', 'reported'))::int as comments
  from public.notes n;
grant select on public.note_stats to anon, authenticated;

-- Comments with the commenter's public name and picture only
create or replace view public.comment_feed with (security_invoker = true) as
  select c.id, c.note_id, c.parent_comment_id, c.content, c.status, c.created_at, c.updated_at, c.user_id,
         p.display_name, p.profile_image
  from public.comments c left join public.profiles p on p.id = c.user_id;
grant select on public.comment_feed to anon, authenticated;

-- ---------- Table privileges (RLS above decides the rows) ----------
grant select on public.articles, public.notes, public.categories, public.profiles, public.likes, public.comments to anon, authenticated;
grant insert, update, delete on public.articles, public.notes, public.categories to authenticated;
grant insert, delete on public.likes to authenticated;
grant insert, update, delete on public.comments to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select on public.comment_reports to authenticated;

-- ---------- Image storage: public to read, owner-only to write ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media is public" on storage.objects;
create policy "media is public" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "owner uploads media" on storage.objects;
create policy "owner uploads media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_owner());
drop policy if exists "owner changes media" on storage.objects;
create policy "owner changes media" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_owner());
drop policy if exists "owner deletes media" on storage.objects;
create policy "owner deletes media" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_owner());

-- ==========================================================================
-- LAST STEP — make Bishal the owner (run after he has signed in once on the site):
--   insert into public.site_owners (user_id)
--   select id from auth.users where email = 'imbishalbhatta@gmail.com';
-- ==========================================================================
