-- Pendaftaran hanya dibuka selama lomba masih tayang dan belum lewat deadline (zona WIB).
-- Sama dengan aturan di src/lib/lomba.ts, sekarang juga ditegakkan di database.
create or replace function public.lomba_masih_dibuka(p_competition_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.competitions c
    where c.id = p_competition_id
      and c.status = 'tayang'
      and (now() at time zone 'Asia/Jakarta')::date <= c.register_deadline
      and (now() at time zone 'Asia/Jakarta')::date <= c.event_date
  );
$$;

revoke execute on function public.lomba_masih_dibuka(uuid) from public, anon;
grant execute on function public.lomba_masih_dibuka(uuid) to authenticated;

drop policy "ketua membuat tim" on public.teams;
create policy "ketua membuat tim" on public.teams
  for insert to authenticated
  with check (
    leader_id = auth.uid()
    and public.lomba_masih_dibuka(competition_id)
  );

drop policy "pemain melamar ke tim terbuka" on public.team_applications;
create policy "pemain melamar ke tim terbuka" on public.team_applications
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'menunggu'
    and public.lomba_masih_dibuka(competition_id)
    and exists (
      select 1 from public.teams t
      where t.id = team_id
        and t.competition_id = team_applications.competition_id
        and t.status = 'terbuka'
        and t.leader_id <> auth.uid()
    )
    and not exists (
      select 1 from public.team_members m
      join public.teams t2 on t2.id = m.team_id
      where m.user_id = auth.uid()
        and t2.competition_id = team_applications.competition_id
    )
  );

-- Penerimaan lamaran juga ikut aturan deadline: setelah pendaftaran ditutup, tidak ada anggota baru.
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
