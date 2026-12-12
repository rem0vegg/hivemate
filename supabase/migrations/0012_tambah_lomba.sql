-- Admin menambah lomba langsung (STATES_LOMBA.md, bagian 6h). Lomba langsung tayang.
create or replace function public.tambah_lomba(
  p_name text,
  p_organizer text,
  p_event_date date,
  p_register_deadline date,
  p_prize_pool text,
  p_link_resmi text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  hari_ini date := (now() at time zone 'Asia/Jakarta')::date;
  baru uuid;
begin
  if not public.apakah_admin() then
    raise exception 'hanya admin yang bisa menambah lomba';
  end if;
  if p_name is null or char_length(trim(p_name)) not between 3 and 80 then
    raise exception 'nama lomba harus 3–80 karakter';
  end if;
  if p_organizer is null or char_length(trim(p_organizer)) not between 2 and 80 then
    raise exception 'penyelenggara harus 2–80 karakter';
  end if;
  if p_event_date is null or p_event_date < hari_ini then
    raise exception 'tanggal lomba tidak boleh sudah lewat';
  end if;
  if p_register_deadline is null or p_register_deadline > p_event_date then
    raise exception 'deadline pendaftaran tidak boleh melewati tanggal lomba';
  end if;
  if p_link_resmi is not null and p_link_resmi <> '' and p_link_resmi !~* '^https://[^\s]+$' then
    raise exception 'link resmi harus https';
  end if;

  insert into public.competitions (name, organizer, event_date, register_deadline, prize_pool, status, link_resmi)
  values (
    trim(p_name),
    trim(p_organizer),
    p_event_date,
    p_register_deadline,
    nullif(trim(coalesce(p_prize_pool, '')), ''),
    'tayang',
    nullif(trim(coalesce(p_link_resmi, '')), '')
  )
  returning id into baru;

  return baru;
end;
$$;

revoke execute on function public.tambah_lomba(text, text, date, date, text, text) from public, anon;
grant execute on function public.tambah_lomba(text, text, date, date, text, text) to authenticated;
