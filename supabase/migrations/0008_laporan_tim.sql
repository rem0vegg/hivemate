-- Laporan pengguna terhadap tim (STATES_LOMBA.md, bagian 6b).
-- Admin memilih Tangguhkan (tim disembunyikan, ketua diberi tahu) atau Abaikan.

alter table public.teams drop constraint if exists teams_status_check;
alter table public.teams add constraint teams_status_check
  check (status in ('terbuka', 'penuh', 'ditutup', 'ditangguhkan'));

alter table public.notifications drop constraint if exists notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('lamaran_baru', 'lamaran_diterima', 'lamaran_ditolak', 'tim_ditangguhkan'));

create table public.team_reports (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (char_length(reason) between 10 and 300),
  status text not null default 'menunggu' check (status in ('menunggu', 'ditangguhkan', 'diabaikan')),
  admin_note text,
  created_at timestamptz not null default now(),
  unique (team_id, reporter_id)
);

alter table public.team_reports enable row level security;

create policy "pelapor membaca laporannya" on public.team_reports
  for select to authenticated
  using (reporter_id = auth.uid() or public.apakah_admin());

-- Pelapor bukan ketua tim yang dilaporkan.
create policy "pemain melaporkan tim" on public.team_reports
  for insert to authenticated
  with check (
    reporter_id = auth.uid()
    and status = 'menunggu'
    and not exists (select 1 from public.teams t where t.id = team_id and t.leader_id = auth.uid())
  );

create or replace function public.tangguhkan_tim(p_report_id uuid, p_alasan text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.team_reports%rowtype;
  t public.teams%rowtype;
begin
  if not public.apakah_admin() then
    raise exception 'hanya admin yang bisa menangguhkan tim';
  end if;
  if p_alasan is null or char_length(trim(p_alasan)) < 5 then
    raise exception 'alasan penangguhan wajib diisi';
  end if;

  select * into r from public.team_reports where id = p_report_id for update;
  if not found or r.status <> 'menunggu' then
    raise exception 'laporan tidak menunggu keputusan';
  end if;

  select * into t from public.teams where id = r.team_id for update;
  update public.teams set status = 'ditangguhkan' where id = t.id;
  update public.team_reports set status = 'ditangguhkan', admin_note = trim(p_alasan) where id = r.id;

  insert into public.notifications (user_id, type, message, competition_id)
  values (t.leader_id, 'tim_ditangguhkan', 'Tim ' || t.name || ' ditangguhkan. Alasan: ' || trim(p_alasan), t.competition_id);
end;
$$;

create or replace function public.abaikan_laporan(p_report_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.apakah_admin() then
    raise exception 'hanya admin yang bisa mengabaikan laporan';
  end if;

  update public.team_reports set status = 'diabaikan'
   where id = p_report_id and status = 'menunggu';
  if not found then
    raise exception 'laporan tidak menunggu keputusan';
  end if;
end;
$$;

revoke execute on function public.tangguhkan_tim(uuid, text) from public, anon;
grant execute on function public.tangguhkan_tim(uuid, text) to authenticated;
revoke execute on function public.abaikan_laporan(uuid) from public, anon;
grant execute on function public.abaikan_laporan(uuid) to authenticated;
