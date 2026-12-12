-- Kelola tim (STATES_LOMBA.md, bagian 6f).
-- Ketua mengeluarkan anggota. Bubarkan tim sudah diizinkan oleh policy "ketua menghapus timnya" (0002).

-- Mengeluarkan anggota lewat fungsi agar penghapusan dan pembukaan slot terjadi dalam satu transaksi.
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

  -- Slot terbuka lagi bila tim tadinya penuh.
  if t.status = 'penuh' then
    update public.teams set status = 'terbuka' where id = p_team_id;
  end if;
end;
$$;

revoke execute on function public.keluarkan_anggota(uuid, uuid) from public, anon;
grant execute on function public.keluarkan_anggota(uuid, uuid) to authenticated;
