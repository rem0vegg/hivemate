-- Buka lowongan oleh ketua: kebalikan dari tutup_recruitment (0019).
-- Hanya ketua yang bisa membuka, dan hanya dari status ditutup. Pendaftaran lomba harus masih dibuka.
-- Status baru mengikuti jumlah anggota: penuh jika slot sudah terisi, selain itu terbuka.

create or replace function public.buka_lowongan(p_team_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.teams%rowtype;
  jumlah int;
begin
  select * into t from public.teams where id = p_team_id for update;
  if not found then
    raise exception 'tim tidak ditemukan';
  end if;
  if t.leader_id <> auth.uid() then
    raise exception 'hanya ketua tim yang bisa membuka lowongan';
  end if;
  if t.status <> 'ditutup' then
    raise exception 'lowongan hanya bisa dibuka dari status ditutup';
  end if;
  if not public.lomba_masih_dibuka(t.competition_id) then
    raise exception 'pendaftaran sudah ditutup';
  end if;

  select count(*) into jumlah from public.team_members where team_id = t.id;
  update public.teams
    set status = case when jumlah >= t.slot_total then 'penuh' else 'terbuka' end
    where id = t.id;
end;
$$;

revoke execute on function public.buka_lowongan(uuid) from public, anon;
grant execute on function public.buka_lowongan(uuid) to authenticated;
