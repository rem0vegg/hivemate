"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function tambahLomba(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/masuk");

  const { data, error } = await supabase.rpc("tambah_lomba", {
    p_name: String(formData.get("name") ?? ""),
    p_organizer: String(formData.get("organizer") ?? ""),
    p_event_date: String(formData.get("event_date") ?? ""),
    p_register_deadline: String(formData.get("register_deadline") ?? ""),
    p_prize_pool: String(formData.get("prize_pool") ?? ""),
    p_link_resmi: String(formData.get("link_resmi") ?? ""),
  });

  if (error) {
    console.error("[admin-tambah-lomba] rpc gagal:", error.code, error.message);
    // Pesan dari fungsi database dipakai apa adanya karena sudah ditulis untuk pengguna.
    const pesan = error.code === "P0001" ? error.message : "Lomba belum bisa disimpan. Coba lagi sebentar.";
    redirect(`/admin/lomba/tambah?pesan=${encodeURIComponent(pesan)}`);
  }
  redirect(`/lomba/${data}`);
}
