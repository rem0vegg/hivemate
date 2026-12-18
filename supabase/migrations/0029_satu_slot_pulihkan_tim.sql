-- 1) Perbaiki constraint tipe notifikasi.
--    0027 mengganti daftar tipe tanpa 'tim_ditangguhkan', sehingga fungsi tangguhkan_tim (0008) gagal
--    dengan pelanggaran constraint dan tombol "Tangguhkan tim" di admin tidak bisa dipakai.
--    Daftar di bawah memuat semua tipe yang dipakai fungsi database, ditambah 'tim_dipulihkan'.
alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications
  add constraint notifications_type_check
  check (type in (
    'lamaran_baru', 'lamaran_diterima', 'lamaran_ditolak',
    'tim_ditangguhkan', 'tim_dipulihkan',
    'anggota_keluar', 'dikeluarkan'
  ));

-- 2) Aturan satu pemain satu posisi per lomba juga berlaku saat MEMBUAT tim.
--    Sebelumnya policy hanya mengecek leader_id dan deadline, jadi anggota tim lain atau pelamar yang
--    masih menunggu bisa membuat tim baru di lomba yang sama (melamar sudah dijaga di 0003).
drop policy if exists "ketua membuat tim" on public.teams;
create policy "ketua membuat tim" on public.teams
  for insert to authenticated
  with check (
    leader_id = auth.uid()
    and public.lomba_masih_dibuka(competition_id)
    and not exists (
      select 1
      from public.team_members m
      join public.teams t2 on t2.id = m.team_id
      where m.user_id = auth.uid()
        and t2.competition_id = teams.competition_id
    )
    and not exists (
      select 1
      from public.team_applications a
      where a.user_id = auth.uid()
        and a.competition_id = teams.competition_id
        and a.status = 'menunggu'
    )
  );

-- 3) Admin bisa memulihkan tim yang ditangguhkan (sebelumnya penangguhan tidak bisa dibatalkan).
--    Status kembali ke 'penuh' bila slot sudah terisi semua, selain itu 'terbuka'. Ketua diberi tahu.
create or replace function public.pulihkan_tim(p_team_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.teams%rowtype;
  jumlah int;
begin
  if not public.apakah_admin() then
    raise exception 'hanya admin yang bisa memulihkan tim';
  end if;

  select * into t from public.teams where id = p_team_id for update;
  if not found then
    raise exception 'tim tidak ditemukan';
  end if;
  if t.status <> 'ditangguhkan' then
    raise exception 'tim tidak sedang ditangguhkan';
  end if;

  select count(*) into jumlah from public.team_members where team_id = t.id;
  update public.teams
     set status = case when jumlah >= t.slot_total then 'penuh' else 'terbuka' end
   where id = t.id;

  insert into public.notifications (user_id, type, message, competition_id)
  values (t.leader_id, 'tim_dipulihkan',
          'Penangguhan tim ' || t.name || ' dicabut. Tim kamu tampil lagi di daftar lomba.',
          t.competition_id);
end;
$$;

revoke execute on function public.pulihkan_tim(uuid) from public, anon;
grant execute on function public.pulihkan_tim(uuid) to authenticated;
