-- Kontak tim (STATES_LOMBA.md, bagian 6f). Link eksternal, hanya https.
alter table public.teams add column link_kontak_tim text
  check (
    link_kontak_tim is null
    or (char_length(link_kontak_tim) <= 300 and link_kontak_tim ~* '^https://[^\s]+$')
  );

-- Perbaikan: policy "ketua mengubah tim" (0001) mengizinkan ketua mengubah semua kolom,
-- termasuk status. Itu memungkinkan ketua membuka kembali tim yang ditangguhkan admin.
-- Sekarang ketua hanya bisa mengubah nama dan link kontak. Status diubah lewat fungsi.
revoke update on public.teams from authenticated;
grant update (name, link_kontak_tim) on public.teams to authenticated;
