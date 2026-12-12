-- Lamaran ke tim. Satu pemain hanya boleh punya satu lamaran aktif per lomba (satu pemain = satu slot).
create table public.team_applications (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  competition_id uuid not null references public.competitions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'menunggu' check (status in ('menunggu', 'diterima', 'ditolak')),
  created_at timestamptz not null default now(),
  unique (team_id, user_id)
);

create unique index one_active_application_per_competition
  on public.team_applications (competition_id, user_id)
  where status in ('menunggu', 'diterima');

alter table public.team_applications enable row level security;

create policy "pelamar dan ketua tim bisa baca lamaran" on public.team_applications
  for select to authenticated
  using (
    user_id = auth.uid()
    or exists (select 1 from public.teams t where t.id = team_id and t.leader_id = auth.uid())
  );

-- Melamar hanya ke tim terbuka, bukan ke tim sendiri, dan tidak boleh sudah punya tim di lomba yang sama.
create policy "pemain melamar ke tim terbuka" on public.team_applications
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'menunggu'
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

-- Pelamar bisa membatalkan lamaran yang masih menunggu.
create policy "pelamar membatalkan lamaran" on public.team_applications
  for delete to authenticated
  using (user_id = auth.uid() and status = 'menunggu');

-- Ketua menolak lamaran. Penerimaan lewat fungsi di bawah.
create policy "ketua menolak lamaran" on public.team_applications
  for update to authenticated
  using (
    status = 'menunggu'
    and exists (select 1 from public.teams t where t.id = team_id and t.leader_id = auth.uid())
  )
  with check (status = 'ditolak');

-- Ketua menerima lamaran. Dibuat sebagai fungsi agar anggota, status lamaran, dan status tim berubah bersamaan.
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
