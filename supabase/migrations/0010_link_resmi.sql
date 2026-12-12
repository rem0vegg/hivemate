-- Link resmi lomba (STATES_LOMBA.md, bagian 6f). Hanya https, dibatasi panjangnya.
-- Pengguna tidak bisa mengubah lomba. Admin mengisinya langsung di database.
alter table public.competitions add column link_resmi text
  check (
    link_resmi is null
    or (char_length(link_resmi) <= 300 and link_resmi ~* '^https://[^\s]+$')
  );
