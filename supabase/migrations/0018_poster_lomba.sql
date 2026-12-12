-- Poster lomba berupa URL gambar (STATES_LOMBA.md, bagian 6h: katalog dengan poster). Hanya https.
alter table public.competitions
  add column poster_url text check (
    poster_url is null or (char_length(poster_url) <= 300 and poster_url ~* '^https://[^\s]+$')
  );

-- Fungsi edit lomba versi 3: menambah poster_url. Aturan lama tetap.
drop function public.admin_ubah_lomba(uuid, text, text, date, date, text, text, text, text);

create or replace function public.admin_ubah_lomba(
  p_id uuid,
  p_name text,
  p_organizer text,
  p_event_date date,
  p_register_deadline date,
  p_prize_pool text,
  p_link_resmi text,
  p_jadwal text,
  p_kualifikasi text,
  p_poster_url text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  link_bersih text := nullif(trim(coalesce(p_link_resmi, '')), '');
  poster_bersih text := nullif(trim(coalesce(p_poster_url, '')), '');
begin
  if not public.apakah_admin() then
    raise exception 'hanya admin yang bisa mengubah lomba';
  end if;
  if not exists (select 1 from public.competitions where id = p_id) then
    raise exception 'lomba tidak ditemukan';
  end if;
  if p_name is null or char_length(trim(p_name)) not between 3 and 80 then
    raise exception 'nama lomba harus 3–80 karakter';
  end if;
  if p_organizer is null or char_length(trim(p_organizer)) not between 2 and 80 then
    raise exception 'penyelenggara harus 2–80 karakter';
  end if;
  if p_event_date is null then
    raise exception 'tanggal lomba wajib diisi';
  end if;
  if p_register_deadline is null or p_register_deadline > p_event_date then
    raise exception 'deadline pendaftaran tidak boleh melewati tanggal lomba';
  end if;
  if link_bersih is not null and (char_length(link_bersih) > 300 or link_bersih !~* '^https://[^\s]+$') then
    raise exception 'link resmi harus https';
  end if;
  if poster_bersih is not null and (char_length(poster_bersih) > 300 or poster_bersih !~* '^https://[^\s]+$') then
    raise exception 'poster harus berupa link https';
  end if;
  if p_jadwal is not null and char_length(p_jadwal) > 1000 then
    raise exception 'jadwal maksimal 1000 karakter';
  end if;
  if p_kualifikasi is not null and char_length(p_kualifikasi) > 1000 then
    raise exception 'kualifikasi maksimal 1000 karakter';
  end if;

  update public.competitions
    set name = trim(p_name),
        organizer = trim(p_organizer),
        event_date = p_event_date,
        register_deadline = p_register_deadline,
        prize_pool = nullif(trim(coalesce(p_prize_pool, '')), ''),
        link_resmi = link_bersih,
        jadwal = nullif(trim(coalesce(p_jadwal, '')), ''),
        kualifikasi = nullif(trim(coalesce(p_kualifikasi, '')), ''),
        poster_url = poster_bersih
    where id = p_id;
end;
$$;

revoke execute on function public.admin_ubah_lomba(uuid, text, text, date, date, text, text, text, text, text) from public, anon;
grant execute on function public.admin_ubah_lomba(uuid, text, text, date, date, text, text, text, text, text) to authenticated;
