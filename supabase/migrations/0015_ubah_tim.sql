-- Ketua mengubah tim: nama, link kontak, kategori, dan jumlah slot (STATES_LOMBA.md, bagian 4 dan 6f).
-- Semua perubahan lewat satu fungsi supaya tidak ada keadaan setengah tersimpan.
-- Aturan dicek di database, bukan hanya di form.
create or replace function public.ubah_tim(
  p_team_id uuid,
  p_name text,
  p_link text,
  p_category text,
  p_slot_total int
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t public.teams%rowtype;
  jumlah int;
  link_bersih text := nullif(trim(coalesce(p_link, '')), '');
  status_baru text;
begin
  select * into t from public.teams where id = p_team_id for update;
  if not found or t.leader_id <> auth.uid() then
    raise exception 'hanya ketua tim yang bisa mengubah tim';
  end if;
  if t.status = 'ditangguhkan' then
    raise exception 'tim sedang ditangguhkan admin';
  end if;
  if not public.lomba_masih_dibuka(t.competition_id) then
    raise exception 'pendaftaran sudah ditutup';
  end if;
  if p_name is null or char_length(trim(p_name)) not between 2 and 40 then
    raise exception 'nama tim harus 2–40 karakter';
  end if;
  if link_bersih is not null and (char_length(link_bersih) > 300 or link_bersih !~* '^https://[^\s]+$') then
    raise exception 'link kontak harus https';
  end if;
  if p_category not in ('Binary Exploitation', 'Cryptography', 'Digital Forensics', 'Web Exploitation', 'Miscellaneous') then
    raise exception 'kategori tidak valid';
  end if;
  if p_slot_total is null or p_slot_total not between 2 and 3 then
    raise exception 'slot tim harus 2 atau 3';
  end if;

  select count(*) into jumlah from public.team_members where team_id = t.id;
  if p_slot_total < jumlah then
    raise exception 'slot tidak boleh kurang dari jumlah anggota sekarang (%)', jumlah;
  end if;

  -- Status tim mengikuti slot. Tim yang ditangguhkan sudah dicek di atas.
  status_baru := case
    when t.status = 'ditutup' then 'ditutup'
    when jumlah >= p_slot_total then 'penuh'
    else 'terbuka'
  end;

  update public.teams
    set name = trim(p_name),
        link_kontak_tim = link_bersih,
        category = p_category,
        slot_total = p_slot_total,
        status = status_baru
    where id = t.id;
end;
$$;

revoke execute on function public.ubah_tim(uuid, text, text, text, int) from public, anon;
grant execute on function public.ubah_tim(uuid, text, text, text, int) to authenticated;
