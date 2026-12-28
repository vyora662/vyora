-- VYORA Phase 4: Core PostgreSQL Schema
-- Safe to run on a fresh Supabase PostgreSQL database.

create extension if not exists "pgcrypto";

-- Shared updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  username text unique,
  avatar_url text,
  bio text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 2. User Roles (never self-assigned to admin)
create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create index if not exists idx_user_roles_user_id on public.user_roles(user_id);

-- Automatic profile & default 'user' role creation on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_name text;
begin
  base_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    split_part(coalesce(new.email, 'viewer'), '@', 1)
  );

  insert into public.profiles (id, display_name)
  values (new.id, base_name)
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'user')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Genres
create table if not exists public.genres (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  thumbnail_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_genres_slug on public.genres(slug);

-- 4. Dramas
create table if not exists public.dramas (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  poster_url text,
  backdrop_url text,
  release_year integer not null check (release_year between 1900 and 2100),
  rating numeric(3,2) not null default 4.50 check (rating >= 0 and rating <= 5),
  status text not null default 'draft' check (status in ('draft', 'ongoing', 'completed', 'archived')),
  featured boolean not null default false,
  trending boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_dramas_slug on public.dramas(slug);
create index if not exists idx_dramas_published on public.dramas(status, published_at) where published_at is not null;
create index if not exists idx_dramas_featured on public.dramas(featured) where featured = true;
create index if not exists idx_dramas_trending on public.dramas(trending) where trending = true;

create trigger trg_dramas_updated_at
  before update on public.dramas
  for each row execute function public.set_updated_at();

-- 5. Seasons
create table if not exists public.seasons (
  id uuid primary key default gen_random_uuid(),
  drama_id uuid not null references public.dramas(id) on delete cascade,
  season_number integer not null check (season_number >= 1),
  title text not null,
  description text not null default '',
  created_at timestamptz not null default now(),
  unique (drama_id, season_number),
  unique (id, drama_id)
);

create index if not exists idx_seasons_drama_id on public.seasons(drama_id);

-- 6. Episodes (composite FK guarantees drama_id matches season's drama_id)
create table if not exists public.episodes (
  id uuid primary key default gen_random_uuid(),
  drama_id uuid not null references public.dramas(id) on delete cascade,
  season_id uuid not null,
  episode_number integer not null check (episode_number >= 1),
  title text not null check (char_length(trim(title)) > 0),
  description text not null default '',
  thumbnail_url text,
  duration_seconds integer not null check (duration_seconds > 0),
  video_provider text not null default 'external',
  video_asset_id text,
  video_url text,
  is_published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint fk_episodes_season_drama foreign key (season_id, drama_id)
    references public.seasons(id, drama_id) on delete cascade,
  unique (season_id, episode_number)
);

create index if not exists idx_episodes_drama_id on public.episodes(drama_id);
create index if not exists idx_episodes_season_id on public.episodes(season_id);
create index if not exists idx_episodes_published on public.episodes(is_published, drama_id) where is_published = true;

create trigger trg_episodes_updated_at
  before update on public.episodes
  for each row execute function public.set_updated_at();

-- 7. Standalone Short Films
create table if not exists public.films (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  poster_url text,
  backdrop_url text,
  release_year integer not null check (release_year between 1900 and 2100),
  duration_seconds integer not null check (duration_seconds > 0),
  rating numeric(3,2) not null default 4.50 check (rating >= 0 and rating <= 5),
  video_provider text not null default 'external',
  video_asset_id text,
  video_url text,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  featured boolean not null default false,
  trending boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_films_slug on public.films(slug);
create index if not exists idx_films_published on public.films(status, published_at) where published_at is not null;
create index if not exists idx_films_featured on public.films(featured) where featured = true;
create index if not exists idx_films_trending on public.films(trending) where trending = true;

create trigger trg_films_updated_at
  before update on public.films
  for each row execute function public.set_updated_at();

-- 8. Drama <-> Genre join
create table if not exists public.drama_genres (
  drama_id uuid not null references public.dramas(id) on delete cascade,
  genre_id uuid not null references public.genres(id) on delete cascade,
  primary key (drama_id, genre_id)
);

create index if not exists idx_drama_genres_genre on public.drama_genres(genre_id);

-- 9. Film <-> Genre join
create table if not exists public.film_genres (
  film_id uuid not null references public.films(id) on delete cascade,
  genre_id uuid not null references public.genres(id) on delete cascade,
  primary key (film_id, genre_id)
);

create index if not exists idx_film_genres_genre on public.film_genres(genre_id);

-- 10. Favorites
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  drama_id uuid references public.dramas(id) on delete cascade,
  film_id uuid references public.films(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint chk_favorites_exactly_one check (
    ((drama_id is not null)::int + (film_id is not null)::int) = 1
  )
);

create unique index if not exists uq_favorites_user_drama
  on public.favorites(user_id, drama_id) where drama_id is not null;
create unique index if not exists uq_favorites_user_film
  on public.favorites(user_id, film_id) where film_id is not null;
create index if not exists idx_favorites_user on public.favorites(user_id, created_at desc);

-- 11. Watch History
create table if not exists public.watch_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  drama_id uuid references public.dramas(id) on delete cascade,
  episode_id uuid references public.episodes(id) on delete cascade,
  film_id uuid references public.films(id) on delete cascade,
  watched_at timestamptz not null default now(),
  constraint chk_watch_history_target check (
    (film_id is not null and drama_id is null and episode_id is null)
    or
    (drama_id is not null and film_id is null)
  )
);

create index if not exists idx_watch_history_user on public.watch_history(user_id, watched_at desc);

-- 12. Watch Progress
create table if not exists public.watch_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  episode_id uuid references public.episodes(id) on delete cascade,
  film_id uuid references public.films(id) on delete cascade,
  position_seconds integer not null default 0 check (position_seconds >= 0),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  constraint chk_watch_progress_exactly_one check (
    ((episode_id is not null)::int + (film_id is not null)::int) = 1
  )
);

create unique index if not exists uq_watch_progress_user_episode
  on public.watch_progress(user_id, episode_id) where episode_id is not null;
create unique index if not exists uq_watch_progress_user_film
  on public.watch_progress(user_id, film_id) where film_id is not null;
create index if not exists idx_watch_progress_user on public.watch_progress(user_id, updated_at desc);

create trigger trg_watch_progress_updated_at
  before update on public.watch_progress
  for each row execute function public.set_updated_at();
