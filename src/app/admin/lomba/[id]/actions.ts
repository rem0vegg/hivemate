"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function simpanPostinganResmi(id: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { error } = await supabase.rpc("admin_set_postingan_resmi", {
    p_id: id,
    p_url: String(formData.get("postingan_url") ?? ""),
  });
  if (error) {
    console.error("[admin-postingan-resmi] rpc gagal:", error.code, error.message);
    const pesan = error.code === "P0001" ? error.message : "Postingan resmi belum bisa disimpan. Coba lagi sebentar.";
    redirect(`/admin/lomba/${id}?pesan=${encodeURIComponent(pesan.slice(0, 200))}`);
  }
  redirect(`/admin/lomba/${id}?pesan=postingan-tersimpan`);
}

export async function ubahLomba(id: string, formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { error } = await supabase.rpc("admin_ubah_lomba", {
    p_id: id,
    p_name: String(formData.get("name") ?? ""),
    p_organizer: String(formData.get("organizer") ?? ""),
    p_event_date: String(formData.get("event_date") ?? ""),
    p_register_deadline: String(formData.get("register_deadline") ?? ""),
    p_prize_pool: String(formData.get("prize_pool") ?? ""),
    p_link_resmi: String(formData.get("link_resmi") ?? ""),
    p_jadwal: String(formData.get("jadwal") ?? ""),
    p_kualifikasi: String(formData.get("kualifikasi") ?? ""),
    p_poster_url: String(formData.get("poster_url") ?? ""),
  });

  if (error) {
    console.error("[admin-ubah-lomba] rpc gagal:", error.code, error.message);
    // Pesan P0001 ditulis untuk admin di fungsi database. Selain itu dianggap gagal umum.
    const pesan = error.code === "P0001" ? error.message : "Perubahan belum bisa disimpan. Coba lagi sebentar.";
    redirect(`/admin/lomba/${id}?pesan=${encodeURIComponent(pesan.slice(0, 200))}`);
  }
  redirect(`/admin/lomba/${id}?pesan=tersimpan`);
}
