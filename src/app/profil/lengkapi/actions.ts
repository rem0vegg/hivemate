"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, LEVELS } from "@/lib/constants";

const schema = z.object({
  display_name: z.string().trim().min(2, "Nama panggilan minimal 2 karakter.").max(30, "Nama panggilan maksimal 30 karakter."),
  batch_year: z.coerce.number().int().min(2019, "Angkatan belum valid.").max(2035, "Angkatan belum valid."),
  level: z.enum(LEVELS, { message: "Pilih level kamu." }),
  categories: z.array(z.enum(CATEGORIES)).min(1, "Pilih minimal satu kategori."),
});

export type ProfilState = { error?: string; fieldErrors?: Record<string, string> };

export async function simpanProfil(_prev: ProfilState, formData: FormData): Promise<ProfilState> {
  const parsed = schema.safeParse({
    display_name: formData.get("display_name"),
    batch_year: formData.get("batch_year"),
    level: formData.get("level"),
    categories: formData.getAll("categories"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { error: "Periksa lagi isian kamu.", fieldErrors };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { error } = await supabase.from("profiles").upsert({ id: user.id, ...parsed.data });
  if (error) {
    console.error("[profil] upsert gagal:", error.code, error.message);
    return { error: "Profil belum bisa disimpan. Coba lagi sebentar." };
  }

  // Dari halaman Profil, kembali ke Profil. Dari pendaftaran awal, lanjut ke katalog.
  redirect(formData.get("kembali") === "profil" ? "/profil?tersimpan=1" : "/lomba");
}

export async function keluar() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/masuk");
}
