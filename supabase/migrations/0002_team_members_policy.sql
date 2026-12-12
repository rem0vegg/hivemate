-- Ketua tim menambahkan dirinya sendiri sebagai anggota pertama.
-- Hanya bisa dilakukan untuk tim yang dia buat sendiri.
create policy "ketua menambah dirinya ke tim" on public.team_members
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and role = 'ketua'
    and exists (
      select 1 from public.teams t
      where t.id = team_id and t.leader_id = auth.uid()
    )
  );

-- Ketua bisa menghapus tim yang dia buat (dipakai saat pembuatan gagal di tengah jalan).
create policy "ketua menghapus timnya" on public.teams
  for delete to authenticated
  using (leader_id = auth.uid());
