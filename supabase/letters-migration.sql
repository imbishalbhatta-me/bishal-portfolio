-- ==========================================================================
-- Letters: Bishal answers a message in the admin, the sender reads the answer
-- on the website  (run once, rerunnable)
--
-- Run AFTER schema.sql, cms-migration.sql and people-migration.sql, in the
-- Supabase SQL editor. Additive only: nothing is deleted or changed.
--
-- How a visitor is recognised: their browser keeps a long random key. Only a
-- one-way hash of it is stored here, so the key cannot be read back from the
-- database. Without the key nobody can ask for a letter. No email is sent.
-- ==========================================================================

alter table public.contact_messages add column if not exists visitor_key text;
alter table public.contact_messages add column if not exists answers_letter uuid;
create index if not exists contact_messages_visitor_idx on public.contact_messages (visitor_key) where visitor_key is not null;

create table if not exists public.message_replies (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.contact_messages (id) on delete cascade,
  to_name text not null check (char_length(to_name) between 1 and 40),
  body text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now(),
  opened_at timestamptz
);
create index if not exists message_replies_message_idx on public.message_replies (message_id, created_at);
alter table public.message_replies enable row level security;

-- Only the owner sees the table itself. A letter can be taken back until it is opened.
drop policy if exists "owner reads letters" on public.message_replies;
create policy "owner reads letters" on public.message_replies for select using (public.is_owner());
drop policy if exists "owner takes back unopened letters" on public.message_replies;
create policy "owner takes back unopened letters" on public.message_replies for delete using (public.is_owner() and opened_at is null);
revoke all on public.message_replies from anon, authenticated;
grant select, delete on public.message_replies to authenticated;

create or replace function public.letter_key(p_key text) returns text
language plpgsql immutable set search_path = public as $$
begin
  if coalesce(p_key, '') !~ '^[0-9a-f]{64}$' then raise exception 'This letter box could not be opened.' using errcode = 'P0001'; end if;
  return encode(sha256(convert_to('bb-letters:' || p_key, 'UTF8')), 'hex');
end $$;
revoke all on function public.letter_key(text) from public, anon, authenticated;

-- A visitor writes: the same checks as before, plus the key of their browser
create or replace function public.send_letter(
  p_key text, p_name text, p_email text, p_subject text, p_message text,
  p_category text default null, p_page text default null, p_hp text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare k text := public.letter_key(p_key); new_id uuid;
begin
  new_id := public.submit_contact_message(p_name, p_email, p_subject, p_message, p_category, p_page, p_hp);
  if new_id is null then return false; end if;
  update public.contact_messages set visitor_key = k where id = new_id;
  return true;
end $$;

-- The unopened letters for one browser, oldest first
create or replace function public.my_letters(p_key text)
returns table (id uuid, to_name text, body text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.to_name, r.body, r.created_at
    from public.message_replies r join public.contact_messages m on m.id = r.message_id
   where m.visitor_key = public.letter_key(p_key) and r.opened_at is null
   order by r.created_at limit 10;
$$;

create or replace function public.open_letter(p_key text, p_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.message_replies r set opened_at = now()
    from public.contact_messages m
   where r.id = p_id and r.opened_at is null and m.id = r.message_id and m.visitor_key = public.letter_key(p_key);
$$;

-- The visitor writes back: it arrives in Messages like any other message
create or replace function public.answer_letter(p_key text, p_id uuid, p_message text)
returns void language plpgsql security definer set search_path = public as $$
declare k text := public.letter_key(p_key); m public.contact_messages;
begin
  p_message := btrim(coalesce(p_message, ''));
  if char_length(p_message) not between 1 and 5000 then raise exception 'Please write between 1 and 5,000 characters.' using errcode = 'P0001'; end if;
  select c.* into m from public.contact_messages c join public.message_replies r on r.message_id = c.id where r.id = p_id and c.visitor_key = k;
  if m.id is null then raise exception 'This letter is no longer here.' using errcode = 'P0001'; end if;
  -- sent twice by accident (slow connection, second press): one is enough
  if exists (select 1 from public.contact_messages where answers_letter = p_id and message = p_message) then return; end if;
  if (select count(*) from public.contact_messages where visitor_key = k and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.contact_messages where created_at > now() - interval '1 day') >= 300 then
    raise exception 'Too many letters in a short time. Please try again later.' using errcode = 'P0001';
  end if;
  insert into public.contact_messages (sender_name, sender_email, subject, category, message, page, ip_hash, visitor_key, answers_letter)
  values (m.sender_name, m.sender_email,
          left('Re: ' || regexp_replace(coalesce(m.subject, m.category, 'Your letter'), '^(Re: )+', ''), 200),
          m.category, p_message, 'Answer to your letter', m.ip_hash, k, p_id);
end $$;

-- Bishal writes back (owner only)
create or replace function public.write_reply(p_message uuid, p_name text, p_body text)
returns uuid language plpgsql security definer set search_path = public as $$
declare new_id uuid; k text;
begin
  perform public.require_owner();
  select visitor_key into k from public.contact_messages where id = p_message;
  if k is null then raise exception 'The website cannot recognise this sender, so a letter would never reach them.' using errcode = 'P0001'; end if;
  insert into public.message_replies (message_id, to_name, body) values (p_message, btrim(p_name), btrim(p_body)) returning id into new_id;
  update public.contact_messages set status = 'replied', replied_at = now() where id = p_message;
  return new_id;
end $$;

revoke all on function public.send_letter(text, text, text, text, text, text, text, text), public.my_letters(text),
  public.open_letter(text, uuid), public.answer_letter(text, uuid, text), public.write_reply(uuid, text, text) from public, anon;
grant execute on function public.send_letter(text, text, text, text, text, text, text, text), public.my_letters(text),
  public.open_letter(text, uuid), public.answer_letter(text, uuid, text) to anon, authenticated;
grant execute on function public.write_reply(uuid, text, text) to authenticated;

-- --------------------------------------------------------------------------
-- Manual backup export: same as people-migration.sql plus the letters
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
    'contact_messages', (select coalesce(jsonb_agg(to_jsonb(t) - 'ip_hash'), '[]') from public.contact_messages t),
    'message_replies', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.message_replies t)
  );
end $$;
revoke all on function public.export_backup() from public, anon;
grant execute on function public.export_backup() to authenticated;

notify pgrst, 'reload schema';
select 'Letters are ready' as result;
