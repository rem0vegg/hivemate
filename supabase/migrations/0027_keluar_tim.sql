-- Jalan keluar dari tim dan teks notifikasi yang lebih membantu.
--
-- 1) Anggota bisa keluar sendiri (keluar_tim). Dulu hanya ketua yang bisa mengeluarkan.
-- 2) keluarkan_anggota dan keluar_tim membatalkan lamaran "diterima" milik anggota tersebut. Tanpa itu, lamaran
--    tetap aktif (indeks one_active_application_per_competition), sehingga anggota yang keluar atau dikeluarkan
--    tidak bisa melamar tim lain di lomba yang sama.
-- 3) Ketua diberi tahu saat anggota keluar, dan anggota diberi tahu saat dikeluarkan.
-- 4) Notifikasi lamaran diterima atau ditolak menyebut langkah berikutnya.

alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications
  add constraint notifications_type_check
  check (type in ('lamaran_baru', 'lamaran_diterima', 'lamaran_ditolak', 'anggota_keluar', 'dikeluarkan'));

-- Teks notifikasi lamaran. Penolakan tidak lagi dingin: pelamar diberi tahu bahwa masih bisa melamar tim lain.
create or replace function public.notifikasi_lamaran()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  nama_tim text;
  ketua uuid;
begin
  select tm.name, tm.leader_id into nama_tim, ketua from public.teams tm where tm.id = new.team_id;

  if tg_op = 'INSERT' then
    insert into public.notifications (user_id, type, message, competition_id)
    values (ketua, 'lamaran_baru', 'Ada pelamar baru untuk tim ' || nama_tim || '. Buka halaman lomba untuk menerima atau menolak.', new.competition_id);
  elsif new.status is distinct from old.status then
    if new.status = 'diterima' then
      insert into public.notifications (user_id, type, message, competition_id)
      values (new.user_id, 'lamaran_diterima', 'Lamaranmu ke tim ' || nama_tim || ' diterima. Buka halaman lomba untuk melihat tim dan kontaknya.', new.competition_id);
    elsif new.status = 'ditolak' then
      insert into public.notifications (user_id, type, message, competition_id)
      values (new.user_id, 'lamaran_ditolak', 'Tim ' || nama_tim || ' belum bisa menerima lamaranmu. Kamu masih bisa melamar tim lain selama pendaftaran dibuka.', new.competition_id);
    end if;
  end if;
  return new;
end;
$$;

-- Ketua mengeluarkan anggota. Sama seperti sebelumnya, ditambah pembatalan lamaran dan notifikasi.
create or replace function public.keluarkan_anggota(p_team_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.teams%rowtype;
  dihapus int;
begin
  select * into t from public.teams where id = p_team_id for update;
  if not found or t.leader_id <> auth.uid() then
    raise exception 'hanya ketua tim yang bisa mengeluarkan anggota';
  end if;
  if p_user_id = t.leader_id then
    raise exception 'ketua tidak bisa dikeluarkan dari tim';
  end if;

  delete from public.team_members
   where team_id = p_team_id and user_id = p_user_id and role = 'anggota';
  get diagnostics dihapus = row_count;
  if dihapus = 0 then
    raise exception 'anggota tidak ditemukan di tim ini';
  end if;

  -- Lamaran diterima milik anggota ini tidak lagi aktif, supaya ia bisa melamar tim lain.
  update public.team_applications
     set status = 'dibatalkan'
   where team_id = p_team_id and user_id = p_user_id and status = 'diterima';

  -- Slot terbuka lagi bila tim tadinya penuh.
  if t.status = 'penuh' then
    update public.teams set status = 'terbuka' where id = p_team_id;
  end if;

  insert into public.notifications (user_id, type, message, competition_id)
  values (p_user_id, 'dikeluarkan', 'Kamu dikeluarkan dari tim ' || t.name || '. Kamu bisa melamar tim lain selama pendaftaran dibuka.', t.competition_id);
end;
$$;

revoke execute on function public.keluarkan_anggota(uuid, uuid) from public, anon;
grant execute on function public.keluarkan_anggota(uuid, uuid) to authenticated;

-- Anggota keluar dari tim sendiri. Ketua tidak bisa keluar: ketua membubarkan tim.
create or replace function public.keluar_tim(p_team_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.teams%rowtype;
  dihapus int;
  nama text;
begin
  select * into t from public.teams where id = p_team_id for update;
  if not found then
    raise exception 'tim tidak ditemukan';
  end if;
  if t.leader_id = auth.uid() then
    raise exception 'ketua tidak bisa keluar dari tim';
  end if;

  delete from public.team_members
   where team_id = p_team_id and user_id = auth.uid() and role = 'anggota';
  get diagnostics dihapus = row_count;
  if dihapus = 0 then
    raise exception 'kamu bukan anggota tim ini';
  end if;

  update public.team_applications
     set status = 'dibatalkan'
   where team_id = p_team_id and user_id = auth.uid() and status = 'diterima';

  if t.status = 'penuh' then
    update public.teams set status = 'terbuka' where id = p_team_id;
  end if;

  select display_name into nama from public.profiles where id = auth.uid();
  insert into public.notifications (user_id, type, message, competition_id)
  values (t.leader_id, 'anggota_keluar', coalesce(nama, 'Seorang anggota') || ' keluar dari tim ' || t.name || '. Slotnya dibuka lagi.', t.competition_id);
end;
$$;

revoke execute on function public.keluar_tim(uuid) from public, anon;
grant execute on function public.keluar_tim(uuid) to authenticated;
