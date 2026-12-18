-- Tutup celah naik jadi admin lewat update/insert profil sendiri.
--
-- Masalah: 0007 hanya memakai "revoke update (is_admin)" di level kolom. Itu tidak berpengaruh selama
-- role authenticated masih punya hak UPDATE di level tabel (bawaan Supabase), jadi policy
-- "profil diubah pemiliknya" (for all, id = auth.uid()) mengizinkan:
--   PATCH /rest/v1/profiles?id=eq.<id sendiri>  {"is_admin": true}
-- Hal yang sama berlaku untuk INSERT (profil pertama dengan is_admin = true).
-- Terverifikasi di produksi: has_column_privilege('authenticated','public.profiles','is_admin','UPDATE') = true.
--
-- Perbaikan: cabut hak tulis di level tabel, lalu beri hak hanya pada kolom yang memang diisi aplikasi
-- (src/app/profil/lengkapi/actions.ts: upsert id, display_name, batch_year, level, categories;
--  src/app/profil/foto/actions.ts: update foto_path). Kolom email diisi trigger isi_email_profil,
-- is_admin hanya bisa diubah lewat SQL editor atau service_role.

revoke insert, update on public.profiles from authenticated;
revoke insert, update, delete on public.profiles from anon;

grant insert (id, display_name, batch_year, level, categories, foto_path) on public.profiles to authenticated;
grant update (id, display_name, batch_year, level, categories, foto_path) on public.profiles to authenticated;

-- Cek sesudah diterapkan (semuanya harus false, kecuali baris terakhir yang harus true):
--   select has_column_privilege('authenticated','public.profiles','is_admin','UPDATE'),
--          has_column_privilege('authenticated','public.profiles','is_admin','INSERT'),
--          has_column_privilege('authenticated','public.profiles','email','UPDATE'),
--          has_column_privilege('authenticated','public.profiles','display_name','UPDATE');
