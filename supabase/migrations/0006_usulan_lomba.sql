-- Usulan lomba: pengguna mengusulkan, admin menyetujui (persetujuan admin belum dibuat).
create table public.competition_proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 3 and 80),
  organizer text not null check (char_length(organizer) between 2 and 80),
  event_date date not null,
  register_deadline date not null,
  prize_pool text,
  status text not null default 'menunggu' check (status in ('menunggu', 'tayang', 'ditolak', 'dibatalkan')),
  rejection_reason text,
  created_at timestamptz not null default now(),
  check (register_deadline <= event_date)
);

alter table public.competition_proposals enable row level security;

create policy "pengusul membaca usulannya" on public.competition_proposals
  for select to authenticated
  using (user_id = auth.uid());

-- Batas 3 usulan per user per bulan (zona WIB), usulan hanya untuk lomba yang belum lewat tanggalnya.
create policy "pengusul mengajukan usulan" on public.competition_proposals
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'menunggu'
    and rejection_reason is null
    and event_date >= (now() at time zone 'Asia/Jakarta')::date
    and (
      select count(*) from public.competition_proposals p
      where p.user_id = auth.uid()
        and p.created_at >= (date_trunc('month', now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta')
    ) < 3
  );

-- Pengusul hanya bisa membatalkan usulan yang masih menunggu.
create policy "pengusul membatalkan usulan menunggu" on public.competition_proposals
  for update to authenticated
  using (user_id = auth.uid() and status = 'menunggu')
  with check (status = 'dibatalkan');
