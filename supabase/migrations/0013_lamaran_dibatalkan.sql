-- Status lamaran "dibatalkan" (STATES_LOMBA.md, bagian 6g). Lamaran yang dibatalkan tidak dihapus,
-- supaya status tetap tercatat. Slot tidak terkunci lagi (indeks aktif hanya menghitung menunggu dan diterima).

alter table public.team_applications
  drop constraint team_applications_status_check;
alter table public.team_applications
  add constraint team_applications_status_check
  check (status in ('menunggu', 'diterima', 'ditolak', 'dibatalkan'));

-- Unik (team_id, user_id) hanya berlaku untuk lamaran yang tidak dibatalkan,
-- supaya pelamar bisa melamar lagi ke tim yang sama setelah membatalkan.
alter table public.team_applications
  drop constraint team_applications_team_id_user_id_key;
create unique index team_applications_unik_aktif
  on public.team_applications (team_id, user_id)
  where status <> 'dibatalkan';

-- Pelamar tidak lagi menghapus lamarannya. Lamaran yang masih menunggu diubah statusnya.
drop policy "pelamar membatalkan lamaran" on public.team_applications;
create policy "pelamar membatalkan lamaran" on public.team_applications
  for update to authenticated
  using (user_id = auth.uid() and status = 'menunggu')
  with check (user_id = auth.uid() and status = 'dibatalkan');

-- Klien hanya boleh mengubah kolom status. Kolom lain (tim, lomba, pelamar) tidak bisa diubah.
revoke update on public.team_applications from authenticated;
grant update (status) on public.team_applications to authenticated;
