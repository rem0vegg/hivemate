// Ambil kategori tim dari form: centang dikumpulkan, duplikat dibuang, urutan pertama dipertahankan.
// Validasi nilai (1–5, sesuai daftar CATEGORIES) dilakukan di action dengan zod, seperti di profil.
export const MAKS_KATEGORI_TIM = 5;

export function ambilKategori(formData: FormData): string[] {
  return [...new Set(formData.getAll("categories").map(String))];
}
