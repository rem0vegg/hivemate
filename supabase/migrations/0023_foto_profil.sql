-- Foto profil. JANGAN dijalankan di production sebelum disetujui.
-- Bucket privat: foto hanya bisa dilihat lewat signed URL yang dibuat server untuk user yang sudah login.
-- Setiap user hanya bisa menulis ke folder miliknya sendiri (folder pertama = auth.uid()).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('foto-profil', 'foto-profil', false, 1048576, array['image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = 1048576,
  allowed_mime_types = array['image/webp'];

-- Path berkas saja, bukan URL. URL dibuat ulang saat dibutuhkan.
alter table public.profiles add column if not exists foto_path text check (
  foto_path is null or foto_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/avatar\.webp$'
);

create policy "foto profil bisa dibaca login" on storage.objects
  for select to authenticated
  using (bucket_id = 'foto-profil');

create policy "foto profil diunggah pemiliknya" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'foto-profil' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "foto profil diubah pemiliknya" on storage.objects
  for update to authenticated
  using (bucket_id = 'foto-profil' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'foto-profil' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "foto profil dihapus pemiliknya" on storage.objects
  for delete to authenticated
  using (bucket_id = 'foto-profil' and (storage.foldername(name))[1] = auth.uid()::text);
