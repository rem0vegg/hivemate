"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type UbahLombaState = {
  error?: string;
  nilai?: Record<string, string>;
};

const KOLOM = [
  "name",
  "organizer",
  "event_date",
  "register_deadline",
  "prize_pool",
  "link_resmi",
  "postingan_resmi",
  "poster_url",
  "jadwal",
  "kualifikasi",
] as const;

export async function ubahLomba(
  id: string,
  _prev: UbahLombaState,
  formData: FormData,
): Promise<UbahLombaState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const nilai: Record<string, string> = {};
  for (const k of KOLOM) nilai[k] = String(formData.get(k) ?? "");

  const { error } = await supabase.rpc("admin_ubah_lomba", {
    p_id: id,
    p_name: nilai.name,
    p_organizer: nilai.organizer,
    p_event_date: nilai.event_date,
    p_register_deadline: nilai.register_deadline,
    p_prize_pool: nilai.prize_pool,
    p_link_resmi: nilai.link_resmi,
    p_jadwal: nilai.jadwal,
    p_kualifikasi: nilai.kualifikasi,
    p_poster_url: nilai.poster_url,
  });

  if (error) {
    console.error("[admin-ubah-lomba] rpc gagal:", error.code, error.message);
    const rapi = error.message ? error.message.charAt(0).toUpperCase() + error.message.slice(1) + "." : "";
    return {
      error: error.code === "P0001" && rapi ? rapi : "Perubahan belum bisa disimpan. Coba lagi sebentar.",
      nilai,
    };
  }

  const { error: errPost } = await supabase.rpc("admin_set_postingan_resmi", {
    p_id: id,
    p_url: nilai.postingan_resmi,
  });
  if (errPost) {
    console.error("[admin-postingan-resmi] rpc gagal:", errPost.code, errPost.message);
    const rapi = errPost.message ? errPost.message.charAt(0).toUpperCase() + errPost.message.slice(1) + "." : "";
    return {
      error: errPost.code === "P0001" && rapi ? rapi : "Postingan resmi belum bisa disimpan. Coba lagi sebentar.",
      nilai,
    };
  }

  revalidatePath(`/admin/lomba/${id}`);
  revalidatePath("/admin/lomba");
  revalidatePath(`/lomba/${id}`);
  revalidatePath("/lomba");
  redirect(`/admin/lomba/${id}?pesan=tersimpan`);
}
