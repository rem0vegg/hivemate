-- Postingan resmi: tautan https ke pengumuman resmi penyelenggara (STATES_LOMBA.md, 6h).
-- Terpisah dari link resmi lomba. Hanya admin yang bisa mengubahnya.
alter table public.competitions
  add column postingan_resmi text check (
    postingan_resmi is null or (char_length(postingan_resmi) <= 300 and postingan_resmi ~* '^https://[^\s]+$')
  );

create or replace function public.admin_set_postingan_resmi(p_id uuid, p_url text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  link_bersih text := nullif(trim(coalesce(p_url, '')), '');
begin
  if not public.apakah_admin() then
    raise exception 'hanya admin yang bisa mengubah lomba';
  end if;
  if not exists (select 1 from public.competitions where id = p_id) then
    raise exception 'lomba tidak ditemukan';
  end if;
  if link_bersih is not null and (char_length(link_bersih) > 300 or link_bersih !~* '^https://[^\s]+$') then
    raise exception 'postingan resmi harus berupa link https';
  end if;

  update public.competitions set postingan_resmi = link_bersih where id = p_id;
end;
$$;

revoke execute on function public.admin_set_postingan_resmi(uuid, text) from public, anon;
grant execute on function public.admin_set_postingan_resmi(uuid, text) to authenticated;
