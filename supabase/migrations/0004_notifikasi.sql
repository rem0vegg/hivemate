-- Notifikasi: ketua diberi tahu saat ada pelamar baru, pelamar diberi tahu saat lamarannya diterima atau ditolak.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('lamaran_baru', 'lamaran_diterima', 'lamaran_ditolak')),
  message text not null,
  competition_id uuid references public.competitions(id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_unread on public.notifications (user_id) where read_at is null;

alter table public.notifications enable row level security;

create policy "pengguna membaca notifikasinya" on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

-- Hanya kolom read_at yang boleh diubah pengguna (lewat fungsi tandai dibaca di aplikasi).
create policy "pengguna menandai notifikasinya dibaca" on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Notifikasi dibuat oleh trigger, bukan oleh klien, supaya pengguna tidak bisa mengirim notifikasi palsu.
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
    values (ketua, 'lamaran_baru', 'Ada pelamar baru untuk tim ' || nama_tim || '.', new.competition_id);
  elsif new.status is distinct from old.status then
    if new.status = 'diterima' then
      insert into public.notifications (user_id, type, message, competition_id)
      values (new.user_id, 'lamaran_diterima', 'Lamaranmu ke tim ' || nama_tim || ' diterima.', new.competition_id);
    elsif new.status = 'ditolak' then
      insert into public.notifications (user_id, type, message, competition_id)
      values (new.user_id, 'lamaran_ditolak', 'Lamaranmu ke tim ' || nama_tim || ' ditolak.', new.competition_id);
    end if;
  end if;
  return new;
end;
$$;

create trigger lamaran_notifikasi
  after insert or update of status on public.team_applications
  for each row execute function public.notifikasi_lamaran();
