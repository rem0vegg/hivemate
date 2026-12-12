-- Tutup recruitment oleh ketua (STATES_LOMBA.md, bagian 4 dan dialog "tutup recruitment").
-- Hanya ketua yang bisa menutup, dan hanya dari status terbuka atau penuh.
-- Tim yang ditutup tidak menerima lamaran baru (policy pelamar sudah mensyaratkan status terbuka)
-- dan tidak bisa menerima anggota lewat lamaran yang sudah ada.

create or replace function public.tutup_recruitment(p_team_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.teams%rowtype;
begin
  select * into t from public.teams where id = p_team_id for update;
  if not found then
    raise exception 'tim tidak ditemukan';
  end if;
  if t.leader_id <> auth.uid() then
    raise exception 'hanya ketua tim yang bisa menutup recruitment';
  end if;
  if t.status not in ('terbuka', 'penuh') then
    raise exception 'recruitment tidak bisa ditutup dari status ini';
  end if;

  update public.teams set status = 'ditutup' where id = t.id;
end;
$$;

revoke execute on function public.tutup_recruitment(uuid) from public, anon;
grant execute on function public.tutup_recruitment(uuid) to authenticated;

-- terima_lamaran: tambahkan penjaga status tim. Tim ditutup atau ditangguhkan tidak menerima anggota.
create or replace function public.terima_lamaran(p_application_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  app public.team_applications%rowtype;
  t public.teams%rowtype;
  jumlah int;
begin
  select * into app from public.team_applications where id = p_application_id for update;
  if not found or app.status <> 'menunggu' then
    raise exception 'lamaran tidak aktif';
  end if;

  if not public.lomba_masih_dibuka(app.competition_id) then
    raise exception 'pendaftaran sudah ditutup';
  end if;

  select * into t from public.teams where id = app.team_id for update;
  if t.leader_id <> auth.uid() then
    raise exception 'hanya ketua tim yang bisa menerima lamaran';
  end if;
  if t.status not in ('terbuka', 'penuh') then
    raise exception 'tim tidak menerima anggota baru';
  end if;

  select count(*) into jumlah from public.team_members where team_id = t.id;
  if jumlah >= t.slot_total then
    raise exception 'tim sudah penuh';
  end if;

  insert into public.team_members (team_id, user_id, role) values (t.id, app.user_id, 'anggota');
  update public.team_applications set status = 'diterima' where id = app.id;
  if jumlah + 1 >= t.slot_total then
    update public.teams set status = 'penuh' where id = t.id;
  end if;
end;
$$;

revoke execute on function public.terima_lamaran(uuid) from public, anon;
grant execute on function public.terima_lamaran(uuid) to authenticated;
