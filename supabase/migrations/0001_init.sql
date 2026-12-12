-- Hivemate: skema awal (lomba, profil, tim)
-- Jalankan di Supabase SQL Editor, atau lewat Supabase CLI.

-- 1. Hanya email @binus.ac.id yang boleh mendaftar.
-- Dicek di database, jadi tetap berlaku walau ada yang memanggil API Supabase langsung.
create or replace function public.enforce_binus_email()
returns trigger language plpgsql security definer as $$
begin
  if new.email is null or new.email not like '%@binus.ac.id' then
    raise exception 'Hanya email @binus.ac.id yang bisa mendaftar.';
  end if;
  return new;
end;
$$;

drop trigger if exists binus_only on auth.users;
create trigger binus_only before insert on auth.users
  for each row execute function public.enforce_binus_email();

-- 2. Profil pemain (dibuat setelah login pertama).
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 30),
  batch_year int not null check (batch_year between 2019 and 2035),
  level text not null check (level in ('Pemula', 'Menengah', 'Mahir')),
  categories text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 3. Lomba.
create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  organizer text not null,
  event_date date not null,
  register_deadline date not null,
  prize_pool text,
  status text not null default 'tayang' check (status in ('tayang', 'ditutup', 'selesai')),
  created_at timestamptz not null default now()
);

-- 4. Tim. Maksimal 3 orang termasuk ketua (lihat STATES_LOMBA.md).
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  leader_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 40),
  category text not null check (category in ('Binary Exploitation', 'Cryptography', 'Digital Forensics', 'Web Exploitation', 'Miscellaneous')),
  slot_total int not null default 3 check (slot_total between 2 and 3),
  status text not null default 'terbuka' check (status in ('terbuka', 'penuh', 'ditutup')),
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('ketua', 'anggota')),
  primary key (team_id, user_id)
);

-- Satu user hanya bisa jadi ketua satu tim per lomba.
create unique index if not exists one_leader_per_competition
  on public.teams (competition_id, leader_id);

-- 5. Row Level Security.
alter table public.profiles enable row level security;
alter table public.competitions enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;

create policy "profil bisa dibaca login" on public.profiles
  for select to authenticated using (true);
create policy "profil diubah pemiliknya" on public.profiles
  for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "lomba bisa dibaca login" on public.competitions
  for select to authenticated using (true);

create policy "tim bisa dibaca login" on public.teams
  for select to authenticated using (true);
create policy "ketua membuat tim" on public.teams
  for insert to authenticated with check (leader_id = auth.uid());
create policy "ketua mengubah tim" on public.teams
  for update to authenticated using (leader_id = auth.uid()) with check (leader_id = auth.uid());

create policy "anggota tim bisa dibaca login" on public.team_members
  for select to authenticated using (true);

-- 6. Data contoh (ganti dengan data asli sebelum uji pengguna).
insert into public.competitions (name, organizer, event_date, register_deadline, prize_pool, status)
values
  ('Campus CTF Sprint', 'Kampus BINUS', '2026-11-28', '2026-11-20', 'Rp 3.000.000', 'tayang'),
  ('BINUS CTF Open', 'BINUS Cyber Club', '2026-12-05', '2026-11-22', 'Rp 5.000.000', 'tayang'),
  ('SECCON CTF Quals', 'SECCON', '2026-11-25', '2026-11-18', 'Belum diumumkan', 'ditutup')
on conflict do nothing;
