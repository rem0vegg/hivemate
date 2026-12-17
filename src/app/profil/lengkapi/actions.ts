"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, LEVELS } from "@/lib/constants";
import { parseTahunMasuk, tahunSekarangWib } from "@/lib/batch";

const schema = z.object({
  display_name: z.string().trim().min(2, "Username minimal 2 karakter.").max(30, "Username maksimal 30 karakter."),
  level: z.enum(LEVELS, { message: "Pilih level kamu." }),
  categories: z.array(z.enum(CATEGORIES)).min(1, "Pilih minimal satu kategori."),
});

// Isian yang dikirim user. Dikembalikan saat error supaya form tidak kosong lagi (React mengosongkan form setelah action).
export type NilaiIsian = { display_name: string; batch_year: string; level: string; categories: string[] };

export type ProfilState = { error?: string; fieldErrors?: Record<string, string>; nilai?: NilaiIsian };

export async function simpanProfil(_prev: ProfilState, formData: FormData): Promise<ProfilState> {
  const nilai: NilaiIsian = {
    display_name: String(formData.get("display_name") ?? ""),
    batch_year: String(formData.get("batch_year") ?? ""),
    level: String(formData.get("level") ?? ""),
    categories: formData.getAll("categories").map(String),
  };
  const parsed = schema.safeParse({
    display_name: formData.get("display_name"),
    level: formData.get("level"),
    categories: formData.getAll("categories"),
  });
  // Angkatan divalidasi dengan parser yang sama dengan daftar pilihan (lib/batch.ts).
  const batch = parseTahunMasuk(formData.get("batch_year"), tahunSekarangWib());

  if (!parsed.success || !batch.ok) {
    const fieldErrors: Record<string, string> = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    }
    if (!batch.ok) fieldErrors.batch_year = batch.pesan;
    return { error: "Periksa lagi isian kamu.", fieldErrors, nilai };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    display_name: parsed.data.display_name,
    batch_year: batch.tahun,
    level: parsed.data.level,
    categories: parsed.data.categories,
  });
  if (error) {
    console.error("[profil] upsert gagal:", error.code, error.message);
    return { error: "Profil belum bisa disimpan. Coba lagi sebentar.", nilai };
  }

  // Pastikan baris benar-benar ada sebelum pindah halaman. Tanpa ini, halaman katalog akan
  // mengarahkan kembali ke form ini tanpa pesan apa pun (lihat cek profil di /lomba).
  const { data: tersimpan } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (!tersimpan) {
    console.error("[profil] upsert tidak error tetapi baris tidak terbaca untuk user", user.id);
    return { error: "Profil belum tersimpan. Kirim ulang isian kamu.", nilai };
  }

  // Dari halaman Profil, kembali ke Profil. Dari pendaftaran awal, lanjut ke katalog.
  redirect(formData.get("kembali") === "profil" ? "/profil?tersimpan=1" : "/lomba");
}

export async function keluar() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/masuk");
}
