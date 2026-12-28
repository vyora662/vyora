-- VYORA Phase 4: Row Level Security (RLS)
-- Uses a SECURITY DEFINER helper to avoid recursive RLS lookups on user_roles.

create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = uid
      and role = 'admin'
  );
$$;

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.genres enable row level security;
alter table public.dramas enable row level security;
alter table public.seasons enable row level security;
alter table public.episodes enable row level security;
alter table public.films enable row level security;
alter table public.drama_genres enable row level security;
alter table public.film_genres enable row level security;
alter table public.favorites enable row level security;
alter table public.watch_history enable row level security;
alter table public.watch_progress enable row level security;

-- PROFILES
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- USER ROLES (read own roles only; only admins can manage roles)
create policy "Users can view own roles"
  on public.user_roles for select
  using (auth.uid() = user_id or public.is_admin(auth.uid()));

create policy "Admins can manage user roles"
  on public.user_roles for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- GENRES
create policy "Public can read genres"
  on public.genres for select
  using (true);

create policy "Admins can manage genres"
  on public.genres for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- DRAMAS
create policy "Public can read published dramas"
  on public.dramas for select
  using (
    (status in ('ongoing', 'completed') and published_at is not null)
    or public.is_admin(auth.uid())
  );

create policy "Admins can manage dramas"
  on public.dramas for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- SEASONS
create policy "Public can read seasons of published dramas"
  on public.seasons for select
  using (
    exists (
      select 1 from public.dramas d
      where d.id = drama_id
        and d.status in ('ongoing', 'completed')
        and d.published_at is not null
    )
    or public.is_admin(auth.uid())
  );

create policy "Admins can manage seasons"
  on public.seasons for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- EPISODES
create policy "Public can read published episodes of published dramas"
  on public.episodes for select
  using (
    (
      is_published = true
      and exists (
        select 1 from public.dramas d
        where d.id = drama_id
          and d.status in ('ongoing', 'completed')
          and d.published_at is not null
      )
    )
    or public.is_admin(auth.uid())
  );

create policy "Admins can manage episodes"
  on public.episodes for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- FILMS
create policy "Public can read published films"
  on public.films for select
  using (
    (status = 'published' and published_at is not null)
    or public.is_admin(auth.uid())
  );

create policy "Admins can manage films"
  on public.films for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- DRAMA GENRES
create policy "Public can read drama genres"
  on public.drama_genres for select
  using (true);

create policy "Admins can manage drama genres"
  on public.drama_genres for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- FILM GENRES
create policy "Public can read film genres"
  on public.film_genres for select
  using (true);

create policy "Admins can manage film genres"
  on public.film_genres for all
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- FAVORITES
create policy "Users can read own favorites"
  on public.favorites for select
  using (auth.uid() = user_id);

create policy "Users can insert own favorites"
  on public.favorites for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own favorites"
  on public.favorites for delete
  using (auth.uid() = user_id);

-- WATCH HISTORY
create policy "Users can read own watch history"
  on public.watch_history for select
  using (auth.uid() = user_id);

create policy "Users can insert own watch history"
  on public.watch_history for insert
  with check (auth.uid() = user_id);

create policy "Users can update own watch history"
  on public.watch_history for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- WATCH PROGRESS
create policy "Users can read own watch progress"
  on public.watch_progress for select
  using (auth.uid() = user_id);

create policy "Users can insert own watch progress"
  on public.watch_progress for insert
  with check (auth.uid() = user_id);

create policy "Users can update own watch progress"
  on public.watch_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
