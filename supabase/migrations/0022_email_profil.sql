-- Email BINUS ditampilkan ke semua user yang sudah login (keputusan produk: opsi 1).
-- Email diisi dari auth.users lewat trigger, bukan dari input user, jadi tidak bisa dipalsukan.
-- JANGAN dijalankan di production sebelum disetujui.

alter table public.profiles add column if not exists email text;

create or replace function public.isi_email_profil()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  select u.email into new.email from auth.users u where u.id = new.id;
  return new;
end;
$$;

-- Trigger hanya dipanggil oleh database; user tidak perlu (dan tidak boleh) memanggil fungsinya langsung.
revoke execute on function public.isi_email_profil() from public, anon, authenticated;

drop trigger if exists isi_email_profil on public.profiles;
create trigger isi_email_profil
  before insert or update on public.profiles
  for each row execute function public.isi_email_profil();

-- Isi untuk profil yang sudah ada.
update public.profiles p set email = u.email from auth.users u where u.id = p.id;
