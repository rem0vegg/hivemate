-- Angkatan B01 (masuk 1997) sampai batch terbaru. Constraint lama (2019–2035) menolak batch lama.
-- Batas atas tetap dijaga aplikasi (tahun berjalan WIB, lihat src/lib/batch.ts), jadi di sini cukup batas wajar.
-- Melonggarkan rentang tidak mengubah baris yang sudah ada.
-- JANGAN dijalankan di production sebelum disetujui.
alter table public.profiles drop constraint if exists profiles_batch_year_check;
alter table public.profiles add constraint profiles_batch_year_check check (batch_year between 1997 and 2100);
