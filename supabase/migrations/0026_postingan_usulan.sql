-- Link postingan lomba pada usulan (STATES_LOMBA.md, 6h).
-- Form usulan sudah mewajibkan link ini, tetapi dulu tidak disimpan, sehingga admin tidak bisa memverifikasi.
-- Kolom ini boleh kosong karena usulan lama tidak punya link. Aturannya sama dengan competitions.postingan_resmi.
alter table public.competition_proposals
  add column postingan_resmi text check (
    postingan_resmi is null or (char_length(postingan_resmi) <= 300 and postingan_resmi ~* '^https://[^\s]+$')
  );

-- Saat disetujui, link ikut ke lomba yang tayang. Admin sudah memeriksanya di kartu usulan.
create or replace function public.setujui_usulan(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  u public.competition_proposals%rowtype;
begin
  if not public.apakah_admin() then
    raise exception 'hanya admin yang bisa menyetujui usulan';
  end if;

  select * into u from public.competition_proposals where id = p_id for update;
  if not found or u.status <> 'menunggu' then
    raise exception 'usulan tidak menunggu keputusan';
  end if;

  insert into public.competitions (name, organizer, event_date, register_deadline, prize_pool, status, postingan_resmi)
  values (u.name, u.organizer, u.event_date, u.register_deadline, u.prize_pool, 'tayang', u.postingan_resmi);

  update public.competition_proposals set status = 'tayang' where id = u.id;
end;
$$;

revoke execute on function public.setujui_usulan(uuid) from public, anon;
grant execute on function public.setujui_usulan(uuid) to authenticated;
