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

-- ---------- Title for notes, two article topics, and the first writing ----------
alter table public.notes add column if not exists title text;
insert into public.categories (kind, name, position) values
  ('article', 'Education & Learning', 8), ('article', 'Innovation & Technology', 9)
on conflict (kind, name) do nothing;

insert into public.articles (slug, title, excerpt, category_id, reading_time, status, published_at, featured, featured_primary, cover_image, cover_alt, content)
select v.slug, v.title, v.excerpt, c.id, 3, 'published', now() - v.n * interval '1 minute', v.n = 1, v.n = 1,
       'https://bishalbhatta.name.np/assets/img/writing/' || v.img || '.webp', v.alt, btrim(v.body, E'\n')
from (values
(1, 'where-you-start-shouldnt-decide-how-far-you-can-go', $t$Where You Start Shouldn’t Decide How Far You Can Go$t$, 'Personal Reflections', 'where-you-start',
 'A young person seen from behind, looking over a town towards snowy mountains at sunset', $t$I come from a small village in Sudurpashchim, Nepal.$t$, $t$
I come from a small village in Sudurpashchim, Nepal.

Growing up, I became aware of something that I didn’t fully understand at the time: opportunities are not distributed equally.

Talent exists everywhere. Curiosity exists everywhere. Young people with ideas and ambitions exist in places that rarely get talked about.

But access to opportunities, exposure, guidance, and the right environment can look very different depending on where you grow up.

Over time, I’ve started to notice how much our surroundings influence what we believe is possible.

Sometimes, a student doesn’t lack ambition. They simply haven’t seen enough possibilities to imagine something beyond what they already know.

This is one of the reasons I became interested in education, innovation, and working with young people.

I’ve been fortunate to experience different things through education initiatives, robotics, entrepreneurship, and building projects with others. Each experience has shown me how much potential can emerge when people get the right environment and encouragement.

I don’t think where we come from should become an excuse, nor should it become a limitation that defines our future.

There is still a long way to go. And I am also figuring things out along the way.

But one thing I keep coming back to is this:

**A person’s starting point tells a part of their story. It shouldn’t write the entire thing.**
$t$),
(2, 'are-students-really-not-interested-in-learning', $t$Are Students Really Not Interested in Learning?$t$, 'Education & Learning', 'learning',
 'A student seen from behind in a classroom, facing a chalkboard that asks: Are students really not interested in learning?', $t$What if the problem isn’t always the student?$t$, $t$
After spending around three years working in the education space, I’ve found myself returning to one question:

Are students really not interested in learning?

We often hear that students don’t study enough, don’t take academics seriously, or aren’t motivated anymore.

But I sometimes wonder whether we are asking the right question.

What if the problem isn’t always the student?

Think about it. We expect students to spend years learning concepts, remembering information, preparing for examinations, and eventually applying that knowledge in the real world.

But how often do they actually get to experience what they are learning?

How often does a classroom make them curious enough to explore something beyond the textbook?

I believe there is a difference between studying because you have to and learning because you genuinely want to understand something.

The first can get you through an examination. The second can stay with you much longer.

Working around education has taught me that making learning accessible is important, but accessibility alone isn’t enough. The experience of learning matters too.

Students need opportunities to ask questions, experiment, make mistakes, build things, and connect ideas with the world around them.

I’m not saying traditional education has no value. It absolutely does. But perhaps we need to think more seriously about how we make it meaningful.

Maybe instead of constantly asking why students aren’t studying, we should also ask ourselves:

**Are we giving them enough reasons to love learning?**

I don’t have a complete answer yet. But I think it’s a question worth discussing.
$t$),
(3, 'sometimes-you-just-have-to-start-building', $t$Sometimes You Just Have to Start Building$t$, 'Innovation & Technology', 'start-building',
 'A young person at a desk putting together a small robotics car, with a laptop open beside it', $t$An idea can feel incredibly clear in your head until you actually try to build it.$t$, $t$
I’ve always been drawn towards ideas.

An interesting problem, a conversation, a new possibility — something about turning an idea into something real has always fascinated me.

But there’s something I’ve gradually learned through working on different projects.

An idea can feel incredibly clear in your head until you actually try to build it.

That’s when the questions begin.

What exactly are we solving? Who needs this? Will it work? What are we missing? Is our original approach even right?

I’ve experienced this through robotics, practical STEM initiatives, education projects, and entrepreneurship.

One thing I particularly enjoyed about working with robotics was that learning didn’t stop at understanding how something worked. You had to put the components together, test your thinking, and see what happened.

The same mindset has influenced how I approach other projects.

I’ve started believing that not every idea needs a perfect plan before you begin. Sometimes, you need a small version of the idea that allows you to learn something real.

That doesn’t mean starting without thinking. It means accepting that some of the most important answers only come when you move from planning to execution.

I’ve also learned that building something isn’t always about getting it right the first time.

Sometimes, the most valuable outcome is understanding why your first attempt wasn’t right.

I still have plenty to learn about building businesses, products, and meaningful initiatives.

But if there’s one principle I keep coming back to, it’s this:

**Don’t spend all your time imagining what something could become. Give yourself the opportunity to find out.**
$t$)
) as v(n, slug, title, cat, img, alt, excerpt, body)
join public.categories c on c.kind = 'article' and c.name = v.cat
on conflict (slug) do nothing;

insert into public.notes (slug, title, status, published_at, content)
select v.slug, v.title, 'published', now() - (v.n + 3) * interval '1 minute', btrim(v.body, E'\n')
from (values
(1, 'the-advantage-of-starting-early', $t$The advantage of starting early$t$, $t$
I don’t think you need to have everything figured out in your twenties. But I do think there’s an advantage in trying things early, meeting people, making mistakes, and discovering what you actually enjoy doing.

Clarity sometimes comes after experience, not before it.
$t$),
(2, 'not-everything-needs-to-become-a-business', $t$Not everything needs to become a business$t$, $t$
I’ve started noticing how quickly we try to turn every interesting idea into a business opportunity.

Sometimes, it’s okay to explore something simply because it’s interesting. Not every curiosity needs a revenue model.
$t$),
(3, 'learning-is-more-than-collecting-certificates', $t$Learning is more than collecting certificates$t$, $t$
A certificate can show that you completed something. But can you explain it? Can you apply it? Can you build something with it?

I think that’s where learning starts becoming meaningful.
$t$),
(4, 'exposure-changes-perspective', $t$Exposure changes perspective$t$, $t$
Sometimes, all it takes is seeing someone do something you never thought was possible.

You suddenly begin asking different questions about your own possibilities.

I think exposure is one of the most underrated parts of education.
$t$),
(5, 'i-enjoy-asking-why', $t$I enjoy asking why$t$, $t$
I’ve noticed that I’m rarely satisfied with just knowing what something is.

I want to understand why it exists, how it works, what problem it solves, and whether there’s a better way to do it.

That curiosity has taken me into some interesting directions.
$t$),
(6, 'building-with-people-teaches-you-differently', $t$Building with people teaches you differently$t$, $t$
Working with people is an education of its own.

You learn that having a good idea isn’t enough. You need communication, patience, trust, and sometimes the ability to accept that someone else’s approach might be better than yours.
$t$),
(7, 'the-internet-has-changed-access-not-everything', $t$The internet has changed access, not everything$t$, $t$
We have more information available today than ever before.

But having access to information and knowing what to do with it are two different things.

The real challenge is learning how to think, question, filter, and apply what we find.
$t$),
(8, 'i-dont-want-to-rush-the-process', $t$I don’t want to rush the process$t$, $t$
There’s always something new to start, another idea to explore, another milestone to achieve.

But I’m learning that building something meaningful requires patience.

I’d rather understand what I’m doing than constantly look like I’m moving forward.
$t$),
(9, 'good-questions-are-underrated', $t$Good questions are underrated$t$, $t$
Sometimes, a good question can change the direction of an entire conversation.

I’ve found that asking better questions often teaches me more than trying to have all the answers.
$t$),
(10, 'still-figuring-things-out', $t$Still figuring things out$t$, $t$
I have ideas I believe in, projects I’m excited about, and plenty of things I don’t understand yet.

I’m not writing because I’ve figured everything out.

I’m writing because I’m learning, observing, questioning, and trying to make sense of things along the way.

And perhaps that’s reason enough to keep writing.
$t$)
) as v(n, slug, title, body)
on conflict (slug) do nothing;

-- The homepage shows the latest published articles from now on
update public.page_sections s set settings = coalesce(s.settings, '{}'::jsonb) || '{"source": "latest"}'::jsonb
from public.pages p where p.id = s.page_id and p.page_key = 'home' and s.section_key = 'writing';

notify pgrst, 'reload schema';
select (select count(*) from public.articles where status = 'published') as articles, (select count(*) from public.notes where status = 'published') as notes;
