-- VYORA Phase 4: Idempotent Demo Catalog Seed
-- Safe to run multiple times; uses ON CONFLICT DO NOTHING on unique slugs.

insert into public.genres (name, slug, description)
values
  ('Romance', 'romance', 'Intimate stories of connection, longing, and second chances.'),
  ('Comedy', 'comedy', 'Sharp, bite-sized comedies and slice-of-life chaos.'),
  ('Horror', 'horror', 'Atmospheric dread and late-night chills.'),
  ('Thriller', 'thriller', 'High-stakes tension in every minute.'),
  ('Action', 'action', 'Kinetic, fast-paced short-form action.'),
  ('Fantasy', 'fantasy', 'Mythic worlds and quiet magic.'),
  ('Mystery', 'mystery', 'Puzzles, secrets, and twists waiting to unfold.'),
  ('Slice of Life', 'slice-of-life', 'Everyday moments rendered cinematic.')
on conflict (slug) do nothing;

insert into public.dramas (title, slug, description, release_year, rating, status, featured, trending, published_at)
values
  ('Paper Moon Promise', 'paper-moon-promise', 'Two strangers keep a vow written on a lantern.', 2026, 4.7, 'ongoing', true, true, now()),
  ('The Ninth Floor', 'the-ninth-floor', 'A lift stops at a floor that does not exist.', 2026, 4.5, 'completed', false, true, now()),
  ('Borrowed Summer', 'borrowed-summer', 'A chef fakes a marriage to save a diner.', 2026, 4.6, 'ongoing', true, true, now()),
  ('Glass Harbor', 'glass-harbor', 'A diver finds her own name on a wreck.', 2026, 4.8, 'completed', false, true, now()),
  ('Crown of Embers', 'crown-of-embers', 'A baker inherits a kingdom of fire spirits.', 2026, 4.4, 'ongoing', false, false, now()),
  ('Last Signal', 'last-signal', 'A night courier receives tomorrow''s messages.', 2026, 4.6, 'completed', true, false, now())
on conflict (slug) do nothing;

insert into public.films (title, slug, description, release_year, duration_seconds, rating, status, featured, trending, published_at)
values
  ('Blue Hour', 'blue-hour', 'A photographer chases one final frame.', 2026, 540, 4.8, 'published', true, true, now()),
  ('Knock Twice', 'knock-twice', 'The door answers back.', 2026, 600, 4.5, 'published', false, true, now()),
  ('Extra Sambal', 'extra-sambal', 'A food stall duel gets personal.', 2026, 660, 4.7, 'published', false, false, now()),
  ('Orbit of Us', 'orbit-of-us', 'Old friends meet under a meteor shower.', 2026, 720, 4.6, 'published', true, true, now()),
  ('The Umbrella Thief', 'the-umbrella-thief', 'A clerk tracks a very polite criminal.', 2026, 780, 4.4, 'published', false, false, now()),
  ('Seven Minutes North', 'seven-minutes-north', 'A driver races a closing bridge.', 2026, 420, 4.9, 'published', false, true, now())
on conflict (slug) do nothing;

-- Seed Season 1 and 2 starter episodes for each seeded drama
insert into public.seasons (drama_id, season_number, title, description)
select d.id, 1, 'Season 1', 'Opening chapter of ' || d.title
from public.dramas d
where d.slug in ('paper-moon-promise', 'the-ninth-floor', 'borrowed-summer', 'glass-harbor', 'crown-of-embers', 'last-signal')
on conflict (drama_id, season_number) do nothing;

insert into public.episodes (drama_id, season_id, episode_number, title, description, duration_seconds, is_published, published_at)
select s.drama_id, s.id, 1, 'Episode 1', 'The story begins.', 240, true, now()
from public.seasons s
where s.season_number = 1
on conflict (season_id, episode_number) do nothing;

insert into public.episodes (drama_id, season_id, episode_number, title, description, duration_seconds, is_published, published_at)
select s.drama_id, s.id, 2, 'Episode 2', 'A new clue emerges.', 270, true, now()
from public.seasons s
where s.season_number = 1
on conflict (season_id, episode_number) do nothing;

-- Seed genre links
insert into public.drama_genres (drama_id, genre_id)
select d.id, g.id from public.dramas d join public.genres g on (
  (d.slug = 'paper-moon-promise' and g.slug = 'romance') or
  (d.slug = 'the-ninth-floor' and g.slug = 'horror') or
  (d.slug = 'borrowed-summer' and g.slug = 'romance') or
  (d.slug = 'glass-harbor' and g.slug = 'mystery') or
  (d.slug = 'crown-of-embers' and g.slug = 'fantasy') or
  (d.slug = 'last-signal' and g.slug = 'thriller')
)
on conflict do nothing;

insert into public.film_genres (film_id, genre_id)
select f.id, g.id from public.films f join public.genres g on (
  (f.slug = 'blue-hour' and g.slug = 'slice-of-life') or
  (f.slug = 'knock-twice' and g.slug = 'horror') or
  (f.slug = 'extra-sambal' and g.slug = 'comedy') or
  (f.slug = 'orbit-of-us' and g.slug = 'romance') or
  (f.slug = 'the-umbrella-thief' and g.slug = 'mystery') or
  (f.slug = 'seven-minutes-north' and g.slug = 'action')
)
on conflict do nothing;
