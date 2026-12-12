-- Admin bisa membaca semua lamaran untuk dashboard (STATES_LOMBA.md, bagian 6h).
-- Hanya membaca. Admin tidak bisa mengubah atau menghapus lamaran lewat kebijakan ini.
create policy "admin membaca semua lamaran" on public.team_applications
  for select to authenticated
  using (public.apakah_admin());
