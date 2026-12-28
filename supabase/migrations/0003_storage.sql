-- VYORA Phase 4: Supabase Storage Buckets & Policies

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('posters', 'posters', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('backdrops', 'backdrops', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('thumbnails', 'thumbnails', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Public read access for image buckets
create policy "Public read access for VYORA media buckets"
  on storage.objects for select
  using (bucket_id in ('posters', 'backdrops', 'thumbnails', 'avatars'));

-- Authenticated users manage only their own avatar folder: avatars/<user_id>/<filename>
create policy "Users can upload own avatar"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can update own avatar"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete own avatar"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Only verified admins can manage content image assets
create policy "Admins can upload content assets"
  on storage.objects for insert
  with check (
    bucket_id in ('posters', 'backdrops', 'thumbnails')
    and public.is_admin(auth.uid())
  );

create policy "Admins can update content assets"
  on storage.objects for update
  using (
    bucket_id in ('posters', 'backdrops', 'thumbnails')
    and public.is_admin(auth.uid())
  );

create policy "Admins can delete content assets"
  on storage.objects for delete
  using (
    bucket_id in ('posters', 'backdrops', 'thumbnails')
    and public.is_admin(auth.uid())
  );
