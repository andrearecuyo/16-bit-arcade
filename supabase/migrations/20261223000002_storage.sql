-- "references": original uploads, private to their owner. "sprites": generated game art that opponents must load.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('references', 'references', false, 5242880, array['image/png', 'image/jpeg', 'image/webp']),
  ('sprites', 'sprites', true, 5242880, array['image/png'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Files live under <user id>/<character id>/...
create policy "owner reads character files" on storage.objects for select to authenticated
  using (bucket_id in ('references', 'sprites') and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
create policy "owner uploads character files" on storage.objects for insert to authenticated
  with check (bucket_id in ('references', 'sprites') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "owner updates character files" on storage.objects for update to authenticated
  using (bucket_id in ('references', 'sprites') and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())))
  with check (bucket_id in ('references', 'sprites') and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
create policy "owner deletes character files" on storage.objects for delete to authenticated
  using (bucket_id in ('references', 'sprites') and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
