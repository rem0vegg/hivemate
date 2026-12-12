-- Peran admin. Hanya admin yang bisa menyetujui atau menolak usulan lomba.
-- Admin dibuat langsung di database oleh admin lain (tidak ada jalur di aplikasi).
alter table public.profiles add column is_admin boolean not null default false;

-- Pengguna tidak boleh menaikkan dirinya sendiri jadi admin lewat update profil.
revoke update (is_admin) on public.profiles from authenticated;

create or replace function public.apakah_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

revoke execute on function public.apakah_admin() from public, anon;
grant execute on function public.apakah_admin() to authenticated;

-- Admin bisa membaca semua usulan (pengusul tetap lewat policy yang sudah ada).
create policy "admin membaca semua usulan" on public.competition_proposals
  for select to authenticated
  using (public.apakah_admin());

-- Setujui: usulan jadi lomba tayang di katalog.
create or replace function public.setujui_usulan(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  u public.competition_proposals%rowtype;
begin
  if not public.apakah_admin() then
    raise exception 'hanya admin yang bisa menyetujui usulan';
  end if;

  select * into u from public.competition_proposals where id = p_id for update;
  if not found or u.status <> 'menunggu' then
    raise exception 'usulan tidak menunggu keputusan';
  end if;

  insert into public.competitions (name, organizer, event_date, register_deadline, prize_pool, status)
  values (u.name, u.organizer, u.event_date, u.register_deadline, u.prize_pool, 'tayang');

  update public.competition_proposals set status = 'tayang' where id = u.id;
end;
$$;

-- Tolak: alasan wajib diisi admin.
create or replace function public.tolak_usulan(p_id uuid, p_alasan text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.apakah_admin() then
    raise exception 'hanya admin yang bisa menolak usulan';
  end if;
  if p_alasan is null or char_length(trim(p_alasan)) < 5 then
    raise exception 'alasan penolakan wajib diisi';
  end if;

  update public.competition_proposals
     set status = 'ditolak', rejection_reason = trim(p_alasan)
   where id = p_id and status = 'menunggu';
  if not found then
    raise exception 'usulan tidak menunggu keputusan';
  end if;
end;
$$;

revoke execute on function public.setujui_usulan(uuid) from public, anon;
grant execute on function public.setujui_usulan(uuid) to authenticated;
revoke execute on function public.tolak_usulan(uuid, text) from public, anon;
grant execute on function public.tolak_usulan(uuid, text) to authenticated;
