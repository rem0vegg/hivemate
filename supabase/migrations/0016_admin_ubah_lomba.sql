-- Admin mengubah info lomba (STATES_LOMBA.md, bagian 3: hanya admin yang bisa mengubah info lomba).
-- Tanggal lomba boleh sudah lewat, supaya lomba yang selesai bisa dikoreksi.
-- Status lomba tidak diubah lewat fungsi ini. Status dihitung dari tanggal, kecuali admin menutup manual.
create or replace function public.admin_ubah_lomba(
  p_id uuid,
  p_name text,
  p_organizer text,
  p_event_date date,
  p_register_deadline date,
  p_prize_pool text,
  p_link_resmi text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  link_bersih text := nullif(trim(coalesce(p_link_resmi, '')), '');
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

  update public.competitions
    set name = trim(p_name),
        organizer = trim(p_organizer),
        event_date = p_event_date,
        register_deadline = p_register_deadline,
        prize_pool = nullif(trim(coalesce(p_prize_pool, '')), ''),
        link_resmi = link_bersih
    where id = p_id;
end;
$$;

revoke execute on function public.admin_ubah_lomba(uuid, text, text, date, date, text, text) from public, anon;
grant execute on function public.admin_ubah_lomba(uuid, text, text, date, date, text, text) to authenticated;
